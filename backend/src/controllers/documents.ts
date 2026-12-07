import type { Request, Response } from 'express'
import { extractPages } from '../pdf.js'
import { chunkPages } from '../chunking.js'
import { embedTexts } from '../gemini.js'
import * as documentsRepository from '../repositories/documents.js'

const MAX_CHUNKS = 120

// multer читает имена файлов как latin1, поэтому кириллица портится, возвращаем utf8
const fixFilename = (name: string) => Buffer.from(name, 'latin1').toString('utf8')

export const upload = async (req: Request, res: Response) => {
  const file = req.file

  if (!file) {
    return res.status(400).json({ error: 'Attach a PDF in the "file" field' })
  }
  if (file.mimetype !== 'application/pdf') {
    return res.status(400).json({ error: 'Only PDF files are supported' })
  }

  const pages = await extractPages(file.buffer)
  const chunks = chunkPages(pages)

  if (chunks.length === 0) {
    return res
      .status(422)
      .json({ error: 'No text found in this PDF (scanned documents are not supported)' })
  }
  if (chunks.length > MAX_CHUNKS) {
    return res.status(413).json({ error: `Document is too large (max ${MAX_CHUNKS} chunks)` })
  }

  const vectors = await embedTexts(chunks.map((chunk) => chunk.content))
  const document = await documentsRepository.createDocument(
    fixFilename(file.originalname),
    chunks,
    vectors,
  )

  res.status(201).json({ ...document, chunks: chunks.length })
}

export const list = async (req: Request, res: Response) => {
  res.json(await documentsRepository.findAll())
}

export const remove = async (req: Request, res: Response) => {
  const id = /^\d+$/.test(String(req.params.id)) ? Number(req.params.id) : null
  const isRemoved = id !== null && (await documentsRepository.remove(id))

  if (!isRemoved) return res.status(404).json({ error: 'Not found' })
  res.json({})
}
