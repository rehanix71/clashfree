import { X } from 'lucide-react'
import { fullName } from '../lib/courseInfo.js'
import { breaksFilters, joinAnd, otherSections } from '../lib/timetable.js'

const LABEL = { swap: 'Swap', clash: 'Clash', full: 'Undo' }

// One class of a plan, and the other sections of its course. onClose is only for the
// panel beside the week: in a window, Dialog has its own title and X.
export default function SwapPanel({ offer, plan, table, courses, fullIds, filters, colour, onSwap, onFull, onUndo, onClose, headRef }) {
  const { days, offers } = table
  const others = otherSections(offer, plan, offers, courses, fullIds)
  const times = (o) => o.meetings.map((m) => `${m.isLab ? 'Lab ' : ''}${days[m.day].slice(0, 3)} ${m.start}`).join(', ')
  const rooms = [...new Set(offer.meetings.map((m) => m.room).filter(Boolean))]
  const act = { swap: onSwap, full: onUndo }

  return (
    <div className="swap">
      {onClose && (
        <div className="dialog-head">
          <h2 ref={headRef} tabIndex={-1}><span className={`dot ${colour(offer.course)}`} />{offer.course}</h2>
          <button type="button" className="icon-btn plain" onClick={onClose} aria-label="Close"><X size={20} aria-hidden="true" /></button>
        </div>
      )}
      {fullName(offer.course) && <p className="strong">{fullName(offer.course)}</p>}
      <p className="muted small">Section {offer.section}{rooms.length > 0 && `, room ${joinAnd(rooms)}`}</p>
      <p className="muted small">{times(offer)}</p>
      <button type="button" className="btn full" onClick={() => onFull(offer)}>This section is full, find another</button>
      <p className="muted small">This is only your own note. The app cannot see live seats.</p>
      <h3>Other sections</h3>
      {!others.length && <p className="muted">There is no other section of this course.</p>}
      <ul className="others">
        {others.map(({ offer: o, action, withCourse, at }) => (
          <li key={o.id}>
            <div className="grow">
              <b>{o.section}</b>
              <p className="muted small">{times(o)}</p>
              {action === 'clash' && <p className="small strong">Clashes with {withCourse} on {days[at.day]} at {at.start}</p>}
              {action === 'full' && <p className="small strong">You marked this as full</p>}
              {action === 'swap' && breaksFilters(o, filters) && <p className="small strong">Fits, but not your filters</p>}
            </div>
            <button type="button" className={`btn ${action === 'swap' ? 'primary' : action === 'clash' ? 'soft' : ''}`} disabled={action === 'clash'} onClick={() => act[action]?.(o)} aria-label={`${LABEL[action]} ${o.course}, section ${o.section}`}>{LABEL[action]}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
