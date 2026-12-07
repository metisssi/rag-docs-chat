const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export type DocumentItem = {
  id: number
  filename: string
  createdAt: string
  chunks: number
}

export const getDocuments = async (): Promise<DocumentItem[]> => {
  const response = await fetch(`${API_URL}/documents`)

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }

  return response.json()
}
