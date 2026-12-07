import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { uploadDocument } from '../api'

const MAX_FILE_SIZE = 10 * 1024 * 1024

type Props = {
  onUploaded: () => void
}

const UploadForm = ({ onUploaded }: Props) => {
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (file.type !== 'application/pdf') {
      setError('Only PDF files are supported')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('File is too large (max 10 MB)')
      return
    }

    setError(null)
    setIsUploading(true)

    try {
      await uploadDocument(file)
      onUploaded()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <section className="card">
      <h2>Upload a PDF</h2>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        disabled={isUploading}
        onChange={handleChange}
      />

      {isUploading && <p>Processing the document. This can take a few seconds...</p>}
      {error && <p className="error">{error}</p>}
    </section>
  )
}

export default UploadForm
