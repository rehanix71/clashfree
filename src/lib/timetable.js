import { baseCourse, choiceFor, readChoice, semesterOf } from './courseInfo.js'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const minutes = (time) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// Map.groupBy is missing in older phone browsers.
export function groupBy(list, keyOf) {
  const groups = new Map()
  for (const item of list) {
    const key = keyOf(item)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  return groups
}

// Turns parser entries into { days, slots, offers }.
// One offer = one course in one section, with all its class times and its lab.
// UX in semester 3 and UX in semester 5 are the same course in different sections.
export function buildTimetable(entries) {
  const days = DAY_ORDER.filter((d) => d !== 'Sunday' || entries.some((e) => e.day === d))
  const starts = new Map()
  const ends = new Map()
  const offers = new Map()

  for (const e of entries) {
    starts.set(e.startSlot, e.start)
    ends.set(e.endSlot, e.end)
    const course = baseCourse(e.course)
    const id = `${course}|${e.section}`
    if (!offers.has(id)) offers.set(id, { id, course, semester: semesterOf(e.section), section: e.section, meetings: [] })
    const meetings = offers.get(id).meetings
    const day = days.indexOf(e.day)
    if (meetings.some((m) => m.day === day && m.from === e.startSlot && m.to === e.endSlot)) continue
    meetings.push({
      day, from: e.startSlot, to: e.endSlot, start: e.start, end: e.end,
      name: e.course, room: e.room, teacher: e.teacher, isLab: e.isLab,
    })
  }

  const last = Math.max(0, ...entries.map((e) => e.endSlot))
  const slots = Array.from({ length: last }, (_, i) => ({
    number: i + 1, start: starts.get(i + 1) ?? `Slot ${i + 1}`, end: ends.get(i + 1) ?? '',
  }))
  for (const o of offers.values()) o.meetings.sort((a, b) => a.day - b.day || a.from - b.from)
  return { days, slots, offers: [...offers.values()] }
}

// The semesters in which a course has sections, such as [5, 6].
export const semestersOf = (course, offers) =>
  [...new Set(offers.filter((o) => o.course === course && o.semester !== null).map((o) => o.semester))].sort((a, b) => a - b)

const fitsChoice = (offer, choice) => {
  const { course, semester } = readChoice(choice)
  return offer.course === course && (semester === null || offer.semester === semester)
}

// False only when the student chose this course, but from another semester.
export const inChosenSemester = (offer, choices) => {
  const mine = choices.filter((c) => readChoice(c).course === offer.course)
  return !mine.length || mine.some((c) => fitsChoice(offer, c))
}

const joinWith = (word) => (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${word} ${list.at(-1)}`)
export const joinOr = joinWith('or')
export const joinAnd = joinWith('and')

// "UX, Sem 3", "UX, Sem 3 or 5", or only "UX" when there is nothing to choose.
export function choiceLabel(choice, offers) {
  const { course, semester } = readChoice(choice)
  const all = semestersOf(course, offers)
  if (semester !== null) return all.length === 1 && all[0] === semester ? course : `${course}, Sem ${semester}`
  return all.length > 1 ? `${course}, Sem ${joinOr(all)}` : course
}

// The student's courses after a timetable is opened: its missing courses are added,
// and a course from another semester is changed to match it.
export function coursesFor(opened, courses, offers) {
  const names = courses.map((c) => readChoice(c).course)
  const other = opened.filter((o) => !inChosenSemester(o, courses))
  const changed = new Map(other.map((o) => [o.course, choiceFor(o.course, o.semester)]))
  const added = opened.filter((o) => !names.includes(o.course))
    .map((o) => (semestersOf(o.course, offers).length > 1 ? choiceFor(o.course, o.semester) : o.course))
  return { courses: [...courses.map((c) => changed.get(readChoice(c).course) ?? c), ...added], changed: [...changed.values()], added }
}

// Two classes clash when they are on the same day and their slots overlap.
export const overlaps = (a, b) => a.day === b.day && a.from <= b.to && b.from <= a.to

export const clashBetween = (offerA, offerB) => {
  for (const a of offerA.meetings) for (const b of offerB.meetings) if (overlaps(a, b)) return a
  return null
}

const hasInnerClash = (offer) =>
  offer.meetings.some((a, i) => offer.meetings.slice(i + 1).some((b) => overlaps(a, b)))

// Numbers used to describe and sort a plan.
export function describePlan(offers, dayCount) {
  const classes = offers.flatMap((o) => o.meetings)
  const freeDays = []
  let gaps = 0
  for (let day = 0; day < dayCount; day++) {
    const today = classes.filter((m) => m.day === day)
    if (!today.length) { freeDays.push(day); continue }
    const used = today.reduce((n, m) => n + m.to - m.from + 1, 0)
    gaps += Math.max(...today.map((m) => m.to)) - Math.min(...today.map((m) => m.from)) + 1 - used
  }
  const byTime = (key) => classes.map((m) => m[key]).sort((a, b) => minutes(a) - minutes(b))
  return { freeDays, gaps, starts: byTime('start')[0], ends: byTime('end').at(-1) }
}

// Each day of a plan: when it starts and ends, and its free slots. No start means a free day.
export const describeDays = (offers, days) => days.map((day, i) => {
  const today = offers.map((o) => ({ ...o, meetings: o.meetings.filter((m) => m.day === i) }))
  const { gaps, starts, ends } = describePlan(today, days.length)
  return { day, gaps, starts, ends }
})

// "Monday free, 8:00 to 15:15", or "Classes Monday to Saturday, ..." when no weekday is free.
export function planTitle({ freeDays, starts, ends }, days) {
  const free = freeDays.map((d) => days[d]).filter((day) => day !== 'Saturday' && day !== 'Sunday')
  const last = days.filter((_, d) => !freeDays.includes(d)).at(-1)
  return `${free.length ? `${joinAnd(free)} free` : `Classes Monday to ${last}`}, ${starts} to ${ends}`
}

// The line below a plan: [["5 days", "on campus"], ...].
export function planFacts({ freeDays, gaps, starts, ends }, dayCount) {
  const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  return [
    [many(dayCount - freeDays.length, 'day'), 'on campus'],
    [gaps ? many(gaps, 'free slot') : 'No free slots', 'between classes'],
    [`${starts} to ${ends}`, 'earliest and latest'],
  ]
}

const SORTERS = {
  gaps: (p) => [p.info.gaps, -p.info.freeDays.length, minutes(p.info.ends)],
  free: (p) => [-p.info.freeDays.length, p.info.gaps, minutes(p.info.ends)],
  early: (p) => [minutes(p.info.ends), p.info.gaps, -p.info.freeDays.length],
}

const compare = (a, b) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}

// Backtracking: pick one section for each course and stop as soon as a clash appears.
// A course is in a plan only once, even when it is in two semesters.
export function findPlans(offers, choices, options = {}) {
  const { noFirstSlot = false, freeDays = [], sort = 'gaps', dayCount = 6, limit = 20000 } = options
  const allowed = (o) => !hasInnerClash(o) && !breaksFilters(o, { noFirstSlot, freeDays })

  const byCourse = groupBy(choices, (c) => readChoice(c).course)
  const groups = [...byCourse.values()].map((same) => ({ choice: same[0], list: offers.filter((o) => same.some((c) => fitsChoice(o, c)) && allowed(o)) }))
  const missing = groups.filter((g) => !g.list.length).map((g) => g.choice)
  if (!choices.length || missing.length) return { plans: [], missing, capped: false }

  // The course with the fewest sections goes first, so bad branches stop early.
  groups.sort((a, b) => a.list.length - b.list.length)
  const plans = []
  let capped = false

  const place = (index, picked) => {
    if (plans.length >= limit) { capped = true; return }
    if (index === groups.length) {
      plans.push({ offers: picked, info: describePlan(picked, dayCount) })
      return
    }
    for (const offer of groups[index].list) {
      if (picked.some((p) => clashBetween(p, offer))) continue
      place(index + 1, [...picked, offer])
      if (capped) return
    }
  }
  place(0, [])

  const key = SORTERS[sort]
  plans.forEach((p) => { p.key = key(p) })
  plans.sort((a, b) => compare(a.key, b.key))
  return { plans, missing: [], capped }
}

// One text for the sections of a plan, in any order.
export const planKey = (offers) => offers.map((o) => o.id).sort().join()

// Does this section break a filter? Only then it can fit, but be in no plan of the list.
export const breaksFilters = (offer, { noFirstSlot, freeDays }) =>
  offer.meetings.some((m) => (noFirstSlot && m.from === 1) || freeDays.includes(m.day))

const SWAP_ORDER = ['swap', 'clash', 'full']
// The other sections of one course in a plan: "swap" (it fits), "clash" (with the reason)
// or "full" (marked by the student). Only sections of the chosen semester.
export function otherSections(offer, plan, offers, choices, fullIds = []) {
  return offers.filter((o) => o.course === offer.course && o.id !== offer.id && inChosenSemester(o, choices))
    .map((o) => {
      if (fullIds.includes(o.id)) return { offer: o, action: 'full' }
      const status = offerStatus(o, plan)
      return status.action === 'clash' ? { ...status, offer: o } : { offer: o, action: 'swap' }
    })
    .sort((a, b) => SWAP_ORDER.indexOf(a.action) - SWAP_ORDER.indexOf(b.action))
}

// After a section is marked as full: the plan that changes the fewest other sections.
// When several change the same number, the best one by `sort`. `offers` are the sections
// that can be used. Sections of `plan` may stay even when they break a filter.
// Gives { offers, changed }, where `changed` are the new sections of other courses, or null.
export function planWithout(full, plan, offers, choices, options = {}) {
  const { noFirstSlot = false, freeDays = [], sort = 'gaps', dayCount = 6, limit = 20000 } = options
  const others = (course) => offers.filter((o) => o.course === course && o.id !== full.id && inChosenSemester(o, choices)
    && !hasInnerClash(o) && !breaksFilters(o, { noFirstSlot, freeDays }))
  const groups = plan.filter((o) => o.course !== full.course)
    .map((old) => ({ old, list: others(old.course).filter((o) => o.id !== old.id) }))
    .sort((a, b) => a.list.length - b.list.length)
  const start = others(full.course)

  for (let changes = 0; start.length && changes <= groups.length; changes++) {
    const found = []
    // `left` is how many sections must still change, so each round has only new plans.
    const place = (index, picked, left) => {
      if (found.length >= limit || left > groups.length - index) return
      if (index === groups.length) { found.push(picked); return }
      const { old, list } = groups[index]
      const fits = (o) => !picked.some((p) => clashBetween(p, o))
      if (fits(old)) place(index + 1, [...picked, old], left)
      if (left) for (const o of list) if (fits(o)) place(index + 1, [...picked, o], left - 1)
    }
    for (const o of start) place(0, [o], changes)
    if (!found.length) continue
    const best = found.map((list) => ({ list, key: SORTERS[sort]({ info: describePlan(list, dayCount) }) })).sort((a, b) => compare(a.key, b.key))[0].list
    // In the same order as before.
    return {
      offers: plan.map((old) => best.find((o) => o.course === old.course)),
      changed: best.filter((o) => o.course !== full.course && !plan.includes(o)),
    }
  }
  return null
}

// The plan from before a section was marked as full, or null when it no longer fits:
// a section is gone or marked as full, or the courses are not the same any more.
export function planBefore(ids, offers, choices) {
  const plan = (ids ?? []).map((id) => offers.find((o) => o.id === id))
  const courses = new Set(choices.map((c) => readChoice(c).course))
  if (!plan.length || !plan.every((o) => o && courses.has(o.course) && inChosenSemester(o, choices))) return null
  return plan.length === courses.size && checkSaved(ids, offers).ok ? plan : null
}

// "UX DU-3A is marked as full. UX is now DU-3D. Coding 2 also changed to DU-3B."
export function describeFull(full, next) {
  const intro = `${full.course} ${full.section} is marked as full.`
  if (!next) return `${intro} No plan is left without it.`
  const now = next.offers.find((o) => o.course === full.course)
  const also = next.changed.map((o) => `${o.course} also changed to ${o.section}.`)
  return [intro, `${full.course} is now ${now.section}.`, ...(also.length ? also : ['Your other sections are the same.'])].join(' ')
}

// What can the student do with this offer right now?
export function offerStatus(offer, chosen) {
  if (chosen.some((o) => o.id === offer.id)) return { action: 'remove' }
  for (const other of chosen) {
    if (other.course === offer.course) continue
    const at = clashBetween(offer, other)
    if (at) return { action: 'clash', withCourse: other.course, at }
  }
  if (hasInnerClash(offer)) return { action: 'clash', withCourse: offer.course, at: offer.meetings[0] }
  return { action: chosen.some((o) => o.course === offer.course) ? 'switch' : 'add' }
}

// After a new version is uploaded: is a saved timetable still fine?
export function checkSaved(ids, offers) {
  const found = ids.map((id) => offers.find((o) => o.id === id))
  const missing = ids.filter((_, i) => !found[i])
  const here = found.filter(Boolean)
  const clash = here.some((a, i) => here.slice(i + 1).some((b) => clashBetween(a, b)))
  // Possible in timetables saved when one course in two semesters was two courses.
  const twice = [...new Set(here.map((o) => o.course).filter((c, i, all) => all.indexOf(c) !== i))]
  return { missing, clash, twice, ok: !missing.length && !clash && !twice.length }
}

// What a student saves: the sections, and each class as it is now.
export function saveClasses(offers, days) {
  return Object.fromEntries(offers.map((o) => [o.id, o.meetings.map((m) => ({
    name: m.name, day: days[m.day], start: m.start, end: m.end, room: m.room,
  }))]))
}

const timeOf = (c) => `${c.day} ${c.start} to ${c.end}`
const placeOf = (c) => `${timeOf(c)}, ${c.room ?? 'room not known'}`
const kindOf = (from, to) => (!from ? 'New class' : !to ? 'Removed' : timeOf(from) === timeOf(to) ? 'New room' : 'Moved')

// The mark for one class in the week, such as "Moved", or null.
export const changeOf = (moved, offer, meeting, days) =>
  moved.find((m) => m.id === offer.id && m.name === meeting.name && m.to === placeOf({ ...meeting, day: days[meeting.day] }))?.kind ?? null

// Classes that now have another day, time or room. `saved` is a saved timetable
// or the one in "Build myself": { ids, classes }.
// Removed sections are not listed here: checkSaved reports them.
export function movedClasses(saved, { offers, days }) {
  const moved = []
  for (const id of saved.ids) {
    const offer = offers.find((o) => o.id === id)
    const before = saved.classes?.[id]
    if (!offer || !before) continue
    const after = saveClasses([offer], days)[id]
    for (const name of new Set([...before, ...after].map((c) => c.name))) {
      const now = after.filter((c) => c.name === name)
      const old = before.filter((c) => c.name === name).filter((c) => {
        const same = now.findIndex((n) => placeOf(n) === placeOf(c))
        if (same >= 0) now.splice(same, 1)
        return same < 0
      })
      // Pair classes on the same day first, then the rest in order.
      const pairs = old.map((c) => {
        const same = now.findIndex((n) => n.day === c.day)
        return [c, same >= 0 ? now.splice(same, 1)[0] : null]
      })
      for (const pair of pairs) pair[1] ??= now.shift() ?? null
      for (const [from, to] of [...pairs, ...now.map((n) => [null, n])]) {
        moved.push({ id, name, section: offer.section, kind: kindOf(from, to), from: from && placeOf(from), to: to && placeOf(to) })
      }
    }
  }
  return moved
}
