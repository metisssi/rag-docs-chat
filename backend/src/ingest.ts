import { ApiError } from '@google/genai'
import type { Chunk } from './chunking.js'
import { embedTexts } from './gemini.js'
import * as documentsRepository from './repositories/documents.js'

const BATCH_SIZE = 20
const PAUSE_BETWEEN_BATCHES_MS = Number(process.env.EMBED_PAUSE_MS ?? 1500)
const QUOTA_WAIT_MS = Number(process.env.QUOTA_WAIT_MS ?? 30_000)
const QUOTA_RETRIES = 6

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const isQuotaError = (error: unknown) => error instanceof ApiError && error.status === 429

// Если лимит Gemini исчерпан, ждём и пробуем снова: минутные лимиты сбрасываются сами
const embedWithQuotaWait = async (texts: string[]) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await embedTexts(texts)
    } catch (error) {
      if (!isQuotaError(error) || attempt >= QUOTA_RETRIES) throw error

      console.error(`Embedding limit reached, waiting ${QUOTA_WAIT_MS / 1000}s`)
      await sleep(QUOTA_WAIT_MS)
    }
  }
}

// Код ошибки PostgreSQL 23503: документ удалили, пока шла обработка
const isDocumentDeleted = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === '23503'

const describeError = (error: unknown): string => {
  if (isQuotaError(error)) {
    return 'The AI usage limit was reached. Try a smaller document or try again later.'
  }
  if (error instanceof ApiError && error.status === 503) {
    return 'The AI model was busy. Delete the document and upload it again.'
  }
  return 'Processing failed. Delete the document and upload it again.'
}

// Фоновая обработка: порциями считает векторы и сохраняет их, ничего не выбрасывает наружу
export const processDocument = async (documentId: number, chunks: Chunk[]) => {
  try {
    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE)
      const vectors = await embedWithQuotaWait(batch.map((chunk) => chunk.content))

      await documentsRepository.addChunks(documentId, batch, vectors)

      if (i + BATCH_SIZE < chunks.length) await sleep(PAUSE_BETWEEN_BATCHES_MS)
    }

    await documentsRepository.setStatus(documentId, 'ready', null)
  } catch (error) {
    if (isDocumentDeleted(error)) return

    console.error(`Document ${documentId} failed:`, error)
    await documentsRepository
      .setStatus(documentId, 'failed', describeError(error))
      .catch(() => undefined)
  }
}
