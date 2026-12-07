import 'core-js/actual/iterator'
import { extractText, getDocumentProxy } from 'unpdf'

export type Page = { page: number; text: string }

// Достаёт текст из PDF по страницам
export const extractPages = async (buffer: Buffer): Promise<Page[]> => {
  const pdf = await getDocumentProxy(new Uint8Array(buffer))
  const { text } = await extractText(pdf, { mergePages: false })

  return text
    .map((pageText, index) => ({ page: index + 1, text: pageText.trim() }))
    .filter(({ text }) => text.length > 0)
}
