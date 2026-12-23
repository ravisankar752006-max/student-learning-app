import LogoMark from './LogoMark.jsx'
import Icon from './Icon.jsx'

export function playNotificationSound() {
  try {
    const audio = new Audio('/notification-sound.mp3')
    audio.volume = 0.7
    audio.play().catch(() => {
      // Ignore autoplay restriction if user has not interacted yet.
    })
  } catch {
    // Ignore audio API errors in unsupported environments.
  }
}

export function getWebsiteUrlLabel() {
  if (typeof window === 'undefined') return 'lumetrix.app'
  return window.location.host || window.location.origin
}

export default function NotificationToasts({ notifications = [], onDismiss }) {
  if (!notifications.length) return null

  return (
    <div className="lum-toast-stack" role="region" aria-label="LUMETRIX notifications" aria-live="polite">
      {notifications.map((item) => (
        <div key={item.id} className="lum-toast">
          <div className="lum-toast__head">
            <div className="lum-toast__brand">
              <span className="lum-toast__logo" aria-hidden="true">
                <LogoMark size={20} />
              </span>
              <div className="lum-toast__brand-copy">
                <span className="lum-toast__brand-name">
                  LUMETRI<span style={{ color: '#e879f9' }}>X</span>
                </span>
                <span className="lum-toast__url">{item.url || getWebsiteUrlLabel()}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="lum-toast__purpose">{item.purpose || 'Alert'}</span>
              <button
                type="button"
                className="lum-toast__close focus-ring"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(item.id)}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          </div>

          <div className="lum-toast__body">
            <strong className="lum-toast__title">{item.title}</strong>
            <p className="lum-toast__msg">{item.message}</p>
          </div>

          <div className="lum-toast__foot">
            <span>{item.time || 'Just now'}</span>
            <span>Illuminate Your Potential.</span>
          </div>
        </div>
      ))}
    </div>
  )
}
