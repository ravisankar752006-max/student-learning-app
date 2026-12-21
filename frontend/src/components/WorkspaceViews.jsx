import Icon from './Icon.jsx'
import NotesSummarizer from './NotesSummarizer.jsx'
import ContinueLearning from './ContinueLearning.jsx'
import UpcomingTasks from './UpcomingTasks.jsx'
import LearningActivity from './LearningActivity.jsx'
import InteractiveLearningStudio from './InteractiveLearningStudio.jsx'

function WorkspaceHeader({ badge, icon, title, description, onBackHome }) {
  return (
    <header className="workspace__head">
      <div className="workspace__head-copy">
        <div className="workspace__badge-row">
          <span className="icon-box badge--primary">
            <Icon name={icon} />
          </span>
          <span className="badge badge--primary t-label-md">{badge}</span>
        </div>
        <h1 className="t-display c-surface balance">{title}</h1>
        <p className="t-body-lg c-variant">{description}</p>
      </div>
      <button
        type="button"
        className="btn btn--secondary t-label-lg focus-ring-offset workspace__back"
        onClick={onBackHome}
      >
        <Icon name="arrow_back" size={18} />
        <span>Back to Home</span>
      </button>
    </header>
  )
}

export function NotesSummarizerView({ fileInputRef, onSummaryReady, onBackHome }) {
  return (
    <div className="workspace" aria-label="Notes Summarizer workspace">
      <WorkspaceHeader
        badge="Active Workspace"
        icon="summarize"
        title="Notes Summarizer"
        description="Upload a PDF or TXT study document to generate dynamic short and detailed summaries."
        onBackHome={onBackHome}
      />
      <NotesSummarizer fileInputRef={fileInputRef} onSummaryReady={onSummaryReady} />
    </div>
  )
}

export function LibraryView({ uploadedMaterials, onAddPdf, onBackHome }) {
  return (
    <div className="workspace" aria-label="My Library workspace">
      <WorkspaceHeader
        badge="Study Materials"
        icon="library_books"
        title="My Library"
        description="Browse your study materials and review summaries generated during this session."
        onBackHome={onBackHome}
      />
      <ContinueLearning uploadedMaterials={uploadedMaterials} onAddPdf={onAddPdf} />
    </div>
  )
}

export function PlannedWorkspaceView({
  workspaceLabel,
  icon,
  title,
  description,
  plannedDetail,
  onOpenSummarizer,
  onBackHome,
}) {
  return (
    <div className="workspace" aria-label={`${workspaceLabel} workspace`}>
      <WorkspaceHeader
        badge="Planned Module"
        icon={icon}
        title={title}
        description={description}
        onBackHome={onBackHome}
      />

      <section className="card planned-card" aria-labelledby="planned-heading">
        <div className="planned-card__head">
          <span className="icon-box badge--tertiary">
            <Icon name={icon} />
          </span>
          <span className="badge badge--tertiary t-label-md">Coming Soon</span>
        </div>
        <h2 id="planned-heading" className="t-headline-md c-surface">
          {title} is planned for a future stage
        </h2>
        <p className="t-body-md c-variant">{plannedDetail}</p>
        <div className="planned-card__actions">
          <button
            type="button"
            className="btn btn--primary t-label-lg focus-ring-offset"
            onClick={onOpenSummarizer}
          >
            <Icon name="summarize" size={18} />
            <span>Open Notes Summarizer</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary t-label-lg focus-ring-offset"
            onClick={onBackHome}
          >
            <span>Return to Dashboard</span>
          </button>
        </div>
      </section>
    </div>
  )
}

export function StudyPlannerView({ onBackHome }) {
  return (
    <div className="workspace" aria-label="Study Planner workspace">
      <WorkspaceHeader
        badge="Study Organization"
        icon="calendar_today"
        title="Study Planner"
        description="Track your upcoming study tasks and review this week's learning activity."
        onBackHome={onBackHome}
      />
      <div className="planner-grid">
        <UpcomingTasks />
        <LearningActivity />
      </div>
    </div>
  )
}

export function InteractiveStudioView({ session, onSessionChange, inputRef, onBackHome }) {
  return (
    <div className="workspace" aria-label="Interactive Learning Studio workspace">
      <WorkspaceHeader
        badge="AI Q&A + Interactive Quiz"
        icon="auto_awesome"
        title="Interactive Learning Studio"
        description="Upload your study notes to ask grounded questions, generate interactive multiple-choice quizzes, and review missed concepts in one continuous session."
        onBackHome={onBackHome}
      />
      <InteractiveLearningStudio
        session={session}
        onSessionChange={onSessionChange}
        inputRef={inputRef}
      />
    </div>
  )
}
