import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_COURSES, DEMO_ENTRIES, DEMO_VERSION } from '../data/demo.js'
import { SAMPLE } from './sampleData.js'
import { baseCourse } from './courseInfo.js'
import { describeChecks, describeDefault, dropRemoved, forgetOwnFile, keepOwnFile, loadDefault, loadFirst, markSeen, noticeIsOpen, picksFor, readPicks, readSaved, rememberPlaces, SAVED_KEYS, setFor, stillFits, upgradeChoices, writePicks } from './source.js'
import { buildTimetable, movedClasses, saveClasses } from './timetable.js'

const without = (id) => SAMPLE.entries.filter((e) => `${baseCourse(e.course)}|${e.section}` !== id)

beforeEach(() => {
  const store = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  })
})

describe('which timetable is shown', () => {
  it('is the invented one by default', () => {
    expect(loadFirst()).toEqual({ own: false, version: DEMO_VERSION, entries: DEMO_ENTRIES })
    expect(describeDefault(loadFirst())).toBe(`Demo University, version ${DEMO_VERSION}.`)
  })
  it('does not replace an own file', () => {
    const own = { own: true, name: 'mine.pdf', version: '1.5', entries: SAMPLE.entries, warnings: 0 }
    keepOwnFile(own)
    expect(loadFirst()).toEqual(own)
    forgetOwnFile()
    expect(loadFirst()).toEqual(loadDefault())
  })
  it('is the default one when the stored own file is damaged', () => {
    for (const bad of ['{"entries":[]}', '{"entries":[{"section":"DU-3A"}]}', '7', 'not json']) {
      localStorage.setItem('clashfree:own-file', bad)
      expect(loadFirst()).toEqual(loadDefault())
    }
  })
})

describe('new version of the default timetable', () => {
  it('is noticed once, and not on the first visit', () => {
    expect(markSeen({ version: 'a' })).toBe(false)
    expect(markSeen({ version: 'a' })).toBe(false)
    expect(markSeen({ version: 'b' })).toBe(true)
    expect(markSeen({ version: 'b' })).toBe(false)
  })
  it('keeps the courses and says what needs a check', () => {
    const mine = Object.freeze({
      courses: Object.freeze(['Cloud (Sem 5)', 'Coding 2 (Sem 2)']),
      mineIds: Object.freeze(['Cloud|DU-5A', 'Coding 2|DU-2B']),
      saved: Object.freeze([{ number: 1, ids: ['Cloud|DU-5A'] }, { number: 2, ids: ['Coding 2|DU-2B'] }]),
    })
    expect(describeChecks(mine, buildTimetable(without('Coding 2|DU-2B')))).toEqual([
      'Taken out of your courses, because the timetable no longer has it: Coding 2 (Coding with Objects).',
      'Taken out of "Build myself": Coding 2 DU-2B.',
      'Open "Saved" and check Timetable 2.',
    ])
    expect(mine.courses).toEqual(['Cloud (Sem 5)', 'Coding 2 (Sem 2)'])
    expect(describeChecks(mine, buildTimetable(SAMPLE.entries))).toEqual([])
  })
  it('takes a removed course out of the choices, and nothing else', () => {
    const table = buildTimetable(without('Coding 2|DU-2B'))
    const saved = [{ number: 1, ids: ['Coding 2|DU-2B'], classes: {} }]
    const mine = { courses: ['Coding 2', 'Cloud (Sem 5)'], mineIds: ['Coding 2|DU-2B', 'Cloud|DU-5A'], mineClasses: {}, saved }
    const { choices, removed } = dropRemoved(mine, table)
    expect(removed).toEqual(['Coding 2'])
    expect(choices).toEqual({ courses: ['Cloud (Sem 5)'], mineIds: ['Cloud|DU-5A'], mineClasses: {}, saved })
    expect(dropRemoved(choices, table).removed).toEqual([])
  })
  it('keeps a course that only left the chosen semester', () => {
    const table = buildTimetable(without('Vision|DU-4A'))
    const mine = { courses: ['Vision (Sem 4)'], mineIds: [], saved: [] }
    expect(dropRemoved(mine, table).choices.courses).toEqual(['Vision (Sem 4)'])
    expect(describeChecks(mine, table)).toEqual(['Not in this timetable: Vision, Sem 4.'])
  })
  it('never keeps two classes that now clash', () => {
    const { offers } = buildTimetable(SAMPLE.entries)
    expect(stillFits(['Cloud|DU-5A', 'Net Basics|DU-6D'], offers).map((o) => o.id)).toEqual(['Cloud|DU-5A'])
  })
})

describe('moved class in a saved timetable', () => {
  it('is named in the message after a new version', () => {
    const { offers, days } = buildTimetable(SAMPLE.entries)
    const ids = ['Tech Talk|DU-2C']
    const saved = [{ number: 3, ids, classes: saveClasses(offers.filter((o) => ids.includes(o.id)), days) }]
    const moved = buildTimetable(SAMPLE.entries.map((e) => (e.section === 'DU-2C' && e.day === 'Monday' ? { ...e, day: 'Friday' } : e)))
    expect(describeChecks({ courses: [], mineIds: [], saved }, moved)).toEqual(['Open "Saved" and check Timetable 3.'])
  })
})

describe('notice', () => {
  it('stays closed until the default timetable has a new version', () => {
    expect(noticeIsOpen(null, 'v1')).toBe(true)
    expect(noticeIsOpen('v1', 'v1')).toBe(false)
    expect(noticeIsOpen('v1', 'v2')).toBe(true)
  })
})

describe('moved class in "Build myself"', () => {
  const table = buildTimetable(SAMPLE.entries)
  const get = (id, from = table) => from.offers.find((o) => o.id === id)
  const id = 'Tech Talk|DU-2C'
  const next = buildTimetable(SAMPLE.entries.map((e) => (e.section === 'DU-2C' && e.day === 'Monday' ? { ...e, day: 'Friday' } : e)))
  const places = rememberPlaces([get(id)], [], {}, table.days)

  it('is found and named after a new version', () => {
    expect(movedClasses({ ids: [id], classes: places }, next)).toMatchObject([{ id, kind: 'Moved', from: 'Monday 12:30 to 13:45, DH-203' }])
    expect(describeChecks({ courses: [], mineIds: [id], mineClasses: places, saved: [] }, next)).toEqual(['Changed in "Build myself": Tech Talk DU-2C.'])
  })
  it('keeps its mark when another course is added, until it is added again', () => {
    const more = rememberPlaces([get(id, next), get('Vision|DU-4A', next)], [get(id, next)], places, next.days)
    expect(movedClasses({ ids: Object.keys(more), classes: more }, next)).toHaveLength(1)
    const again = rememberPlaces([get(id, next)], [], more, next.days)
    expect(movedClasses({ ids: [id], classes: again }, next)).toEqual([])
  })
})

describe('older saved choices', () => {
  const table = buildTimetable(SAMPLE.entries)
  it('become one course with a semester choice', () => {
    const old = {
      courses: ['Cloud (Sem 5)', 'Vision (Sem 4)', 'Vision (Sem 8)'],
      mineIds: ['Vision (Sem 4)|DU-4A', 'Vision (Sem 8)|DU-8A'],
      saved: [{ number: 1, ids: ['Vision (Sem 8)|DU-8A'], classes: { 'Vision (Sem 8)|DU-8A': [{ name: 'Vision', day: 'Friday', start: '8:00', end: '9:15', room: 'X-1' }] } }, { number: 2, ids: ['Cloud|DU-5A'] }],
    }
    const next = upgradeChoices(old, table)
    expect(next.courses).toEqual(['Cloud (Sem 5)', 'Vision'])
    expect(next.mineIds).toEqual(['Vision|DU-4A', 'Vision|DU-8A'])
    expect(Object.keys(next.mineClasses)).toEqual(next.mineIds)
    // The saved places are kept, so the moved class is still marked.
    expect(next.saved[0].classes['Vision|DU-8A'][0].day).toBe('Friday')
    expect(next.saved[1].classes['Cloud|DU-5A']).toHaveLength(3)
    expect(stillFits(next.mineIds, table.offers, next.courses).map((o) => o.id)).toEqual(['Vision|DU-4A'])
    expect(upgradeChoices(next, table)).toEqual(next)
  })
  it('keep a chosen semester, and a plain name means either one', () => {
    const next = upgradeChoices({ courses: ['Vision (Sem 8)', 'Cloud'], mineIds: [], saved: [] }, table)
    expect(next.courses).toEqual(['Vision (Sem 8)', 'Cloud'])
    expect(stillFits(['Vision|DU-4A'], table.offers, next.courses)).toEqual([])
    expect(stillFits(['Vision|DU-4A'], table.offers, ['Vision']).map((o) => o.id)).toEqual(['Vision|DU-4A'])
  })
  it('do not break the page when they are damaged', () => {
    const set = (key, value) => localStorage.setItem(`clashfree:${key}`, value)
    set('my-courses', '{"a":1}')
    set('my-build', '["Vision|DU-4A", 5, null, "noSection"]')
    set('my-build-classes', '{"Vision|DU-4A":"bad"}')
    set('my-saved', '[null, {"number":1}, {"number":2,"ids":["Cloud|DU-5A"],"classes":[]}]')
    const stored = { ...readPicks('default'), saved: readSaved() }
    expect(stored).toEqual({ courses: [], mineIds: ['Vision|DU-4A', 'noSection'], mineClasses: {}, fullIds: [], fullBefore: {}, fullTerm: null, saved: [{ number: 2, ids: ['Cloud|DU-5A'], classes: {} }] })
    const next = upgradeChoices(stored, table)
    expect(() => describeChecks(next, table)).not.toThrow()
    // Courses that cannot be read at all are the same as a first visit.
    set('my-courses', 'not json')
    expect(picksFor({ default: readPicks('default') }, 'default').courses).toEqual(DEMO_COURSES)
  })
})

describe('choices for the default timetable and for an own file', () => {
  const table = buildTimetable(SAMPLE.entries)
  const ownTable = buildTimetable(without('Coding 2|DU-2B').filter((e) => !e.course.startsWith('Vision')))
  const mine = { courses: ['Coding 2', 'Vision (Sem 4)', 'Cloud'], mineIds: ['Coding 2|DU-2B', 'Cloud|DU-5A'], mineClasses: {} }
  const readSets = () => ({ default: readPicks('default'), own: readPicks('own') })
  const open = (set, on) => {
    const { choices } = dropRemoved(upgradeChoices({ ...picksFor(readSets(), set), saved: [] }, on, set), on)
    writePicks(set, choices)
    return choices
  }

  it('are separate: an own file without some courses changes nothing in the default', () => {
    writePicks('default', mine)
    open('default', table)
    const before = readPicks('default')

    // The own file starts with the default choices that it has.
    expect(open('own', ownTable)).toMatchObject({ courses: ['Cloud'], mineIds: ['Cloud|DU-5A'] })
    writePicks('own', { courses: ['Smart Sys'], mineIds: [], mineClasses: {} })

    expect(readPicks('default')).toEqual(before)
    expect(open('default', table)).toMatchObject({ courses: mine.courses, mineIds: mine.mineIds })
    // The own choices are still there too.
    expect(open('own', ownTable).courses).toEqual(['Smart Sys'])
  })
  it('keep an empty list for an own file, and do not copy the default again', () => {
    writePicks('default', mine)
    writePicks('own', { courses: [], mineIds: [], mineClasses: {} })
    expect(picksFor(readSets(), 'own').courses).toEqual([])
  })
  it('start with the 5 example courses on the first visit, and stay empty when the student removed them', () => {
    expect(readSets()).toEqual({ default: null, own: null })
    expect(picksFor(readSets(), 'default')).toEqual({ courses: DEMO_COURSES, mineIds: [], mineClasses: {}, fullIds: [], fullBefore: {}, fullTerm: null })
    writePicks('default', { ...mine, courses: [] })
    expect(picksFor(readSets(), 'default').courses).toEqual([])
    expect([setFor({ own: true }), setFor({ own: false })]).toEqual(['own', 'default'])
  })
  it('never fill the places of a saved timetable from an own file', () => {
    const saved = [{ number: 1, ids: ['Cloud|DU-5A'] }]
    expect(upgradeChoices({ ...mine, saved }, ownTable, 'own').saved[0].classes).toBeUndefined()
  })
})

describe('saved timetables', () => {
  it('are one list for the default timetable and another for an own file', () => {
    localStorage.setItem('clashfree:my-saved', '[{"number":1,"ids":["UX|DU-3A"]}]')
    localStorage.setItem('clashfree:own-saved', '[{"number":7,"ids":["Cloud|DU-5A"]}, null]')
    expect(readSaved().map((s) => s.number)).toEqual([1])
    expect(readSaved('own').map((s) => s.number)).toEqual([7])
    expect(Object.keys(SAVED_KEYS)).toEqual(['default', 'own'])
  })
})
