import { useState } from 'react'
import Icon from './Icon.jsx'
import LogoMark from './LogoMark.jsx'

const SEARCHABLE_SECTIONS = [
  { id: 'home', label: 'Home', keywords: 'home overview services workflow' },
  { id: 'library', label: 'My Library', keywords: 'library notes pdf files materials' },
  { id: 'summarizer', label: 'Notes Summarizer', keywords: 'summarize summary pdf txt upload' },
  { id: 'quiz', label: 'Quiz & Practice', keywords: 'quiz practice test questions' },
  { id: 'concepts', label: 'Concept Explorer', keywords: 'concept explorer definitions' },
  { id: 'planner', label: 'Study Planner', keywords: 'planner schedule tasks' },
  { id: 'companion', label: 'AI Learning Companion', keywords: 'ai bot chat doubt' },
  { id: 'profile', label: 'User Dashboard', keywords: 'profile account user details' },
]

export default function MobileTopBar({
  isOpen,
  onOpen,
  onNavigate,
  uploadedMaterials = [],
  theme = 'dark',
  onToggleTheme,
  notifications = [],
  onTestNotification,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activePopover, setActivePopover] = useState(null) // 'notifications' | 'chat' | null
  const [doubtInput, setDoubtInput] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { role: 'bot', text: 'Hi! Ask me any study doubt or concept question and I will help clarify it.' },
  ])

  const trimmedQuery = searchQuery.trim().toLowerCase()
  const sectionMatches = trimmedQuery
    ? SEARCHABLE_SECTIONS.filter(
        (s) => s.label.toLowerCase().includes(trimmedQuery) || s.keywords.includes(trimmedQuery)
      )
    : []
  const materialMatches = trimmedQuery
    ? uploadedMaterials.filter((m) => (m.title || m.filename || '').toLowerCase().includes(trimmedQuery))
    : []

  const handleSendDoubt = (e) => {
    e.preventDefault()
    const q = doubtInput.trim()
    if (!q) return
    setChatMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      {
        role: 'bot',
        text: `Great question about "${q}". Tip: Upload your related PDF in Notes Summarizer to extract key definitions, or break it down step-by-step in Concept Explorer.`,
      },
    ])
    setDoubtInput('')
  }

  return (
    <header className="topbar">
      <div className="topbar__mobile-only" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          type="button"
          className="icon-btn"
          aria-label="Open navigation menu"
          aria-expanded={isOpen}
          aria-controls="sidebar-drawer"
          onClick={onOpen}
          style={{ borderRadius: '50%' }}
        >
          <Icon name="menu" />
        </button>

        <div className="topbar__brand">
          <span className="brand-mark brand-mark--sm" aria-hidden="true" style={{ width: '34px', height: '34px', borderRadius: '10px' }}>
            <LogoMark size={22} />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.05 }}>
            <span
              style={{
                fontWeight: 800,
                fontSize: '16px',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              <span style={{ color: 'var(--on-surface)' }}>LUMETRI</span>
              <span style={{ color: '#e879f9' }}>X</span>
            </span>
            <span
              style={{
                fontSize: '10px',
                fontWeight: 500,
                letterSpacing: '0.06em',
                color: 'var(--on-surface-variant)',
              }}
            >
              Illuminate Your Potential.
            </span>
          </span>
        </div>
      </div>

      {onNavigate && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', position: 'relative' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (sectionMatches.length > 0) {
                onNavigate(sectionMatches[0].id)
                setSearchQuery('')
              } else if (materialMatches.length > 0) {
                onNavigate('library')
                setSearchQuery('')
              }
            }}
            style={{ flex: 1, maxWidth: '460px', position: 'relative', display: 'flex', alignItems: 'center' }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '12px',
                display: 'inline-flex',
                color: 'var(--on-surface-variant)',
                pointerEvents: 'none',
              }}
            >
              <Icon name="search" size={15} />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Dashboard"
              aria-label="Search Dashboard"
              style={{
                width: '100%',
                padding: '8px 36px 8px 34px',
                borderRadius: '999px',
                border: '1px solid var(--outline-variant)',
                background: 'var(--surface-container)',
                color: 'var(--on-surface)',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: '12px',
                display: 'inline-flex',
                color: 'var(--on-surface-variant)',
                pointerEvents: 'none',
              }}
            >
              <Icon name="tune" size={15} />
            </span>

            {trimmedQuery && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  padding: '8px',
                  zIndex: 60,
                  boxShadow: '0 8px 24px rgba(23, 43, 58, 0.14)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                {sectionMatches.length === 0 && materialMatches.length === 0 ? (
                  <span className="t-body-sm c-variant" style={{ padding: '6px 8px' }}>
                    No results for "{searchQuery}"
                  </span>
                ) : (
                  <>
                    {sectionMatches.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id)
                          setSearchQuery('')
                        }}
                        className="nav__link t-body-sm"
                        style={{ width: '100%', textAlign: 'left', padding: '6px 10px', fontSize: '13px' }}
                      >
                        {item.label}
                      </button>
                    ))}
                    {materialMatches.map((mat, idx) => (
                      <button
                        key={mat.id || idx}
                        type="button"
                        onClick={() => {
                          onNavigate('library')
                          setSearchQuery('')
                        }}
                        className="nav__link t-body-sm"
                        style={{ width: '100%', textAlign: 'left', padding: '6px 10px', fontSize: '13px' }}
                      >
                        📄 {mat.title || mat.filename}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
            {onToggleTheme && (
              <button
                type="button"
                className="icon-btn focus-ring"
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-pressed={theme === 'light'}
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                onClick={onToggleTheme}
                style={{ borderRadius: '50%' }}
              >
                <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={18} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn focus-ring"
              aria-label="Doubt Clarification Bot"
              onClick={() => setActivePopover((p) => (p === 'chat' ? null : 'chat'))}
              style={{ borderRadius: '50%' }}
            >
              <Icon name="chat" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn focus-ring"
              aria-label="Progress Notifications"
              onClick={() => setActivePopover((p) => (p === 'notifications' ? null : 'notifications'))}
              style={{ borderRadius: '50%' }}
            >
              <Icon name="notifications" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn focus-ring"
              aria-label="User Dashboard"
              onClick={() => {
                setActivePopover(null)
                onNavigate('profile')
              }}
              style={{
                borderRadius: '50%',
                background: 'var(--primary)',
                color: 'var(--on-primary)',
                fontWeight: 700,
                fontSize: '13px',
                border: 'none',
              }}
            >
              <Icon name="person" size={18} />
            </button>

            {activePopover === 'notifications' && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: '340px',
                  padding: '14px',
                  zIndex: 60,
                  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <LogoMark size={20} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.1em' }}>
                        LUMETRI<span style={{ color: '#e879f9' }}>X</span> ALERTS
                      </span>
                      <span className="t-mono" style={{ fontSize: '10px', color: 'var(--on-surface-variant)' }}>
                        {typeof window !== 'undefined' ? window.location.host : 'lumetrix.app'}
                      </span>
                    </div>
                  </div>
                  {onTestNotification && (
                    <button
                      type="button"
                      className="btn btn--secondary"
                      style={{ padding: '4px 9px', fontSize: '11px' }}
                      onClick={onTestNotification}
                    >
                      Test Alert
                    </button>
                  )}
                </div>

                {notifications.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                    {notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: '9px 10px',
                          borderRadius: '10px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(217, 70, 239, 0.25)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                          <strong style={{ fontSize: '12px' }}>{n.title}</strong>
                          <span className="lum-toast__purpose">{n.purpose}</span>
                        </div>
                        <span style={{ fontSize: '11.5px', color: 'var(--on-surface-variant)' }}>{n.message}</span>
                        <span className="t-mono" style={{ fontSize: '10px', color: '#9e96b5' }}>
                          {n.url} · {n.time}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="t-body-sm c-variant">
                    You have <strong>{uploadedMaterials.length}</strong> study material{uploadedMaterials.length === 1 ? '' : 's'} in your library.
                  </div>
                )}
              </div>
            )}

            {activePopover === 'chat' && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: '320px',
                  padding: '14px',
                  zIndex: 60,
                  boxShadow: '0 8px 24px rgba(23, 43, 58, 0.16)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <span className="t-mono c-primary">DOUBT CLARIFICATION BOT</span>
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className="t-body-sm"
                      style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: msg.role === 'user' ? 'var(--primary)' : 'var(--surface-container)',
                        color: msg.role === 'user' ? '#ffffff' : 'var(--on-surface)',
                        alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '90%',
                      }}
                    >
                      {msg.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendDoubt} style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    value={doubtInput}
                    onChange={(e) => setDoubtInput(e.target.value)}
                    placeholder="Ask a doubt..."
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--outline-variant)',
                      fontSize: '13px',
                    }}
                  />
                  <button type="submit" className="btn btn--primary t-label-md" style={{ padding: '6px 12px' }}>
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
