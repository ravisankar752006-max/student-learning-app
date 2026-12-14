// A labelled checkbox whose text is struck through when checked.
export default function TaskCheckbox({ label, checked, onChange }) {
  return (
    <label className="task-label">
      <input type="checkbox" className="checkbox" checked={checked} onChange={onChange} />
      <span className={`task-label__text t-body-sm${checked ? ' is-done' : ''}`}>{label}</span>
    </label>
  )
}
