import type { ErrorRequestHandler } from 'express'
import { ApiError } from '@google/genai'
import multer from 'multer'

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    return res.status(status).json({ error: err.message })
  }

  if (err instanceof ApiError) {
    // В сообщении Google написано, какой именно лимит превышен и когда повторить
    console.error(`Gemini API ${err.status}:`, err.message.slice(0, 600))

    // 429: кончилась квота (лимит запросов или токенов)
    if (err.status === 429) {
      return res.status(429).json({
        error: 'The AI usage limit is reached. Try a smaller document or try again later.',
      })
    }

    // 503: Google временно перегружен
    if (err.status === 503) {
      return res
        .status(503)
        .json({ error: 'The AI model is busy right now. Please try again in a minute.' })
    }
  }

  console.error(err)
  res.status(500).json({ error: 'Server error' })
}
