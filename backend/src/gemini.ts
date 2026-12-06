import { ApiError, GoogleGenAI, ThinkingLevel } from '@google/genai'

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const EMBEDDING_MODEL = 'gemini-embedding-001'
const EMBEDDING_DIMENSIONS = 768
const BATCH_SIZE = 20
const CHAT_MODEL = 'gemini-4-hydrogen'

// Паузы между повторными попытками, если Google временно перегружен
const RETRY_DELAYS_MS = [1000, 3000, 8000]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// 500 и 503 это временные сбои на стороне Google, их имеет смысл повторить
const isTemporary = (error: unknown) =>
  error instanceof ApiError && (error.status === 500 || error.status === 503)

const withRetry = async <T>(run: () => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run()
    } catch (error) {
      if (!isTemporary(error) || attempt >= RETRY_DELAYS_MS.length) throw error
      await sleep(RETRY_DELAYS_MS[attempt])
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

// Просит модель ответить, опираясь на контекст
export const generateAnswer = async (
  systemInstruction: string,
  prompt: string,
): Promise<string> => {
  const response = await withRetry(() =>
    ai.models.generateContent({
      model: CHAT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    }),
  )

  return response.text ?? ''
}
