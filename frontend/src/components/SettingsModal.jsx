import { useEffect } from 'react'
import Icon from './Icon.jsx'

export default function SettingsModal({
  isOpen,
  onClose,
  largeText,
  onToggleLargeText,
  highContrastFocus,
  onToggleHighContrast,
}) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="card modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <div className="modal__title-row">
            <Icon name="tune" size={20} className="c-primary" />
            <h2 id="settings-modal-title" className="t-headline-md c-surface">
              Accessibility &amp; Reading Settings
            </h2>
          </div>
          <button
            type="button"
            className="sidebar__close focus-ring"
            aria-label="Close settings"
            onClick={onClose}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <p className="t-body-md c-variant">
          Personalize text size and keyboard focus visibility for comfortable reading.
        </p>

        <div className="modal__options">
          <label className="setting-row">
            <div className="setting-row__text">
              <span className="t-title-md c-surface">Larger reading text</span>
              <span className="t-body-sm c-variant">
                Increases body and summary font sizes for easier reading.
              </span>
            </div>
            <input
              type="checkbox"
              className="checkbox"
              checked={largeText}
              onChange={onToggleLargeText}
            />
          </label>

          <label className="setting-row">
            <div className="setting-row__text">
              <span className="t-title-md c-surface">High-contrast focus outlines</span>
              <span className="t-body-sm c-variant">
                Strengthens keyboard focus outlines across all buttons and cards.
              </span>
            </div>
            <input
              type="checkbox"
              className="checkbox"
              checked={highContrastFocus}
              onChange={onToggleHighContrast}
            />
          </label>
        </div>

        <div className="modal__foot">
          <button type="button" className="btn btn--primary t-label-lg focus-ring-offset" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
