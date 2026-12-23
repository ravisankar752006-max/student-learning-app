import { useId, useState } from 'react'

/**
 * Glowing emerald/teal smooth Area Line Chart (matches Video Frames 00:00, 00:02, 00:04).
 */
export function AreaLineChart({
  data = [],
  height = 195,
  color = '#d946ef',
  unit = '',
  showDots = true,
}) {
  const uid = useId().replace(/:/g, '')
  const [hoveredIdx, setHoveredIdx] = useState(null)

  if (!data.length) return null

  const width = 620
  const pad = { top: 18, right: 16, bottom: 28, left: 36 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const values = data.map((d) => d.value)
  const maxVal = Math.max(...values, 1) * 1.15
  const minVal = 0

  const coords = data.map((d, i) => {
    const x = pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
    const y = pad.top + innerH - ((d.value - minVal) / (maxVal - minVal || 1)) * innerH
    return { ...d, x, y }
  })

  // Smooth cubic bezier path
  const linePath = coords.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`
    const prev = coords[i - 1]
    const cx = (prev.x + pt.x) / 2
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`
  }, '')

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${pad.top + innerH} L ${coords[0].x} ${pad.top + innerH} Z`
  const gridLevels = [0.25, 0.5, 0.75, 1]
  const activePt = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <div className="c-chart-wrap" onMouseLeave={() => setHoveredIdx(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="c-chart-svg" role="img" aria-label="Trend area chart">
        <defs>
          <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="85%" stopColor={color} stopOpacity="0.03" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <filter id={`glow-${uid}`} x="-10%" y="-20%" width="120%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {gridLevels.map((lvl) => {
          const y = pad.top + innerH * (1 - lvl)
          const labelVal = Math.round(maxVal * lvl)
          return (
            <g key={lvl}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(148, 163, 184, 0.14)"
                strokeDasharray="3 4"
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="var(--on-surface-variant)"
                fontFamily="var(--font-mono)"
              >
                {labelVal}
              </text>
            </g>
          )
        })}

        <path d={areaPath} fill={`url(#area-${uid})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          filter={`url(#glow-${uid})`}
        />

        {activePt && (
          <line
            x1={activePt.x}
            x2={activePt.x}
            y1={pad.top}
            y2={pad.top + innerH}
            stroke={color}
            strokeOpacity="0.35"
            strokeDasharray="3 3"
          />
        )}

        {coords.map((pt, i) => {
          const isHovered = hoveredIdx === i
          const showLabel = data.length <= 10 || i % 2 === 0 || i === data.length - 1
          return (
            <g
              key={pt.label + i}
              onMouseEnter={() => setHoveredIdx(i)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={pt.x - innerW / Math.max(data.length * 2, 1)}
                y={pad.top}
                width={innerW / Math.max(data.length, 1)}
                height={innerH}
                fill="transparent"
              />
              {(showDots || isHovered) && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5 : 2.5}
                  fill={isHovered ? '#ffffff' : color}
                  stroke={color}
                  strokeWidth={isHovered ? 2.5 : 0}
                />
              )}
              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isHovered ? 'var(--on-surface)' : 'var(--on-surface-variant)'}
                  fontFamily="var(--font-mono)"
                >
                  {pt.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {activePt && (
        <div
          className="c-chart-tooltip"
          style={{
            left: `${(activePt.x / width) * 100}%`,
            top: `${(activePt.y / height) * 100}%`,
          }}
        >
          <div style={{ color: 'var(--on-surface-variant)', fontSize: '10.5px' }}>{activePt.label}</div>
          <div style={{ fontWeight: 700, color }}>
            {activePt.value}
            {unit}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Circular Glowing Radial Gauge (matches Video Frames 00:00, 00:02, 00:10).
 */
export function RadialGauge({
  value = 82,
  label = 'AI Mastery',
  sublabel = 'Goal completion',
  size = 168,
  color = '#7c3aed',
}) {
  const uid = useId().replace(/:/g, '')
  const clamped = Math.max(0, Math.min(100, value))
  const strokeWidth = 12
  const r = (size - strokeWidth * 2) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - clamped / 100)

  return (
    <div className="c-gauge__ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${clamped}%`}>
        <defs>
          <linearGradient id={`gauge-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f0abfc" />
            <stop offset="50%" stopColor="#d946ef" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
          <filter id={`gauge-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#gauge-${uid})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          filter={`url(#gauge-glow-${uid})`}
          style={{ transition: 'stroke-dashoffset 500ms ease' }}
        />
      </svg>
      <div className="c-gauge__center">
        <span className="c-gauge__pct">{clamped}%</span>
        <span className="c-gauge__sub">{sublabel}</span>
      </div>
    </div>
  )
}

/**
 * Study Activity Heatmap (matches Video Frame 00:02 "Conversation heatmap").
 */
export function ActivityHeatmap({ rows = [], cols = [] }) {
  const [hovered, setHovered] = useState(null)

  return (
    <div className="c-heatmap">
      {rows.map((row) => (
        <div key={row.day} className="c-heatmap__grid">
          <span className="c-heatmap__day">{row.day}</span>
          {row.cells.map((level, idx) => (
            <div
              key={`${row.day}-${idx}`}
              className={`c-heatmap__cell c-heatmap__cell--${level}`}
              title={`${row.day} · ${cols[idx] || `Slot ${idx + 1}`}: ${level * 25} min`}
              onMouseEnter={() =>
                setHovered(`${row.day} · ${cols[idx] || `Slot ${idx + 1}`} — ${level * 25} mins focused`)
              }
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </div>
      ))}
      <div className="c-heatmap__axis">
        <span />
        {cols.map((c, i) => (
          <span key={c + i}>{i % 2 === 0 ? c : ''}</span>
        ))}
      </div>
      <div className="c-heatmap__legend">
        <span>{hovered || 'Hover any cell to inspect focused study minutes'}</span>
        <div className="c-heatmap__swatches">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className={`c-heatmap__swatch c-heatmap__cell--${lvl}`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  )
}

/**
 * Multi-segment Status Donut Chart (matches Video Frame 00:02 "Order status").
 */
export function StatusDonutChart({ segments = [], totalLabel = 'Total' }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1
  const size = 150
  const strokeWidth = 18
  const r = (size - strokeWidth) / 2
  const circ = 2 * Math.PI * r

  const arcs = segments.reduce((acc, seg) => {
    const prevOffset = acc.length ? acc[acc.length - 1].nextOffset : 0
    const frac = seg.value / total
    const len = frac * circ
    acc.push({
      ...seg,
      dashArray: `${Math.max(len - 3, 0)} ${circ}`,
      dashOffset: -prevOffset,
      nextOffset: prevOffset + len,
    })
    return acc
  }, [])

  return (
    <div className="c-donut-layout">
      <div className="c-donut-ring">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Status breakdown chart">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(148, 163, 184, 0.12)"
            strokeWidth={strokeWidth}
          />
          {arcs.map((seg) => (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="c-gauge__center">
          <span className="c-gauge__pct" style={{ fontSize: '24px' }}>
            {total}
          </span>
          <span className="c-gauge__sub">{totalLabel}</span>
        </div>
      </div>

      <div className="c-donut-list">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100)
          return (
            <div key={seg.label} className="c-donut-item">
              <div className="c-donut-item__left">
                <span className="c-donut-dot" style={{ background: seg.color }} />
                <span>{seg.label}</span>
              </div>
              <div className="c-donut-item__right">
                <span style={{ color: 'var(--on-surface)', fontWeight: 600 }}>{seg.value}</span>
                <span style={{ color: 'var(--on-surface-variant)' }}>{pct}%</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Glowing Vertical Bar Chart with optional trendline overlay (matches Video Frames 00:04, 00:06, 00:08).
 */
export function MultiBarChart({
  data = [],
  height = 195,
  unit = '',
  showTrend = false,
}) {
  const uid = useId().replace(/:/g, '')
  const [hoveredIdx, setHoveredIdx] = useState(null)

  if (!data.length) return null

  const width = 560
  const pad = { top: 18, right: 14, bottom: 28, left: 34 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const maxVal = Math.max(...data.map((d) => d.value), 1) * 1.15
  const slotW = innerW / data.length
  const barW = Math.min(26, Math.max(10, slotW * 0.56))

  const bars = data.map((d, i) => {
    const cx = pad.left + slotW * i + slotW / 2
    const barH = (d.value / maxVal) * innerH
    const y = pad.top + innerH - barH
    return { ...d, cx, x: cx - barW / 2, y, barH }
  })

  const trendPath = showTrend
    ? bars.map((b, i) => `${i === 0 ? 'M' : 'L'} ${b.cx} ${b.y}`).join(' ')
    : ''

  const activeBar = hoveredIdx !== null ? bars[hoveredIdx] : null

  return (
    <div className="c-chart-wrap" onMouseLeave={() => setHoveredIdx(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="c-chart-svg" role="img" aria-label="Bar chart">
        <defs>
          <linearGradient id={`bar-em-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e879f9" />
            <stop offset="100%" stopColor="#a21caf" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id={`bar-cy-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id={`bar-am-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d8b4fe" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((lvl) => {
          const y = pad.top + innerH * (1 - lvl)
          return (
            <g key={lvl}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(148, 163, 184, 0.13)"
                strokeDasharray="3 4"
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="var(--on-surface-variant)"
                fontFamily="var(--font-mono)"
              >
                {Math.round(maxVal * lvl)}
              </text>
            </g>
          )
        })}

        {bars.map((b, i) => {
          const fillId =
            b.tone === 'cyan'
              ? `url(#bar-cy-${uid})`
              : b.tone === 'amber'
                ? `url(#bar-am-${uid})`
                : `url(#bar-em-${uid})`
          const isHovered = hoveredIdx === i
          return (
            <g key={b.label + i} onMouseEnter={() => setHoveredIdx(i)} style={{ cursor: 'pointer' }}>
              <rect
                x={b.x}
                y={b.y}
                width={barW}
                height={Math.max(b.barH, 3)}
                rx="4"
                fill={fillId}
                opacity={hoveredIdx === null || isHovered ? 1 : 0.62}
              />
              <text
                x={b.cx}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                fill={isHovered ? 'var(--on-surface)' : 'var(--on-surface-variant)'}
                fontFamily="var(--font-mono)"
              >
                {b.label}
              </text>
            </g>
          )
        })}

        {showTrend && trendPath && (
          <path
            d={trendPath}
            fill="none"
            stroke="#f0abfc"
            strokeWidth="2"
            strokeDasharray="4 3"
            opacity="0.9"
          />
        )}
      </svg>

      {activeBar && (
        <div
          className="c-chart-tooltip"
          style={{
            left: `${(activeBar.cx / width) * 100}%`,
            top: `${(activeBar.y / height) * 100}%`,
          }}
        >
          <div style={{ color: 'var(--on-surface-variant)', fontSize: '10.5px' }}>{activeBar.fullLabel || activeBar.label}</div>
          <div style={{ fontWeight: 700, color: '#f0abfc' }}>
            {activeBar.value}
            {unit}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Horizontal LED-style Segmented Meter (matches Video Frames 00:06 & 00:08).
 */
export function SegmentedMeter({ label, valueText, percent = 65, tone = 'emerald', ticks = 24 }) {
  const filled = Math.round((Math.max(0, Math.min(100, percent)) / 100) * ticks)
  return (
    <div className="c-meter">
      <div className="c-meter__top">
        <span className="c-meter__label">{label}</span>
        <span className="c-meter__val">
          {valueText} · <strong style={{ color: 'var(--on-surface)' }}>{Math.round(percent)}%</strong>
        </span>
      </div>
      <div className="c-meter__ticks" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
        {Array.from({ length: ticks }).map((_, idx) => (
          <span
            key={idx}
            className={`c-meter__tick${idx < filled ? ` c-meter__tick--${tone}` : ''}`}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * Compact Inline Sparkline for attribution tables (matches Video Frame 00:04).
 */
export function MiniSparkline({ points = [], color = '#d946ef' }) {
  if (points.length < 2) return null
  const w = 84
  const h = 24
  const max = Math.max(...points)
  const min = Math.min(...points)
  const span = max - min || 1

  const d = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w
      const y = h - 3 - ((v - min) / span) * (h - 6)
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
