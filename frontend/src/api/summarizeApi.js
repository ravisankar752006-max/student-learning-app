const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const MAX_FILE_BYTES = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.pdf', '.txt']

export function validateStudyFile(file) {
  if (!file) {
    return 'Please choose a PDF or TXT study file first.'
  }

  const lowerName = file.name.toLowerCase()
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  if (!hasValidExt) {
    return 'Unsupported file type. Please upload a .pdf or .txt study file.'
  }

  if (file.size === 0) {
    return 'This file is empty. Please choose a PDF or TXT file with study notes.'
  }

  if (file.size > MAX_FILE_BYTES) {
    return 'File is larger than the 10 MB limit. Please upload a smaller file.'
  }

  return null
}

export async function summarizeStudyFile(file) {
  const validationError = validateStudyFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const formData = new FormData()
  formData.append('file', file)

  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/summarize`, {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error(
      'Could not reach the summarization server at http://127.0.0.1:8000. Please make sure the FastAPI backend is running.',
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // Non-JSON error body; keep payload as null.
  }

  if (!response.ok) {
    const detail = payload?.detail || `Server returned an error (HTTP ${response.status}).`
    throw new Error(detail)
  }

  return payload
}
