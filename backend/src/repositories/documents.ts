import { pool } from '../db.js'
import type { Chunk } from '../chunking.js'

// pgvector принимает вектор как строку вида "[0.1,0.2,...]"
const toVectorString = (vector: number[]): string => `[${vector.join(',')}]`

export const createDocument = async (filename: string, totalChunks: number) => {
  const { rows } = await pool.query(
    `INSERT INTO documents (filename, status, total_chunks)
     VALUES ($1, 'processing', $2)
     RETURNING id, filename`,
    [filename, totalChunks],
  )

  return { id: rows[0].id as number, filename: rows[0].filename as string }
}

// Дописывает в базу очередную порцию кусков с векторами
export const addChunks = async (
  documentId: number,
  chunks: Chunk[],
  vectors: number[][],
) => {
  await pool.query(
    `INSERT INTO chunks (document_id, page, content, embedding)
     SELECT $1, t.page, t.content, t.embedding::vector
     FROM unnest($2::int[], $3::text[], $4::text[]) AS t(page, content, embedding)`,
    [
      documentId,
      chunks.map((chunk) => chunk.page),
      chunks.map((chunk) => chunk.content),
      vectors.map(toVectorString),
    ],
  )
}

export const setStatus = async (
  id: number,
  status: 'processing' | 'ready' | 'failed',
  error: string | null,
) => {
  await pool.query('UPDATE documents SET status = $2, error = $3 WHERE id = $1', [
    id,
    status,
    error,
  ])
}

// После перезапуска сервера недоделанные документы уже никто не обработает
export const failInterrupted = async () => {
  await pool.query(
    `UPDATE documents
     SET status = 'failed', error = 'Processing was interrupted. Delete the document and upload it again.'
     WHERE status = 'processing'`,
  )
}

export const findAll = async () => {
  const { rows } = await pool.query(
    `SELECT d.id, d.filename, d.created_at AS "createdAt", d.status, d.error,
            d.total_chunks AS "totalChunks", count(c.id)::int AS chunks
     FROM documents d
     LEFT JOIN chunks c ON c.document_id = d.id
     GROUP BY d.id
     ORDER BY d.id DESC`,
  )
  return rows
}

export const remove = async (id: number) => {
  const { rowCount } = await pool.query('DELETE FROM documents WHERE id = $1', [id])
  return (rowCount ?? 0) > 0
}

// Ищет куски, чьи векторы ближе всего к вектору вопроса (косинусная близость)
export const searchChunks = async (queryVector: number[], limit = 5) => {
  const { rows } = await pool.query(
    `SELECT c.id, c.page, c.content, d.filename,
            1 - (c.embedding <=> $1::vector) AS score
     FROM chunks c
     JOIN documents d ON d.id = c.document_id
     WHERE d.status = 'ready'
     ORDER BY c.embedding <=> $1::vector
     LIMIT $2`,
    [toVectorString(queryVector), limit],
  )
  return rows as {
    id: number
    page: number | null
    content: string
    filename: string
    score: number
  }[]
}
