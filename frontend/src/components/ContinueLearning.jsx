import { useState } from 'react'
import Icon from './Icon.jsx'
import { materials as defaultMaterials } from '../data/dashboardData.js'

const [defaultFeatured, ...defaultOthers] = defaultMaterials

function Progress({ value, color, label }) {
  return (
    <>
      <div
        className="progress"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} progress`}
      >
        <div
          className="progress__fill"
          style={{
            width: `${value}%`,
            background: color === 'amber' ? 'var(--soft-amber)' : 'var(--muted-botanical-green)',
          }}
        />
      </div>
      <span className="t-mono c-surface">{value}%</span>
    </>
  )
}

function FeaturedMaterial({ material, isSelected, onSelect, onOpen }) {
  return (
    <article
      className={`material material--featured${isSelected ? ' is-selected' : ''}`}
      tabIndex={0}
      aria-label={`${material.title} study material`}
      onClick={() => onSelect(material.id)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onSelect(material.id)
        }
      }}
    >
      <div className="material__strip">
        <div className="material__strip-left">
          <Icon name="bookmark" size={16} className="c-primary" />
          <span className="t-label-md c-surface">
            {material.sessionLabel || 'Current Session · Page 14 of 19'}
          </span>
        </div>
        <span className="t-mono c-variant">{material.accessedLabel || 'Accessed 2h ago'}</span>
      </div>

      <div className="material__body">
        <div className="material__top">
          <div className="material__text">
            <span className="badge badge--primary t-label-md">{material.kind}</span>
            <h3 className="t-headline-md c-surface">{material.title}</h3>
            <p className="t-body-md c-variant">{material.description}</p>
          </div>
          <button
            type="button"
            className="continue-btn continue-btn--lead t-label-lg focus-ring-offset"
            onClick={(event) => {
              event.stopPropagation()
              onSelect(material.id)
              onOpen(material)
            }}
          >
            <span>{material.summaryData ? 'View summary' : 'Resume notes'}</span>
            <Icon name="arrow_forward" size={18} />
          </button>
        </div>

        <div className="progress-row">
          <Progress value={material.progress} color={material.progressColor} label={material.title} />
        </div>
      </div>
    </article>
  )
}

function CompactMaterial({ material, isSelected, onSelect, onOpen }) {
  return (
    <article
      className={`material material--compact${isSelected ? ' is-selected' : ''}`}
      tabIndex={0}
      aria-label={`${material.title} study material`}
      onClick={() => onSelect(material.id)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onSelect(material.id)
        }
      }}
    >
      <div className="tool-card__body">
        <div className="material__meta-row">
          <span className={`badge badge--${material.badge || 'primary'} t-label-md`}>{material.kind}</span>
          <span className="t-mono c-variant">{material.date || 'Just now'}</span>
        </div>
        <h3 className="t-title-lg c-surface">{material.title}</h3>
        <p className="t-body-sm c-variant">{material.description}</p>
      </div>

      <div className="material__footer">
        <div className="progress-row">
          <Progress value={material.progress} color={material.progressColor} label={material.title} />
        </div>
        <button
          type="button"
          className="continue-btn continue-btn--wide t-label-lg focus-ring"
          onClick={(event) => {
            event.stopPropagation()
            onSelect(material.id)
            onOpen(material)
          }}
        >
          <span>{material.summaryData ? 'View summary' : 'Continue'}</span>
          <Icon name="arrow_forward" size={18} />
        </button>
      </div>
    </article>
  )
}

export default function ContinueLearning({ uploadedMaterials = [], onAddPdf }) {
  const allMaterials = [...uploadedMaterials, defaultFeatured, ...defaultOthers]
  const featured = allMaterials[0]
  const others = allMaterials.slice(1)

  const [selectedId, setSelectedId] = useState(featured.id)
  const [openedMaterial, setOpenedMaterial] = useState(null)
  const [showAllHint, setShowAllHint] = useState(false)

  const activeId = allMaterials.some((m) => m.id === selectedId) ? selectedId : featured.id

  return (
    <section className="continue" aria-labelledby="continue-heading">
      <div className="section-head">
        <h2 id="continue-heading" className="t-headline-lg c-surface">
          Continue learning
        </h2>
        <button
          type="button"
          className="continue__link t-label-lg c-primary focus-ring"
          onClick={() => setShowAllHint((prev) => !prev)}
        >
          All materials ({allMaterials.length})
        </button>
      </div>

      {showAllHint && (
        <div className="notice notice--info" role="status" aria-live="polite">
          <Icon name="library_books" size={18} className="c-primary" />
          <div className="notice__body">
            <span className="t-body-sm c-surface">
              Showing all {allMaterials.length} study materials in your workspace. Upload any PDF or TXT
              file to add it here automatically.
            </span>
            <button
              type="button"
              className="btn btn--secondary notice__btn t-label-md focus-ring"
              onClick={onAddPdf}
            >
              Add PDF
            </button>
          </div>
        </div>
      )}

      <div className="continue__list">
        <FeaturedMaterial
          material={featured}
          isSelected={activeId === featured.id}
          onSelect={setSelectedId}
          onOpen={setOpenedMaterial}
        />
        <div className="continue__pair">
          {others.map((material) => (
            <CompactMaterial
              key={material.id}
              material={material}
              isSelected={activeId === material.id}
              onSelect={setSelectedId}
              onOpen={setOpenedMaterial}
            />
          ))}
        </div>
      </div>

      {openedMaterial && (
        <div className="card material-reader" role="region" aria-live="polite" aria-label={openedMaterial.title}>
          <div className="response__head">
            <span className="t-title-md c-primary">{openedMaterial.title}</span>
            <button
              type="button"
              className="response__close focus-ring"
              aria-label="Close material preview"
              onClick={() => setOpenedMaterial(null)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          {openedMaterial.summaryData ? (
            <div className="material-reader__content">
              <p className="t-label-md c-variant">Short Summary</p>
              <p className="t-body-md c-surface material-reader__pre">
                {openedMaterial.summaryData.short_summary}
              </p>
              <p className="t-label-md c-variant">Detailed Summary</p>
              <p className="t-body-sm c-variant material-reader__pre">
                {openedMaterial.summaryData.detailed_summary}
              </p>
            </div>
          ) : (
            <div className="material-reader__content">
              <p className="t-body-md c-variant">{openedMaterial.description}</p>
              <p className="t-body-sm c-variant">
                Upload your PDF or TXT notes for <strong>{openedMaterial.title}</strong> to extract and
                generate live short and detailed summaries.
              </p>
              <button
                type="button"
                className="btn btn--primary notice__btn t-label-md focus-ring-offset"
                onClick={onAddPdf}
              >
                <Icon name="picture_as_pdf" size={16} />
                <span>Add PDF to summarize</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
