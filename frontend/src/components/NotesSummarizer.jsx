import { useState } from 'react'
import Icon from './Icon.jsx'
import { summarizeStudyFile, validateStudyFile } from '../api/summarizeApi.js'

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function splitSummaryLines(text) {
  if (!text) return []
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export default function NotesSummarizer({ fileInputRef, onSummaryReady }) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [activeTab, setActiveTab] = useState('short')
  const [copiedMode, setCopiedMode] = useState('')

  const processFile = async (file) => {
    if (!file) return
    const validationError = validateStudyFile(file)
    setSelectedFile(file)
    setCopiedMode('')

    if (validationError) {
      setError(validationError)
      setResult(null)
      return
    }

    setError('')
    setIsLoading(true)
    try {
      const data = await summarizeStudyFile(file)
      setResult(data)
      setActiveTab('short')
      if (onSummaryReady) {
        onSummaryReady(data)
      }
    } catch (err) {
      setError(err.message || 'Failed to summarize the uploaded file.')
      setResult(null)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (file) {
      processFile(file)
    }
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const handleOpenPicker = () => {
    fileInputRef.current?.click()
  }

  const handleClear = () => {
    setSelectedFile(null)
    setResult(null)
    setError('')
    setCopiedMode('')
  }

  const handleCopy = async (mode) => {
    if (!result) return
    const textToCopy =
      mode === 'short'
        ? result.short_summary
        : mode === 'detailed'
          ? result.detailed_summary
          : `Short Summary\n${result.short_summary}\n\nDetailed Summary\n${result.detailed_summary}`

    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopiedMode(mode)
      setTimeout(() => setCopiedMode(''), 2000)
    } catch {
      setError('Clipboard copy is blocked by the browser. You can still select and copy the summary text.')
    }
  }

  const shortLines = splitSummaryLines(result?.short_summary)
  const detailedLines = splitSummaryLines(result?.detailed_summary)

  return (
    <section
      id="summarizer-workspace"
      className="card summarizer"
      aria-labelledby="summarizer-heading"
      aria-busy={isLoading}
    >
      <div className="summarizer__header">
        <div className="summarizer__title-group">
          <div className="summarizer__badge-row">
            <span className="icon-box badge--primary">
              <Icon name="upload_file" />
            </span>
            <span className="badge badge--primary t-label-md">PDF &amp; TXT Extraction</span>
          </div>
          <h2 id="summarizer-heading" className="t-headline-lg c-surface">
            Extract &amp; summarize your study notes
          </h2>
          <p className="t-body-md c-variant">
            Upload any PDF or TXT study document (up to 10 MB) to extract its text and generate both a
            concise short summary and a detailed bullet-point summary.
          </p>
        </div>

        <div className="summarizer__actions">
          <input
            ref={fileInputRef}
            id="study-file-input"
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            className="sr-only"
            onChange={handleFileChange}
            aria-label="Upload a PDF or TXT study file"
          />
          <button
            type="button"
            className="btn btn--primary t-label-lg focus-ring-offset"
            onClick={handleOpenPicker}
            disabled={isLoading}
          >
            <Icon name="picture_as_pdf" size={18} />
            <span>{isLoading ? 'Extracting PDF...' : 'Add PDF / TXT'}</span>
          </button>
          {(selectedFile || result) && (
            <button
              type="button"
              className="btn btn--secondary t-label-lg focus-ring-offset"
              onClick={handleClear}
              disabled={isLoading}
            >
              <Icon name="close" size={18} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Accessible drag-and-drop / click upload zone */}
      <div
        role="button"
        tabIndex={0}
        className={`dropzone focus-ring${isDragging ? ' is-dragging' : ''}`}
        aria-label="Drop a PDF or TXT file here, or press Enter to browse files"
        onClick={handleOpenPicker}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            handleOpenPicker()
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <Icon name="cloud_upload" size={24} className="c-primary" />
        <div className="dropzone__text">
          <span className="t-title-md c-surface">
            {selectedFile
              ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
              : 'Drop your PDF or TXT notes here, or click Add PDF / TXT'}
          </span>
          <span className="t-body-sm c-variant">
            Supports multi-page PDFs and UTF-8 TXT files · Max 10 MB · Keyboard &amp; screen-reader friendly
          </span>
        </div>
      </div>

      {/* Live status & error feedback */}
      <div aria-live="polite" className="summarizer__status">
        {isLoading && (
          <div className="notice notice--info">
            <Icon name="hourglass_top" size={18} className="c-primary" />
            <span className="t-body-md c-surface">
              Extracting text from <strong>{selectedFile?.name}</strong> and generating short &amp; detailed
              summaries...
            </span>
          </div>
        )}

        {error && (
          <div role="alert" className="notice notice--error">
            <Icon name="error_outline" size={18} />
            <span className="t-body-md">{error}</span>
          </div>
        )}
      </div>

      {/* Extracted summary output */}
      {result && !isLoading && (
        <div className="summary-output">
          <div className="summary-output__meta">
            <div className="summary-output__file">
              <span className="badge badge--primary t-label-md">{result.file_type.toUpperCase()}</span>
              <span className="t-title-md c-surface">{result.filename}</span>
            </div>
            <div className="summary-output__counts">
              <span className="t-mono c-variant">{result.total_sentences} sentences</span>
              <span className="t-mono c-primary">{result.short_sentence_count} short</span>
              <span className="t-mono c-surface">{result.detailed_sentence_count} detailed</span>
            </div>
          </div>

          <div className="summary-output__bar">
            <div className="tabs" role="tablist" aria-label="Summary view mode">
              <button
                type="button"
                role="tab"
                id="tab-short"
                aria-selected={activeTab === 'short'}
                aria-controls="panel-summary"
                className={`tab t-label-lg focus-ring${activeTab === 'short' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('short')}
              >
                Short Summary ({result.short_sentence_count})
              </button>
              <button
                type="button"
                role="tab"
                id="tab-detailed"
                aria-selected={activeTab === 'detailed'}
                aria-controls="panel-summary"
                className={`tab t-label-lg focus-ring${activeTab === 'detailed' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('detailed')}
              >
                Detailed Summary ({result.detailed_sentence_count})
              </button>
              <button
                type="button"
                role="tab"
                id="tab-both"
                aria-selected={activeTab === 'both'}
                aria-controls="panel-summary"
                className={`tab t-label-lg focus-ring${activeTab === 'both' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('both')}
              >
                View Both
              </button>
            </div>

            <button
              type="button"
              className="btn btn--secondary summary-output__copy t-label-md focus-ring"
              onClick={() => handleCopy(activeTab)}
            >
              <Icon name={copiedMode === activeTab ? 'check' : 'content_copy'} size={16} />
              <span>{copiedMode === activeTab ? 'Copied!' : 'Copy summary'}</span>
            </button>
          </div>

          <div
            id="panel-summary"
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className={`summary-panels${activeTab === 'both' ? ' summary-panels--split' : ''}`}
          >
            {(activeTab === 'short' || activeTab === 'both') && (
              <div className="summary-box">
                <h3 className="t-title-md c-primary">Short Summary</h3>
                <ul className="summary-list">
                  {shortLines.map((line, index) => (
                    <li key={`short-${index}`} className="summary-list__item t-body-md c-surface">
                      <span className="dot dot--green" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(activeTab === 'detailed' || activeTab === 'both') && (
              <div className="summary-box">
                <h3 className="t-title-md c-surface">Detailed Summary</h3>
                <ul className="summary-list">
                  {detailedLines.map((line, index) => {
                    const cleanLine = line.startsWith('- ') ? line.slice(2).trim() : line
                    return (
                      <li key={`det-${index}`} className="summary-list__item t-body-md c-surface">
                        <span className="dot dot--amber" aria-hidden="true" />
                        <span>{cleanLine}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
