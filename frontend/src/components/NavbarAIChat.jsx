import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import {
  askStudioQuestion,
  createStudioSession,
  validateStudioFile,
} from '../api/studioApi.js'

const QUICK_PROMPTS = [
  'Explain ACID properties',
  'What is Deadlock?',
  'TCP vs UDP',
  'Explain Normalization',
]

const CONCEPT_KB = [
  {
    keywords: ['acid', 'atomicity', 'consistency', 'isolation', 'durability', 'transaction'],
    title: 'ACID Properties (DBMS)',
    answer:
      'ACID ensures reliable database transactions:\n• Atomicity: All operations in a transaction succeed together or none are applied.\n• Consistency: A transaction moves the database from one valid state to another.\n• Isolation: Concurrent transactions do not interfere with each other unsafely.\n• Durability: Once committed, changes remain permanently saved even after a system crash.',
  },
  {
    keywords: ['normal', 'normalization', '1nf', '2nf', '3nf', 'bcnf', 'redundancy'],
    title: 'Database Normalization',
    answer:
      'Normalization organizes tables to reduce data redundancy and prevent update anomalies:\n• 1NF: Every column holds atomic (indivisible) values with no repeating groups.\n• 2NF: In 1NF and no non-key attribute depends on only part of a composite primary key.\n• 3NF: In 2NF and no transitive dependencies between non-key attributes.\n• BCNF: Every determinant is a candidate key.',
  },
  {
    keywords: ['deadlock', 'circular wait', 'mutual exclusion', 'hold and wait', 'preemption'],
    title: 'Deadlock (Operating Systems)',
    answer:
      'A deadlock occurs when two or more processes wait forever for resources held by each other. Four necessary conditions must hold simultaneously:\n1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait\nBreaking any one condition prevents deadlock.',
  },
  {
    keywords: ['tcp', 'udp', 'transport'],
    title: 'TCP vs UDP (Computer Networks)',
    answer:
      '• TCP (Transmission Control Protocol): Connection-oriented (3-way handshake), reliable, guarantees ordered packet delivery with error/flow control. Used for HTTP/HTTPS, email, and file transfers.\n• UDP (User Datagram Protocol): Connectionless, lightweight, faster with no delivery guarantee. Used for video streaming, gaming, and DNS.',
  },
  {
    keywords: ['osi', 'tcp/ip', 'layers', 'network layer', 'application layer'],
    title: 'TCP/IP & OSI Layers',
    answer:
      'The TCP/IP model has 4 layers:\n1. Application (HTTP, HTTPS, DNS, SMTP)\n2. Transport (TCP, UDP — end-to-end delivery)\n3. Internet (IP, ICMP — routing packets)\n4. Network Access (Ethernet, Wi-Fi — physical link).',
  },
  {
    keywords: ['dns', 'domain name', 'ip address'],
    title: 'DNS (Domain Name System)',
    answer:
      'DNS translates human-friendly domain names (like example.com) into numerical IP addresses so browsers and devices can locate servers across a network.',
  },
  {
    keywords: ['process', 'thread', 'multithreading', 'pcb'],
    title: 'Process vs Thread',
    answer:
      '• Process: An independent program in execution with its own isolated memory space (heavyweight).\n• Thread: A lightweight execution unit inside a process that shares the process memory and resources, enabling faster context switching and concurrency.',
  },
  {
    keywords: ['virtual memory', 'paging', 'page fault', 'thrashing'],
    title: 'Virtual Memory & Paging',
    answer:
      'Virtual memory lets programs run even when they exceed physical RAM by splitting memory into fixed-size pages and loading active pages into RAM frames on demand. A page fault occurs when a needed page must be fetched from disk.',
  },
  {
    keywords: ['sql', 'structured query', 'ddl', 'dml', 'join', 'primary key', 'foreign key'],
    title: 'SQL & Relational Keys',
    answer:
      'SQL (Structured Query Language) is used to define and manipulate relational databases:\n• DDL (CREATE, ALTER, DROP) defines schema.\n• DML (SELECT, INSERT, UPDATE, DELETE) queries and modifies rows.\n• Primary Key uniquely identifies each row; Foreign Key links a row to a Primary Key in another table.',
  },
  {
    keywords: ['photosynthesis', 'chlorophyll', 'glucose', 'stomata'],
    title: 'Photosynthesis',
    answer:
      'Photosynthesis is the process by which green plants convert sunlight, water (H2O), and carbon dioxide (CO2) into glucose (C6H12O6) for energy and release oxygen (O2) into the atmosphere.',
  },
  {
    keywords: ['big o', 'time complexity', 'space complexity', 'algorithm'],
    title: 'Big-O Complexity',
    answer:
      'Big-O describes how runtime or memory grows as input size n increases:\n• O(1): Constant (hash lookup)\n• O(log n): Logarithmic (binary search)\n• O(n): Linear scan\n• O(n log n): Efficient sorting (merge/quick sort)\n• O(n²): Nested loops.',
  },
]

function searchUploadedMaterials(question, uploadedMaterials) {
  if (!uploadedMaterials?.length) return null
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['what', 'how', 'why', 'explain', 'define', 'about', 'the', 'and', 'for', 'from', 'with'].includes(w))

  if (!tokens.length) return null

  let bestMatch = null
  let bestScore = 0

  for (const mat of uploadedMaterials) {
    const combined = [
      mat.summaryData?.short_summary || '',
      mat.summaryData?.detailed_summary || '',
      mat.description || '',
    ].join('\n')
    const lines = combined
      .split('\n')
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter((l) => l.length > 15)

    for (const line of lines) {
      const lower = line.toLowerCase()
      const hits = tokens.filter((t) => lower.includes(t)).length
      if (hits > bestScore) {
        bestScore = hits
        bestMatch = { line, source: mat.title || mat.filename }
      }
    }
  }

  return bestScore > 0 ? bestMatch : null
}

function findConceptAnswer(question) {
  const lower = question.toLowerCase()
  let bestEntry = null
  let bestHits = 0

  for (const entry of CONCEPT_KB) {
    const hits = entry.keywords.reduce((acc, kw) => (lower.includes(kw) ? acc + (kw.includes(' ') ? 2 : 1) : acc), 0)
    if (hits > bestHits) {
      bestHits = hits
      bestEntry = entry
    }
  }

  return bestEntry
}

function formatStructuredReply(text, sources = []) {
  // If we have multiple grounded sentences from the PDF, separate the main takeaway from supporting points.
  if (sources && sources.length > 1) {
    return {
      lead: sources[0],
      bullets: sources.slice(1),
    }
  }

  const lines = (text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length <= 1) {
    return { lead: lines[0] || text || '', bullets: [] }
  }

  const isBulletLine = (l) => /^[•\-*]\s+|^\d+\.\s+/.test(l)
  const cleanBullet = (l) => l.replace(/^[•\-*]\s+|^\d+\.\s+/, '').trim()

  if (!isBulletLine(lines[0])) {
    return {
      lead: lines[0],
      bullets: lines.slice(1).map(cleanBullet),
    }
  }

  return {
    lead: cleanBullet(lines[0]),
    bullets: lines.slice(1).map(cleanBullet),
  }
}

function cleanTopicLabel(topic) {
  return (topic || '')
    .replace(/\bPage\s+\d+\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function NavbarAIChat({
  mode = 'popover',
  isOpen = true,
  onClose,
  studioSession = null,
  onSessionChange,
  uploadedMaterials = [],
  onOpenStudio,
}) {
  const isWorkspace = mode === 'workspace'
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      title: 'LUMETRIX AI Clarifier',
      text: 'Attach a PDF or TXT study file right here — or ask any concept question directly — and I will clarify your doubts step by step.',
    },
  ])

  const inputRef = useRef(null)
  const pdfInputRef = useRef(null)
  const endRef = useRef(null)
  const msgIdRef = useRef(0)
  const nextMsgId = (prefix) => {
    msgIdRef.current += 1
    return `${prefix}-${msgIdRef.current}`
  }

  useEffect(() => {
    if (!isOpen) return undefined
    setTimeout(() => inputRef.current?.focus(), 60)
    if (isWorkspace) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, isWorkspace, onClose])

  useEffect(() => {
    if (isOpen && messages.length > 1) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages.length, isOpen])

  if (!isOpen) return null

  const handleAttachPdf = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || isUploading) return

    const validationError = validateStudioFile(file)
    if (validationError) {
      setUploadError(validationError)
      return
    }

    setUploadError('')
    setIsUploading(true)
    try {
      const nextSession = await createStudioSession(file)
      onSessionChange?.(nextSession)
      const topics = (nextSession.key_topics || []).slice(0, 5)
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('sys'),
          role: 'assistant',
          title: `PDF Attached · ${nextSession.filename}`,
          text:
            `Loaded "${nextSession.filename}" (${nextSession.total_sentences} sentences). ` +
            (topics.length
              ? `Key concepts detected: ${topics.join(', ')}. Ask any doubt about this PDF below!`
              : 'Ask any doubt or concept question about this document below!'),
        },
      ])
    } catch (err) {
      setUploadError(err.message || 'Could not load the attached PDF/TXT file.')
    } finally {
      setIsUploading(false)
    }
  }

  const askQuestion = async (rawText) => {
    const question = (rawText ?? input).trim()
    if (!question || isThinking) return

    setInput('')
    setUploadError('')
    const userMsg = { id: nextMsgId('u'), role: 'user', text: question }
    setMessages((prev) => [...prev, userMsg])
    setIsThinking(true)

    try {
      // 1. If a PDF/TXT is attached (active Studio session), query the backend NLP Q&A engine first.
      if (studioSession?.session_id) {
        try {
          const res = await askStudioQuestion(studioSession.session_id, question)
          if (res?.found_in_notes && res?.answer) {
            setMessages((prev) => [
              ...prev,
              {
                id: nextMsgId('a'),
                role: 'assistant',
                title: `From ${studioSession.filename}`,
                text: res.answer,
                sources: res.supporting_sentences || [],
              },
            ])
            return
          }
          if (res?.answer && !findConceptAnswer(question)) {
            setMessages((prev) => [
              ...prev,
              {
                id: nextMsgId('a'),
                role: 'assistant',
                title: `Checked ${studioSession.filename}`,
                text: res.answer,
              },
            ])
            return
          }
        } catch {
          // Fall through gracefully to local notes / concept knowledge base
        }
      }

      // 2. Check recently summarized study materials in memory.
      const noteHit = searchUploadedMaterials(question, uploadedMaterials)
      if (noteHit) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId('a'),
            role: 'assistant',
            title: `From your notes (${noteHit.source})`,
            text: noteHit.line,
          },
        ])
        return
      }

      // 3. Built-in academic concept knowledge base.
      const concept = findConceptAnswer(question)
      if (concept) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId('a'),
            role: 'assistant',
            title: concept.title,
            text: concept.answer,
          },
        ])
        return
      }

      // 4. Structured study clarification guidance for any custom topic.
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('a'),
          role: 'assistant',
          title: 'Concept Clarification Guide',
          text:
            `To understand "${question}" clearly:\n` +
            `1. Core Definition: Identify what it is and what problem it solves.\n` +
            `2. Key Mechanism: Break it into 2–3 essential rules or steps.\n` +
            `3. Example: Connect it to a real scenario from your notes.\n\n` +
            `Tip: Click "+ Attach PDF" below to upload your notes so I can answer "${question}" directly from your exact document!`,
        },
      ])
    } finally {
      setIsThinking(false)
    }
  }

  const handleClear = () => {
    setUploadError('')
    setMessages([
      {
        id: nextMsgId('reset'),
        role: 'assistant',
        title: 'LUMETRIX AI Clarifier',
        text: studioSession?.filename
          ? `Chat cleared. "${studioSession.filename}" is still attached — ask any question about it!`
          : 'Chat cleared. Attach a PDF/TXT file or ask any concept question!',
      },
    ])
  }

  const rawTopics = studioSession?.key_topics?.length
    ? studioSession.key_topics
        .map(cleanTopicLabel)
        .filter((t) => t.length >= 3 && t !== t.toUpperCase())
    : []
  const uniqueTopics = [...new Set(rawTopics)]
  const maxChips = isWorkspace ? 6 : 4
  const activeTopics = uniqueTopics.length
    ? uniqueTopics.slice(0, maxChips).map((t) => `Explain ${t}`)
    : QUICK_PROMPTS

  return (
    <div
      className={`card nav-ai-chat${isWorkspace ? ' nav-ai-chat--workspace' : ''}`}
      role={isWorkspace ? 'region' : 'dialog'}
      aria-label="AI Doubt and Concept Clarification Chat"
    >
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,.txt,application/pdf,text/plain"
        className="sr-only"
        aria-label="Attach a PDF or TXT study document for doubt clarification"
        onChange={handleAttachPdf}
      />

      <div className="nav-ai-chat__head">
        <div className="nav-ai-chat__brand">
          <span className="nav-ai-chat__icon" aria-hidden="true">
            <Icon name="auto_awesome" size={18} />
          </span>
          <div className="nav-ai-chat__titles">
            <span className="t-label-lg c-surface nav-ai-chat__title">
              AI Doubt &amp; Concept Clarifier
            </span>
            <span className="t-label-md c-variant nav-ai-chat__sub">
              {studioSession?.filename
                ? `Attached: ${studioSession.filename} (${studioSession.total_sentences} sentences)`
                : 'Attach a PDF/TXT note or ask any concept doubt'}
            </span>
          </div>
        </div>
        <div className="nav-ai-chat__head-btns">
          <button
            type="button"
            className="btn btn--secondary nav-ai-chat__attach-top t-label-md focus-ring"
            onClick={() => pdfInputRef.current?.click()}
            disabled={isUploading || isThinking}
          >
            <Icon name="upload_file" size={15} />
            <span>
              {isUploading
                ? 'Loading...'
                : studioSession?.filename
                  ? 'Change PDF'
                  : 'Attach PDF'}
            </span>
          </button>
          <button
            type="button"
            className="nav-ai-chat__icon-btn focus-ring"
            onClick={handleClear}
            aria-label="Clear chat history"
            title="Clear chat"
          >
            <Icon name="delete_sweep" size={17} />
          </button>
          {!isWorkspace && (
            <button
              type="button"
              className="nav-ai-chat__icon-btn focus-ring"
              onClick={onClose}
              aria-label="Close AI chat"
              title="Close"
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="nav-ai-chat__chips" aria-label="Suggested concept prompts">
        {activeTopics.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="nav-ai-chat__chip focus-ring"
            onClick={() => askQuestion(prompt)}
            disabled={isThinking || isUploading}
          >
            {prompt}
          </button>
        ))}
      </div>

      {uploadError && (
        <div className="notice notice--error" role="alert" style={{ padding: '8px 12px' }}>
          <Icon name="error_outline" size={16} />
          <span className="t-body-sm">{uploadError}</span>
        </div>
      )}

      <div className="nav-ai-chat__feed" role="log" aria-live="polite">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="nav-ai-chat__msg nav-ai-chat__msg--user">
                <p className="nav-ai-chat__msg-text t-body-sm">{msg.text}</p>
              </div>
            )
          }

          const { lead, bullets } = formatStructuredReply(msg.text, msg.sources)
          return (
            <div key={msg.id} className="nav-ai-chat__msg nav-ai-chat__msg--assistant">
              {msg.title && (
                <span className="nav-ai-chat__msg-title t-label-md">{msg.title}</span>
              )}
              {lead && <p className="nav-ai-chat__lead t-body-sm">{lead}</p>}
              {bullets.length > 0 && (
                <ul className="nav-ai-chat__bullets">
                  {bullets.map((pt, i) => (
                    <li key={i} className="nav-ai-chat__bullet t-body-sm">
                      {pt}
                    </li>
                  ))}
                </ul>
              )}
              {msg.sources?.length > 0 && (
                <details className="nav-ai-chat__sources">
                  <summary className="t-label-md">
                    {msg.sources.length} matched excerpt{msg.sources.length === 1 ? '' : 's'} from
                    PDF
                  </summary>
                  <ul>
                    {msg.sources.map((src, idx) => (
                      <li key={idx} className="t-label-md">
                        {src}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )
        })}
        {(isThinking || isUploading) && (
          <div className="nav-ai-chat__msg nav-ai-chat__msg--assistant" role="status">
            <p className="nav-ai-chat__msg-text t-body-sm">
              {isUploading ? 'Reading & indexing your PDF notes...' : 'Clarifying your doubt...'}
            </p>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="nav-ai-chat__form"
        onSubmit={(e) => {
          e.preventDefault()
          askQuestion()
        }}
      >
        <button
          type="button"
          className="btn btn--secondary nav-ai-chat__attach-btn focus-ring"
          onClick={() => pdfInputRef.current?.click()}
          disabled={isUploading || isThinking}
          aria-label="Attach PDF or TXT file"
          title="Attach PDF or TXT file"
        >
          <Icon name="attach_file" size={18} />
        </button>
        <input
          ref={inputRef}
          type="text"
          className="nav-ai-chat__input t-body-sm focus-ring"
          placeholder={
            studioSession?.filename
              ? `Ask any doubt about ${studioSession.filename}...`
              : 'Ask a doubt or attach a PDF using the clip icon...'
          }
          aria-label="Ask a doubt or concept question"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isThinking || isUploading}
        />
        <button
          type="submit"
          className="btn btn--primary nav-ai-chat__send focus-ring-offset"
          disabled={isThinking || isUploading || !input.trim()}
          aria-label="Send question"
        >
          <Icon name="send" size={16} />
        </button>
      </form>

      {onOpenStudio && (
        <div className="nav-ai-chat__foot">
          <button
            type="button"
            className="nav-ai-chat__studio-link t-label-md focus-ring"
            onClick={() => {
              onClose?.()
              onOpenStudio()
            }}
          >
            <span>Open Full AI Quiz &amp; Studio</span>
            <Icon name="arrow_forward" size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
