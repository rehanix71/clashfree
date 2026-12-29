import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { readChoice } from '../lib/courseInfo.js'
import { choiceLabel, findPlans, joinAnd, planBefore, planFacts, planTitle, planWithout } from '../lib/timetable.js'
import { useNarrow } from '../lib/usePhone.js'
import Dialog from './Dialog.jsx'
import FullList from './FullList.jsx'
import ShareButton from './ShareButton.jsx'
import SwapPanel from './SwapPanel.jsx'
import Week from './Week.jsx'

// search: what usePlans gives. legend: the colours of the fields.
export default function AutoPlans({ table, courses, search, colour, legend, phone, fullIds, fullBefore, onSwapped, onFull, onUndoFull, onSave, onShare, onEdit, onAddCourse }) {
  const { days, slots, offers } = table
  const { filters, used, plans, missing, capped, now, plan, changed, change, choose, keep } = search
  const [open, setOpen] = useState(false)
  const dayButtons = useRef(null)
  const filterButton = useRef(null)
  // The course of the clicked class. Its other sections are beside the week, or in a window.
  const [course, setCourse] = useState(null)
  const narrow = useNarrow()
  const page = useRef(null)
  const panelHead = useRef(null)
  const focusNext = useRef(null)
  const active = plan?.offers.find((o) => o.course === course)
  const full = offers.filter((o) => fullIds.includes(o.id))

  // A pressed button may go away, so the keyboard focus moves: "panel", "title" or a course.
  useEffect(() => {
    const to = focusNext.current
    if (!to) return
    focusNext.current = null
    const find = (selector) => [...page.current.querySelectorAll(selector)].find((el) => el.offsetParent)
    const target = to.course ? find(`[data-course="${CSS.escape(to.course)}"]`) ?? find('.day-tabs [aria-pressed="true"]') : to === 'panel' ? panelHead.current : null
    ;(target ?? find('h1')).focus({ preventScroll: to !== 'title' })
  })
  const openPanel = (offer) => {
    if (!narrow) focusNext.current = 'panel'
    setCourse(offer.course)
  }
  const closePanel = () => { focusNext.current = { course }; setCourse(null) }
  // A window closes, so the student sees the new plan. The panel beside the week stays.
  const afterChange = () => { if (narrow) closePanel(); else focusNext.current = 'panel' }
  const swap = (offer) => { keep(plan.offers.map((o) => (o.course === offer.course ? offer : o))); onSwapped(offer); afterChange() }
  const usable = (ids) => offers.filter((o) => !ids.includes(o.id))
  // The other sections of the student stay, as many as possible.
  const markFull = (offer) => {
    const next = planWithout(offer, plan.offers, usable(fullIds), courses, { ...filters, dayCount: days.length })
    if (next) keep(next.offers)
    else choose(0)
    onFull(offer, plan.offers, next)
    afterChange()
  }
  // Brings back the plan from before the mark. If it no longer fits, the plan on the page stays.
  const undoFull = (offer, to) => {
    const before = planBefore(fullBefore[offer.id], usable(fullIds.filter((id) => id !== offer.id)), courses)
    if (before ?? plan) keep(before ?? plan.offers)
    onUndoFull(offer, !!before)
    focusNext.current = to
  }
  // No plan is left only because of the marks: with these sections there would be one.
  const blocking = useMemo(() => {
    if (plan || !fullIds.length || !findPlans(offers, courses, { ...used, dayCount: days.length, limit: 1 }).plans.length) return []
    const names = courses.map((c) => readChoice(c).course)
    return fullIds.map((id) => offers.find((o) => o.id === id)).filter((o) => o && names.includes(o.course))
  }, [plan, fullIds, offers, courses, used, days.length])
  const toggleDay = (day) => change({ freeDays: filters.freeDays.includes(day) ? filters.freeDays.filter((d) => d !== day) : [...filters.freeDays, day].sort((a, b) => a - b) })
  // The pressed button goes away, so the keyboard focus moves to the filters.
  const clearDays = () => { change({ freeDays: [] }); (dayButtons.current?.querySelector('button') ?? filterButton.current).focus() }
  const total = `${capped ? 'more than ' : ''}${plans.length.toLocaleString('en')}`
  const filterCount = filters.freeDays.length + Number(filters.noFirstSlot) + Number(filters.sort !== 'gaps')
  const title = plan ? (now === 0 && !changed ? 'Your best plan' : 'Your plan') : courses.length ? 'No plan fits' : 'Plan your semester with no clashes'

  const filterBox = (
    <div className="filters" id="filters">
      <label className="field inline">Best first
        <select value={filters.sort} onChange={(e) => change({ sort: e.target.value })}>
          <option value="gaps">Fewer gaps</option>
          <option value="free">More free days</option>
          <option value="early">Finish early</option>
        </select>
      </label>
      <button type="button" className="pill" aria-pressed={filters.noFirstSlot} onClick={() => change({ noFirstSlot: !filters.noFirstSlot })}>No {slots[0]?.start} class</button>
      <div className="free-days" role="group" aria-label="Free days" ref={dayButtons}>
        <span aria-hidden="true">Free days</span>
        <div>{days.map((d, i) => <button type="button" key={d} className="pill" aria-pressed={filters.freeDays.includes(i)} aria-label={d} onClick={() => toggleDay(i)}>{d.slice(0, 3)}</button>)}</div>
      </div>
    </div>
  )
  const pager = plan && (
    <div className="pager">
      <button type="button" className="btn" disabled={now === 0 && !changed} onClick={() => choose(changed ? now : now - 1)}>Previous{phone && ' plan'}</button>
      <button type="button" className="btn" disabled={now >= plans.length - 1} onClick={() => choose(now + 1)}>Next{phone && ' plan'}</button>
    </div>
  )
  const edit = plan && <button type="button" className="btn" onClick={() => onEdit(plan.offers)}>Edit this plan</button>

  const where = changed ? (now < 0 ? 'Your own change, with no clashes' : `Your change to plan ${now + 1}, with no clashes`) : `Plan ${now + 1} of ${total} with no clashes`
  const panel = active && { offer: active, plan: plan.offers, table, courses, fullIds, filters: used, colour, onSwap: swap, onFull: markFull, onUndo: (o) => undoFull(o, 'panel') }

  return (
    <div className="auto" ref={page}>
      <div className={`view-head${phone ? ' navy' : ''}`}>
        <div>
          <h1 tabIndex={-1}>{title}</h1>
          {plan && <p>{where}</p>}
        </div>
        {plan && (
          <div className="actions">
            {!phone && edit}
            <ShareButton phone={phone} onShare={() => onShare(plan.offers)} />
            <button type="button" className={`btn ${phone ? 'white' : 'primary'}`} aria-label={phone ? 'Save plan' : undefined} onClick={() => onSave(plan.offers)}>{phone ? 'Save' : 'Save plan'}</button>
          </div>
        )}
      </div>
      <p className="sr-only" role="status">{plan && `${where}. ${planTitle(plan.info, days)}`}</p>
      <div className="tools">
        {phone
          ? <button type="button" className="btn" ref={filterButton} aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>Filters{filterCount > 0 && ` (${filterCount})`}<ChevronDown size={17} aria-hidden="true" /></button>
          : filterBox}
        {phone ? edit : pager}
      </div>
      {phone && open && filterBox}
      {!plan ? (
        <div className="notice" role="status">
          {!courses.length && <><p><b>First, choose your courses.</b> Then you will see every timetable that has no clash.</p><button type="button" className="btn primary" onClick={onAddCourse}>Choose courses</button></>}
          {blocking.length > 0 && <>
            <p><b>No plan is left without {joinAnd(blocking.map((o) => `${o.course} ${o.section}`))}.</b> You marked {blocking.length === 1 ? 'this section' : 'these sections'} as full. Undo the last mark, change the filters or remove a course.</p>
            <button type="button" className="btn primary" onClick={() => undoFull(blocking.at(-1), 'title')} aria-label={`Undo, ${blocking.at(-1).course} section ${blocking.at(-1).section} is not full`}>Undo</button>
          </>}
          {!blocking.length && <>
          {courses.length > 0 && used.freeDays.length > 0 && <p><b>No plan has {joinAnd(used.freeDays.map((d) => days[d]))} free.</b></p>}
          {courses.length > 0 && missing.length > 0 && <p><b>No section of {missing.map((c) => choiceLabel(c, offers)).join('; ')} fits these choices.</b> Change the filters{full.some((o) => missing.some((c) => readChoice(c).course === o.course)) && ', undo a section you marked as full'} or remove the course.</p>}
          {courses.length > 0 && !missing.length && <p><b>These courses always clash with each other{used.freeDays.length > 0 && ' on the other days'}.</b> Remove one course or change the filters.</p>}
          {courses.length > 0 && used.freeDays.length > 0 && <button type="button" className="btn primary" onClick={clearDays}>Clear free days</button>}
          </>}
        </div>
      ) : (
        <div className={active && !narrow ? 'beside' : undefined}>
        <section aria-label={changed ? 'Your changed plan' : `Plan ${now + 1}`}>
          {capped && <p className="muted small capped">There are too many plans to check them all. Use the filters to narrow them down.</p>}
          <p className="help muted small">{phone ? 'Tap' : 'Click'} a class to swap its section</p>
          <Week days={days} slots={slots} offers={plan.offers} colour={colour} activeId={active?.id} onClass={openPanel} />
          <div className="facts">
            <ul>{planFacts(plan.info, days.length).map(([strong, text]) => <li key={text}><b>{strong}</b> {text}</li>)}</ul>
            {legend}
          </div>
          {phone && pager}
        </section>
        {active && !narrow && (
          <aside className="side" aria-label={`Sections of ${active.course}`} onKeyDown={(e) => { if (e.key === 'Escape') closePanel() }}>
            <SwapPanel {...panel} headRef={panelHead} onClose={closePanel} />
          </aside>
        )}
        </div>
      )}
      <FullList offers={full} onUndo={(o) => undoFull(o, 'title')} />
      {active && narrow && <Dialog title={active.course} className="sheet drawer" headRef={panelHead} onClose={closePanel}><SwapPanel {...panel} /></Dialog>}
    </div>
  )
}
