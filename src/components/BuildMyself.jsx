import { useEffect, useRef, useState } from 'react'
import { readChoice } from '../lib/courseInfo.js'
import { changeOf, inChosenSemester, offerStatus } from '../lib/timetable.js'
import { useNarrow } from '../lib/usePhone.js'
import Dialog from './Dialog.jsx'
import Moved from './Moved.jsx'
import ShareButton from './ShareButton.jsx'
import Week from './Week.jsx'

const LABEL = { add: 'Add', remove: 'Remove', switch: 'Switch', clash: 'Clash' }

export default function BuildMyself({ table, courses, chosen, moved, colour, legend, phone, fullIds, onChange, onAccept, onSave, onShare }) {
  const { days, slots, offers } = table
  const [picked, setPicked] = useState(null)
  const [mine, setMine] = useState(true)
  const [text, setText] = useState('')
  // Without room beside the week, the classes are in a window.
  const narrow = useNarrow()
  const main = useRef(null)
  const closedAt = useRef(null)

  const onlyMine = mine && courses.length > 0
  const myCourses = courses.map((c) => readChoice(c).course)
  // A course from the student's list shows only sections of the chosen semester.
  const visible = offers.filter((o) => inChosenSemester(o, courses) && (!onlyMine || myCourses.includes(o.course) || chosen.includes(o)))
  const at = (day, slot) => (o) => o.meetings.some((m) => m.day === day && slot >= m.from && slot <= m.to)
  const hasTeachers = offers.some((o) => o.meetings.some((m) => m.teacher))
  const query = text.trim().toLowerCase()
  const list = picked ? visible.filter(at(picked.day, picked.slot)).filter((o) => `${o.course} ${o.section} ${o.meetings.map((m) => m.teacher).join(' ')}`.toLowerCase().includes(query)) : []

  const pick = (day, slot) => {
    setPicked({ day, slot })
    setText('')
  }
  const act = (offer, action) => {
    if (action === 'remove') onChange(chosen.filter((o) => o !== offer))
    else onChange([...chosen.filter((o) => o.course !== offer.course), offer])
    if (narrow && action === 'add') close()
  }
  const close = () => { closedAt.current = picked; setPicked(null) }
  // The button that opened the panel may be gone. The one at the same time gets the keyboard focus.
  useEffect(() => {
    const at = closedAt.current
    if (picked || !at) return
    closedAt.current = null
    const here = [...main.current.querySelectorAll(`[data-day="${at.day}"]`)].find((el) => at.slot >= el.dataset.from && at.slot <= el.dataset.to)
    here?.focus({ preventScroll: true })
  }, [picked])

  const title = picked && `${days[picked.day]} at ${slots[picked.slot - 1].start}`
  const clear = <button type="button" className="btn" disabled={!chosen.length} onClick={() => { onChange([]); setPicked(null) }}>Clear</button>
  const classes = (
    <>
      <label className="field">Search
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={hasTeachers ? 'Course, section or teacher' : 'Course or section'} />
      </label>
      <ul className="offers">
        {list.map((o) => {
          const s = offerStatus(o, chosen)
          const teacher = [...new Set(o.meetings.map((m) => m.teacher).filter(Boolean))].join(', ')
          return (
            <li key={o.id} className={s.action === 'remove' ? 'offer added' : 'offer'}>
              <div className="offer-row">
                <div><b><span className={`dot ${colour(o.course)}`} />{o.course}</b><span>Section {o.section}</span></div>
                <button type="button" className={s.action === 'remove' || s.action === 'clash' ? 'btn soft' : 'btn primary'} disabled={s.action === 'clash'} onClick={() => act(o, s.action)} aria-label={`${LABEL[s.action]} ${o.course}, section ${o.section}`}>{LABEL[s.action]}</button>
              </div>
              {teacher && <p className="small">{teacher}</p>}
              <p className="muted small">{o.meetings.map((m) => `${m.isLab ? 'Lab ' : ''}${days[m.day].slice(0, 3)} ${m.start}`).join(', ')}</p>
              {fullIds.includes(o.id) && <p className="small strong">You marked this as full</p>}
              {s.action === 'clash' && <p className="small strong">Clashes with {s.withCourse} on {days[s.at.day]} at {s.at.start}</p>}
            </li>
          )
        })}
      </ul>
      {!list.length && <p className="muted">No class matches here. Try another time{onlyMine ? ' or turn off "Only my courses"' : ''}.</p>}
    </>
  )

  return (
    <>
      <div className={`view-head${phone ? ' navy' : ''}`}>
        <div><h1>My timetable</h1><p aria-live="polite">{chosen.length} {chosen.length === 1 ? 'course' : 'courses'} added, no clashes</p></div>
        <div className="actions">
          {!phone && clear}
          <ShareButton phone={phone} disabled={!chosen.length} onShare={() => onShare(chosen)} />
          <button type="button" className={`btn ${phone ? 'white' : 'primary'}`} aria-label={phone ? 'Save timetable' : undefined} disabled={!chosen.length} onClick={() => onSave(chosen)}>{phone ? 'Save' : 'Save timetable'}</button>
        </div>
      </div>
      <div className="tools">
        <label className="check"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />Only my courses</label>
        {phone && clear}
      </div>
      <Moved moved={moved} onAccept={onAccept} label="Accept the changes in my timetable" isOut={(id) => !chosen.some((o) => o.id === id)} />
      {narrow && <p className="help">{!courses.length && <b>First, choose your courses. </b>}{phone ? 'Tap' : 'Click'} a time to see its classes</p>}
      <div className="build">
        <section ref={main} aria-label="My timetable">
          <Week days={days} slots={slots} offers={chosen} colour={colour} changed={(offer, m) => changeOf(moved, offer, m, days)} picked={picked} onPick={pick} cells={(d, s) => visible.filter(at(d, s)).length} />
          <div className="facts">{legend}</div>
        </section>
        {!narrow && <section className="side" aria-label="Classes at the chosen time">
          {!picked ? (
            <><h2>Choose a time</h2>{!courses.length && <p><b>First, choose your courses.</b> Or look through every class.</p>}<p className="muted">Click a time in the week. You will see every class at that time and can add any section.</p></>
          ) : (
            <>
              <h2 aria-live="polite">{title}</h2>
              {classes}
            </>
          )}
        </section>}
      </div>
      {narrow && picked && <Dialog title={title} className="sheet" onClose={close}>{classes}</Dialog>}
    </>
  )
}
