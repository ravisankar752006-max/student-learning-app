const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.pdf', '.txt']

export function validateStudioFile(file) {
  if (!file) {
    return 'Please select a PDF or TXT study document.'
  }

  const lowerName = file.name.toLowerCase()
  const isAllowed = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  if (!isAllowed) {
    return 'Unsupported file type. Please upload a .pdf or .txt file.'
  }

  if (file.size === 0) {
    return 'The selected file is empty. Please choose a file with study notes.'
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File exceeds the 10 MB maximum size limit.'
  }

  return null
}

async function parseApiResponse(response, fallbackMessage) {
  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    throw new Error(payload?.detail || fallbackMessage)
  }

  return payload
}

export async function createStudioSession(file) {
  const validationError = validateStudioFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const formData = new FormData()
  formData.append('file', file)

  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/studio/sessions`, {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error(
      `Unable to reach the Learning Studio backend at ${API_BASE_URL}. Make sure the FastAPI server is running.`,
    )
  }

  return parseApiResponse(response, 'Could not load study notes into the Learning Studio.')
}

export async function getStudioSession(sessionId) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/studio/sessions/${encodeURIComponent(sessionId)}`)
  } catch {
    throw new Error(`Unable to reach the Learning Studio backend at ${API_BASE_URL}.`)
  }

  return parseApiResponse(response, 'Could not load the active learning session.')
}

export async function askStudioQuestion(sessionId, question) {
  let response
  try {
    response = await fetch(
      `${API_BASE_URL}/api/studio/sessions/${encodeURIComponent(sessionId)}/ask`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      },
    )
  } catch {
    throw new Error(`Unable to reach the Learning Studio backend at ${API_BASE_URL}.`)
  }

  return parseApiResponse(response, 'Could not answer your question right now.')
}

export async function generateStudioQuiz(sessionId, { numQuestions = 5, topic = null } = {}) {
  let response
  try {
    response = await fetch(
      `${API_BASE_URL}/api/studio/sessions/${encodeURIComponent(sessionId)}/quiz`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          num_questions: numQuestions,
          topic: topic || null,
        }),
      },
    )
  } catch {
    throw new Error(`Unable to reach the Learning Studio backend at ${API_BASE_URL}.`)
  }

  return parseApiResponse(response, 'Could not generate a quiz from these notes.')
}

export async function submitStudioQuiz(sessionId, quizId, answers) {
  let response
  try {
    response = await fetch(
      `${API_BASE_URL}/api/studio/sessions/${encodeURIComponent(sessionId)}/quiz/${encodeURIComponent(quizId)}/submit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      },
    )
  } catch {
    throw new Error(`Unable to reach the Learning Studio backend at ${API_BASE_URL}.`)
  }

  return parseApiResponse(response, 'Could not grade your quiz answers right now.')
}
