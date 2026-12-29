import { Trash2 } from 'lucide-react'
import { checkSaved, movedClasses } from '../lib/timetable.js'
import Dialog from './Dialog.jsx'
import Moved from './Moved.jsx'

const label = (id) => id.replace('|', ' ')

export default function SavedDialog({ saved, table, fullIds, onOpen, onCompare, onAccept, onDelete, onClose }) {
  return (
    <Dialog title="Saved timetables" onClose={onClose}>
      {!saved.length && <p className="muted">Nothing saved yet. Find a plan you like and press "Save plan".</p>}
      <ul className="saved">
        {saved.map((s) => {
          const check = checkSaved(s.ids, table.offers)
          const moved = movedClasses(s, table)
          const full = s.ids.filter((id) => fullIds.includes(id))
          return (
            <li key={s.number}>
              <div className="grow"><b>Timetable {s.number}</b>
                <p className="muted small">{s.ids.map(label).join(', ')}</p>
                {check.missing.length > 0 && <p className="small strong">No longer in the file: {check.missing.map(label).join(', ')}</p>}
                {check.clash && <p className="small strong">This timetable now has a clash.</p>}
                {check.twice.length > 0 && <p className="small strong">The same course is in this timetable twice: {check.twice.join(', ')}</p>}
                {full.length > 0 && <p className="small strong">You marked as full: {full.map(label).join(', ')}</p>}
                <Moved moved={moved} onAccept={() => onAccept(s)} label={`Accept the changes in Timetable ${s.number}`} />
              </div>
              <button type="button" className="btn" disabled={!check.ok} onClick={() => onOpen(s.ids, s.classes)} aria-label={`Open Timetable ${s.number}`}>Open</button>
              <button type="button" className="icon-btn plain" onClick={() => onDelete(s)} aria-label={`Delete Timetable ${s.number}`}><Trash2 size={19} aria-hidden="true" /></button>
            </li>
          )
        })}
      </ul>
      {saved.length > 1 && <button type="button" className="btn full" onClick={onCompare}>Compare two timetables</button>}
    </Dialog>
  )
}
