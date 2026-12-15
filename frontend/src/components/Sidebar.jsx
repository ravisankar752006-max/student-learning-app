import Icon from './Icon.jsx'
import LogoMark from './LogoMark.jsx'
import { navItems, settingsItem } from '../data/dashboardData.js'

function getInitials(fullName) {
  if (!fullName || !fullName.trim()) return 'LS'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function NavLink({ item, isActive, onSelect }) {
  return (
    <a
      href={item.href}
      className={`nav__link t-label-lg focus-ring${isActive ? ' is-active' : ''}`}
      aria-current={isActive ? 'page' : undefined}
      onClick={(event) => {
        event.preventDefault()
        onSelect(item.id)
      }}
    >
      <Icon name={item.icon} />
      <span>{item.label}</span>
    </a>
  )
}

export default function Sidebar({
  isOpen,
  activeId,
  onSelect,
  onClose,
  user,
  onLogout,
  isLoggingOut = false,
}) {
  const displayName = user?.full_name || 'Student'
  const displaySub = user?.email || 'The Learning Studio'
  const initials = getInitials(user?.full_name)

  return (
    <aside
      id="sidebar-drawer"
      className={`sidebar${isOpen ? ' is-open' : ''}`}
      aria-label="Primary Navigation"
    >
      <div className="sidebar__top">
        <div className="sidebar__head">
          <a
            href="#home"
            className="brand focus-ring"
            onClick={(event) => {
              event.preventDefault()
              onSelect('home')
            }}
          >
            <span className="brand-mark brand-mark--md" aria-hidden="true">
              <LogoMark size={20} />
            </span>
            <span className="brand__text" style={{ alignItems: 'center', lineHeight: 1.05 }}>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: '14px',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                <span style={{ color: '#172b3a' }}>THE</span>
                <span style={{ color: '#2c6b9e' }}>LEARNING</span>
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '10px',
                  letterSpacing: '0.12em',
                  color: '#172b3a',
                }}
              >
                Studio
              </span>
            </span>
          </a>
          <button
            type="button"
            className="sidebar__close"
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="nav" aria-label="Workspace Sections">
          {navItems.map((item) => (
            <NavLink key={item.id} item={item} isActive={activeId === item.id} onSelect={onSelect} />
          ))}
          <div className="nav__sep" role="separator" />
          <NavLink item={settingsItem} isActive={activeId === settingsItem.id} onSelect={onSelect} />
        </nav>
      </div>

      <div className="sidebar__bottom">
        <div className="profile">
          <div className="profile__avatar t-title-md" aria-hidden="true">
            {initials}
          </div>
          <div className="profile__text" style={{ justifyContent: 'center' }}>
            <span className="t-title-md c-surface" style={{ fontSize: '15px' }}>{displayName}</span>
          </div>
        </div>

        {onLogout && (
          <button
            type="button"
            className="nav__link profile__logout t-label-lg focus-ring"
            onClick={onLogout}
            disabled={isLoggingOut}
            style={{ color: '#c93b3b' }}
          >
            <Icon name="logout" size={18} />
            <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
          </button>
        )}
      </div>
    </aside>
  )
}
