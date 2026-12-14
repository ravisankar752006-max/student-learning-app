import { useState } from 'react'
import Icon from './Icon.jsx'
import { companionPrompts, getCompanionAnswer } from '../data/dashboardData.js'

// Prototype behaviour only: answers are canned text, no AI service is called.
export default function AICompanion({ inputRef }) {
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState(null)

  const showAnswer = (text) => {
    const clean = text.trim()
    if (!clean) return
    setResponse({ title: clean, body: getCompanionAnswer(clean) })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    showAnswer(question)
  }

  const handlePrompt = (prompt) => {
    setQuestion(prompt)
    showAnswer(prompt)
  }

  return (
    <section id="companion" className="card companion" aria-labelledby="companion-heading">
      <div className="companion__grid">
        <div className="companion__intro">
          <div className="companion__badge">
            <span className="companion__badge-icon">
              <Icon name="auto_awesome" size={18} />
            </span>
            <span className="t-label-md c-variant">AI Learning Companion</span>
          </div>
          <h2 id="companion-heading" className="t-headline-lg c-surface balance">
            Stuck on a concept? Let&rsquo;s work through it together.
          </h2>
          <p className="t-body-md c-variant">
            Ask for step-by-step explanations, worked examples, or a quick revision check grounded in your
            notes.
          </p>
        </div>

        <div className="companion__panel">
          <form className="companion__form" onSubmit={handleSubmit}>
            <label htmlFor="companion-input" className="sr-only">
              Ask your AI Learning Companion
            </label>
            <input
              ref={inputRef}
              id="companion-input"
              type="text"
              className="companion__input"
              placeholder="Ask about your notes, concepts, or problems..."
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
            <button type="submit" className="btn btn--primary companion__submit t-label-lg focus-ring-offset">
              <span>Ask companion</span>
              <Icon name="send" size={18} />
            </button>
          </form>

          <div className="companion__prompts">
            <span className="t-label-md c-variant">Try asking:</span>
            {companionPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="prompt t-body-sm focus-ring"
                onClick={() => handlePrompt(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          {response && (
            <div className="response" aria-live="polite">
              <div className="response__head">
                <span className="t-title-md c-primary">{response.title}</span>
                <button
                  type="button"
                  className="response__close focus-ring"
                  aria-label="Dismiss response"
                  onClick={() => setResponse(null)}
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
              <p className="t-body-md c-variant">{response.body}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
