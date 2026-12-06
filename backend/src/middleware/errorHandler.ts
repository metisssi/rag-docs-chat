import type { ErrorRequestHandler } from 'express'
import { ApiError } from '@google/genai'
import multer from 'multer'

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    return res.status(status).json({ error: err.message })
  }

  // Gemini перегружен (503) или кончилась квота (429): это не наша ошибка, просим повторить
  if (err instanceof ApiError && (err.status === 503 || err.status === 429)) {
    console.error(`Gemini API: ${err.status}`)
    return res
      .status(503)
      .json({ error: 'The AI model is busy right now. Please try again in a minute.' })
  }

  console.error(err)
  res.status(500).json({ error: 'Server error' })
}
