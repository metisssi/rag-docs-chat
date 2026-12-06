import 'dotenv/config'
import { GoogleGenAI } from '@google/genai'
import pg from 'pg'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const embedding = await ai.models.embedContent({
  model: 'gemini-embedding-001',
  contents: 'Как сбросить пароль',
  config: { outputDimensionality: 768 },
})
console.log('embedding size:', embedding.embeddings?.[0]?.values?.length)

const answer = await ai.models.generateContent({
  model: 'gemini-4-hydrogen',
  contents: 'Say hello in one short sentence.',
})
console.log('LLM answer:', answer.text)

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const { rows } = await pool.query('SELECT count(*) FROM chunks')
console.log('chunks in db:', rows[0].count)
await pool.end()