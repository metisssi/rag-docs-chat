import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { uploadDocument } from '../api'
import { UploadIcon } from './icons'

const MAX_FILE_SIZE = 20 * 1024 * 1024

type Props = {
  onUploaded: () => void
}

const UploadForm = ({ onUploaded }: Props) => {
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Общая проверка и загрузка: вызывается и из выбора файла, и из drag & drop
  const processFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are supported')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('File is too large (max 20 MB)')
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

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (file) void processFile(file)
  }

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setIsDragging(false)

    const file = event.dataTransfer.files?.[0]

    if (file && !isUploading) void processFile(file)
  }

  const className = [
    'dropzone',
    isDragging ? 'dropzone--active' : '',
    isUploading ? 'dropzone--busy' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div>
      <label
        className={className}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          disabled={isUploading}
          onChange={handleChange}
        />
        <span className="dropzone__icon">
          <UploadIcon />
        </span>
        <span className="dropzone__title">
          {isUploading ? 'Uploading and reading the PDF...' : 'Drop a PDF here'}
        </span>
        <span className="dropzone__hint">
          {isUploading ? 'This can take a moment' : 'or click to browse, up to 20 MB'}
        </span>
      </label>

      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default UploadForm
