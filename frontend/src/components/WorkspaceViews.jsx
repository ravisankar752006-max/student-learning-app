import { useState } from 'react'
import Icon from './Icon.jsx'
import NotesSummarizer from './NotesSummarizer.jsx'
import InteractiveLearningStudio from './InteractiveLearningStudio.jsx'
import {
  AreaLineChart,
  MiniSparkline,
  MultiBarChart,
  RadialGauge,
  SegmentedMeter,
} from './ConsoleCharts.jsx'
import {
  buildDailyQuizVolumeSeries,
  buildStudyHoursSeries,
  computeSummaryMetrics,
} from '../utils/userAnalytics.js'

function EmptyPanel({ icon, title, subtitle, actionLabel, onAction }) {
  return (
    <div
      style={{
        minHeight: '160px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: '8px',
        padding: '20px 14px',
        borderRadius: '12px',
        background: 'rgba(255, 255, 255, 0.025)',
        border: '1px dashed rgba(217, 70, 239, 0.28)',
      }}
    >
      <Icon name={icon} size={24} className="c-primary" />
      <strong style={{ fontSize: '13.5px', color: 'var(--on-surface)' }}>{title}</strong>
      <p style={{ margin: 0, fontSize: '12px', color: 'var(--on-surface-variant)', maxWidth: '340px' }}>
        {subtitle}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginTop: '4px', padding: '7px 14px', fontSize: '12px' }}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

/* ==========================================================================
   1. NOTES SUMMARIZER (100% Live User Documents & Compression Inspector)
   ========================================================================== */
export function NotesSummarizerView({
  fileInputRef,
  onSummaryReady,
  analytics,
  onOpenStudio,
}) {
  const docs = analytics?.documents || []
  const [latestSummary, setLatestSummary] = useState(null)
  const [selectedDocId, setSelectedDocId] = useState(docs[0]?.id || null)

  const handleSummary = (data) => {
    setLatestSummary(data)
    if (onSummaryReady) onSummaryReady(data)
  }

  const activeDoc =
    latestSummary ||
    (() => {
      const found = docs.find((d) => d.id === selectedDocId) || docs[0]
      if (!found) return null
      return {
        filename: found.filename,
        total_sentences: found.totalSentences,
        unique_sentences: found.uniqueSentences,
        short_sentence_count: found.shortCount,
        detailed_sentence_count: found.detailedCount,
      }
    })()

  const compressionPct = activeDoc
    ? Math.max(
        0,
        Math.min(
          99,
          Math.round(
            (1 - activeDoc.short_sentence_count / Math.max(activeDoc.total_sentences, 1)) * 100,
          ),
        ),
      )
    : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Notes Summarizer</h1>
            <span className="c-status c-status--emerald">{docs.length} Summarized</span>
          </div>
          <p className="console-head__sub">
            Upload your PDF or TXT study notes to extract high-signal short &amp; detailed revision sheets.
          </p>
        </div>
        <div className="console-head__actions">
          <button
            type="button"
            className="btn btn--primary t-label-md"
            onClick={() => fileInputRef.current?.click()}
          >
            <Icon name="upload_file" size={16} />
            <span>Upload PDF / TXT</span>
          </button>
          {onOpenStudio && (
            <button type="button" className="btn btn--secondary t-label-md" onClick={onOpenStudio}>
              <Icon name="auto_awesome" size={16} />
              <span>Quiz from Notes</span>
            </button>
          )}
        </div>
      </header>

      <div className="c-grid c-grid--inbox">
        {/* Left Pane: User's Real Uploaded Documents */}
        <aside className="c-card" aria-label="Your study documents">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your Study Inbox</h2>
              <p className="c-card__sub">{docs.length} uploaded file{docs.length === 1 ? '' : 's'}</p>
            </div>
          </div>

          {docs.length > 0 ? (
            <div className="c-note-list">
              {docs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`c-note-item${selectedDocId === item.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedDocId(item.id)
                    setLatestSummary({
                      filename: item.filename,
                      total_sentences: item.totalSentences,
                      unique_sentences: item.uniqueSentences,
                      short_sentence_count: item.shortCount,
                      detailed_sentence_count: item.detailedCount,
                    })
                  }}
                >
                  <span className="c-note-item__title">{item.filename}</span>
                  <div className="c-note-item__meta">
                    <span>{item.fileType} · {item.totalSentences} sent.</span>
                    <span style={{ color: '#f0abfc', fontWeight: 600 }}>{item.compressionPct}%</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
              No documents uploaded yet. Drop a PDF or TXT file in the workspace to begin.
            </p>
          )}
        </aside>

        {/* Center Pane: Live Summarizer */}
        <div>
          <NotesSummarizer fileInputRef={fileInputRef} onSummaryReady={handleSummary} />
        </div>

        {/* Right Pane: Real AI Compression & Density Inspector */}
        <aside className="c-card" aria-label="AI extraction inspector">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">AI Inspector</h2>
              <p className="c-card__sub">Live document compression</p>
            </div>
            <span className="c-status c-status--emerald">{activeDoc ? 'Analyzed' : 'Waiting'}</span>
          </div>

          <div className="c-gauge">
            <RadialGauge
              value={compressionPct}
              label="Compression ratio"
              sublabel={activeDoc ? 'Signal density' : 'Upload a file'}
              size={146}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px', borderTop: '1px solid var(--outline-variant)' }}>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Total sentences</span>
              <strong className="t-mono">{activeDoc?.total_sentences ?? 0}</strong>
            </div>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Unique sentences</span>
              <strong className="t-mono">{activeDoc?.unique_sentences ?? 0}</strong>
            </div>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Short summary</span>
              <strong className="t-mono" style={{ color: '#f0abfc' }}>
                {activeDoc ? `${activeDoc.short_sentence_count} pts` : '0 pts'}
              </strong>
            </div>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Detailed summary</span>
              <strong className="t-mono" style={{ color: '#c084fc' }}>
                {activeDoc ? `${activeDoc.detailed_sentence_count} pts` : '0 pts'}
              </strong>
            </div>
          </div>

          {onOpenStudio && (
            <button type="button" className="btn btn--primary t-label-md" onClick={onOpenStudio} style={{ width: '100%' }}>
              <Icon name="auto_awesome" size={16} />
              <span>Generate Quiz in Studio</span>
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}

/* ==========================================================================
   2. MY LIBRARY (100% Real Uploaded Notes & Quiz Score Trend)
   ========================================================================== */
export function LibraryView({ analytics, onAddPdf, onOpenStudio }) {
  const docs = analytics?.documents || []
  const quizzes = analytics?.quizHistory || []
  const [openedDoc, setOpenedDoc] = useState(null)

  const docBars = docs.slice(0, 8).map((d, i) => ({
    label: d.filename.replace(/\.[^.]+$/, '').slice(0, 8),
    fullLabel: d.filename,
    value: d.totalSentences,
    tone: i % 2 === 0 ? 'emerald' : 'cyan',
  }))

  const quizTrend = quizzes.map((q, i) => ({
    label: `Q${i + 1}`,
    value: q.percentage,
  }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">My Library &amp; Analytics</h1>
            <span className="c-status c-status--cyan">{docs.length} Document{docs.length === 1 ? '' : 's'}</span>
          </div>
          <p className="console-head__sub">
            Review your uploaded study materials, document sentence volume, and real quiz recall trend.
          </p>
        </div>
        <div className="console-head__actions">
          <button type="button" className="btn btn--primary t-label-md" onClick={onAddPdf}>
            <Icon name="picture_as_pdf" size={16} />
            <span>Add PDF / TXT</span>
          </button>
        </div>
      </header>

      <div className="c-grid c-grid--2">
        <section className="c-card" aria-label="Sentences per uploaded document">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Document Volume (Sentences)</h2>
              <p className="c-card__sub">Extracted sentence count across your uploaded notes</p>
            </div>
            <span className="c-delta c-delta--up">{docs.length} files</span>
          </div>
          {docBars.length > 0 ? (
            <MultiBarChart data={docBars} unit=" sent." />
          ) : (
            <EmptyPanel
              icon="bar_chart"
              title="No documents uploaded yet"
              subtitle="Upload a PDF or TXT study note to see your document volume chart."
              actionLabel="Upload Notes"
              onAction={onAddPdf}
            />
          )}
        </section>

        <section className="c-card" aria-label="Your quiz recall trend">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your Quiz Recall Trend</h2>
              <p className="c-card__sub">Real accuracy percentage across your submitted quizzes</p>
            </div>
            <span className="c-delta c-delta--up">{quizzes.length} quizzes</span>
          </div>
          {quizTrend.length >= 2 ? (
            <AreaLineChart data={quizTrend} unit="%" color="#a855f7" />
          ) : (
            <EmptyPanel
              icon="trending_up"
              title={quizzes.length === 1 ? `Latest Quiz: ${quizzes[0].percentage}%` : 'No quiz scores recorded yet'}
              subtitle="Complete at least 2 quizzes in AI Quiz & Studio to plot your real recall trend."
              actionLabel="Open AI Quiz & Studio"
              onAction={onOpenStudio}
            />
          )}
        </section>
      </div>

      {/* Real Uploaded Documents Table */}
      <section className="c-card" aria-label="Your uploaded study materials">
        <div className="c-card__head">
          <div>
            <h2 className="c-card__title">Your Uploaded Materials</h2>
            <p className="c-card__sub">Click any row to read its extracted short &amp; detailed summary</p>
          </div>
        </div>

        {docs.length > 0 ? (
          <div className="c-table-wrap">
            <table className="c-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Format</th>
                  <th>Sentences</th>
                  <th>Short Pts</th>
                  <th>Detailed Pts</th>
                  <th>Compression</th>
                  <th>Profile</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr key={doc.id} onClick={() => setOpenedDoc(doc)}>
                    <td>
                      <div className="c-table__entity">
                        <span className="c-table__icon">
                          <Icon name="menu_book" size={16} />
                        </span>
                        <span>{doc.filename}</span>
                      </div>
                    </td>
                    <td><span className="c-tag">{doc.fileType}</span></td>
                    <td className="t-mono">{doc.totalSentences}</td>
                    <td className="t-mono">{doc.shortCount}</td>
                    <td className="t-mono">{doc.detailedCount}</td>
                    <td><span className="c-delta c-delta--up">{doc.compressionPct}%</span></td>
                    <td>
                      <MiniSparkline
                        points={[doc.totalSentences, doc.uniqueSentences, doc.detailedCount, doc.shortCount]}
                        color="#d946ef"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyPanel
            icon="library_books"
            title="Your library is empty"
            subtitle="Every PDF or TXT file you summarize will be saved here with its full summary and analytics."
            actionLabel="Upload First Note"
            onAction={onAddPdf}
          />
        )}
      </section>

      {openedDoc && (
        <section className="c-card" aria-label="Summary preview">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">{openedDoc.filename}</h2>
              <p className="c-card__sub">Extracted Short &amp; Detailed Summary</p>
            </div>
            <button type="button" className="btn btn--secondary" onClick={() => setOpenedDoc(null)}>
              Close
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <strong style={{ color: '#f0abfc', fontSize: '12.5px' }}>SHORT SUMMARY</strong>
              <p style={{ margin: '6px 0 0', whiteSpace: 'pre-line', fontSize: '13.5px', lineHeight: 1.6 }}>
                {openedDoc.shortSummary}
              </p>
            </div>
            <div>
              <strong style={{ color: '#c084fc', fontSize: '12.5px' }}>DETAILED SUMMARY</strong>
              <p style={{ margin: '6px 0 0', whiteSpace: 'pre-line', fontSize: '13px', color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
                {openedDoc.detailedSummary}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

/* ==========================================================================
   3. AI QUIZ & STUDIO (100% Real Quiz & Q&A Analytics)
   ========================================================================== */
export function InteractiveStudioView({ session, onSessionChange, inputRef, analytics }) {
  const metrics = computeSummaryMetrics(analytics)
  const dailyQuizBars = buildDailyQuizVolumeSeries(analytics, 14)
  const hasQuizActivity = dailyQuizBars.some((b) => b.value > 0)

  const qGoalPct = Math.min(100, Math.round((metrics.totalQuestions / 50) * 100))
  const qaGoalPct = Math.min(100, Math.round((metrics.qaTurns / 25) * 100))
  const docsGoalPct = Math.min(100, Math.round((metrics.docsCount / 10) * 100))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">AI Quiz &amp; Interactive Studio</h1>
            <span className="c-status c-status--emerald">
              {session ? `Active: ${session.filename}` : 'Ready for Notes'}
            </span>
          </div>
          <p className="console-head__sub">
            Your real quiz volume, accuracy meters, and grounded AI Q&amp;A session.
          </p>
        </div>
      </header>

      <div className="c-grid c-grid--usage">
        <section className="c-card" aria-label="Your practice and mastery meters">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your Practice Meters</h2>
              <p className="c-card__sub">Live progress from your real studio sessions</p>
            </div>
            <span className="c-delta c-delta--up">{metrics.quizzesCount} quizzes</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <SegmentedMeter
              label="Questions Answered"
              valueText={`${metrics.totalQuestions} / 50`}
              percent={qGoalPct}
              tone="emerald"
            />
            <SegmentedMeter
              label="Quiz Accuracy Rate"
              valueText={`${metrics.totalCorrect} / ${metrics.totalQuestions} correct`}
              percent={metrics.avgQuizScore}
              tone="emerald"
            />
            <SegmentedMeter
              label="AI Tutor Q&A Turns"
              valueText={`${metrics.qaTurns} / 25`}
              percent={qaGoalPct}
              tone="cyan"
            />
            <SegmentedMeter
              label="Notes Summarized"
              valueText={`${metrics.docsCount} / 10`}
              percent={docsGoalPct}
              tone="amber"
            />
          </div>
        </section>

        <section className="c-card" aria-label="Your daily quiz volume">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your Daily Quiz Volume (14 Days)</h2>
              <p className="c-card__sub">Real MCQ questions you submitted per day</p>
            </div>
            <span className="c-delta c-delta--info">{metrics.totalQuestions} total Qs</span>
          </div>
          {hasQuizActivity ? (
            <MultiBarChart data={dailyQuizBars} unit=" Qs" showTrend />
          ) : (
            <EmptyPanel
              icon="quiz"
              title="No quiz questions submitted yet"
              subtitle="Upload notes below, generate an interactive quiz, and submit your answers to track daily volume."
            />
          )}
        </section>
      </div>

      <InteractiveLearningStudio
        session={session}
        onSessionChange={onSessionChange}
        inputRef={inputRef}
      />
    </div>
  )
}

/* ==========================================================================
   4. CONCEPT EXPLORER (100% Derived from User's Uploaded Notes & Studio Topics)
   ========================================================================== */
export function ConceptExplorerView({ analytics, studioSession, onOpenSummarizer, onOpenStudio }) {
  const docs = analytics?.documents || []
  const studioTopics = studioSession?.key_topics || []
  const [selectedDocId, setSelectedDocId] = useState(docs[0]?.id || null)

  const totalConcepts = docs.reduce((sum, d) => sum + (d.concepts?.length || 0), 0) + studioTopics.length
  const activeDoc = docs.find((d) => d.id === selectedDocId) || docs[0] || null

  const docConceptBars = docs.slice(0, 8).map((d, i) => ({
    label: d.filename.replace(/\.[^.]+$/, '').slice(0, 8),
    fullLabel: d.filename,
    value: d.shortCount || d.concepts?.length || 1,
    tone: i % 2 === 0 ? 'emerald' : 'cyan',
  }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Concept Explorer</h1>
            <span className="c-status c-status--emerald">{totalConcepts} Extracted Concepts</span>
          </div>
          <p className="console-head__sub">
            Concepts and key definitions extracted strictly from your uploaded study notes.
          </p>
        </div>
        <div className="console-head__actions">
          <button type="button" className="btn btn--secondary t-label-md" onClick={onOpenSummarizer}>
            <Icon name="summarize" size={16} />
            <span>Upload &amp; Extract Notes</span>
          </button>
          <button type="button" className="btn btn--primary t-label-md" onClick={onOpenStudio}>
            <Icon name="auto_awesome" size={16} />
            <span>Practice Quiz</span>
          </button>
        </div>
      </header>

      {docs.length === 0 && studioTopics.length === 0 ? (
        <section className="c-card">
          <EmptyPanel
            icon="hub"
            title="No concepts extracted yet"
            subtitle="Upload a PDF or TXT document in Notes Summarizer or AI Quiz & Studio to automatically extract your personal concept clusters and definitions."
            actionLabel="Open Notes Summarizer"
            onAction={onOpenSummarizer}
          />
        </section>
      ) : (
        <>
          <div className="c-grid c-grid--3">
            {docs.map((doc) => (
              <article
                key={doc.id}
                className={`c-node-card${activeDoc?.id === doc.id ? ' is-selected' : ''}`}
              >
                <div className="c-node-card__top">
                  <span style={{ fontSize: '12px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>
                    {doc.fileType} Document
                  </span>
                  <span className="c-status c-status--emerald">{doc.compressionPct}% distilled</span>
                </div>
                <h2 className="c-node-card__title">{doc.filename}</h2>
                <div className="c-node-card__meta">
                  <span>{doc.concepts?.length || 0} key concepts</span>
                  <strong className="t-mono">{doc.totalSentences} sentences</strong>
                </div>
                <div className="c-node-card__actions">
                  <button
                    type="button"
                    className="btn btn--secondary t-label-md"
                    style={{ flex: 1 }}
                    onClick={() => setSelectedDocId(doc.id)}
                  >
                    Inspect Concepts
                  </button>
                  <button
                    type="button"
                    className="btn btn--primary t-label-md"
                    style={{ flex: 1 }}
                    onClick={onOpenStudio}
                  >
                    Quiz
                  </button>
                </div>
              </article>
            ))}
          </div>

          {activeDoc && activeDoc.concepts?.length > 0 && (
            <section className="c-card" aria-label="Extracted concept definitions">
              <div className="c-card__head">
                <div>
                  <h2 className="c-card__title">{activeDoc.filename} — Extracted Concepts</h2>
                  <p className="c-card__sub">Key takeaways extracted from your uploaded notes</p>
                </div>
              </div>
              <div className="c-grid c-grid--2">
                {activeDoc.concepts.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '14px',
                      borderRadius: '10px',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--outline-variant)',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#f0abfc', fontSize: '13.5px', marginBottom: '6px' }}>
                      {item.term}
                    </div>
                    <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--on-surface-variant)', lineHeight: 1.55 }}>
                      {item.def}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {docConceptBars.length > 0 && (
            <section className="c-card" aria-label="Key points per uploaded document">
              <div className="c-card__head">
                <div>
                  <h2 className="c-card__title">Key Points Extracted by Document</h2>
                  <p className="c-card__sub">Real high-signal points extracted from your notes</p>
                </div>
              </div>
              <MultiBarChart data={docConceptBars} unit=" pts" />
            </section>
          )}
        </>
      )}
    </div>
  )
}

/* ==========================================================================
   5. STUDY PLANNER (100% Real User Tasks & Real 7-Day Study Hours)
   ========================================================================== */
export function StudyPlannerView({ analytics, onAddTask, onToggleTask, onDeleteTask }) {
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskSubject, setNewTaskSubject] = useState('')

  const tasks = analytics?.tasks || []
  const metrics = computeSummaryMetrics(analytics)
  const weekly = buildStudyHoursSeries(analytics, 7)
  const taskPct = metrics.totalTasks > 0 ? Math.round((metrics.completedTasks / metrics.totalTasks) * 100) : 0

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    onAddTask(newTaskTitle, newTaskSubject || 'General')
    setNewTaskTitle('')
    setNewTaskSubject('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Study Planner</h1>
            <span className="c-status c-status--emerald">
              {metrics.completedTasks}/{metrics.totalTasks} Tasks Done
            </span>
          </div>
          <p className="console-head__sub">
            Add your own study tasks and monitor your real 7-day study hours and completion rate.
          </p>
        </div>
      </header>

      <div className="c-grid c-grid--overview-top">
        <section className="c-card" aria-label="Your 7-day study time">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your 7-Day Study Time</h2>
              <p className="c-card__sub">Real active minutes logged per day this week</p>
            </div>
            <span className="c-delta c-delta--up">
              {weekly.totalMinutes < 60 ? `${weekly.totalMinutes} min` : `${weekly.totalHours} hrs`}
            </span>
          </div>
          {weekly.totalMinutes > 0 ? (
            <MultiBarChart data={weekly.points} unit=" hrs" showTrend />
          ) : (
            <EmptyPanel
              icon="bar_chart"
              title="No study time logged this week yet"
              subtitle="Your 7-day bar chart updates automatically as you spend time studying in LUMETRIX."
            />
          )}
        </section>

        <section className="c-card" aria-label="Your task completion rate">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Task Completion</h2>
              <p className="c-card__sub">
                {metrics.completedTasks} of {metrics.totalTasks} tasks finished
              </p>
            </div>
          </div>
          <div className="c-gauge">
            <RadialGauge
              value={taskPct}
              label="Task Completion"
              sublabel={metrics.totalTasks > 0 ? `${metrics.completedTasks}/${metrics.totalTasks} done` : 'No tasks yet'}
            />
          </div>
        </section>
      </div>

      {/* Real Personal Task Manager */}
      <section className="c-card" aria-label="Your study task list">
        <div className="c-card__head">
          <div>
            <h2 className="c-card__title">Your Study Tasks</h2>
            <p className="c-card__sub">Saved automatically to your account analytics</p>
          </div>
        </div>

        <form className="c-add-task" onSubmit={handleSubmit} style={{ flexWrap: 'wrap' }}>
          <input
            type="text"
            className="c-input"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add a study task (e.g. Revise Chapter 4 notes)..."
            aria-label="New study task"
            style={{ minWidth: '220px' }}
          />
          <input
            type="text"
            className="c-input"
            value={newTaskSubject}
            onChange={(e) => setNewTaskSubject(e.target.value)}
            placeholder="Subject (optional)"
            aria-label="Task subject"
            style={{ maxWidth: '180px' }}
          />
          <button type="submit" className="btn btn--primary t-label-md">
            Add Task
          </button>
        </form>

        {tasks.length > 0 ? (
          <div className="c-note-list">
            {tasks.map((t) => (
              <div key={t.id} className={`c-note-item${t.done ? ' is-active' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => onToggleTask(t.id)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'transparent',
                    border: 'none',
                    color: 'inherit',
                    cursor: 'pointer',
                    textAlign: 'left',
                    padding: 0,
                  }}
                >
                  <span style={{ color: t.done ? '#f0abfc' : 'var(--on-surface-variant)', fontSize: '15px' }}>
                    {t.done ? '✓' : '○'}
                  </span>
                  <span
                    className="c-note-item__title"
                    style={{ textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.65 : 1 }}
                  >
                    {t.title}
                  </span>
                  <span className="c-tag">{t.subject}</span>
                </button>
                <button
                  type="button"
                  className="lum-toast__close"
                  aria-label="Delete task"
                  onClick={() => onDeleteTask(t.id)}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyPanel
            icon="checklist"
            title="No study tasks yet"
            subtitle="Add your first task above to start tracking your completion percentage."
          />
        )}
      </section>
    </div>
  )
}
