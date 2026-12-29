// The sections that the student marked as full. It is the student's own note.
export default function FullList({ offers, onUndo }) {
  if (!offers.length) return null
  return (
    <section className="full-list" aria-label="You marked this as full">
      <h2>You marked this as full</h2>
      <p className="muted small">This is your own note, not live seat data. Your plans leave {offers.length === 1 ? 'this section' : 'these sections'} out.</p>
      <ul>
        {offers.map((o) => (
          <li key={o.id}>
            <span><b>{o.course}</b>, section {o.section}</span>
            <button type="button" className="btn small" onClick={() => onUndo(o)} aria-label={`Undo, ${o.course} section ${o.section} is not full`}>Undo</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
