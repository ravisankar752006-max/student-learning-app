import { useState } from 'react'
import Icon from './Icon.jsx'
import UserAvatar from './UserAvatar.jsx'
import LogoMark from './LogoMark.jsx'

const SEARCHABLE_SECTIONS = [
  { id: 'home', label: 'Home', keywords: 'home overview services workflow' },
  { id: 'library', label: 'My Library', keywords: 'library notes pdf files materials' },
  { id: 'summarizer', label: 'Notes Summarizer', keywords: 'summarize summary pdf txt upload' },
  { id: 'studio', label: 'AI Quiz & Studio', keywords: 'quiz practice test questions ai companion' },
  { id: 'doubt-chat', label: 'Doubt Clarification', keywords: 'doubt clarification chat clarify concept pdf ask' },
  { id: 'planner', label: 'Study Planner', keywords: 'planner schedule tasks' },
  { id: 'profile', label: 'User Dashboard', keywords: 'profile account user details' },
]

export default function MobileTopBar({
  isOpen,
  onOpen,
  onNavigate,
  uploadedMaterials = [],
  user = null,
  theme = 'dark',
  onToggleTheme,
  notifications = [],
  onTestNotification,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activePopover, setActivePopover] = useState(null) // 'notifications' | null

  const trimmedQuery = searchQuery.trim().toLowerCase()
  const sectionMatches = trimmedQuery
    ? SEARCHABLE_SECTIONS.filter(
        (s) => s.label.toLowerCase().includes(trimmedQuery) || s.keywords.includes(trimmedQuery)
      )
    : []
  const materialMatches = trimmedQuery
    ? uploadedMaterials.filter((m) => (m.title || m.filename || '').toLowerCase().includes(trimmedQuery))
    : []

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
              Illuminate Your Potential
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
              title="Open Profile"
              onClick={() => {
                setActivePopover(null)
                onNavigate('profile')
              }}
              style={{
                borderRadius: '50%',
                padding: 0,
                border: 'none',
                background: 'transparent',
                overflow: 'visible',
              }}
            >
              <UserAvatar user={user} size={36} />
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
          </div>
        </div>
      )}
    </header>
  )
}
