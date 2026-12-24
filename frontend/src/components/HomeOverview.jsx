import { useState } from 'react'
import Icon from './Icon.jsx'
import {
  ActivityHeatmap,
  AreaLineChart,
  RadialGauge,
  StatusDonutChart,
} from './ConsoleCharts.jsx'
import {
  HEATMAP_SLOTS,
  buildHeatmapRows,
  buildStudyHoursSeries,
  computeSummaryMetrics,
  createEmptyAnalytics,
} from '../utils/userAnalytics.js'

function EmptyGraphState({ icon, title, subtitle, actionLabel, onAction }) {
  return (
    <div
      style={{
        minHeight: '165px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: '8px',
        padding: '18px 12px',
        borderRadius: '10px',
        background: 'rgba(255, 255, 255, 0.025)',
        border: '1px dashed rgba(217, 70, 239, 0.28)',
      }}
    >
      <Icon name={icon} size={24} className="c-primary" />
      <strong style={{ fontSize: '13.5px', color: 'var(--on-surface)' }}>{title}</strong>
      <p style={{ margin: 0, fontSize: '12px', color: 'var(--on-surface-variant)', maxWidth: '300px' }}>
        {subtitle}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          className="btn btn--secondary"
          style={{ marginTop: '4px', padding: '6px 12px', fontSize: '12px' }}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export default function HomeOverview({
  user,
  analytics,
  onOpenSummarizer,
  onAddPdf,
  onOpenStudio,
  onOpenLibrary,
  onOpenPlanner,
}) {
  const safeAnalytics = analytics || createEmptyAnalytics()
  const [range, setRange] = useState('14d')
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 14

  const series = buildStudyHoursSeries(safeAnalytics, days)
  const heatmapRows = buildHeatmapRows(safeAnalytics)
  const metrics = computeSummaryMetrics(safeAnalytics)

  const hasStudyTime = series.totalMinutes > 0
  const hasAnyStatus =
    metrics.completedTasks + metrics.pendingTasks + metrics.docsCount + metrics.quizzesCount > 0

  const statusSegments = [
    { label: 'Notes Summarized', value: metrics.docsCount, color: '#d946ef' },
    { label: 'Quizzes Taken', value: metrics.quizzesCount, color: '#8b5cf6' },
    { label: 'Tasks Completed', value: metrics.completedTasks, color: '#f472b6' },
    { label: 'Tasks Pending', value: metrics.pendingTasks, color: '#ffffff' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Learning Overview</h1>
            <span className="c-status c-status--emerald">Live User Analytics</span>
          </div>
          <p className="console-head__sub">
            Welcome, {user?.full_name || 'Student'} — all metrics below reflect your real activity on LUMETRIX.
          </p>
        </div>

        <div className="console-head__actions">
          <div className="console-pills" role="group" aria-label="Time range">
            {['7d', '14d', '30d'].map((key) => (
              <button
                key={key}
                type="button"
                className={`console-pill${range === key ? ' is-active' : ''}`}
                onClick={() => setRange(key)}
              >
                {key === '7d' ? 'Last 7 days' : key === '14d' ? 'Last 14 days' : 'Last 30 days'}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn--secondary t-label-md" onClick={onOpenStudio}>
            <Icon name="auto_awesome" size={16} />
            <span>AI Quiz</span>
          </button>
          <button type="button" className="btn btn--primary t-label-md" onClick={onAddPdf}>
            <Icon name="upload_file" size={16} />
            <span>Upload Notes</span>
          </button>
        </div>
      </header>

      {/* Top Row: Real Study Hours Trend + Real AI Mastery Gauge */}
      <div className="c-grid c-grid--overview-top">
        <section className="c-card" aria-label="Your study hours and quiz accuracy">
          <div className="c-card__head">
            <div className="c-kpi-row">
              <div className="c-kpi">
                <span className="c-kpi__label">Study Time</span>
                <div className="c-kpi__value-row">
                  <span className="c-kpi__value">
                    {series.totalMinutes < 60 ? `${series.totalMinutes} min` : `${series.totalHours} hrs`}
                  </span>
                  <span className="c-delta c-delta--up">Live</span>
                </div>
              </div>
              <div className="c-kpi">
                <span className="c-kpi__label">Avg Quiz Score</span>
                <div className="c-kpi__value-row">
                  <span className="c-kpi__value">
                    {metrics.quizzesCount > 0 ? `${metrics.avgQuizScore}%` : '—'}
                  </span>
                  <span className="c-delta c-delta--info">{metrics.quizzesCount} taken</span>
                </div>
              </div>
              <div className="c-kpi">
                <span className="c-kpi__label">My Notes</span>
                <div className="c-kpi__value-row">
                  <span className="c-kpi__value">{metrics.docsCount}</span>
                  <span className="c-delta c-delta--up">Saved</span>
                </div>
              </div>
            </div>
            <button type="button" className="btn btn--secondary t-label-md" onClick={onOpenSummarizer}>
              <Icon name="summarize" size={15} />
              <span>Summarize</span>
            </button>
          </div>

          {hasStudyTime ? (
            <AreaLineChart data={series.points} unit=" hrs" color="#d946ef" />
          ) : (
            <EmptyGraphState
              icon="show_chart"
              title="No study hours logged yet"
              subtitle="Your study time chart updates automatically as you summarize notes, ask AI questions, or complete quizzes."
              actionLabel="Upload First Note"
              onAction={onAddPdf}
            />
          )}
        </section>

        <section className="c-card" aria-label="Your mastery rate">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Mastery Rate</h2>
              <p className="c-card__sub">Computed from your quiz scores &amp; tasks</p>
            </div>
          </div>

          <div className="c-gauge">
            <RadialGauge
              value={metrics.masteryPct}
              label="Mastery Rate"
              sublabel={metrics.totalSessions > 0 ? 'Your progress' : 'Start studying'}
            />
            <div className="c-gauge__footer">
              <span style={{ color: 'var(--on-surface-variant)' }}>Completed activities</span>
              <strong style={{ fontSize: '16px', fontFamily: 'var(--font-mono)' }}>
                {metrics.totalSessions}
              </strong>
            </div>
          </div>
        </section>
      </div>

      {/* Middle Row: Real Study Activity Heatmap + Real Status Donut */}
      <div className="c-grid c-grid--overview-bottom">
        <section className="c-card" aria-label="Your study activity heatmap">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Study Activity Heatmap</h2>
              <p className="c-card__sub">Tracks your real active minutes by day and hour</p>
            </div>
            <span className="c-status c-status--cyan">{series.totalMinutes} min tracked</span>
          </div>
          {hasStudyTime ? (
            <ActivityHeatmap rows={heatmapRows} cols={HEATMAP_SLOTS} />
          ) : (
            <EmptyGraphState
              icon="grid_view"
              title="No study sessions recorded yet"
              subtitle="Your weekly heatmap lights up automatically as you spend active minutes studying in LUMETRIX."
            />
          )}
        </section>

        <section className="c-card" aria-label="Your study status breakdown">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Activity Breakdown</h2>
              <p className="c-card__sub">Your summaries, quizzes &amp; planner tasks</p>
            </div>
            <button type="button" className="console-pill is-active" onClick={onOpenPlanner}>
              Planner
            </button>
          </div>
          {hasAnyStatus ? (
            <StatusDonutChart segments={statusSegments} totalLabel="Total" />
          ) : (
            <EmptyGraphState
              icon="donut_large"
              title="No activities recorded yet"
              subtitle="Upload a study note, take an AI quiz, or add a study task to populate your live breakdown."
              actionLabel="Open Study Planner"
              onAction={onOpenPlanner}
            />
          )}
        </section>
      </div>

      {/* Bottom Row: User's Real Recent Notes & Real Tasks */}
      <div className="c-grid c-grid--2">
        <section className="c-card" aria-label="Your recent summarized notes">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your Recent Notes</h2>
              <p className="c-card__sub">{safeAnalytics.documents.length} uploaded document(s)</p>
            </div>
            <button type="button" className="console-pill is-active" onClick={onOpenLibrary}>
              View Library
            </button>
          </div>

          {safeAnalytics.documents.length > 0 ? (
            <div className="c-note-list">
              {safeAnalytics.documents.slice(0, 4).map((doc) => (
                <div key={doc.id} className="c-note-item is-active" style={{ cursor: 'default' }}>
                  <span className="c-note-item__title">{doc.filename}</span>
                  <div className="c-note-item__meta">
                    <span>{doc.fileType} · {doc.totalSentences} sentences</span>
                    <span style={{ color: '#f0abfc', fontWeight: 600 }}>{doc.compressionPct}% distilled</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyGraphState
              icon="upload_file"
              title="Your library is empty"
              subtitle="Upload your PDF or TXT study notes to generate summaries and start tracking analytics."
              actionLabel="Upload Notes"
              onAction={onAddPdf}
            />
          )}
        </section>

        <section className="c-card" aria-label="Your study tasks">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Your Study Tasks</h2>
              <p className="c-card__sub">
                {metrics.completedTasks} of {metrics.totalTasks} completed
              </p>
            </div>
            <button type="button" className="console-pill is-active" onClick={onOpenPlanner}>
              Manage Tasks
            </button>
          </div>

          {safeAnalytics.tasks.length > 0 ? (
            <div className="c-note-list">
              {safeAnalytics.tasks.slice(0, 4).map((t) => (
                <div key={t.id} className={`c-note-item${t.done ? ' is-active' : ''}`} style={{ cursor: 'default' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px' }}>
                    <span className="c-note-item__title" style={{ textDecoration: t.done ? 'line-through' : 'none' }}>
                      {t.done ? '✓ ' : '○ '}
                      {t.title}
                    </span>
                    <span className="c-tag">{t.subject}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyGraphState
              icon="calendar_today"
              title="No tasks scheduled yet"
              subtitle="Add your own study tasks in Study Planner to track completion progress."
              actionLabel="Add Study Tasks"
              onAction={onOpenPlanner}
            />
          )}
        </section>
      </div>
    </div>
  )
}
