import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import AutoPlans from './components/AutoPlans.jsx'
import BuildMyself from './components/BuildMyself.jsx'
import Compare from './components/Compare.jsx'
import CourseDialog from './components/CourseDialog.jsx'
import Info from './components/Info.jsx'
import MyCourses from './components/MyCourses.jsx'
import Notice from './components/Notice.jsx'
import SavedDialog from './components/SavedDialog.jsx'
import SemesterDialog from './components/SemesterDialog.jsx'
import Sidebar from './components/Sidebar.jsx'
import Source from './components/Source.jsx'
import { choiceFor, colourOf, fieldOf, FIELDS, readChoice } from './lib/courseInfo.js'
import { loadFile } from './lib/loadFile.js'
import { describeChecks, describeDefault, describeRemoved, dropRemoved, forgetOwnFile, keepFull, keepOwnFile, loadDefault, loadFirst, markSeen, noticeIsOpen, picksFor, readPicks, readSaved, rememberPlaces, SAVED_KEYS, setFor, stillFits, upgradeChoices, writePicks } from './lib/source.js'
import { makeImage, shareFile } from './lib/shareImage.js'
import { read, write } from './lib/storage.js'
import { buildTimetable, choiceLabel, coursesFor, describeFull, inChosenSemester, movedClasses, saveClasses, semestersOf } from './lib/timetable.js'
import { usePhone } from './lib/usePhone.js'
import { usePlans } from './lib/usePlans.js'

const NOTHING = { days: [], slots: [], offers: [] }
const DEFAULT = loadDefault()

export default function App() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  const [data, setData] = useState(null)
  const [stored] = useState(() => ({ default: readPicks('default'), own: readPicks('own') }))
  // The choices for the timetable on the page. `set` is "default" or "own".
  const [picks, setPicks] = useState(() => ({ ...picksFor(stored, 'default'), set: 'default' }))
  // mineClasses: where each class in "Build myself" was when the student added it.
  // fullIds: sections that the student marked as full.
  // fullBefore: the plan on the page before each mark. fullTerm: the semester of the marks.
  const { courses, mineIds, mineClasses, fullIds, fullBefore } = picks
  const change = (patch) => setPicks((now) => ({ ...now, ...patch }))
  // The default timetable and an own file have separate saved timetables.
  const [allSaved, setAllSaved] = useState(() => ({ default: readSaved('default'), own: readSaved('own') }))
  const saved = allSaved[picks.set]
  const setSaved = (list, set = picks.set) => setAllSaved((now) => ({ ...now, [set]: list }))
  // The part on the page: "auto", "build", "compare" or, only on a phone, "courses".
  const [chosenView, setView] = useState('auto')
  const phone = usePhone()
  const view = chosenView === 'courses' && !phone ? 'auto' : chosenView
  const [open, setOpen] = useState(null)
  const [asking, setAsking] = useState(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [closedFor, setClosedFor] = useState(() => read('notice-closed', null))
  const input = useRef(null)
  const sets = useRef(stored)
  const savedNow = useRef(allSaved)

  const table = useMemo(() => (data ? buildTimetable(data.entries) : NOTHING), [data])
  const chosen = useMemo(() => stillFits(mineIds, table.offers, courses), [table, mineIds, courses])
  const search = usePlans(table, courses, fullIds, picks.set, view !== 'build')
  const moved = useMemo(() => movedClasses({ ids: mineIds, classes: mineClasses }, table), [table, mineIds, mineClasses])

  useEffect(() => {
    writePicks(picks.set, picks)
    sets.current = { ...sets.current, [picks.set]: picks }
  }, [picks])
  useEffect(() => {
    for (const [name, key] of Object.entries(SAVED_KEYS)) write(key, allSaved[name])
    savedNow.current = allSaved
  }, [allSaved])
  useEffect(() => {
    if (!message || message.error || message.stay) return undefined
    const timer = setTimeout(() => setMessage(null), 5000)
    return () => clearTimeout(timer)
  }, [message])

  useEffect(() => { write('notice-closed', closedFor) }, [closedFor])
  const noticeOpen = noticeIsOpen(closedFor, DEFAULT.version)

  // Shows a timetable, and says what needs a check because of it.
  const show = (next, intro, problems = [], ifAllHere = '') => {
    const nextTable = buildTimetable(next.entries)
    const set = setFor(next)
    let all = upgradeChoices({ ...picksFor(sets.current, set), saved: savedNow.current[set] }, nextTable, set)
    // The first own file starts with the default courses that it has. The others were never its own.
    if (!sets.current[set]) all = dropRemoved(all, nextTable).choices
    const checks = describeChecks(all, nextTable)
    const { choices: now, removed } = dropRemoved(all, nextTable)
    const { cleared, ...full } = keepFull(now, next.term)
    if (cleared) checks.push('This is a new semester, so your "full" marks were cleared.')
    setPicks({ set, courses: now.courses, mineIds: now.mineIds, mineClasses: now.mineClasses, ...full })
    setSaved(now.saved, set)
    setData(next)
    if (intro) setMessage({ error: checks.length + problems.length > 0, text: [intro + (removed.length ? '' : ifAllHere), ...problems, ...checks].join(' ') })
    else if (removed.length || cleared) setMessage({ error: true, text: [removed.length && describeRemoved(removed), cleared && checks.at(-1)].filter(Boolean).join(' ') })
  }

  useEffect(() => {
    const next = loadFirst()
    const isNew = !next.own && markSeen(next)
    show(next, isNew && `The demo timetable was updated to version ${next.version}.`, [], ' Your courses are still here.')
    // Only when the page opens.
  }, [])

  const backToDefault = () => {
    forgetOwnFile()
    markSeen(DEFAULT)
    show(DEFAULT, 'You are back to the demo timetable.')
  }

  const names = courses.map((c) => readChoice(c).course)
  // Courses in the same field get a different shade of the field colour.
  const colour = (course) => colourOf(course, [...names, ...chosen.map((o) => o.course)])

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = next ? '#1b2b4f' : '#16233f'
    write('theme', next ? 'dark' : 'light')
  }

  const removeCourse = (name) => change({ courses: courses.filter((c) => readChoice(c).course !== name) })
  const toggleCourse = (name) => {
    if (names.includes(name)) removeCourse(name)
    else if (semestersOf(name, table.offers).length > 1) setAsking(name)
    else change({ courses: [...courses, name] })
  }
  const chooseSemester = (name, semester) => {
    const choice = choiceFor(name, semester)
    const next = names.includes(name) ? courses.map((c) => (readChoice(c).course === name ? choice : c)) : [...courses, choice]
    const out = table.offers.filter((o) => mineIds.includes(o.id) && !inChosenSemester(o, next)).map((o) => o.id)
    change({ courses: next, mineIds: mineIds.filter((id) => !out.includes(id)) })
    setAsking(null)
    if (!out.length) return
    setMessage({ text: `Taken out of "Build myself": ${out.map((id) => id.replace('|', ' ')).join(', ')}.` })
  }
  const setMine = (offers) => change({ mineClasses: rememberPlaces(offers, chosen, mineClasses, table.days), mineIds: offers.map((o) => o.id) })
  const acceptMoves = () => change({ mineClasses: saveClasses(chosen, table.days), mineIds: chosen.map((o) => o.id) })

  const upload = async (file) => {
    if (!file) return
    setBusy(true)
    try {
      const next = await loadFile(file)
      const stored = keepOwnFile(next)
      if (!stored) forgetOwnFile()
      show(next, `You are now using your own file, ${next.name}. Your choices for the demo timetable are kept.`, [
        next.warnings > 0 && `${next.warnings} ${next.warnings === 1 ? 'class was' : 'classes were'} not clear in the file. Compare your plan with the PDF.`,
        !stored && 'This browser could not store the file, so choose it again next time.',
      ].filter(Boolean))
    } catch (error) {
      setMessage({ error: true, text: error.message || 'This file could not be read.' })
    } finally {
      setBusy(false)
      input.current.value = ''
    }
  }

  const save = (offers) => {
    const ids = offers.map((o) => o.id).sort()
    if (saved.some((s) => s.ids.join() === ids.join())) { setMessage({ text: 'You already saved this timetable.' }); return }
    const number = Math.max(0, ...saved.map((s) => s.number)) + 1
    setSaved([...saved, { number, ids, classes: saveClasses(offers, table.days) }])
    setMessage({ text: `Saved as Timetable ${number}.` })
  }
  const openIn = (ids, classes = {}) => {
    const offers = table.offers.filter((o) => ids.includes(o.id))
    // The timetable may have a course that is not chosen, or is from another semester.
    const { courses: next, changed, added } = coursesFor(offers, courses, table.offers)
    const names = (list) => list.map((c) => choiceLabel(c, table.offers)).join('; ')
    const texts = [added.length && `Added to your courses: ${names(added)}.`, changed.length && `Changed to match this timetable: ${names(changed)}.`].filter(Boolean)
    if (texts.length) setMessage({ text: texts.join(' ') })
    change({ courses: next, mineClasses: { ...saveClasses(offers, table.days), ...classes }, mineIds: ids })
    setView('build')
    setOpen(null)
  }
  // On a phone the new classes can be on another day than the one on the page.
  const sayPlaces = (offer) => setMessage({ text: `${offer.course} is now section ${offer.section}: ${offer.meetings.map((m) => `${m.isLab ? 'lab ' : ''}${table.days[m.day]} ${m.start}`).join(', ')}.` })
  // before: the plan with this section. next: what planWithout gives.
  const markFull = (offer, before, next) => {
    change({ fullIds: [...new Set([...fullIds, offer.id])], fullBefore: { ...fullBefore, [offer.id]: before.map((o) => o.id) } })
    // It stays until the student closes it when other courses changed too.
    setMessage({ text: describeFull(offer, next), stay: !!next?.changed.length })
  }
  const undoFull = (offer, isBack) => {
    const { [offer.id]: _, ...rest } = fullBefore
    change({ fullIds: fullIds.filter((id) => id !== offer.id), fullBefore: rest })
    setMessage({ text: `${offer.course} ${offer.section} is not marked as full any more.${isBack ? ' Your plan from before is back.' : ''}` })
  }
  const share = async (offers) => {
    try {
      const note = !data.own ? 'Demo data. These are not real classes.' : `Own file${data.version ? `, version ${data.version}` : ''}. Not an official timetable.`
      const result = await shareFile(await makeImage({ offers, days: table.days, slots: table.slots, colour, note }))
      if (result === 'saved') setMessage({ text: 'The image was downloaded: my-timetable.png.' })
    } catch {
      setMessage({ error: true, text: 'The image could not be made. Please try again.' })
    }
  }
  const fields = [...new Set(names.map(fieldOf))]

  const legend = fields.length > 0 && <ul className="legend" aria-label="Colours">{fields.map((f) => <li key={f}><span className={`dot f-${f}`} />{FIELDS[f]}</li>)}</ul>
  const goTo = (next) => { setView(next); window.scrollTo({ top: 0, behavior: 'instant' }) }
  const notice = noticeOpen && <Notice phone={phone} onClose={() => setClosedFor(DEFAULT.version)} />
  const courseList = (
    <>
      {data && <MyCourses courses={courses} offers={table.offers} shown={view === 'build' ? chosen : search.plan?.offers ?? []} none={view === 'build' ? 'Not added' : 'No plan yet'} colour={colour}
        onAdd={() => setOpen('courses')} onRemove={removeCourse} onSemester={setAsking} />}
      <Source version={data && !data.own && describeDefault(data)} own={data?.own} busy={busy} onFile={() => input.current.click()} />
    </>
  )

  return (
    <div id="top" className="app">
      <a className="skip" href="#planner">Skip to the planner</a>
      {phone && notice}
      <Sidebar view={view} onView={goTo} savedCount={saved.length} onSaved={() => setOpen('saved')} dark={dark} onTheme={toggleTheme} phone={phone}>{!phone && courseList}</Sidebar>
      <main>
        {!phone && notice}
        <div id="planner" className="wrap planner" tabIndex={-1}>
          {data && (
            <div className="using">
              <p>
                {data.own
                  ? <><span className="badge">Your own file</span>You are using {data.name}{data.version && `, version ${data.version}`}. It does not update by itself.</>
                  : <><span className="badge">Demo data</span>This is the invented timetable of Demo University. These are not real classes.</>}
              </p>
              <div className="actions">
                {data.own
                  ? <button type="button" className="btn small" disabled={busy} onClick={backToDefault}>Back to the demo timetable</button>
                  : <a className="btn small" href={`${import.meta.env.BASE_URL}demo-timetable.pdf`} download><Download size={16} aria-hidden="true" />Download demo PDF</a>}
              </div>
            </div>
          )}
          {view === 'courses' && <><div className="view-head navy"><h1>Courses</h1></div>{courseList}</>}
          {data && view === 'auto' && <AutoPlans key={picks.set} table={table} courses={courses} search={search} colour={colour} legend={legend} phone={phone} fullIds={fullIds} onSwapped={sayPlaces} onFull={markFull} fullBefore={fullBefore} onUndoFull={undoFull} onSave={save} onShare={share} onEdit={(offers) => openIn(offers.map((o) => o.id))} onAddCourse={() => setOpen('courses')} />}
          {data && view === 'build' && <BuildMyself key={picks.set} table={table} courses={courses} chosen={chosen} moved={moved} colour={colour} legend={legend} phone={phone} fullIds={fullIds} onChange={setMine} onAccept={acceptMoves} onSave={save} onShare={share} />}
          {data && view === 'compare' && <Compare key={picks.set} saved={saved} table={table} colour={colour} phone={phone} onOpen={openIn} onPlans={() => goTo('auto')} />}
          <input ref={input} type="file" accept=".pdf,.json,application/pdf,application/json" hidden onChange={(e) => upload(e.target.files[0])} />
        </div>
        <Info />
      </main>
      {data && open === 'courses' && <CourseDialog colour={colour} offers={table.offers} selected={courses} onToggle={toggleCourse} onClose={() => setOpen(null)} />}
      {data && asking && (
        <SemesterDialog course={asking} semesters={semestersOf(asking, table.offers)} current={courses.find((c) => readChoice(c).course === asking)}
          onChoose={(semester) => chooseSemester(asking, semester)} onClose={() => setAsking(null)} />
      )}
      {data && open === 'saved' && (
        <SavedDialog saved={saved} table={table} fullIds={fullIds} onOpen={openIn} onCompare={() => { setOpen(null); goTo('compare') }} onClose={() => setOpen(null)}
          onDelete={(s) => setSaved(saved.filter((x) => x !== s))}
          onAccept={(s) => setSaved(saved.map((x) => (x === s ? { ...s, classes: { ...s.classes, ...saveClasses(table.offers.filter((o) => s.ids.includes(o.id)), table.days) } } : x)))} />
      )}
      <div className="toast-area" role="status">
        {message && <div className="toast"><p>{message.text}</p><button type="button" onClick={() => setMessage(null)} aria-label="Close message"><X size={18} aria-hidden="true" /></button></div>}
      </div>
    </div>
  )
}
