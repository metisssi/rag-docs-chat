import 'dotenv/config'
import { ai } from './gemini.js'

try {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: 'Say hi in three words.',
  })
  console.log('flash-lite -> OK:', response.text)
} catch (error) {
  console.log('flash-lite -> ERROR:', error instanceof Error ? error.message.slice(0, 300) : error)
}
