import type { DocumentItem } from '../api'

type Props = {
  documents: DocumentItem[]
  onDelete: (id: number) => void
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
                {document.filename} <small>({document.chunks} chunks)</small>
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
