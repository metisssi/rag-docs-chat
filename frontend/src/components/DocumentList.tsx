import { useState } from 'react'
import type { DocumentItem } from '../api'
import { FileIcon, TrashIcon } from './icons'

type Props = {
  documents: DocumentItem[]
  onDelete: (id: number) => void
}

// Вторая строка карточки: статус, прогресс или ошибка
const Status = ({ document }: { document: DocumentItem }) => {
  if (document.status === 'processing') {
    const percent =
      document.totalChunks > 0 ? Math.round((document.chunks / document.totalChunks) * 100) : 0

    return (
      <>
        <span className="doc__meta">
          <span className="badge badge--processing">Processing</span>
          {document.chunks} / {document.totalChunks} chunks ({percent}%)
        </span>
        <span className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <span className="progress__bar" style={{ width: `${percent}%` }} />
        </span>
      </>
    )
  }

  if (document.status === 'failed') {
    return (
      <span className="doc__meta doc__meta--error">
        <span className="badge badge--failed">Failed</span>
        {document.error}
      </span>
    )
  }

  return (
    <span className="doc__meta">
      <span className="badge badge--ready">Ready</span>
      {document.chunks} chunks
    </span>
  )
}

const DocumentList = ({ documents, onDelete }: Props) => {
  // id документа, для которого сейчас показан вопрос "Delete?"
  const [confirmingId, setConfirmingId] = useState<number | null>(null)

  if (documents.length === 0) {
    return <p className="empty-note">No documents yet. Upload a PDF to start.</p>
  }

  return (
    <ul className="docs">
      {documents.map((document) => (
        <li key={document.id} className="doc">
          <span className="doc__icon">
            <FileIcon />
          </span>

          <span className="doc__body">
            <span className="doc__name" title={document.filename}>
              {document.filename}
            </span>
            <Status document={document} />
          </span>

          {confirmingId === document.id ? (
            <span className="doc__confirm">
              <button
                type="button"
                className="btn btn--danger btn--small"
                onClick={() => {
                  setConfirmingId(null)
                  onDelete(document.id)
                }}
              >
                Delete
              </button>
              <button type="button" className="btn btn--small" onClick={() => setConfirmingId(null)}>
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="icon-btn"
              aria-label={`Delete ${document.filename}`}
              title="Delete"
              onClick={() => setConfirmingId(document.id)}
            >
              <TrashIcon />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default DocumentList
