import { useState } from 'react'
import Icon from './Icon.jsx'
import TaskCheckbox from './TaskCheckbox.jsx'
import { focusTasks as initialTasks } from '../data/dashboardData.js'

function TodaysFocus() {
  const [tasks, setTasks] = useState(initialTasks)
  const doneCount = tasks.filter((task) => task.done).length

  const toggle = (id) =>
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    )

  return (
    <aside className="card focus" aria-labelledby="todays-focus-heading">
      <div className="focus__head">
        <div className="focus__title">
          <span className="dot dot--green" aria-hidden="true" />
          <h2 id="todays-focus-heading" className="t-label-md c-variant">
            Today&rsquo;s Focus
          </h2>
        </div>
        <span className="t-mono c-primary" aria-live="polite">
          {doneCount} / {tasks.length} done
        </span>
      </div>

      <div className="focus__goal">
        <p className="t-title-md c-surface">DBMS · Normalization &amp; BCNF</p>
        <p className="t-body-sm c-variant">Goal: Complete Ch. 7 functional dependencies before Friday.</p>
      </div>

      <ul className="focus__list" aria-label="Today's study goals">
        {tasks.map((task) => (
          <li key={task.id}>
            <TaskCheckbox label={task.label} checked={task.done} onChange={() => toggle(task.id)} />
          </li>
        ))}
      </ul>
    </aside>
  )
}

function getFirstName(fullName) {
  if (!fullName || !fullName.trim()) return ''
  return fullName.trim().split(/\s+/)[0]
}

export default function WelcomeSection({
  user,
  onLogout,
  isLoggingOut = false,
  onStartLearning,
  onAddPdf,
  onExploreLibrary,
}) {
  const firstName = getFirstName(user?.full_name)
  const greeting = firstName ? `Welcome back, ${firstName}` : 'Welcome back'

  return (
    <section className="welcome" aria-labelledby="welcome-heading">
      <div className="welcome__top">
        <div className="welcome__eyebrow">
          <span className="dot dot--amber" aria-hidden="true" />
          <span className="t-label-md c-variant">{greeting} · The Learning Studio</span>
        </div>

        {onLogout && (
          <button
            type="button"
            className="btn btn--secondary welcome__logout t-label-md focus-ring"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <Icon name="logout" size={16} />
            <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
          </button>
        )}
      </div>

      <div className="welcome__grid">
        <div className="welcome__copy">
          <h1 id="welcome-heading" className="t-display c-surface balance">
            Make space for better learning.
          </h1>

          <p className="t-body-lg c-variant welcome__lead">
            Your ideas, study materials and learning tools — all in one place.
          </p>

          <div className="welcome__actions">
            <button
              type="button"
              className="btn btn--primary t-label-lg focus-ring-offset"
              onClick={onStartLearning}
            >
              <span>Start learning</span>
              <Icon name="arrow_forward" size={18} />
            </button>
            <button
              type="button"
              className="btn btn--secondary t-label-lg focus-ring-offset"
              onClick={onAddPdf}
            >
              <Icon name="picture_as_pdf" size={18} className="c-primary" />
              <span>Add PDF</span>
            </button>
            <button
              type="button"
              className="btn btn--secondary t-label-lg focus-ring-offset"
              onClick={onExploreLibrary}
            >
              <span>Explore your library</span>
            </button>
          </div>
        </div>

        <TodaysFocus />
      </div>
    </section>
  )
}
