import 'dotenv/config'
import { embedTexts, generateAnswer } from './gemini.js'
import { searchChunks } from './repositories/documents.js'
import { buildPrompt, SYSTEM_INSTRUCTION } from './prompt.js'
import { pool } from './db.js'

const question = process.argv[2] ?? 'What is this document about?'

const step = async <T>(label: string, run: () => Promise<T>): Promise<T> => {
  try {
    const result = await run()
    console.log(`${label}: OK`)
    return result
  } catch (error) {
    console.log(`${label}: ERROR`, error instanceof Error ? error.message.slice(0, 400) : error)
    await pool.end()
    process.exit(1)
  }
}

const [vector] = await step('1. embed question', () => embedTexts([question]))
const hits = await step('2. vector search', () => searchChunks(vector, 5))
console.log('   found chunks:', hits.length)
const answer = await step('3. generate answer', () =>
  generateAnswer(SYSTEM_INSTRUCTION, buildPrompt(question, hits)),
)
console.log('\nANSWER:', answer)
await pool.end()
