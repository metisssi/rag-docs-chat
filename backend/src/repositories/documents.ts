import { pool } from '../db.js'
import type { Chunk } from '../chunking.js'

// pgvector принимает вектор как строку вида "[0.1,0.2,...]"
const toVectorString = (vector: number[]): string => `[${vector.join(',')}]`

export const createDocument = async (
  filename: string,
  chunks: Chunk[],
  vectors: number[][],
) => {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const { rows } = await client.query(
      'INSERT INTO documents (filename) VALUES ($1) RETURNING id, filename',
      [filename],
    )
    const document = rows[0]

    await client.query(
      `INSERT INTO chunks (document_id, page, content, embedding)
       SELECT $1, t.page, t.content, t.embedding::vector
       FROM unnest($2::int[], $3::text[], $4::text[]) AS t(page, content, embedding)`,
      [
        document.id,
        chunks.map((chunk) => chunk.page),
        chunks.map((chunk) => chunk.content),
        vectors.map(toVectorString),
      ],
    )

    await client.query('COMMIT')

    return { id: document.id as number, filename: document.filename as string }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export const findAll = async () => {
  const { rows } = await pool.query(
    `SELECT d.id, d.filename, d.created_at AS "createdAt", count(c.id)::int AS chunks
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
