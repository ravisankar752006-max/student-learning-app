import { useState } from 'react'
import Icon from './Icon.jsx'
import ContinueLearning from './ContinueLearning.jsx'
import UpcomingTasks from './UpcomingTasks.jsx'
import {
  ActivityHeatmap,
  AreaLineChart,
  RadialGauge,
  StatusDonutChart,
} from './ConsoleCharts.jsx'

const STUDY_SERIES = {
  '7d': {
    hours: '14.2 hrs',
    hoursDelta: '+9%',
    score: '84%',
    scoreDelta: '+5%',
    data: [
      { label: 'Mon', value: 1.8 },
      { label: 'Tue', value: 2.4 },
      { label: 'Wed', value: 2.1 },
      { label: 'Thu', value: 1.6 },
      { label: 'Fri', value: 2.8 },
      { label: 'Sat', value: 2.0 },
      { label: 'Sun', value: 1.5 },
    ],
  },
  '14d': {
    hours: '28.6 hrs',
    hoursDelta: '+14%',
    score: '86%',
    scoreDelta: '+8%',
    data: [
      { label: 'D1', value: 1.4 },
      { label: 'D2', value: 1.9 },
      { label: 'D3', value: 1.6 },
      { label: 'D4', value: 2.3 },
      { label: 'D5', value: 2.1 },
      { label: 'D6', value: 2.7 },
      { label: 'D7', value: 2.2 },
      { label: 'D8', value: 1.9 },
      { label: 'D9', value: 2.5 },
      { label: 'D10', value: 2.9 },
      { label: 'D11', value: 2.4 },
      { label: 'D12', value: 3.1 },
      { label: 'D13', value: 2.6 },
      { label: 'D14', value: 3.0 },
    ],
  },
  '30d': {
    hours: '62.4 hrs',
    hoursDelta: '+18%',
    score: '89%',
    scoreDelta: '+11%',
    data: [
      { label: 'W1', value: 11.2 },
      { label: 'W2', value: 14.5 },
      { label: 'W3', value: 17.8 },
      { label: 'W4', value: 18.9 },
    ],
  },
}

const HEATMAP_COLS = ['8a', '9a', '10a', '11a', '12p', '2p', '4p', '6p', '7p', '8p', '9p', '10p']
const HEATMAP_ROWS = [
  { day: 'Mon', cells: [0, 1, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1] },
  { day: 'Tue', cells: [1, 1, 2, 2, 1, 0, 2, 4, 4, 3, 2, 0] },
  { day: 'Wed', cells: [0, 2, 3, 1, 0, 1, 3, 3, 4, 4, 2, 1] },
  { day: 'Thu', cells: [0, 1, 1, 2, 1, 1, 2, 2, 3, 3, 1, 0] },
  { day: 'Fri', cells: [1, 2, 3, 2, 1, 2, 3, 4, 4, 3, 2, 1] },
  { day: 'Sat', cells: [0, 0, 2, 3, 2, 2, 3, 2, 2, 1, 0, 0] },
  { day: 'Sun', cells: [0, 0, 1, 2, 2, 1, 2, 3, 2, 1, 0, 0] },
]

export default function HomeOverview({
  user,
  uploadedMaterials = [],
  onOpenSummarizer,
  onAddPdf,
  onOpenStudio,
  onOpenLibrary,
}) {
  const [range, setRange] = useState('14d')
  const series = STUDY_SERIES[range]
  const totalMaterials = 3 + uploadedMaterials.length
  const masteryPct = Math.min(96, 82 + uploadedMaterials.length * 2)

  const statusSegments = [
    { label: 'Completed', value: 64 + uploadedMaterials.length, color: '#d946ef' },
    { label: 'In Progress', value: 38, color: '#8b5cf6' },
    { label: 'Review Due', value: 24, color: '#f472b6' },
    { label: 'Queued', value: 16, color: '#ffffff' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Console Page Header (matches Video Frame 00:00 / 00:02) */}
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Learning Overview</h1>
            <span className="c-status c-status--emerald">Live Studio</span>
          </div>
          <p className="console-head__sub">
            Welcome back, {user?.full_name || 'Student'} — track your study velocity, AI mastery rate, and revision focus.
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

      {/* Top Row: Area Trend Chart + Glowing Radial Mastery Gauge */}
      <div className="c-grid c-grid--overview-top">
        <section className="c-card" aria-label="Study velocity and quiz score">
          <div className="c-card__head">
            <div className="c-kpi-row">
              <div className="c-kpi">
                <span className="c-kpi__label">Study Hours</span>
                <div className="c-kpi__value-row">
                  <span className="c-kpi__value">{series.hours}</span>
                  <span className="c-delta c-delta--up">{series.hoursDelta}</span>
                </div>
              </div>
              <div className="c-kpi">
                <span className="c-kpi__label">Avg Quiz Score</span>
                <div className="c-kpi__value-row">
                  <span className="c-kpi__value">{series.score}</span>
                  <span className="c-delta c-delta--up">{series.scoreDelta}</span>
                </div>
              </div>
              <div className="c-kpi">
                <span className="c-kpi__label">Library Notes</span>
                <div className="c-kpi__value-row">
                  <span className="c-kpi__value">{totalMaterials}</span>
                  <span className="c-delta c-delta--info">Active</span>
                </div>
              </div>
            </div>
            <button type="button" className="btn btn--secondary t-label-md" onClick={onOpenSummarizer}>
              <Icon name="summarize" size={15} />
              <span>Summarize</span>
            </button>
          </div>

          <AreaLineChart data={series.data} unit=" hrs" color="#d946ef" />
        </section>

        <section className="c-card" aria-label="AI Mastery Rate">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">AI Mastery Rate</h2>
              <p className="c-card__sub">Concept recall &amp; quiz accuracy</p>
            </div>
            <span className="c-delta c-delta--up">+6%</span>
          </div>

          <div className="c-gauge">
            <RadialGauge value={masteryPct} label="AI Mastery Rate" sublabel="Goal completion" />
            <div className="c-gauge__footer">
              <span style={{ color: 'var(--on-surface-variant)' }}>Sessions completed</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <strong style={{ fontSize: '16px', fontFamily: 'var(--font-mono)' }}>
                  {142 + uploadedMaterials.length}
                </strong>
                <span className="c-delta c-delta--up">+14%</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Middle Row: Study Activity Heatmap + Module Status Donut */}
      <div className="c-grid c-grid--overview-bottom">
        <section className="c-card" aria-label="Study activity heatmap">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Study Activity Heatmap</h2>
              <p className="c-card__sub">Peak focused revision hours across the week</p>
            </div>
            <span className="c-status c-status--cyan">Peak: 7p – 9p</span>
          </div>
          <ActivityHeatmap rows={HEATMAP_ROWS} cols={HEATMAP_COLS} />
        </section>

        <section className="c-card" aria-label="Module and task status">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Study Status Breakdown</h2>
              <p className="c-card__sub">Tasks, flashcards &amp; chapter notes</p>
            </div>
            <button type="button" className="console-pill is-active" onClick={onOpenLibrary}>
              Library
            </button>
          </div>
          <StatusDonutChart segments={statusSegments} totalLabel="Items" />
        </section>
      </div>

      {/* Bottom Row: Existing Continue Learning + Upcoming Tasks */}
      <div id="library" className="lower">
        <ContinueLearning uploadedMaterials={uploadedMaterials} onAddPdf={onAddPdf} />
        <div className="lower__side" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gutter-md)', height: '100%' }}>
          <UpcomingTasks />
          <section className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="t-title-md c-surface">Weekly Study Pulse</h3>
              <span className="t-mono" style={{ fontSize: '12px', color: '#e879f9' }}>5 DAY STREAK</span>
            </div>
            <p className="t-body-sm c-variant">
              You&rsquo;ve completed 4 of 5 planned revision blocks this week.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                <span className="c-variant">Weekly target</span>
                <span className="t-mono c-surface">80%</span>
              </div>
              <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                <div style={{ width: '80%', height: '100%', borderRadius: '999px', background: 'linear-gradient(90deg, #a855f7, #e879f9)' }} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', paddingTop: '4px' }}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                <div
                  key={i}
                  style={{
                    textAlign: 'center',
                    padding: '6px 0',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    background: i < 5 ? 'rgba(168, 85, 247, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                    border: i < 5 ? '1px solid rgba(232, 121, 249, 0.45)' : '1px solid rgba(255, 255, 255, 0.08)',
                    color: i < 5 ? '#f5d0fe' : 'var(--on-surface-variant)',
                  }}
                >
                  {day}
                </div>
              ))}
            </div>
          </section>

          <section className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px', flex: 1 }}>
            <span className="t-mono" style={{ fontSize: '11px', color: '#e879f9' }}>STUDY TIP</span>
            <p className="t-body-sm c-surface" style={{ lineHeight: 1.5 }}>
              Active recall beats passive re-reading—try a quick 5-question quiz after finishing each chapter.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
