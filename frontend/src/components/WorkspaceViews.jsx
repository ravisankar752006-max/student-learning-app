import { useState } from 'react'
import Icon from './Icon.jsx'
import NotesSummarizer from './NotesSummarizer.jsx'
import ContinueLearning from './ContinueLearning.jsx'
import UpcomingTasks from './UpcomingTasks.jsx'
import InteractiveLearningStudio from './InteractiveLearningStudio.jsx'
import {
  AreaLineChart,
  MiniSparkline,
  MultiBarChart,
  RadialGauge,
  SegmentedMeter,
} from './ConsoleCharts.jsx'

/* ==========================================================================
   1. NOTES SUMMARIZER (Video Frame 00:10 — 3-Pane AI Inbox / Workspace)
   ========================================================================== */
const SAMPLE_NOTES_RAIL = [
  { id: 's-dbms', title: 'sample_dbms_notes.txt', type: 'TXT', status: 'Ready', sentences: 48, date: 'Sample' },
  { id: 's-os', title: 'sample_operating_systems_notes.pdf', type: 'PDF', status: 'Ready', sentences: 64, date: 'Sample' },
  { id: 's-net', title: 'Computer Networks Unit 4', type: 'Guide', status: 'Indexed', sentences: 52, date: 'Yesterday' },
]

export function NotesSummarizerView({
  fileInputRef,
  onSummaryReady,
  uploadedMaterials = [],
  onOpenStudio,
}) {
  const [latestSummary, setLatestSummary] = useState(null)
  const [selectedNoteId, setSelectedNoteId] = useState(uploadedMaterials[0]?.id || 's-dbms')

  const handleSummary = (data) => {
    setLatestSummary(data)
    if (onSummaryReady) onSummaryReady(data)
  }

  const compressionPct = latestSummary
    ? Math.max(
        40,
        Math.min(
          98,
          Math.round(
            (1 - latestSummary.short_sentence_count / Math.max(latestSummary.total_sentences, 1)) * 100,
          ),
        ),
      )
    : 85

  const railItems = [
    ...uploadedMaterials.map((m) => ({
      id: m.id,
      title: m.title,
      type: m.kind.includes('PDF') ? 'PDF' : 'TXT',
      status: 'Summarized',
      sentences: m.summaryData?.total_sentences || 0,
      date: m.date || 'Just now',
      summaryData: m.summaryData,
    })),
    ...SAMPLE_NOTES_RAIL,
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Notes Summarizer</h1>
            <span className="c-status c-status--emerald">AI Extraction Ready</span>
          </div>
          <p className="console-head__sub">
            Upload PDF or TXT study notes to extract high-signal short &amp; detailed revision sheets.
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
        {/* Left Pane: Notes Queue */}
        <aside className="c-card" aria-label="Study documents list">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Study Inbox</h2>
              <p className="c-card__sub">{railItems.length} documents available</p>
            </div>
          </div>

          <div className="c-note-list">
            {railItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`c-note-item${selectedNoteId === item.id ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedNoteId(item.id)
                  if (item.summaryData) setLatestSummary(item.summaryData)
                }}
              >
                <span className="c-note-item__title">{item.title}</span>
                <div className="c-note-item__meta">
                  <span>{item.type} · {item.date}</span>
                  <span style={{ color: item.status === 'Summarized' ? '#34d399' : '#38bdf8', fontWeight: 600 }}>
                    {item.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Center Pane: Live Summarizer */}
        <div>
          <NotesSummarizer fileInputRef={fileInputRef} onSummaryReady={handleSummary} />
        </div>

        {/* Right Pane: AI Compression & Quality Inspector (matches Video Frame 00:10 right panel) */}
        <aside className="c-card" aria-label="AI extraction inspector">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">AI Inspector</h2>
              <p className="c-card__sub">Compression &amp; key density</p>
            </div>
            <span className="c-status c-status--emerald">Active</span>
          </div>

          <div className="c-gauge">
            <RadialGauge
              value={compressionPct}
              label="Compression ratio"
              sublabel="Signal density"
              size={146}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px', borderTop: '1px solid var(--outline-variant)' }}>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Total sentences</span>
              <strong className="t-mono">{latestSummary?.total_sentences ?? '—'}</strong>
            </div>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Unique sentences</span>
              <strong className="t-mono">{latestSummary?.unique_sentences ?? '—'}</strong>
            </div>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Short summary</span>
              <strong className="t-mono" style={{ color: '#34d399' }}>
                {latestSummary ? `${latestSummary.short_sentence_count} pts` : '—'}
              </strong>
            </div>
            <div className="c-donut-item">
              <span style={{ color: 'var(--on-surface-variant)' }}>Detailed summary</span>
              <strong className="t-mono" style={{ color: '#38bdf8' }}>
                {latestSummary ? `${latestSummary.detailed_sentence_count} pts` : '—'}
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
   2. MY LIBRARY (Video Frame 00:04 — Agent Performance & Attribution Table)
   ========================================================================== */
const SUBJECT_BARS = [
  { label: 'DBMS', fullLabel: 'Database Management Systems', value: 42, tone: 'emerald' },
  { label: 'OS', fullLabel: 'Operating Systems', value: 36, tone: 'cyan' },
  { label: 'Net', fullLabel: 'Computer Networks', value: 28, tone: 'emerald' },
  { label: 'Algo', fullLabel: 'Data Structures & Algorithms', value: 22, tone: 'cyan' },
  { label: 'AI', fullLabel: 'Machine Learning Basics', value: 18, tone: 'amber' },
]

const RETENTION_TREND = [
  { label: 'W1', value: 74 },
  { label: 'W2', value: 78 },
  { label: 'W3', value: 81 },
  { label: 'W4', value: 80 },
  { label: 'W5', value: 85 },
  { label: 'W6', value: 88 },
  { label: 'W7', value: 91 },
]

const SUBJECT_TABLE = [
  {
    id: 'dbms',
    name: 'Database Management Systems',
    type: 'PDF + Notes',
    notes: 14,
    mastery: '72%',
    score: '88%',
    studyTime: '9.4h',
    spark: [62, 66, 68, 70, 74, 72, 79],
    color: '#34d399',
  },
  {
    id: 'os',
    name: 'Operating Systems',
    type: 'Concept Sheet',
    notes: 11,
    mastery: '86%',
    score: '91%',
    studyTime: '8.1h',
    spark: [70, 74, 79, 82, 84, 85, 89],
    color: '#2dd4bf',
  },
  {
    id: 'networks',
    name: 'Computer Networks',
    type: 'Study Guide',
    notes: 9,
    mastery: '54%',
    score: '79%',
    studyTime: '5.6h',
    spark: [45, 48, 52, 50, 56, 54, 60],
    color: '#38bdf8',
  },
  {
    id: 'algo',
    name: 'Algorithms & Complexity',
    type: 'Practice Set',
    notes: 7,
    mastery: '68%',
    score: '84%',
    studyTime: '4.2h',
    spark: [58, 60, 63, 66, 65, 68, 72],
    color: '#fbbf24',
  },
]

export function LibraryView({ uploadedMaterials = [], onAddPdf }) {
  const rows = [
    ...uploadedMaterials.map((m) => ({
      id: m.id,
      name: m.title,
      type: m.kind,
      notes: m.summaryData?.total_sentences || 1,
      mastery: '100%',
      score: 'New',
      studyTime: '0.5h',
      spark: [40, 55, 70, 82, 90, 96, 100],
      color: '#34d399',
    })),
    ...SUBJECT_TABLE,
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">My Library &amp; Subject Mastery</h1>
            <span className="c-status c-status--cyan">{rows.length} Active Sources</span>
          </div>
          <p className="console-head__sub">
            Compare subject study volume, retention rate trends, and mastery attribution across your materials.
          </p>
        </div>
        <div className="console-head__actions">
          <button type="button" className="btn btn--primary t-label-md" onClick={onAddPdf}>
            <Icon name="picture_as_pdf" size={16} />
            <span>Add PDF / TXT</span>
          </button>
        </div>
      </header>

      {/* Top Row: 2 Side-by-side Performance Graphs (matches Video Frame 00:04) */}
      <div className="c-grid c-grid--2">
        <section className="c-card" aria-label="Study sessions by subject">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Notes &amp; Sessions by Subject</h2>
              <p className="c-card__sub">Total revision sessions completed per subject</p>
            </div>
            <span className="c-delta c-delta--up">146 total</span>
          </div>
          <MultiBarChart data={SUBJECT_BARS} unit=" sessions" />
        </section>

        <section className="c-card" aria-label="Retention rate trend">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Retention &amp; Recall Rate Trend</h2>
              <p className="c-card__sub">Weekly quiz recall accuracy across library notes</p>
            </div>
            <span className="c-delta c-delta--up">Avg 88% · +4.2%</span>
          </div>
          <AreaLineChart data={RETENTION_TREND} unit="%" color="#38bdf8" />
        </section>
      </div>

      {/* Middle: Subject Attribution Breakdown Table with Inline Sparklines */}
      <section className="c-card" aria-label="Subject attribution breakdown">
        <div className="c-card__head">
          <div>
            <h2 className="c-card__title">Subject &amp; Material Breakdown</h2>
            <p className="c-card__sub">Progress, quiz accuracy, and 7-day mastery trajectory</p>
          </div>
        </div>

        <div className="c-table-wrap">
          <table className="c-table">
            <thead>
              <tr>
                <th>Subject / Document</th>
                <th>Format</th>
                <th>Notes / Pts</th>
                <th>Mastery</th>
                <th>Avg Score</th>
                <th>Study Time</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="c-table__entity">
                      <span className="c-table__icon">
                        <Icon name="menu_book" size={16} />
                      </span>
                      <span>{row.name}</span>
                    </div>
                  </td>
                  <td><span className="c-tag">{row.type}</span></td>
                  <td className="t-mono">{row.notes}</td>
                  <td><span className="c-delta c-delta--up">{row.mastery}</span></td>
                  <td className="t-mono">{row.score}</td>
                  <td className="t-mono" style={{ color: 'var(--on-surface-variant)' }}>{row.studyTime}</td>
                  <td><MiniSparkline points={row.spark} color={row.color} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom: Interactive Material Cards & Summary Reader */}
      <ContinueLearning uploadedMaterials={uploadedMaterials} onAddPdf={onAddPdf} />
    </div>
  )
}

/* ==========================================================================
   3. AI QUIZ & STUDIO (Video Frame 00:06 — Usage & Cost Meters + Daily Bars)
   ========================================================================== */
const DAILY_QUIZ_VOLUME = [
  { label: '1', fullLabel: 'Day 1', value: 18, tone: 'emerald' },
  { label: '2', fullLabel: 'Day 2', value: 24, tone: 'emerald' },
  { label: '3', fullLabel: 'Day 3', value: 21, tone: 'cyan' },
  { label: '4', fullLabel: 'Day 4', value: 32, tone: 'emerald' },
  { label: '5', fullLabel: 'Day 5', value: 28, tone: 'cyan' },
  { label: '6', fullLabel: 'Day 6', value: 35, tone: 'emerald' },
  { label: '7', fullLabel: 'Day 7', value: 30, tone: 'emerald' },
  { label: '8', fullLabel: 'Day 8', value: 26, tone: 'cyan' },
  { label: '9', fullLabel: 'Day 9', value: 38, tone: 'emerald' },
  { label: '10', fullLabel: 'Day 10', value: 42, tone: 'emerald' },
  { label: '11', fullLabel: 'Day 11', value: 36, tone: 'cyan' },
  { label: '12', fullLabel: 'Day 12', value: 46, tone: 'emerald' },
  { label: '13', fullLabel: 'Day 13', value: 41, tone: 'emerald' },
  { label: '14', fullLabel: 'Day 14', value: 49, tone: 'emerald' },
]

export function InteractiveStudioView({ session, onSessionChange, inputRef }) {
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
            Monitor practice volume, accuracy meters, and run grounded AI Q&amp;A and MCQ quizzes on your notes.
          </p>
        </div>
      </header>

      {/* Top Row: Segmented Mastery Meters + 14-Day Practice Volume Bar Chart (Video Frame 00:06) */}
      <div className="c-grid c-grid--usage">
        <section className="c-card" aria-label="Practice and mastery meters">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Practice &amp; Mastery Meters</h2>
              <p className="c-card__sub">Weekly study targets across quizzes &amp; AI Q&amp;A</p>
            </div>
            <span className="c-delta c-delta--up">On track</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <SegmentedMeter label="Questions Answered" valueText="184 / 220" percent={84} tone="emerald" />
            <SegmentedMeter label="Quiz Accuracy Rate" valueText="88% avg" percent={88} tone="emerald" />
            <SegmentedMeter label="AI Tutor Q&A Turns" valueText="46 / 60" percent={76} tone="cyan" />
            <SegmentedMeter label="Weak Concepts Reviewed" valueText="14 / 20" percent={70} tone="amber" />
          </div>
        </section>

        <section className="c-card" aria-label="Daily quiz volume">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Daily Quiz &amp; Practice Volume</h2>
              <p className="c-card__sub">Questions answered per day with rolling trendline</p>
            </div>
            <span className="c-delta c-delta--up">+22% vs last wk</span>
          </div>
          <MultiBarChart data={DAILY_QUIZ_VOLUME} unit=" Qs" showTrend />
        </section>
      </div>

      {/* Main Live Interactive Studio (Real Backend /api/studio/*) */}
      <InteractiveLearningStudio
        session={session}
        onSessionChange={onSessionChange}
        inputRef={inputRef}
      />
    </div>
  )
}

/* ==========================================================================
   4. CONCEPT EXPLORER (Video Frame 00:08 — Capacity Banner + 3 Cluster Cards)
   ========================================================================== */
const CONCEPT_CLUSTERS = [
  {
    id: 'dbms-norm',
    subject: 'Database Systems',
    title: 'Normalization & Transactions',
    status: 'Mastered',
    statusTone: 'emerald',
    mastery: 88,
    nodesCount: 42,
    tags: ['1NF–3NF', 'BCNF', 'ACID', 'B+ Trees'],
    definitions: [
      { term: 'BCNF', def: 'Every non-trivial functional dependency X → Y has X as a superkey.' },
      { term: 'ACID', def: 'Atomicity, Consistency, Isolation, and Durability guarantee reliable transactions.' },
      { term: 'B+ Tree', def: 'Balanced tree index storing all row pointers in linked leaf nodes for fast range scans.' },
    ],
  },
  {
    id: 'os-conc',
    subject: 'Operating Systems',
    title: 'Processes, Deadlocks & Paging',
    status: 'In Progress',
    statusTone: 'cyan',
    mastery: 74,
    nodesCount: 38,
    tags: ['Deadlock', "Banker's Algo", 'Virtual Memory', 'LRU'],
    definitions: [
      { term: 'Deadlock', def: 'Occurs under Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.' },
      { term: 'Demand Paging', def: 'Loads pages into physical RAM only when a page fault occurs.' },
      { term: 'Thrashing', def: 'Excessive paging activity when working sets exceed available physical frames.' },
    ],
  },
  {
    id: 'net-tcp',
    subject: 'Computer Networks',
    title: 'TCP Congestion & Subnetting',
    status: 'Review Due',
    statusTone: 'amber',
    mastery: 58,
    nodesCount: 31,
    tags: ['TCP AIMD', 'CIDR', 'DNS', 'TLS 1.3'],
    definitions: [
      { term: 'AIMD', def: 'Additive Increase Multiplicative Decrease balances throughput and fairness in TCP.' },
      { term: 'CIDR', def: 'Classless Inter-Domain Routing uses variable-length subnet masks (e.g., /24).' },
      { term: '3-Way Handshake', def: 'SYN → SYN-ACK → ACK establishes synchronized TCP sequence numbers.' },
    ],
  },
]

const CONCEPT_STRENGTH_BARS = [
  { label: 'SQL', fullLabel: 'SQL & Indexing', value: 92, tone: 'emerald' },
  { label: 'Norm', fullLabel: 'Normalization', value: 86, tone: 'emerald' },
  { label: 'Proc', fullLabel: 'CPU Scheduling', value: 81, tone: 'cyan' },
  { label: 'Mem', fullLabel: 'Virtual Memory', value: 74, tone: 'cyan' },
  { label: 'TCP', fullLabel: 'TCP Congestion', value: 64, tone: 'amber' },
  { label: 'DNS', fullLabel: 'Routing & DNS', value: 58, tone: 'amber' },
]

export function ConceptExplorerView({ onOpenSummarizer, onOpenStudio }) {
  const [selectedClusterId, setSelectedClusterId] = useState(CONCEPT_CLUSTERS[0].id)
  const activeCluster = CONCEPT_CLUSTERS.find((c) => c.id === selectedClusterId) || CONCEPT_CLUSTERS[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Concept Explorer &amp; Knowledge Graph</h1>
            <span className="c-status c-status--emerald">3 Connected Clusters</span>
          </div>
          <p className="console-head__sub">
            Inspect concept mastery clusters, key definitions, and prerequisite coverage across your subjects.
          </p>
        </div>
        <div className="console-head__actions">
          <button type="button" className="btn btn--secondary t-label-md" onClick={onOpenSummarizer}>
            <Icon name="summarize" size={16} />
            <span>Extract More Concepts</span>
          </button>
          <button type="button" className="btn btn--primary t-label-md" onClick={onOpenStudio}>
            <Icon name="auto_awesome" size={16} />
            <span>Practice Quiz</span>
          </button>
        </div>
      </header>

      {/* Top Capacity Banner (matches Video Frame 00:08 top summary bar) */}
      <section className="c-card" aria-label="Knowledge graph coverage">
        <div className="c-card__head">
          <div className="c-kpi-row">
            <div className="c-kpi">
              <span className="c-kpi__label">Mapped Concepts</span>
              <div className="c-kpi__value-row">
                <span className="c-kpi__value">111</span>
                <span className="c-delta c-delta--up">78% mastered</span>
              </div>
            </div>
            <div className="c-kpi">
              <span className="c-kpi__label">Cross-Topic Links</span>
              <div className="c-kpi__value-row">
                <span className="c-kpi__value">34</span>
                <span className="c-delta c-delta--info">Verified</span>
              </div>
            </div>
          </div>
          <span className="c-status c-status--emerald">Graph Healthy</span>
        </div>
        <SegmentedMeter label="Overall Syllabus Concept Coverage" valueText="87 / 111 concepts" percent={78} tone="emerald" />
      </section>

      {/* Middle Row: 3 Connected Concept Cluster Cards (matches Video Frame 00:08) */}
      <div className="c-grid c-grid--3">
        {CONCEPT_CLUSTERS.map((cluster) => (
          <article
            key={cluster.id}
            className={`c-node-card${selectedClusterId === cluster.id ? ' is-selected' : ''}`}
          >
            <div className="c-node-card__top">
              <span style={{ fontSize: '12px', color: 'var(--on-surface-variant)', fontWeight: 600 }}>
                {cluster.subject}
              </span>
              <span className={`c-status c-status--${cluster.statusTone}`}>{cluster.status}</span>
            </div>

            <h2 className="c-node-card__title">{cluster.title}</h2>

            <div className="c-node-card__meta">
              <span>{cluster.nodesCount} concept nodes</span>
              <strong className="t-mono" style={{ color: 'var(--on-surface)' }}>{cluster.mastery}%</strong>
            </div>

            <div className="c-diag-bar__track">
              <div className="c-diag-bar__fill" style={{ width: `${cluster.mastery}%` }} />
            </div>

            <div className="c-node-card__tags">
              {cluster.tags.map((tag) => (
                <span key={tag} className="c-tag">{tag}</span>
              ))}
            </div>

            <div className="c-node-card__actions">
              <button
                type="button"
                className="btn btn--secondary t-label-md"
                style={{ flex: 1 }}
                onClick={() => setSelectedClusterId(cluster.id)}
              >
                Inspect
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

      {/* Selected Cluster Definition Drawer */}
      <section className="c-card" aria-label="Selected concept definitions">
        <div className="c-card__head">
          <div>
            <h2 className="c-card__title">{activeCluster.title} — Key Definitions</h2>
            <p className="c-card__sub">{activeCluster.subject} · Core exam definitions &amp; relationships</p>
          </div>
          <span className={`c-status c-status--${activeCluster.statusTone}`}>{activeCluster.mastery}% mastery</span>
        </div>
        <div className="c-grid c-grid--3">
          {activeCluster.definitions.map((item) => (
            <div
              key={item.term}
              style={{
                padding: '14px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--outline-variant)',
              }}
            >
              <div style={{ fontWeight: 700, color: '#34d399', fontSize: '13.5px', marginBottom: '6px' }}>
                {item.term}
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
                {item.def}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Row: Concept Strength Chart + Diagnostics (matches Video Frame 00:08 bottom) */}
      <div className="c-grid c-grid--overview-bottom">
        <section className="c-card" aria-label="Concept strength by topic">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Concept Strength by Topic</h2>
              <p className="c-card__sub">Recall accuracy percentage across core exam units</p>
            </div>
          </div>
          <MultiBarChart data={CONCEPT_STRENGTH_BARS} unit="%" showTrend />
        </section>

        <section className="c-card" aria-label="Knowledge graph diagnostics">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Knowledge Diagnostics</h2>
              <p className="c-card__sub">Readiness &amp; retention health checks</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '4px' }}>
            {[
              { label: 'Prerequisite Coverage', val: 92 },
              { label: 'Definition Recall Speed', val: 84 },
              { label: 'Cross-Topic Synthesis', val: 76 },
              { label: 'Exam Edge-Case Readiness', val: 68 },
            ].map((diag) => (
              <div key={diag.label} className="c-diag-bar">
                <div className="c-meter__top">
                  <span className="c-meter__label">{diag.label}</span>
                  <span className="c-meter__val">{diag.val}%</span>
                </div>
                <div className="c-diag-bar__track">
                  <div className="c-diag-bar__fill" style={{ width: `${diag.val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

/* ==========================================================================
   5. STUDY PLANNER (Video Frames 00:02 + 00:06 + 00:08)
   ========================================================================== */
const WEEKLY_HOURS_DATA = [
  { label: 'Mon', fullLabel: 'Monday', value: 1.8, tone: 'emerald' },
  { label: 'Tue', fullLabel: 'Tuesday (Today)', value: 2.4, tone: 'cyan' },
  { label: 'Wed', fullLabel: 'Wednesday', value: 2.0, tone: 'emerald' },
  { label: 'Thu', fullLabel: 'Thursday', value: 1.5, tone: 'emerald' },
  { label: 'Fri', fullLabel: 'Friday', value: 2.8, tone: 'emerald' },
  { label: 'Sat', fullLabel: 'Saturday', value: 2.1, tone: 'cyan' },
  { label: 'Sun', fullLabel: 'Sunday', value: 1.4, tone: 'amber' },
]

export function StudyPlannerView() {
  const [customTasks, setCustomTasks] = useState([
    { id: 'ct-1', title: 'Review BCNF decomposition examples', slot: 'Today · 18:00', done: false },
    { id: 'ct-2', title: 'Practice 10 OS scheduling MCQs', slot: 'Tomorrow · 10:00', done: false },
  ])
  const [newTaskTitle, setNewTaskTitle] = useState('')

  const handleAddTask = (e) => {
    e.preventDefault()
    const trimmed = newTaskTitle.trim()
    if (!trimmed) return
    setCustomTasks((prev) => [
      { id: `ct-${Date.now()}`, title: trimmed, slot: 'Scheduled', done: false },
      ...prev,
    ])
    setNewTaskTitle('')
  }

  const toggleCustomTask = (id) => {
    setCustomTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header className="console-head">
        <div className="console-head__copy">
          <div className="console-head__title-row">
            <h1 className="console-head__title">Study Planner &amp; Schedule</h1>
            <span className="c-status c-status--emerald">14.0 hrs planned</span>
          </div>
          <p className="console-head__sub">
            Balance weekly study load, track goal completion, and organize upcoming revision sessions.
          </p>
        </div>
      </header>

      {/* Top Row: Weekly Study Load + Weekly Goal Gauge */}
      <div className="c-grid c-grid--overview-top">
        <section className="c-card" aria-label="Weekly study load">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Weekly Study Load</h2>
              <p className="c-card__sub">Planned vs completed study hours per day</p>
            </div>
            <span className="c-delta c-delta--up">14.0 hrs / wk</span>
          </div>
          <MultiBarChart data={WEEKLY_HOURS_DATA} unit=" hrs" showTrend />
        </section>

        <section className="c-card" aria-label="Weekly goal completion">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Weekly Target</h2>
              <p className="c-card__sub">Progress toward 18 hr goal</p>
            </div>
          </div>
          <div className="c-gauge">
            <RadialGauge value={78} label="Weekly Target" sublabel="14 / 18 hrs" />
          </div>
        </section>
      </div>

      {/* Middle: Subject Time Allocation Meters */}
      <section className="c-card" aria-label="Subject allocation">
        <div className="c-card__head">
          <div>
            <h2 className="c-card__title">Subject Time Allocation</h2>
            <p className="c-card__sub">Hours distributed across active exam subjects</p>
          </div>
        </div>
        <div className="c-grid c-grid--3">
          <SegmentedMeter label="Database Systems" valueText="5.2 / 6h" percent={86} tone="emerald" />
          <SegmentedMeter label="Operating Systems" valueText="4.6 / 6h" percent={76} tone="cyan" />
          <SegmentedMeter label="Computer Networks" valueText="4.2 / 6h" percent={70} tone="amber" />
        </div>
      </section>

      {/* Bottom: Interactive Tasks + Custom Study Queue */}
      <div className="c-grid c-grid--2">
        <UpcomingTasks />

        <section className="c-card" aria-label="Quick study task planner">
          <div className="c-card__head">
            <div>
              <h2 className="c-card__title">Personal Study Queue</h2>
              <p className="c-card__sub">Add custom revision tasks for this week</p>
            </div>
          </div>

          <form className="c-add-task" onSubmit={handleAddTask}>
            <input
              type="text"
              className="c-input"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a study task (e.g. Revise B+ tree splits)..."
              aria-label="New study task"
            />
            <button type="submit" className="btn btn--primary t-label-md">
              Add
            </button>
          </form>

          <div className="c-note-list">
            {customTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`c-note-item${t.done ? ' is-active' : ''}`}
                onClick={() => toggleCustomTask(t.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <span
                    className="c-note-item__title"
                    style={{ textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.6 : 1 }}
                  >
                    {t.done ? '✓ ' : '○ '}
                    {t.title}
                  </span>
                  <span className="t-mono" style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>
                    {t.slot}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
