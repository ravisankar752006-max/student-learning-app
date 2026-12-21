import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import {
  askStudioQuestion,
  createStudioSession,
  generateStudioQuiz,
  submitStudioQuiz,
  validateStudioFile,
} from '../api/studioApi.js'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

function QuizBlockCard({ message, onSubmitQuiz, isBusy }) {
  const [selectedAnswers, setSelectedAnswers] = useState(
    () => message.submitted_answers || {},
  )

  const questions = message.questions || []
  const answeredCount = Object.keys(selectedAnswers).length
  const isSubmitted = Boolean(message.submitted)

  const handleSelect = (questionId, optionIndex) => {
    if (isSubmitted || isBusy) return
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (isSubmitted || isBusy) return
    onSubmitQuiz(message.quiz_id, selectedAnswers)
  }

  return (
    <form className="studio-quiz" onSubmit={handleSubmit}>
      <div className="studio-quiz__head">
        <div className="studio-quiz__title-row">
          <span className="icon-box badge--tertiary">
            <Icon name="quiz" size={18} />
          </span>
          <div>
            <h3 className="t-title-md c-surface">
              Interactive Practice Quiz
              {message.topic ? ` · ${message.topic}` : ''}
            </h3>
            <p className="t-body-sm c-variant">
              {questions.length} question{questions.length === 1 ? '' : 's'} generated directly from
              your study notes
            </p>
          </div>
        </div>
        <span className="badge badge--tertiary t-label-md tabular">
          {isSubmitted ? 'Submitted' : `${answeredCount}/${questions.length} answered`}
        </span>
      </div>

      <div className="studio-quiz__list">
        {questions.map((question, qIndex) => {
          const picked = selectedAnswers[question.id]
          return (
            <fieldset key={question.id} className="studio-quiz__item" disabled={isSubmitted || isBusy}>
              <legend className="studio-quiz__prompt t-label-lg c-surface">
                <span className="studio-quiz__num t-mono">{qIndex + 1}.</span>
                <span>{question.prompt}</span>
              </legend>

              <div className="studio-quiz__options">
                {question.options.map((optionText, optIndex) => {
                  const isSelected = picked === optIndex
                  return (
                    <button
                      key={`${question.id}-${optIndex}`}
                      type="button"
                      className={`studio-option focus-ring${isSelected ? ' studio-option--selected' : ''}`}
                      onClick={() => handleSelect(question.id, optIndex)}
                      aria-pressed={isSelected}
                      disabled={isSubmitted || isBusy}
                    >
                      <span className="studio-option__letter t-mono">
                        {OPTION_LETTERS[optIndex] || optIndex + 1}
                      </span>
                      <span className="studio-option__text t-body-md">{optionText}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )
        })}
      </div>

      {!isSubmitted && (
        <div className="studio-quiz__foot">
          <span className="t-body-sm c-variant">
            {answeredCount === questions.length
              ? 'All questions answered. Ready to grade!'
              : 'Select an option for each question, then submit to check your score.'}
          </span>
          <button
            type="submit"
            className="btn btn--primary t-label-lg focus-ring-offset"
            disabled={isBusy || answeredCount === 0}
          >
            <Icon name="check_circle" size={18} />
            <span>Submit Quiz</span>
          </button>
        </div>
      )}
    </form>
  )
}

function QuizResultCard({ message, onExplainMistakes, onGenerateAnother, isBusy }) {
  const results = message.results || []
  const wrongItems = results.filter((item) => !item.is_correct)
  const scoreTone =
    message.percentage >= 80
      ? 'badge--primary'
      : message.percentage >= 50
        ? 'badge--tertiary'
        : 'badge--secondary'

  return (
    <div className="studio-result">
      <div className="studio-result__head">
        <div>
          <span className="t-label-md c-primary">Quiz Graded</span>
          <h3 className="t-headline-md c-surface">
            You scored {message.score} out of {message.total} ({message.percentage}%)
          </h3>
        </div>
        <span className={`badge ${scoreTone} t-label-md tabular`}>{message.percentage}%</span>
      </div>

      <div className="studio-result__list">
        {results.map((item, idx) => (
          <div
            key={item.question_id}
            className={`studio-result__item ${
              item.is_correct ? 'studio-result__item--correct' : 'studio-result__item--wrong'
            }`}
          >
            <div className="studio-result__item-head">
              <Icon
                name={item.is_correct ? 'check_circle' : 'cancel'}
                size={18}
                className={item.is_correct ? 'c-primary' : 'studio-icon-wrong'}
              />
              <span className="t-label-lg c-surface">
                Q{idx + 1}. {item.prompt}
              </span>
            </div>

            <div className="studio-result__meta t-body-sm">
              <span>
                <strong>Your answer:</strong> {item.selected_option || 'Not answered'}
              </span>
              {!item.is_correct && (
                <span>
                  <strong>Correct answer:</strong> {item.correct_option}
                </span>
              )}
            </div>

            <p className="studio-result__explain t-body-sm c-variant">
              <strong>From your notes:</strong> {item.explanation}
            </p>
          </div>
        ))}
      </div>

      <div className="studio-result__actions">
        {wrongItems.length > 0 && (
          <button
            type="button"
            className="btn btn--primary t-label-md focus-ring-offset"
            onClick={() => onExplainMistakes(wrongItems)}
            disabled={isBusy}
          >
            <Icon name="auto_awesome" size={16} />
            <span>
              Explain {wrongItems.length} Missed Concept{wrongItems.length === 1 ? '' : 's'}
            </span>
          </button>
        )}
        <button
          type="button"
          className="btn btn--secondary t-label-md focus-ring-offset"
          onClick={onGenerateAnother}
          disabled={isBusy}
        >
          <Icon name="refresh" size={16} />
          <span>Practice Another Quiz</span>
        </button>
      </div>
    </div>
  )
}

export default function InteractiveLearningStudio({
  session,
  onSessionChange,
  inputRef,
}) {
  const [questionText, setQuestionText] = useState('')
  const [quizCount, setQuizCount] = useState(5)
  const [isUploading, setIsUploading] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [error, setError] = useState('')

  const uploadInputRef = useRef(null)
  const feedEndRef = useRef(null)

  useEffect(() => {
    if (session?.messages?.length > 1) {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [session?.messages?.length])

  const handleFileUpload = async (file) => {
    const validationError = validateStudioFile(file)
    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setIsUploading(true)
    try {
      const nextSession = await createStudioSession(file)
      onSessionChange(nextSession)
      setShowSummary(false)
    } catch (err) {
      setError(err.message || 'Could not load study notes.')
    } finally {
      setIsUploading(false)
      if (uploadInputRef.current) {
        uploadInputRef.current.value = ''
      }
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const dropped = event.dataTransfer.files?.[0]
    if (dropped) {
      handleFileUpload(dropped)
    }
  }

  const handleAsk = async (rawQuestion) => {
    if (!session || isBusy) return
    const trimmed = (rawQuestion ?? questionText).trim()
    if (!trimmed) return

    setError('')
    setIsBusy(true)
    setQuestionText('')

    try {
      const result = await askStudioQuestion(session.session_id, trimmed)
      onSessionChange((prev) => {
        if (!prev || prev.session_id !== session.session_id) return prev
        return {
          ...prev,
          messages: [...prev.messages, result.user_message, result.assistant_message],
        }
      })
    } catch (err) {
      setError(err.message || 'Could not answer your question.')
      setQuestionText(trimmed)
    } finally {
      setIsBusy(false)
    }
  }

  const handleGenerateQuiz = async (count = quizCount, topic = null) => {
    if (!session || isBusy) return
    setError('')
    setIsBusy(true)

    try {
      const result = await generateStudioQuiz(session.session_id, {
        numQuestions: count,
        topic,
      })
      onSessionChange((prev) => {
        if (!prev || prev.session_id !== session.session_id) return prev
        return {
          ...prev,
          messages: [...prev.messages, result.quiz_message],
        }
      })
    } catch (err) {
      setError(err.message || 'Could not generate a quiz from these notes.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleSubmitQuiz = async (quizId, answers) => {
    if (!session || isBusy) return
    setError('')
    setIsBusy(true)

    try {
      const result = await submitStudioQuiz(session.session_id, quizId, answers)
      onSessionChange((prev) => {
        if (!prev || prev.session_id !== session.session_id) return prev
        const updatedMessages = prev.messages.map((msg) =>
          msg.type === 'quiz_block' && msg.quiz_id === quizId
            ? { ...msg, submitted: true, submitted_answers: answers }
            : msg,
        )
        return {
          ...prev,
          messages: [...updatedMessages, result.result_message],
        }
      })
    } catch (err) {
      setError(err.message || 'Could not submit your quiz answers.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleExplainMistakes = async (wrongItems) => {
    if (!wrongItems?.length) return
    const missedTerms = wrongItems.map((item) => item.correct_option).slice(0, 3)
    const prompt = `Explain ${missedTerms.join(', ')} from my notes.`
    await handleAsk(prompt)
  }

  const hiddenUploadInput = (
    <input
      ref={uploadInputRef}
      type="file"
      accept=".pdf,.txt"
      className="sr-only"
      aria-label="Upload PDF or TXT study notes for Interactive Learning Studio"
      onChange={(event) => {
        const picked = event.target.files?.[0]
        if (picked) handleFileUpload(picked)
      }}
    />
  )

  if (!session) {
    return (
      <section className="card studio-empty" aria-label="Start an Interactive Learning Studio session">
        {hiddenUploadInput}
        <div
          className={`dropzone studio-dropzone${isDragging ? ' is-dragging' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => uploadInputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              uploadInputRef.current?.click()
            }
          }}
          onDragOver={(event) => {
            event.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <span className="icon-box badge--primary">
            <Icon name="auto_awesome" size={24} />
          </span>
          <h2 className="t-headline-md c-surface">
            Upload your study notes to start Q&amp;A + Interactive Quiz
          </h2>
          <p className="t-body-md c-variant">
            Drop a <strong>.pdf</strong> or <strong>.txt</strong> file (up to 10 MB). Ask questions,
            generate interactive multiple-choice quizzes, check your score, and review missed
            concepts in one continuous session.
          </p>
          <div className="studio-empty__actions">
            <button
              type="button"
              className="btn btn--primary t-label-lg focus-ring-offset"
              onClick={(event) => {
                event.stopPropagation()
                uploadInputRef.current?.click()
              }}
              disabled={isUploading}
            >
              <Icon name="upload_file" size={18} />
              <span>{isUploading ? 'Processing Notes...' : 'Upload PDF / TXT Notes'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="notice notice--error" role="alert">
            <Icon name="error" size={18} />
            <span className="t-body-md">{error}</span>
          </div>
        )}
      </section>
    )
  }

  return (
    <section className="card studio" aria-label="Interactive Learning Studio session">
      {hiddenUploadInput}

      {/* Active Document Header */}
      <div className="studio__header">
        <div className="studio__doc">
          <span className="icon-box badge--primary">
            <Icon name="description" size={20} />
          </span>
          <div>
            <div className="studio__doc-title-row">
              <h2 className="t-title-md c-surface">{session.filename}</h2>
              <span className="badge badge--primary t-label-md">
                {session.file_type.toUpperCase()} · {session.total_sentences} sentences
              </span>
            </div>
            <p className="t-body-sm c-variant">
              All explanations and quiz questions are grounded strictly in this document.
            </p>
          </div>
        </div>

        <div className="studio__header-actions">
          <button
            type="button"
            className="btn btn--secondary t-label-md focus-ring-offset"
            onClick={() => setShowSummary((prev) => !prev)}
          >
            <Icon name="summarize" size={16} />
            <span>{showSummary ? 'Hide Summary' : 'Quick Summary'}</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary t-label-md focus-ring-offset"
            onClick={() => uploadInputRef.current?.click()}
            disabled={isUploading || isBusy}
          >
            <Icon name="upload_file" size={16} />
            <span>{isUploading ? 'Loading...' : 'Change Notes'}</span>
          </button>
        </div>
      </div>

      {showSummary && session.short_summary && (
        <div className="studio__summary-drawer">
          <span className="t-label-md c-primary">Short Summary Preview</span>
          <p className="t-body-md c-surface">{session.short_summary}</p>
        </div>
      )}

      {/* Key Topics Quick Chips */}
      {session.key_topics?.length > 0 && (
        <div className="studio__topics" aria-label="Suggested topics from your notes">
          <span className="t-label-md c-variant">Ask about a topic:</span>
          <div className="studio__topic-chips">
            {session.key_topics.slice(0, 6).map((topic) => (
              <button
                key={topic}
                type="button"
                className="chip focus-ring"
                onClick={() => handleAsk(`What is ${topic}?`)}
                disabled={isBusy}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Continuous Conversation Timeline */}
      <div className="studio__feed" role="log" aria-live="polite" aria-label="Learning conversation">
        {session.messages.map((msg) => {
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className="studio-msg studio-msg--system">
                <div className="studio-msg__badge">
                  <Icon name="auto_awesome" size={16} className="c-primary" />
                  <span className="t-label-md c-primary">Interactive Learning Studio</span>
                </div>
                <p className="t-body-md c-surface">{msg.text}</p>
                <div className="studio-msg__quick-actions">
                  <button
                    type="button"
                    className="btn btn--primary t-label-md focus-ring-offset"
                    onClick={() => handleGenerateQuiz(5)}
                    disabled={isBusy}
                  >
                    <Icon name="quiz" size={16} />
                    <span>Generate 5-Question Quiz</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary t-label-md focus-ring-offset"
                    onClick={() => handleGenerateQuiz(3)}
                    disabled={isBusy}
                  >
                    <Icon name="bolt" size={16} />
                    <span>Quick 3-Question Check</span>
                  </button>
                </div>
              </div>
            )
          }

          if (msg.type === 'user_question') {
            return (
              <div key={msg.id} className="studio-msg studio-msg--user">
                <span className="t-label-md studio-msg__sender">You</span>
                <p className="t-body-md">{msg.text}</p>
              </div>
            )
          }

          if (msg.type === 'assistant_explanation') {
            return (
              <div key={msg.id} className="studio-msg studio-msg--assistant">
                <div className="studio-msg__badge">
                  <Icon name="auto_awesome" size={16} className="c-primary" />
                  <span className="t-label-md c-primary">
                    {msg.found_in_notes ? 'Grounded Answer from Notes' : 'Not Covered in Notes'}
                  </span>
                </div>
                <p className="t-body-md c-surface">{msg.text}</p>
                {msg.supporting_sentences?.length > 0 && (
                  <details className="studio-sources">
                    <summary className="t-label-md c-variant">
                      View {msg.supporting_sentences.length} source excerpt
                      {msg.supporting_sentences.length === 1 ? '' : 's'} from your notes
                    </summary>
                    <ul className="studio-sources__list">
                      {msg.supporting_sentences.map((sent, i) => (
                        <li key={i} className="t-body-sm c-variant">
                          {sent}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )
          }

          if (msg.type === 'quiz_block') {
            return (
              <QuizBlockCard
                key={msg.id}
                message={msg}
                onSubmitQuiz={handleSubmitQuiz}
                isBusy={isBusy}
              />
            )
          }

          if (msg.type === 'quiz_result') {
            return (
              <QuizResultCard
                key={msg.id}
                message={msg}
                onExplainMistakes={handleExplainMistakes}
                onGenerateAnother={() => handleGenerateQuiz(quizCount)}
                isBusy={isBusy}
              />
            )
          }

          return null
        })}

        {isBusy && (
          <div className="studio-msg studio-msg--thinking" role="status">
            <Icon name="hourglass_top" size={16} className="c-primary" />
            <span className="t-body-sm c-variant">Working with your study notes...</span>
          </div>
        )}
        <div ref={feedEndRef} />
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          <Icon name="error" size={18} />
          <span className="t-body-md">{error}</span>
        </div>
      )}

      {/* Bottom Unified Composer (Ask AI + Generate Quiz) */}
      <form
        className="studio__composer"
        onSubmit={(event) => {
          event.preventDefault()
          handleAsk()
        }}
      >
        <input
          ref={inputRef}
          type="text"
          className="studio__input t-body-md focus-ring"
          placeholder="Ask a question about your notes (e.g., What is normalization?)..."
          value={questionText}
          onChange={(event) => setQuestionText(event.target.value)}
          disabled={isBusy}
        />

        <div className="studio__composer-actions">
          <button
            type="submit"
            className="btn btn--primary t-label-md focus-ring-offset"
            disabled={isBusy || !questionText.trim()}
          >
            <Icon name="send" size={16} />
            <span>Ask AI</span>
          </button>

          <div className="studio__quiz-control">
            <label htmlFor="studio-quiz-count" className="sr-only">
              Number of quiz questions
            </label>
            <select
              id="studio-quiz-count"
              className="studio__select t-label-md focus-ring"
              value={quizCount}
              onChange={(event) => setQuizCount(Number(event.target.value))}
              disabled={isBusy}
            >
              <option value={3}>3 Qs</option>
              <option value={5}>5 Qs</option>
              <option value={8}>8 Qs</option>
            </select>
            <button
              type="button"
              className="btn btn--secondary t-label-md focus-ring-offset"
              onClick={() => handleGenerateQuiz(quizCount)}
              disabled={isBusy}
            >
              <Icon name="quiz" size={16} />
              <span>Generate Quiz</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
