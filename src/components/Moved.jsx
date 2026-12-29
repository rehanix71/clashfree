// The old and new places of classes that changed after a new version.
export default function Moved({ moved, onAccept, label, isOut }) {
  if (!moved.length) return null
  return (
    <div className="moved small">
      <p className="strong">{moved.length === 1 ? 'One class has changed:' : `${moved.length} classes have changed:`}</p>
      <ul>
        {moved.map((m) => <li key={`${m.id}${m.name}${m.from}${m.to}`}><b>{m.name}, {m.section}</b><span>{m.from ?? 'New class'} → {m.to ?? 'Removed'}</span>{isOut?.(m.id) && <span>This section is no longer in your timetable, because it does not fit.</span>}</li>)}
      </ul>
      <button type="button" className="btn small" onClick={onAccept} aria-label={label}>Accept changes</button>
    </div>
  )
}
