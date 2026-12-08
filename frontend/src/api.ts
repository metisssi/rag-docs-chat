const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export type DocumentStatus = 'processing' | 'ready' | 'failed'

export type DocumentItem = {
  id: number
  filename: string
  createdAt: string
  status: DocumentStatus
  error: string | null
  chunks: number
  totalChunks: number
}

// Достаёт текст ошибки из ответа сервера: { "error": "..." }
const readError = async (response: Response): Promise<string> => {
  const body: { error?: unknown } | null = await response.json().catch(() => null)

  return typeof body?.error === 'string'
    ? body.error
    : `Request failed with status ${response.status}`
}

export const getDocuments = async (): Promise<DocumentItem[]> => {
  const response = await fetch(`${API_URL}/documents`)

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  return response.json()
}

export const uploadDocument = async (file: File): Promise<void> => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_URL}/documents`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }
}

export const deleteDocument = async (id: number): Promise<void> => {
  const response = await fetch(`${API_URL}/documents/${id}`, { method: 'DELETE' })

  if (!response.ok) {
    throw new Error(await readError(response))
  }
}

export type Source = {
  n: number
  filename: string
  page: number | null
  score: number
  snippet: string
}

export type ChatAnswer = {
  answer: string
  sources: Source[]
}

export const askQuestion = async (question: string): Promise<ChatAnswer> => {
  const response = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  return response.json()
}
