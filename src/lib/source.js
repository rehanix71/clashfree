// Where the timetable comes from: the invented default one, or the student's own file.
import { DEMO_COURSES, DEMO_ENTRIES, DEMO_VERSION } from '../data/demo.js'
import { checkEntries } from './checkEntries.js'
import { baseCourse, fullName, readChoice } from './courseInfo.js'
import { read, remove, write } from './storage.js'
import { checkSaved, choiceLabel, clashBetween, groupBy, inChosenSemester, movedClasses, saveClasses } from './timetable.js'

// The timetable of Demo University. It is part of the website, so it always loads.
export const loadDefault = () => ({ own: false, version: DEMO_VERSION, entries: DEMO_ENTRIES })

export const describeDefault = ({ version }) => `Demo University, version ${version}.`

export function readOwnFile() {
  const data = read('own-file', null)
  if (!data) return null
  try { checkEntries(data); return data } catch { return null }
}
export const keepOwnFile = (data) => write('own-file', data)
export const forgetOwnFile = () => remove('own-file')

// The first timetable to show. An own file is never replaced by the default one.
export const loadFirst = () => readOwnFile() ?? loadDefault()

// True when this browser has seen another version of the default timetable.
export function markSeen({ version }) {
  const before = read('seen', null)
  if (before !== version) write('seen', version)
  return before !== null && before !== version
}

// The notice stays closed until the default timetable has a new version.
export const noticeIsOpen = (closedFor, version) => closedFor !== version

const isText = (x) => typeof x === 'string'
const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const list = (x, test) => (Array.isArray(x) ? x.filter(test) : [])
const cleanPlans = (x) => (isObject(x) ? Object.fromEntries(Object.entries(x).filter(([, ids]) => Array.isArray(ids) && ids.every(isText))) : {})
const cleanClasses = (x) => (isObject(x) ? Object.fromEntries(Object.entries(x).filter(([, c]) => Array.isArray(c) && c.every(isObject))) : {})

// The default timetable and the student's own file each have their own courses, "Build myself"
// choices, sections marked as full and saved timetables, so one can never change the other.
const KEYS = {
  default: { courses: 'my-courses', mineIds: 'my-build', mineClasses: 'my-build-classes', fullIds: 'my-full', fullBefore: 'my-full-before', fullTerm: 'my-full-term' },
  own: { courses: 'own-courses', mineIds: 'own-build', mineClasses: 'own-build-classes', fullIds: 'own-full', fullBefore: 'own-full-before', fullTerm: 'own-full-term' },
}
export const setFor = (data) => (data.own ? 'own' : 'default')

// What this browser stored. Damaged parts are left out, so they cannot break the page.
// null means that nothing was stored for this set yet.
export function readPicks(set) {
  const keys = KEYS[set]
  if (read(keys.courses, null) === null) return null
  return {
    courses: list(read(keys.courses, []), isText),
    mineIds: list(read(keys.mineIds, []), isText),
    mineClasses: cleanClasses(read(keys.mineClasses, {})),
    fullIds: list(read(keys.fullIds, []), isText),
    fullBefore: cleanPlans(read(keys.fullBefore, {})),
    fullTerm: list([read(keys.fullTerm, null)], isText)[0] ?? null,
  }
}

export function writePicks(set, picks) {
  for (const [name, key] of Object.entries(KEYS[set])) write(key, picks[name])
}

// On the first visit the example courses are already chosen.
const FIRST_PICKS = { courses: DEMO_COURSES, mineIds: [], mineClasses: {}, fullIds: [], fullBefore: {}, fullTerm: null }

// An own file starts with a copy of the default choices. After that it has its own.
export const picksFor = (sets, set) => sets[set] ?? sets.default ?? FIRST_PICKS

export const SAVED_KEYS = { default: 'my-saved', own: 'own-saved' }

export const readSaved = (set = 'default') =>
  list(read(SAVED_KEYS[set], []), (s) => isObject(s) && Number.isInteger(s.number) && Array.isArray(s.ids) && s.ids.every(isText))
    .map((s) => (s.classes === undefined ? s : { ...s, classes: cleanClasses(s.classes) }))

// Older choices had a semester in every name: "UX (Sem 3)|DU-3A" is now "UX|DU-3A".
// UX from semester 3 and UX from semester 5 become one course from either semester.
// Classes stored without their places get them now, so later moves are marked.
// Saved timetables get them only from the default timetable, not from an own file.
export function upgradeChoices({ courses, mineIds, mineClasses = {}, fullIds = [], fullBefore = {}, fullTerm = null, saved }, { offers, days }, set = 'default') {
  const newId = (old) => {
    const [course, section] = old.split('|')
    return section === undefined ? old : `${baseCourse(readChoice(course).course)}|${section}`
  }
  const newKeys = (classes) => Object.fromEntries(Object.entries(classes).map(([id, c]) => [newId(id), c]))
  const placesNow = (ids) => saveClasses(offers.filter((o) => ids.includes(o.id)), days)
  const ids = [...new Set(mineIds.map(newId))]
  const byCourse = groupBy(courses, (c) => readChoice(c).course)
  return {
    courses: [...byCourse].map(([course, same]) => (new Set(same).size === 1 ? same[0] : course)),
    mineIds: ids,
    mineClasses: { ...placesNow(ids), ...newKeys(mineClasses) },
    fullIds: [...new Set(fullIds.map(newId))],
    fullBefore: Object.fromEntries(Object.entries(fullBefore).map(([id, plan]) => [newId(id), plan.map(newId)])),
    fullTerm,
    saved: saved.map((s) => {
      const its = s.ids.map(newId)
      return { ...s, ids: its, classes: s.classes ? newKeys(s.classes) : set === 'default' ? placesNow(its) : undefined }
    }),
  }
}

// Sections marked as full stay for a new version of the same semester. In another semester
// they are different classes, so the marks are cleared. A timetable without a clear
// semester, or marks from before the semester was stored, clear nothing.
export function keepFull({ fullIds, fullBefore, fullTerm }, term = null) {
  if (term && fullTerm && term !== fullTerm) return { fullIds: [], fullBefore: {}, fullTerm: term, cleared: fullIds.length > 0 }
  return { fullIds, fullBefore, fullTerm: term ?? fullTerm, cleared: false }
}

// The classes that are still in the timetable, are from the chosen semester,
// and do not clash. A course is kept only once.
export function stillFits(ids, offers, choices = []) {
  const kept = []
  for (const id of ids) {
    const offer = offers.find((o) => o.id === id)
    if (offer && inChosenSemester(offer, choices) && !kept.some((k) => k.course === offer.course || clashBetween(k, offer))) kept.push(offer)
  }
  return kept
}

// The places to remember for "Build myself". A class that was already there
// keeps its old place, so its mark stays until the student accepts it.
export function rememberPlaces(next, before, classes, days) {
  const old = new Set(before.map((o) => o.id))
  return Object.fromEntries(Object.entries(saveClasses(next, days)).map(([id, now]) => [id, (old.has(id) && classes[id]) || now]))
}

// Courses that the timetable no longer has are taken out of the student's choices.
// Saved timetables stay, and are marked there.
export function dropRemoved(choices, { offers }) {
  const here = new Set(offers.map((o) => o.course))
  const removed = choices.courses.map((c) => readChoice(c).course).filter((c) => !here.has(c))
  if (!removed.length) return { choices, removed }
  return {
    choices: {
      ...choices,
      courses: choices.courses.filter((c) => here.has(readChoice(c).course)),
      mineIds: choices.mineIds.filter((id) => !removed.includes(id.split('|')[0])),
    },
    removed,
  }
}

export const describeRemoved = (removed) => {
  const names = removed.map((c) => (fullName(c) ? `${c} (${fullName(c)})` : c))
  return `Taken out of your courses, because the timetable no longer has ${names.length === 1 ? 'it' : 'them'}: ${names.join(', ')}.`
}

// What the student must look at after the timetable changed. Nothing is deleted here.
export function describeChecks({ courses, mineIds, mineClasses = {}, saved }, table) {
  const { offers } = table
  const { removed } = dropRemoved({ courses, mineIds }, table)
  // The course is still here, but not in the chosen semester.
  const gone = courses.filter((c) => {
    const { course } = readChoice(c)
    return !removed.includes(course) && !offers.some((o) => o.course === course && inChosenSemester(o, [c]))
  }).map((c) => choiceLabel(c, offers))
  const kept = stillFits(mineIds, offers, courses).map((o) => o.id)
  const dropped = mineIds.filter((id) => !kept.includes(id)).map((id) => id.replace('|', ' '))
  const movedMine = [...new Set(movedClasses({ ids: kept, classes: mineClasses }, table).map((m) => m.id.replace('|', ' ')))]
  const check = saved.filter((s) => !checkSaved(s.ids, offers).ok || movedClasses(s, table).length).map((s) => `Timetable ${s.number}`)
  return [
    removed.length && describeRemoved(removed),
    gone.length && `Not in this timetable: ${gone.join(', ')}.`,
    dropped.length && `Taken out of "Build myself": ${dropped.join(', ')}.`,
    movedMine.length && `Changed in "Build myself": ${movedMine.join(', ')}.`,
    check.length && `Open "Saved" and check ${check.join(', ')}.`,
  ].filter(Boolean)
}
