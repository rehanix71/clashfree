import { describe, expect, it } from 'vitest'
import { baseCourse, fieldOf, fullName, matchesSearch, readChoice, semesterOf, settleLabs } from './courseInfo.js'
import { SAMPLE, SAMPLE_COURSES } from './sampleData.js'
import { buildTimetable, changeOf, checkSaved, choiceLabel, clashBetween, describePlan, findPlans, joinAnd, movedClasses, offerStatus, overlaps, planTitle, saveClasses, semestersOf } from './timetable.js'

const { offers, slots, days } = buildTimetable(SAMPLE.entries)
const get = (id) => offers.find((o) => o.id === id)

describe('course names', () => {
  it('joins lab and theory names', () => {
    expect(['Cloud (Lab)', 'Vision (LAB)', 'Coding 1(Lab)', 'UX (2hr)', 'Net. Basics (Lab)'].map(baseCourse)).toEqual(['Cloud', 'Vision', 'Coding 1', 'UX', 'Net Basics'])
  })
  it('does not guess an unknown field', () => expect(['Not a course', 'constructor'].map(fieldOf)).toEqual(['other', 'other']))
})

describe('buildTimetable', () => {
  it('reads six days and six slots', () => {
    expect(days).toHaveLength(6)
    expect(slots.map((s) => s.start)).toEqual(['8:00', '9:30', '11:00', '12:30', '14:00', '15:30'])
  })
  it('puts the lab with its section', () => expect(get('Cloud|DU-5A').meetings.map((m) => m.isLab)).toEqual([false, true, false]))
})

describe('clashes', () => {
  const m = (day, from, to = from) => ({ day, from, to })
  it('finds overlaps', () => {
    expect(overlaps(m(0, 3, 4), m(0, 4))).toBe(true)
    expect(overlaps(m(0, 3, 4), m(0, 5))).toBe(false)
    expect(overlaps(m(0, 3), m(1, 3))).toBe(false)
  })
})

describe('findPlans', () => {
  // Slow but simple check: try every combination.
  const brute = (list) => list.reduce((acc, c) => acc.flatMap((p) => offers.filter((o) => o.course === readChoice(c).course && o.semester === readChoice(c).semester).map((o) => [...p, o])), [[]])
    .filter((p) => p.every((a, i) => p.slice(i + 1).every((b) => !clashBetween(a, b))))
  it('finds the same plans as trying every combination', () => {
    const key = (p) => p.map((o) => o.id).sort().join()
    const fast = findPlans(offers, SAMPLE_COURSES).plans.map((p) => key(p.offers)).sort()
    expect(fast).toEqual(brute(SAMPLE_COURSES).map(key).sort())
    expect(fast.length).toBeGreaterThan(3)
  })
  it('respects the filters', () => {
    const { plans } = findPlans(offers, SAMPLE_COURSES, { noFirstSlot: true, freeDays: [4] })
    expect(plans.length).toBeGreaterThan(0)
    for (const p of plans) for (const m of p.offers.flatMap((o) => o.meetings)) {
      expect(m.from).not.toBe(1)
      expect(m.day).not.toBe(4)
    }
  })
  // A chosen day must be free in every plan, and no plan that fits may be lost.
  const checkFree = (choices, freeDays) => {
    const isFree = (p) => freeDays.every((d) => p.info.freeDays.includes(d))
    const key = (p) => p.offers.map((o) => o.id).sort().join()
    const { plans } = findPlans(offers, choices, { freeDays })
    expect(plans.length).toBeGreaterThan(0)
    expect(plans.every(isFree)).toBe(true)
    expect(plans.map(key).sort()).toEqual(findPlans(offers, choices).plans.filter(isFree).map(key).sort())
  }
  it('keeps two chosen days free', () => checkFree(SAMPLE_COURSES, [4, 5]))
  it('keeps three chosen days free', () => checkFree(['Num Logic (Sem 3)', 'Tech Talk (Sem 2)'], [2, 4, 5]))
  it('finds no plan when the chosen days cannot all be free', () => {
    // Monday can be free, but not together with Wednesday and Thursday.
    expect(findPlans(offers, ['Cloud (Sem 5)'], { freeDays: [0] }).plans.length).toBeGreaterThan(0)
    expect(findPlans(offers, ['Cloud (Sem 5)'], { freeDays: [0, 2, 3] })).toEqual({ plans: [], missing: ['Cloud (Sem 5)'], capped: false })
  })
  it('uses any day when no free day is chosen', () => {
    expect(findPlans(offers, SAMPLE_COURSES, { freeDays: [] }).plans).toEqual(findPlans(offers, SAMPLE_COURSES).plans)
  })
  it('says which course has no section', () => expect(findPlans(offers, ['Coding 2 (Sem 2)'], { freeDays: [0] }).missing).toEqual(['Coding 2 (Sem 2)']))
  it('stops at the limit', () => expect(findPlans(offers, SAMPLE_COURSES, { limit: 2 })).toMatchObject({ capped: true }))
  it('counts gaps', () => {
    const at = (from) => ({ day: 0, from, to: from, start: slots[from - 1].start, end: slots[from - 1].end })
    expect(describePlan([{ meetings: [at(1), at(4)] }], 6)).toMatchObject({ gaps: 2, starts: '8:00', ends: '13:45' })
  })
})

describe('building by hand', () => {
  const chosen = [get('Cloud|DU-5A')]
  it('gives the right action', () => {
    expect(offerStatus(get('Cloud|DU-5A'), chosen).action).toBe('remove')
    expect(offerStatus(get('Cloud|DU-5C'), chosen).action).toBe('switch')
    expect(offerStatus(get('Tech Talk|DU-2C'), chosen).action).toBe('add')
    expect(offerStatus(get('Net Basics|DU-6D'), chosen)).toMatchObject({ action: 'clash', withCourse: 'Cloud' })
  })
})

describe('new version', () => {
  it('finds removed sections and new clashes', () => {
    expect(checkSaved(['Cloud|DU-5A', 'Tech Talk|DU-2C'], offers).ok).toBe(true)
    expect(checkSaved(['Cloud|DU-9Z'], offers).missing).toEqual(['Cloud|DU-9Z'])
    expect(checkSaved(['Cloud|DU-5A', 'Net Basics|DU-6D'], offers).clash).toBe(true)
  })
})

describe('one course in two semesters', () => {
  const ids = (choice) => findPlans(offers, [choice]).plans.flatMap((p) => p.offers.map((o) => o.id)).sort()

  it('gets the semester from the section', () => {
    expect(['DU-4A', 'DU-8C', 'DU-10B', 'DU'].map(semesterOf)).toEqual([4, 8, 10, null])
    expect(semestersOf('Vision', offers)).toEqual([4, 8])
    expect(semestersOf('Cloud', offers)).toEqual([5])
  })
  it('uses only the sections of the chosen semester, or all of them', () => {
    expect(ids('Vision (Sem 4)')).toEqual(['Vision|DU-4A'])
    expect(ids('Vision (Sem 8)')).toEqual(['Vision|DU-8A'])
    expect(ids('Vision')).toEqual(['Vision|DU-4A', 'Vision|DU-8A'])
    expect(findPlans(offers, ['Vision (Sem 6)']).missing).toEqual(['Vision (Sem 6)'])
  })
  it('is never in a plan twice', () => {
    for (const choices of [['Vision'], ['Vision (Sem 4)', 'Vision (Sem 8)'], ['Vision', 'Vision (Sem 8)'], ['Vision', 'Cloud']]) {
      const { plans } = findPlans(offers, choices)
      expect(plans.length).toBeGreaterThan(0)
      for (const p of plans) expect(p.offers.filter((o) => o.course === 'Vision')).toHaveLength(1)
    }
    // In "Build myself" the other section replaces the first.
    expect(offerStatus(get('Vision|DU-8A'), [get('Vision|DU-4A')]).action).toBe('switch')
    expect(checkSaved(['Vision|DU-4A', 'Vision|DU-8A'], offers)).toMatchObject({ ok: false, twice: ['Vision'] })
  })
  it('shows the choice only when there is one', () => {
    expect(['Vision (Sem 4)', 'Vision', 'Cloud', 'Cloud (Sem 5)', 'Cloud (Sem 6)'].map((c) => choiceLabel(c, offers)))
      .toEqual(['Vision, Sem 4', 'Vision, Sem 4 or 8', 'Cloud', 'Cloud', 'Cloud, Sem 6'])
  })
  it('keeps every lab with the theory class of its section', () => {
    expect(get('Vision|DU-4A').meetings.map((m) => m.isLab)).toEqual([false, false, true])
    for (const lab of SAMPLE.entries.filter((e) => e.isLab)) {
      const offer = get(`${baseCourse(lab.course)}|${lab.section}`)
      expect(offer.meetings.some((m) => m.isLab)).toBe(true)
      expect(offer.meetings.some((m) => !m.isLab)).toBe(true)
    }
  })
})

describe('fields and names', () => {
  it('uses the confirmed fields', () => {
    expect(['Coding 1', 'Cloud', 'UX', 'Vision', 'Data Stores', 'Num Logic', 'Tech Talk', 'New One'].map(fieldOf)).toEqual(['programming', 'systems', 'software', 'ai', 'databases', 'maths', 'english', 'other'])
    expect(['UX', 'Cloud', 'New One', 'constructor'].map(fullName)).toEqual(['User Experience Design', 'Cloud Services', '', ''])
  })
  it('writes a list of days with commas and one "and"', () => {
    expect([[], ['Monday'], ['Monday', 'Friday'], ['Monday', 'Thursday', 'Friday']].map(joinAnd)).toEqual(['', 'Monday', 'Monday and Friday', 'Monday, Thursday and Friday'])
  })
  it('finds a course by its short or full name', () => {
    for (const text of ['net b', 'network basics', 'Basics netw', '']) expect(matchesSearch('Net Basics', text)).toBe(true)
    expect(matchesSearch('Net Basics', 'cloud')).toBe(false)
    expect(matchesSearch('New One', 'new')).toBe(true)
  })
  it('works with a course that is not in courses.json', () => {
    const table = buildTimetable(SAMPLE.entries.map((e) => (e.course.startsWith('Coding 2') ? { ...e, course: 'New One' } : e)))
    expect(findPlans(table.offers, ['New One', 'Cloud']).plans.length).toBeGreaterThan(0)
    expect(choiceLabel('New One', table.offers)).toBe('New One')
  })
  it('treats a course in NOT_LABS as a normal class, and changes nothing else', () => {
    const at = { page: 6, section: 'DU-7A', day: 'Wednesday', startSlot: 5 }
    const other = { ...at, section: 'DU-7B' }
    const unclear = 'In a lab room but not marked as a lab, so isLab is unclear'
    const result = settleLabs({
      version: '1', entries: [{ ...at, course: 'Tech Talk', isLab: null }, { ...other, course: 'Vision', isLab: null }],
      warnings: [{ ...at, message: unclear }, { ...at, message: 'Text passes the cell border' }, { ...other, message: unclear }],
    })
    expect(result.version).toBe('1')
    expect(result.entries.map((e) => e.isLab)).toEqual([false, null])
    expect(result.warnings).toEqual([{ ...at, message: 'Text passes the cell border' }, { ...other, message: unclear }])
  })
})

describe('moved classes', () => {
  const ids = ['Cloud|DU-5A']
  const saved = { number: 1, ids, classes: saveClasses([get(ids[0])], days) }
  const change = (edit) => buildTimetable(SAMPLE.entries.map((e) => (e.section === 'DU-5A' ? edit(e) : e)))

  it('finds nothing when nothing changed', () => expect(movedClasses(saved, { offers, days })).toEqual([]))
  it('shows the old and the new place', () => {
    const lab = change((e) => (e.isLab ? { ...e, day: 'Friday', room: 'DH-LAB-5' } : e))
    expect(movedClasses(saved, lab)).toEqual([{
      id: ids[0], name: 'Cloud (Lab)', section: 'DU-5A', kind: 'Moved',
      from: 'Tuesday 11:00 to 13:45, DH-LAB-3', to: 'Friday 11:00 to 13:45, DH-LAB-5',
    }])
    const room = change((e) => (e.day === 'Monday' ? { ...e, room: 'DH-999' } : e))
    expect(movedClasses(saved, room)).toMatchObject([{ kind: 'New room', from: 'Monday 9:30 to 10:45, DH-201', to: 'Monday 9:30 to 10:45, DH-999' }])
  })
  it('shows a class that was removed or added', () => {
    const fewer = buildTimetable(SAMPLE.entries.filter((e) => !(e.section === 'DU-5A' && e.isLab)))
    expect(movedClasses(saved, fewer)).toMatchObject([{ name: 'Cloud (Lab)', to: null }])
    const old = { ...saved, classes: saveClasses([fewer.offers.find((o) => o.id === ids[0])], days) }
    expect(movedClasses(old, { offers, days })).toMatchObject([{ name: 'Cloud (Lab)', from: null }])
  })
  it('marks only the changed class in the week', () => {
    const lab = change((e) => (e.isLab ? { ...e, day: 'Friday' } : e))
    const offer = lab.offers.find((o) => o.id === ids[0])
    const marks = offer.meetings.map((m) => [m.name, changeOf(movedClasses(saved, lab), offer, m, lab.days)])
    expect(marks).toEqual([['Cloud', null], ['Cloud', null], ['Cloud (Lab)', 'Moved']])
  })
  it('says nothing about a timetable saved without places', () => expect(movedClasses({ number: 1, ids }, { offers, days })).toEqual([]))
})

describe('the text of a plan', () => {
  const text = (freeDays) => planTitle({ freeDays, starts: '8:30', ends: '14:45' }, days)
  it('names Saturday as the last day when it has classes', () => {
    expect(text([])).toBe('Classes Monday to Saturday, 8:30 to 14:45')
  })
  it('says Friday when Saturday is free', () => {
    expect(text([5])).toBe('Classes Monday to Friday, 8:30 to 14:45')
  })
  it('names the free weekdays', () => {
    expect(text([0])).toBe('Monday free, 8:30 to 14:45')
    expect(text([0, 2, 5])).toBe('Monday and Wednesday free, 8:30 to 14:45')
  })
})
