import Icon from './Icon.jsx'
import LogoMark from './LogoMark.jsx'

export default function MobileTopBar({ isOpen, onOpen }) {
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="brand-mark brand-mark--sm" aria-hidden="true">
          <LogoMark size={18} />
        </span>
        <span className="t-title-md c-surface">The Learning Studio</span>
      </div>
      <button
        type="button"
        className="icon-btn"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls="sidebar-drawer"
        onClick={onOpen}
      >
        <Icon name="menu" />
      </button>
    </header>
  )
}
