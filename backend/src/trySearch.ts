import 'dotenv/config'
import { embedTexts } from './gemini.js'
import { searchChunks } from './repositories/documents.js'
import { pool } from './db.js'

const question = process.argv[2]

if (!question) {
  console.log('Usage: npx tsx src/trySearch.ts "your question"')
  process.exit(1)
}

const [vector] = await embedTexts([question])
const hits = await searchChunks(vector, 3)

for (const hit of hits) {
  console.log(`\n[${Number(hit.score).toFixed(3)}] ${hit.filename}, page ${hit.page}`)
  console.log(`${hit.content.slice(0, 200)}...`)
}

await pool.end()
