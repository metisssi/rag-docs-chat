import { ApiError, GoogleGenAI, ThinkingLevel } from '@google/genai'

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const EMBEDDING_MODEL = 'gemini-embedding-001'
const EMBEDDING_DIMENSIONS = 768
const BATCH_SIZE = 20

// Модели для ответов по порядку: если первая перегружена или упёрлась в лимит, пробуем следующую
const CHAT_MODELS = [
  { name: 'gemini-4-hydrogen', config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } },
  { name: 'gemini-3.5-flash-lite', config: {} },
]

// Паузы между повторными попытками, если Google временно перегружен
const RETRY_DELAYS_MS = [1000, 3000, 8000]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// 500 и 503 это временные сбои на стороне Google, их имеет смысл повторить
const isTemporary = (error: unknown) =>
  error instanceof ApiError && (error.status === 500 || error.status === 503)

const withRetry = async <T>(
  run: () => Promise<T>,
  delays: number[] = RETRY_DELAYS_MS,
): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run()
    } catch (error) {
      if (!isTemporary(error) || attempt >= delays.length) throw error
      await sleep(delays[attempt])
    }
  }
}

// Превращает список текстов в список векторов (по одному на текст)
export const embedTexts = async (texts: string[]): Promise<number[][]> => {
  const vectors: number[][] = []

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE)

    const response = await withRetry(() =>
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: batch,
        config: { outputDimensionality: EMBEDDING_DIMENSIONS },
      }),
    )

    const embeddings = response.embeddings ?? []

    if (embeddings.length !== batch.length) {
      throw new Error('Embedding count does not match input count')
    }

    for (const embedding of embeddings) {
      vectors.push(embedding.values ?? [])
    }
  }

  return vectors
}

// 429 (лимит) и временные сбои 500/503 означают, что стоит попробовать другую модель
const canTryNextModel = (error: unknown) =>
  error instanceof ApiError && [429, 500, 503].includes(error.status)

// Просит модель ответить, опираясь на контекст
export const generateAnswer = async (
  systemInstruction: string,
  prompt: string,
): Promise<string> => {
  let lastError: unknown

  for (const [index, model] of CHAT_MODELS.entries()) {
    const isLast = index === CHAT_MODELS.length - 1

    try {
      const response = await withRetry(
        () =>
          ai.models.generateContent({
            model: model.name,
            contents: prompt,
            config: { systemInstruction, ...model.config },
          }),
        // У основной модели одна быстрая повторная попытка, у последней все
        isLast ? RETRY_DELAYS_MS : [1000],
      )

      return response.text ?? ''
    } catch (error) {
      if (!canTryNextModel(error)) throw error

      lastError = error
      console.error(`Model ${model.name} is unavailable, trying the next one`)
    }
  }

  throw lastError
}
