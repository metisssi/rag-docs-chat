import type { Page } from './pdf.js'

export type Chunk = { page: number; content: string }

const CHUNK_SIZE = 800
const OVERLAP = 150

// Режет текст одной страницы на куски по ~800 символов с перекрытием
const splitText = (text: string): string[] => {
  const normalized = text.replace(/\s+/g, ' ').trim()
  const parts: string[] = []
  let start = 0

  while (start < normalized.length) {
    let end = Math.min(start + CHUNK_SIZE, normalized.length)

    // Стараемся не рвать предложение: ищем точку или пробел ближе к концу куска
    if (end < normalized.length) {
      const minEnd = start + CHUNK_SIZE / 2
      const sentenceEnd = Math.max(
        normalized.lastIndexOf('. ', end),
        normalized.lastIndexOf('? ', end),
        normalized.lastIndexOf('! ', end),
      )
      const spaceEnd = normalized.lastIndexOf(' ', end)

      if (sentenceEnd >= minEnd) {
        end = sentenceEnd + 1
      } else if (spaceEnd >= minEnd) {
        end = spaceEnd
      }
    }

    const part = normalized.slice(start, end).trim()
    if (part.length > 0) parts.push(part)

    if (end >= normalized.length) break

    // Следующий кусок начинается чуть раньше конца текущего (перекрытие), но не посреди слова
    let next = Math.max(end - OVERLAP, start + 1)
    const space = normalized.indexOf(' ', next)
    if (space !== -1 && space < end) next = space + 1
    start = next
  }

  return parts
}

export const chunkPages = (pages: Page[]): Chunk[] =>
  pages.flatMap(({ page, text }) =>
    splitText(text).map((content) => ({ page, content })),
  )
