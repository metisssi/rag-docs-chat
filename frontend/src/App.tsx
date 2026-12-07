import { useEffect, useState } from 'react'
import { getDocuments, type DocumentItem } from './api'

const App = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getDocuments()
      .then(setDocuments)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <main>
      <h1>Docs Chat</h1>

      {error && <p>Error: {error}</p>}

      <ul>
        {documents.map((document) => (
          <li key={document.id}>
            {document.filename} ({document.chunks} chunks)
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
