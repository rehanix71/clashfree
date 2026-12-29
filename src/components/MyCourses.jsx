import { useRef } from 'react'
import { ChevronDown, Plus, X } from 'lucide-react'
import { readChoice } from '../lib/courseInfo.js'
import { choiceLabel, semestersOf } from '../lib/timetable.js'

// The chosen courses, with the section each one has in the timetable on the page.
// shown: the sections of that timetable. none: the text for a course without one.
export default function MyCourses({ courses, offers, shown, none, colour, onAdd, onRemove, onSemester }) {
  const add = useRef(null)
  // The pressed button goes away, so the keyboard focus moves to "Add course".
  const remove = (name) => { onRemove(name); add.current.focus({ preventScroll: true }) }
  return (
    <section className="courses" aria-label="Your courses">
      <div className="courses-head"><h2>Your courses</h2><span>{courses.length} chosen</span></div>
      <ul>
        {courses.map((choice) => {
          const name = readChoice(choice).course
          const label = choiceLabel(choice, offers)
          const section = shown.find((o) => o.course === name)?.section
          return (
            <li key={name}>
              <span className={`dot ${colour(name)}`} />
              <span className="grow"><b>{name}</b><span>{section ? `Section ${section}` : none}</span></span>
              {label !== name && semestersOf(name, offers).length > 0 && (
                <button type="button" className="sem" onClick={() => onSemester(name)} aria-label={`${label}. Change the semester`}>{label.slice(name.length + 2)}<ChevronDown size={14} aria-hidden="true" /></button>
              )}
              <button type="button" className="icon-btn plain" onClick={() => remove(name)} aria-label={`Remove ${name}`}><X size={16} aria-hidden="true" /></button>
            </li>
          )
        })}
      </ul>
      <button type="button" className="btn full" ref={add} onClick={onAdd}><Plus size={17} aria-hidden="true" />Add course</button>
    </section>
  )
}
