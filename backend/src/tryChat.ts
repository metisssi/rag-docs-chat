import 'dotenv/config'
import { ThinkingLevel } from '@google/genai'
import type { GenerateContentConfig } from '@google/genai'
import { ai } from './gemini.js'

const variants: { label: string; config: GenerateContentConfig }[] = [
  { label: 'with thinking LOW', config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } },
  { label: 'default settings ', config: {} },
]

for (const { label, config } of variants) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: 'Say hi in three words.',
      config,
    })
    console.log(label, '-> OK:', response.text)
  } catch (error) {
    console.log(label, '-> ERROR:', error instanceof Error ? error.message.slice(0, 300) : error)
  }
}
