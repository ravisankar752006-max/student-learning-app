import { weeklyActivity, recentTopics } from '../data/dashboardData.js'

export default function LearningActivity() {
  return (
    <section className="activity" aria-labelledby="activity-heading">
      <div className="section-head">
        <h2 id="activity-heading" className="t-headline-lg c-surface">
          Learning activity
        </h2>
        <span className="t-mono c-variant">This week</span>
      </div>

      <div className="card activity__card">
        <div className="rhythm">
          <div className="rhythm__head">
            <span className="t-title-md c-surface">Weekly study rhythm</span>
            <span className="t-mono c-primary">11.5 hrs</span>
          </div>

          <div className="rhythm__bars" role="img" aria-label="Weekly study hours from Monday to Sunday">
            {weeklyActivity.map((entry) => (
              <div className="rhythm__day" key={entry.label}>
                <div
                  className={`rhythm__bar rhythm__bar--${entry.tone}`}
                  style={{ height: `${entry.height}%` }}
                  title={entry.label}
                />
                <span className={`t-label-md ${entry.today ? 'c-surface' : 'c-variant'}`}>{entry.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="divider" role="separator" />

        <div className="stats">
          <div className="stat">
            <span className="t-label-md c-variant">Completed tasks</span>
            <div className="stat__value">
              <span className="t-headline-lg c-surface tabular">14</span>
              <span className="t-body-sm c-variant tabular">/ 18 tasks</span>
            </div>
          </div>
          <div className="stat">
            <span className="t-label-md c-variant">Study progress</span>
            <div className="stat__value">
              <span className="t-headline-lg c-primary tabular">68%</span>
              <span className="t-body-sm c-variant">of term</span>
            </div>
          </div>
        </div>

        <div className="topics">
          <span className="t-title-md c-surface">Recently explored topics</span>
          <div className="topics__list">
            {recentTopics.map((topic) => (
              <span key={topic} className="chip t-body-sm">
                {topic}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
