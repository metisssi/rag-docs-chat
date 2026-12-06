import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { extractPages } from './pdf.js'
import { chunkPages } from './chunking.js'
import { embedTexts } from './gemini.js'

const path = process.argv[2]

if (!path) {
  console.log('Usage: npx tsx src/tryPdf.ts /path/to/file.pdf')
  process.exit(1)
}

console.log('1. reading PDF...')
const pages = await extractPages(readFileSync(path))
console.log('   pages with text:', pages.length)

const chunks = chunkPages(pages)
console.log('2. chunks:', chunks.length)

console.log('3. calling Gemini embeddings...')
const vectors = await embedTexts(chunks.map((chunk) => chunk.content))
console.log('   vectors:', vectors.length, 'size:', vectors[0]?.length)
console.log('done')
