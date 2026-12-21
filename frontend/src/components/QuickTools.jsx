import { useState } from 'react'
import Icon from './Icon.jsx'

function ToolCard({ name, className, onActivate, children }) {
  return (
    <article
      className={`card tool-card ${className}`}
      role="button"
      tabIndex={0}
      data-tool={name}
      aria-label={`Open ${name}`}
      onClick={onActivate}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onActivate()
        }
      }}
    >
      {children}
    </article>
  )
}

function SummarizerCard({ onActivate }) {
  return (
    <ToolCard name="Notes Summarizer" className="span-7 tool-card--split" onActivate={onActivate}>
      <div className="tool-card__main">
        <div className="tool-card__body">
          <div className="tool-card__row tool-card__row--start">
            <div className="icon-box badge--primary">
              <Icon name="summarize" />
            </div>
            <span className="badge badge--primary t-label-md">Studio Tool</span>
          </div>
          <h3 className="t-headline-md c-surface">Notes Summarizer</h3>
          <p className="t-body-md c-variant">
            Turn lengthy study materials into structured revision notes.
          </p>
        </div>
        <div className="tool-card__link t-label-lg">
          <span>Summarize notes</span>
          <Icon name="arrow_forward" size={18} />
        </div>
      </div>

      <div className="sheet">
        <div className="sheet__head">
          <span className="t-mono c-variant">DBMS_Ch7.pdf · 14 pp</span>
          <Icon name="east" size={16} className="c-primary" />
          <span className="t-label-md c-primary">1-Page Sheet</span>
        </div>
        <div className="sheet__items">
          <div className="sheet__item">
            <span className="dot dot--green" aria-hidden="true" />
            <div className="sheet__item-text">
              <span className="t-label-md c-surface">1NF · Atomic Values</span>
              <span className="t-body-sm c-variant">No repeating groups per row</span>
            </div>
          </div>
          <div className="sheet__item">
            <span className="dot dot--amber" aria-hidden="true" />
            <div className="sheet__item-text">
              <span className="t-label-md c-surface">2NF &amp; 3NF · Dependencies</span>
              <span className="t-body-sm c-variant">Eliminate partial &amp; transitive keys</span>
            </div>
          </div>
        </div>
        <div className="sheet__foot">
          <span className="t-body-sm c-variant">Key terms extracted</span>
          <span className="t-mono c-primary">6 concepts</span>
        </div>
      </div>
    </ToolCard>
  )
}

function QuizCard({ onActivate }) {
  return (
    <ToolCard name="AI Quiz & Studio" className="span-5 tool-card--stack" onActivate={onActivate}>
      <div className="tool-card__body">
        <div className="tool-card__row">
          <div className="icon-box badge--tertiary">
            <Icon name="auto_awesome" />
          </div>
          <span className="badge badge--tertiary t-label-md">AI + Quiz Combined</span>
        </div>
        <h3 className="t-headline-md c-surface">AI Quiz &amp; Studio</h3>
        <p className="t-body-md c-variant">
          Ask questions about your notes, generate interactive MCQs, and review explanations in one session.
        </p>
      </div>
      <div className="tool-card__footer">
        <span className="t-body-sm c-variant">Grounded Q&amp;A · Instant Grading</span>
        <Icon name="arrow_forward" size={18} className="c-primary" />
      </div>
    </ToolCard>
  )
}

function ConceptExplorerCard({ onActivate }) {
  return (
    <ToolCard
      name="Concept Explorer"
      className="span-5 tool-card--stack tool-card--navy"
      onActivate={onActivate}
    >
      <div className="tool-card__body">
        <div className="tool-card__row">
          <div className="icon-box">
            <Icon name="hub" />
          </div>
          <span className="t-mono amber">Deep Dive</span>
        </div>
        <h3 className="t-headline-md">Concept Explorer</h3>
        <p className="t-body-md tool-card__desc">
          Understand difficult topics through clear explanations and examples.
        </p>
      </div>
      <div className="tool-card__footer">
        <span className="t-label-lg">Explore concept map</span>
        <Icon name="arrow_forward" size={18} className="amber" />
      </div>
    </ToolCard>
  )
}

function PlannerCard({ onActivate }) {
  return (
    <ToolCard name="Study Planner" className="span-7 tool-card--split" onActivate={onActivate}>
      <div className="tool-card__main">
        <div className="tool-card__body">
          <div className="icon-box badge--secondary">
            <Icon name="calendar_today" />
          </div>
          <h3 className="t-headline-md c-surface">Study Planner</h3>
          <p className="t-body-md c-variant">Organize your subjects, tasks and study goals.</p>
        </div>
        <div className="tool-card__link t-label-lg">
          <span>View schedule</span>
          <Icon name="arrow_forward" size={18} />
        </div>
      </div>

      <div className="agenda">
        <div className="agenda__item">
          <span className="t-body-sm c-surface">OS Deadlock Review</span>
          <span className="t-mono c-variant">19:00</span>
        </div>
        <div className="agenda__item">
          <span className="t-body-sm c-surface">TCP/IP Subnet Lab</span>
          <span className="t-mono c-variant">20:30</span>
        </div>
        <div className="agenda__item">
          <span className="t-body-sm c-surface">DBMS Quiz Prep</span>
          <span className="t-mono c-primary">Tomorrow</span>
        </div>
      </div>
    </ToolCard>
  )
}

export default function QuickTools({
  onOpenSummarizer,
  onOpenQuiz,
  onExploreConcept,
  onOpenPlanner,
}) {
  const [quizNoticeOpen, setQuizNoticeOpen] = useState(false)

  return (
    <section id="tools" className="tools" aria-labelledby="tools-heading">
      <div className="section-head">
        <h2 id="tools-heading" className="t-headline-lg c-surface">
          Quick learning tools
        </h2>
        <span className="t-body-sm c-variant">Choose a workspace mode</span>
      </div>

      <div className="tools__grid">
        <SummarizerCard onActivate={onOpenSummarizer} />
        <QuizCard
          onActivate={() => {
            if (onOpenQuiz) {
              onOpenQuiz()
            } else {
              setQuizNoticeOpen(true)
            }
          }}
        />
        <ConceptExplorerCard onActivate={onExploreConcept} />
        <PlannerCard onActivate={onOpenPlanner} />
      </div>

      {quizNoticeOpen && (
        <div className="notice notice--info" role="status" aria-live="polite">
          <Icon name="quiz" size={18} className="c-primary" />
          <div className="notice__body">
            <span className="t-body-md c-surface">
              <strong>Quiz &amp; Practice</strong> is coming in a later module. For now, upload your PDF
              notes in the <strong>Notes Summarizer</strong> below to generate short and detailed study notes.
            </span>
            <div className="notice__actions">
              <button
                type="button"
                className="btn btn--primary notice__btn t-label-md focus-ring"
                onClick={() => {
                  setQuizNoticeOpen(false)
                  onOpenSummarizer()
                }}
              >
                Open Notes Summarizer
              </button>
              <button
                type="button"
                className="btn btn--secondary notice__btn t-label-md focus-ring"
                onClick={() => setQuizNoticeOpen(false)}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
