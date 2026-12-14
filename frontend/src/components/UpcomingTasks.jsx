import { useState } from 'react'
import TaskCheckbox from './TaskCheckbox.jsx'
import { upcomingTasks } from '../data/dashboardData.js'

export default function UpcomingTasks() {
  const [checked, setChecked] = useState({})

  const toggle = (id) => setChecked((current) => ({ ...current, [id]: !current[id] }))
  const remainingCount = upcomingTasks.filter((task) => !checked[task.id]).length

  return (
    <section id="upcoming-tasks" className="card upcoming" aria-labelledby="upcoming-tasks-heading">
      <div className="section-head">
        <h2 id="upcoming-tasks-heading" className="t-title-lg c-surface">
          Upcoming study tasks
        </h2>
        <span className="t-mono c-variant" aria-live="polite">
          {remainingCount} queued
        </span>
      </div>

      <ul className="upcoming__list" aria-label="Upcoming study tasks">
        {upcomingTasks.map((task) => (
          <li key={task.id} className="upcoming__item">
            <TaskCheckbox
              label={task.label}
              checked={Boolean(checked[task.id])}
              onChange={() => toggle(task.id)}
            />
            <span className={`t-mono upcoming__time${task.soon ? ' upcoming__time--soon' : ''}`}>
              {task.time}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
