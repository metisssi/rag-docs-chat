import { useCallback, useEffect, useState } from 'react'
import { deleteDocument, getDocuments, type DocumentItem } from './api'
import UploadForm from './components/UploadForm'
import DocumentList from './components/DocumentList'
import Chat from './components/Chat'
import { SparkIcon } from './components/icons'

const App = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [error, setError] = useState<string | null>(null)

  // Обновляет список после загрузки или удаления
  const refresh = useCallback(async () => {
    try {
      setDocuments(await getDocuments())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load documents')
    }
  }, [])

  // Первая загрузка списка при открытии страницы
  useEffect(() => {
    let isActive = true

    getDocuments()
      .then((items) => {
        if (isActive) setDocuments(items)
      })
      .catch((err: Error) => {
        if (isActive) setError(err.message)
      })

    return () => {
      isActive = false
    }
  }, [])

  // Пока хоть один документ обрабатывается, раз в 3 секунды обновляем список
  const hasProcessing = documents.some((document) => document.status === 'processing')

  useEffect(() => {
    if (!hasProcessing) return

    const timer = setInterval(refresh, 3000)

    return () => clearInterval(timer)
  }, [hasProcessing, refresh])

  const handleDelete = async (id: number) => {
    try {
      await deleteDocument(id)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <span className="logo" aria-hidden="true">
          <SparkIcon size={20} />
        </span>
        <div>
          <h1>Docs Chat</h1>
          <p>Ask questions about your PDFs</p>
        </div>
      </header>

      {error && (
        <p className="alert alert--error alert--banner" role="alert">
          {error}
        </p>
      )}

      <div className="layout">
        <aside className="panel sidebar">
          <h2 className="panel__title">Upload</h2>
          <UploadForm onUploaded={refresh} />

          <h2 className="panel__title">
            Documents
            {documents.length > 0 && <span className="count">{documents.length}</span>}
          </h2>
          <DocumentList documents={documents} onDelete={handleDelete} />
        </aside>

        <div className="panel panel--chat">
          <Chat hasDocuments={documents.some((document) => document.status === 'ready')} />
        </div>
      </div>
    </div>
  )
}

export default App
