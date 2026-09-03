import { useRef, useState } from 'react'
import { FiUploadCloud, FiLoader } from 'react-icons/fi'
import { api } from '../api/client'

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024 // 100MB, matches backend limit

export default function UploadButton({
  chatId,
  onUploadStart,
  onUploaded,
  onUploadError,
  disabled = false,
  className = '',
  compact = false,
}) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handleFile = async (file) => {
    if (!file || disabled || uploading) return
    setError('')

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      const msg = 'Only PDF files are supported.'
      setError(msg)
      onUploadError?.(msg)
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      const msg = 'File is larger than the 100MB limit.'
      setError(msg)
      onUploadError?.(msg)
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    if (chatId) {
      formData.append('chat_id', chatId)
    }

    setUploading(true)
    onUploadStart?.(file.name)
    try {
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onUploaded?.(res.data)
    } catch (err) {
      const msg = err.response?.data?.detail || 'Upload failed. Please try again.'
      setError(msg)
      onUploadError?.(msg, err)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading || disabled}
        className={
          className ||
          (compact
            ? "flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-raised px-2.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
            : "flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface-raised px-3 py-2.5 text-sm text-ink-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-60")
        }
      >
        {uploading ? (
          <FiLoader size={compact ? 14 : 16} className="animate-spin text-accent" />
        ) : (
          <FiUploadCloud size={compact ? 14 : 16} />
        )}
        {uploading ? 'Uploading…' : compact ? 'Add PDF' : 'Upload PDF'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
    </div>
  )
}

