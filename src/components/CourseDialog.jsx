import { useState } from 'react'
import { fieldOf, FIELDS, fullName, matchesSearch, readChoice } from '../lib/courseInfo.js'
import { groupBy, joinAnd, semestersOf } from '../lib/timetable.js'
import Dialog from './Dialog.jsx'

const semesterText = (list) => (list.length ? `Semester ${joinAnd(list)}` : 'Semester not known')

export default function CourseDialog({ offers, selected, colour, onToggle, onClose }) {
  const [text, setText] = useState('')
  const [only, setOnly] = useState('')
  const semesters = [...new Set(offers.map((o) => o.semester))].sort((a, b) => (a ?? 99) - (b ?? 99))
  const chosen = selected.map((c) => readChoice(c).course)
  const query = text.trim().toLowerCase()
  const startsWith = (name) => Number(query !== '' && name.toLowerCase().startsWith(query))
  // One row for each course, also when it is in two semesters.
  const courses = [...groupBy(offers, (o) => o.course)]
    .filter(([name, list]) => matchesSearch(name, query) && (only === '' || list.some((o) => String(o.semester) === only)))
    // Short names that start with the search text come first: "UX" before "Linux".
    .sort(([a], [b]) => startsWith(b) - startsWith(a) || a.localeCompare(b))

  return (
    <Dialog title="Choose your courses" onClose={onClose}>
      <div className="course-filters">
        <label className="field">Search
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="For example UX" />
        </label>
        <label className="field">Semester
          <select value={only} onChange={(e) => setOnly(e.target.value)}>
            <option value="">All</option>
            {semesters.map((s) => <option key={String(s)} value={String(s)}>{s ?? 'Not known'}</option>)}
          </select>
        </label>
      </div>
      <ul className="course-list" aria-label="Courses">
        {courses.map(([name, list]) => (
          <li key={name}>
            <label>
              <input type="checkbox" checked={chosen.includes(name)} onChange={() => onToggle(name)} />
              <span className={`dot ${colour(name)}`} />
              <span className="grow">{name}{fullName(name) && <span className="full-name"> {fullName(name)}</span>}</span>
              <span className="muted"><span><i>{semesterText(semestersOf(name, offers))},</i> <i>{list.length} {list.length === 1 ? 'section' : 'sections'}</i></span><span>{FIELDS[fieldOf(name)]}</span></span>
            </label>
          </li>
        ))}
      </ul>
      {!courses.length && <p className="muted">No course has this name here. Try the short name, such as UX.</p>}
      <button type="button" className="btn primary full" onClick={onClose}>Done, {selected.length} chosen</button>
    </Dialog>
  )
}
