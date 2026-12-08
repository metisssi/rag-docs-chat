import type { DocumentItem } from '../api'

type Props = {
  documents: DocumentItem[]
  onDelete: (id: number) => void
}

const Details = ({ document }: { document: DocumentItem }) => {
  if (document.status === 'processing') {
    const percent =
      document.totalChunks > 0 ? Math.round((document.chunks / document.totalChunks) * 100) : 0

    return (
      <small>
        Processing {document.chunks} / {document.totalChunks} chunks ({percent}%)
      </small>
    )
  }

  if (document.status === 'failed') {
    return <small className="error">Failed: {document.error}</small>
  }

  return <small>({document.chunks} chunks)</small>
}

const DocumentList = ({ documents, onDelete }: Props) => {
  return (
    <section className="card">
      <h2>Documents</h2>

      {documents.length === 0 ? (
        <p>No documents yet. Upload a PDF to start.</p>
      ) : (
        <ul className="documents">
          {documents.map((document) => (
            <li key={document.id}>
              <span>
                {document.filename} <Details document={document} />
              </span>
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Delete "${document.filename}"?`)) onDelete(document.id)
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default DocumentList
