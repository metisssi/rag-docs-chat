import { GoogleGenAI } from '@google/genai'

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const EMBEDDING_MODEL = 'gemini-embedding-001'
const EMBEDDING_DIMENSIONS = 768
const BATCH_SIZE = 20

// Превращает список текстов в список векторов (по одному на текст)
export const embedTexts = async (texts: string[]): Promise<number[][]> => {
  const vectors: number[][] = []

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE)

    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: batch,
      config: { outputDimensionality: EMBEDDING_DIMENSIONS },
    })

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
