import { useState } from 'react'
import { resolveAvatarUrl } from '../api/authApi.js'

export default function UserAvatar({
  user,
  size = 56,
  showAddBadge = false,
  onAddClick,
  disabled = false,
}) {
  const customUrl = resolveAvatarUrl(user?.avatar_url)
  const gmailUrl =
    user?.default_avatar_url ||
    (user?.email
      ? `https://unavatar.io/google/${encodeURIComponent(user.email.trim().toLowerCase())}?fallback=false`
      : null)

  const primarySrc = customUrl || gmailUrl
  const [failedSrc, setFailedSrc] = useState(null)

  const showImage = Boolean(primarySrc && failedSrc !== primarySrc)
  const initials = (user?.full_name || user?.email || 'S').trim().slice(0, 2).toUpperCase()
  const displayName = user?.full_name || user?.email || 'Student'
  const badgeSize = Math.max(20, Math.round(size * 0.38))

  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-flex',
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          overflow: 'hidden',
          background: 'var(--primary)',
          color: '#ffffff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: `${Math.round(size * 0.36)}px`,
          fontWeight: 700,
          userSelect: 'none',
        }}
      >
        {showImage ? (
          <img
            src={primarySrc}
            alt={`${displayName}'s profile`}
            width={size}
            height={size}
            onError={() => setFailedSrc(primarySrc)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </span>

      {showAddBadge && (
        <button
          type="button"
          className="focus-ring"
          onClick={onAddClick}
          disabled={disabled}
          aria-label={customUrl ? 'Change profile photo' : 'Add profile photo'}
          title={customUrl ? 'Change profile photo' : 'Add profile photo'}
          style={{
            position: 'absolute',
            right: '-3px',
            bottom: '-3px',
            width: `${badgeSize}px`,
            height: `${badgeSize}px`,
            borderRadius: '50%',
            background: 'var(--primary)',
            color: '#ffffff',
            border: '2.5px solid var(--surface-container, #121218)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: disabled ? 'wait' : 'pointer',
            padding: 0,
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
          }}
        >
          <svg
            width={Math.round(badgeSize * 0.58)}
            height={Math.round(badgeSize * 0.58)}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      )}
    </span>
  )
}
