import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  House,
  LibraryBig,
  LogOut,
  Network,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import LogoMark from './LogoMark.jsx'

const MAIN_NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home', IconComponent: House },
  { id: 'library', label: 'My Library', href: '#library', IconComponent: LibraryBig },
  { id: 'summarizer', label: 'Notes Summarizer', href: '#summarizer', IconComponent: FileText },
  { id: 'studio', label: 'AI Quiz & Studio', href: '#studio', IconComponent: Sparkles },
  { id: 'concepts', label: 'Concept Explorer', href: '#concepts', IconComponent: Network },
  { id: 'planner', label: 'Study Planner', href: '#planner', IconComponent: CalendarDays },
]

function getInitials(fullName) {
  if (!fullName || !fullName.trim()) return 'CA'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function SidebarNavItem({
  label,
  href,
  IconComponent,
  isActive,
  isExpanded,
  onClick,
  isDanger = false,
  disabled = false,
}) {
  const className = [
    'g-nav__item',
    'focus-ring',
    isActive ? 'is-active' : '',
    isDanger ? 'is-danger' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      <span className="g-nav__icon" aria-hidden="true">
        <IconComponent size={20} strokeWidth={1.85} />
      </span>
      <span className="g-nav__label">{label}</span>
      {!isExpanded && (
        <span className="g-nav__tooltip" role="tooltip">
          {label}
        </span>
      )}
    </>
  )

  if (!href) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
      >
        {content}
      </button>
    )
  }

  return (
    <a
      href={href}
      className={className}
      aria-current={isActive ? 'page' : undefined}
      aria-label={label}
      onClick={(event) => {
        event.preventDefault()
        onClick()
      }}
    >
      {content}
    </a>
  )
}

export default function Sidebar({
  isOpen,
  isExpanded = false,
  onToggleExpand,
  activeId,
  onSelect,
  onClose,
  user,
  onLogout,
  isLoggingOut = false,
}) {
  const displayName = user?.full_name || 'Student'
  const displaySub = user?.email || 'Cognify AI'
  const initials = getInitials(user?.full_name)

  return (
    <aside
      id="sidebar-drawer"
      className={`sidebar g-sidebar${isOpen ? ' is-open' : ''}${isExpanded ? ' is-expanded' : ''}`}
      aria-label="Primary Navigation"
    >
      {/* Top: Cognify AI Brand Logo + Expand/Collapse Control */}
      <div className="g-sidebar__top">
        <div className="g-sidebar__head">
          <button
            type="button"
            className="g-brand focus-ring"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={isExpanded ? 'Collapse sidebar' : 'Expand Cognify AI sidebar'}
          >
            <span className="g-brand__logo" aria-hidden="true">
              <LogoMark size={24} />
            </span>
            <span className="g-brand__copy">
              <span className="g-brand__name">
                <span style={{ color: '#FFFFFF' }}>LUMETRI</span>
                <span style={{ color: '#E879F9' }}>X</span>
              </span>
              <span className="g-brand__sub">Illuminate Your Potential.</span>
            </span>
          </button>

          <button
            type="button"
            className="g-sidebar__toggle focus-ring"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Collapse navigation sidebar' : 'Expand navigation sidebar'}
            aria-expanded={isExpanded}
          >
            {isExpanded ? <ChevronLeft size={16} strokeWidth={2} /> : <ChevronRight size={16} strokeWidth={2} />}
          </button>

          <button
            type="button"
            className="g-sidebar__mobile-close focus-ring"
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="g-nav" aria-label="Workspace Sections">
          {MAIN_NAV_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.id}
              label={item.label}
              href={item.href}
              IconComponent={item.IconComponent}
              isActive={activeId === item.id}
              isExpanded={isExpanded}
              onClick={() => onSelect(item.id)}
            />
          ))}
        </nav>
      </div>

      {/* Bottom Navigation: Subtle Divider + Settings + Log out + User Profile */}
      <div className="g-sidebar__bottom">
        <div className="g-sidebar__divider" role="separator" />

        <div className="g-nav g-nav--bottom">
          <SidebarNavItem
            label="Settings"
            href="#settings"
            IconComponent={Settings2}
            isActive={activeId === 'settings'}
            isExpanded={isExpanded}
            onClick={() => onSelect('settings')}
          />

          {onLogout && (
            <SidebarNavItem
              label={isLoggingOut ? 'Logging out...' : 'Log out'}
              IconComponent={LogOut}
              isActive={false}
              isExpanded={isExpanded}
              onClick={onLogout}
              isDanger
              disabled={isLoggingOut}
            />
          )}
        </div>

        <button
          type="button"
          className={`g-profile focus-ring${activeId === 'profile' ? ' is-active' : ''}`}
          onClick={() => onSelect('profile')}
          aria-label={`Open profile for ${displayName}`}
        >
          <span className="g-profile__avatar">{initials}</span>
          <span className="g-profile__copy">
            <span className="g-profile__name">{displayName}</span>
            <span className="g-profile__sub">{displaySub}</span>
          </span>
          {!isExpanded && (
            <span className="g-nav__tooltip" role="tooltip">
              {displayName}
            </span>
          )}
        </button>
      </div>
    </aside>
  )
}
