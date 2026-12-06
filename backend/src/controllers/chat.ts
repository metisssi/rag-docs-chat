import type { Request, Response } from 'express'
import { embedTexts, generateAnswer } from '../gemini.js'
import { searchChunks } from '../repositories/documents.js'
import { buildPrompt, citedSourceNumbers, SYSTEM_INSTRUCTION } from '../prompt.js'

const TOP_K = 5
const MAX_QUESTION_LENGTH = 1000

export const ask = async (req: Request, res: Response) => {
  const question =
    typeof req.body?.question === 'string' ? req.body.question.trim() : ''

  if (question.length === 0 || question.length > MAX_QUESTION_LENGTH) {
    return res
      .status(400)
      .json({ error: `Send { "question": "..." } up to ${MAX_QUESTION_LENGTH} characters` })
  }

  const [questionVector] = await embedTexts([question])
  const hits = await searchChunks(questionVector, TOP_K)

  if (hits.length === 0) {
    return res.status(409).json({ error: 'Upload a document first' })
  }

  const answer = await generateAnswer(SYSTEM_INSTRUCTION, buildPrompt(question, hits))

  // Показываем только те источники, на которые модель действительно сослалась
  const cited = citedSourceNumbers(answer)

  const sources = hits
    .map((hit, index) => ({
      n: index + 1,
      filename: hit.filename,
      page: hit.page,
      score: Number(Number(hit.score).toFixed(3)),
      snippet: hit.content.slice(0, 200),
    }))
    .filter((source) => cited.has(source.n))

  res.json({ answer, sources })
}
