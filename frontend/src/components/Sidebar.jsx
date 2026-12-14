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
            <span className="brand__text">
              <span className="t-title-md c-surface">The Learning</span>
              <span className="t-label-md c-variant">Studio</span>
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
          <div className="profile__text">
            <span className="t-title-md c-surface">{displayName}</span>
            <span className="t-body-sm c-variant">{displaySub}</span>
          </div>
        </div>

        {onLogout && (
          <button
            type="button"
            className="nav__link profile__logout t-label-lg focus-ring"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <Icon name="logout" size={18} />
            <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
          </button>
        )}
      </div>
    </aside>
  )
}
