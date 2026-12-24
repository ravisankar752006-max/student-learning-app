import { useEffect, useRef, useState } from 'react'
import { FileText, FolderUp, Loader2, Upload, X } from 'lucide-react'

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Reusable Animated File Uploader (inspired by @itsankitverma/file-uploader)
 * Adapted to LUMETRIX Midnight Black, Pure White & Magenta Violet design system with Lucide icons.
 */
export default function FileUploader({
  accept = '.pdf,.txt,application/pdf,text/plain',
  title = 'Upload Study Notes',
  hint = 'PDF or TXT files up to 10 MB',
  actionLabel = 'Upload & Process',
  uploadingLabel = 'Processing...',
  isUploading = false,
  inputRef: externalInputRef,
  onUploadFile,
  onClear,
  autoUploadOnSelect = false,
}) {
  const internalRef = useRef(null)
  const inputRef = externalInputRef || internalRef

  const [selectedFile, setSelectedFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState(0)

  // Smooth animated progress bar while backend is processing
  useEffect(() => {
    if (!isUploading) {
      setProgress(0)
      return undefined
    }
    setProgress(14)
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return 92
        return Math.min(92, prev + Math.max(4, Math.round((95 - prev) * 0.22)))
      })
    }, 180)
    return () => clearInterval(timer)
  }, [isUploading])

  const acceptFile = (file) => {
    if (!file) return
    setSelectedFile(file)
    if (autoUploadOnSelect && onUploadFile) {
      onUploadFile(file)
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (file) acceptFile(file)
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) acceptFile(file)
  }

  const handleRemove = () => {
    setSelectedFile(null)
    if (inputRef.current) inputRef.current.value = ''
    if (onClear) onClear()
  }

  const handleTriggerUpload = () => {
    if (!selectedFile || isUploading) return
    if (onUploadFile) onUploadFile(selectedFile)
  }

  return (
    <div className="fu-card">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={handleFileChange}
        aria-label={title}
      />

      <div
        role="button"
        tabIndex={0}
        className={`fu-dropzone focus-ring${isDragging ? ' is-dragging' : ''}`}
        aria-label={`${title}. Drag and drop a file here or press Enter to browse.`}
        onClick={() => !isUploading && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!isUploading && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <span className="fu-icon-wrap" aria-hidden="true">
          <FolderUp size={30} strokeWidth={1.8} />
        </span>
        <span className="fu-dropzone__title">
          Drag &amp; drop your file here, or <span className="fu-browse">browse</span>
        </span>
        <span className="fu-dropzone__hint">{hint}</span>
      </div>

      {selectedFile && (
        <div className="fu-preview">
          <div className="fu-preview__icon" aria-hidden="true">
            <FileText size={22} strokeWidth={1.8} />
          </div>
          <div className="fu-preview__meta">
            <span className="fu-preview__name" title={selectedFile.name}>
              {selectedFile.name}
            </span>
            <span className="fu-preview__size">{formatFileSize(selectedFile.size)}</span>
          </div>
          <button
            type="button"
            className="fu-preview__remove focus-ring"
            onClick={handleRemove}
            disabled={isUploading}
            aria-label="Remove selected file"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {isUploading && (
        <div className="fu-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="fu-progress__fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      {!autoUploadOnSelect && (
        <button
          type="button"
          className={`fu-submit focus-ring${selectedFile && !isUploading ? ' is-ready' : ''}`}
          disabled={!selectedFile || isUploading}
          onClick={handleTriggerUpload}
        >
          {isUploading ? (
            <>
              <Loader2 size={18} className="fu-spin" />
              <span>{uploadingLabel}</span>
            </>
          ) : (
            <>
              <Upload size={17} />
              <span>{actionLabel}</span>
            </>
          )}
        </button>
      )}
    </div>
  )
}
