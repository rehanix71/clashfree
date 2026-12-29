import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeDemoPdf } from '../scripts/makeDemoPdf.mjs'
import { DEMO_COURSES, DEMO_ENTRIES } from '../src/data/demo.js'
import { fullName, settleLabs } from '../src/lib/courseInfo.js'
import { parseTimetable } from '../src/lib/parseTimetable.js'
import { buildTimetable, clashBetween, findPlans, planTitle } from '../src/lib/timetable.js'

const path = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url))
const pdf = readFileSync(path('public/demo-timetable.pdf'))
const count = (list) => new Set(list).size

describe('public/demo-timetable.pdf', () => {
  let result
  beforeAll(async () => { result = await parseTimetable(pdf) })

  it('is read with 11 sections and 110 classes, 22 of them labs, and no warnings', () => {
    expect(result.version).toBe('1.0')
    expect(result.warnings).toEqual([])
    expect(count(result.entries.map((e) => e.section))).toBe(11)
    expect(result.entries).toHaveLength(110)
    expect(result.entries.filter((e) => e.isLab)).toHaveLength(22)
    expect(result.entries.filter((e) => e.endSlot > e.startSlot)).toHaveLength(22)
  })
  it('has the same classes as the demo on the website', () => {
    const lines = (entries) => entries.map((e) => [e.section, e.day, e.startSlot, e.endSlot, e.start, e.end, e.course, e.room, e.isLab].join('|')).sort()
    expect(lines(settleLabs(result).entries)).toEqual(lines(DEMO_ENTRIES))
  })
  it('has no teacher names', () => {
    expect([...new Set(result.entries.map((e) => e.teacher))]).toEqual(['Staff'])
    expect(DEMO_ENTRIES.some((e) => 'teacher' in e)).toBe(false)
  })
  it('is the newest one: run "npm run make-demo" if this fails', () => {
    expect(makeDemoPdf().equals(pdf)).toBe(true)
  })
})

describe('the demo timetable', () => {
  const { offers, days } = buildTimetable(DEMO_ENTRIES)
  const { plans } = findPlans(offers, DEMO_COURSES)

  it('has 12 courses with a full name, 3 or 4 sections each, Monday to Saturday', () => {
    const courses = [...new Set(offers.map((o) => o.course))]
    expect(courses).toHaveLength(12)
    for (const course of courses) {
      expect(fullName(course), course).not.toBe('')
      expect([3, 4]).toContain(offers.filter((o) => o.course === course).length)
    }
    expect(count(DEMO_ENTRIES.map((e) => e.day))).toBe(6)
  })
  it('has 138 plans for the 5 example courses, and also clashes', () => {
    expect(DEMO_COURSES).toHaveLength(5)
    expect(plans).toHaveLength(138)
    const mine = offers.filter((o) => DEMO_COURSES.includes(o.course))
    expect(mine.some((a) => mine.some((b) => a.course !== b.course && clashBetween(a, b)))).toBe(true)
  })
  it('has enough plans for the filters', () => {
    expect(findPlans(offers, DEMO_COURSES, { noFirstSlot: true }).plans.length).toBeGreaterThanOrEqual(10)
    const free = days.map((_, day) => findPlans(offers, DEMO_COURSES, { freeDays: [day] }).plans.length)
    expect(free.filter((n) => n >= 5).length).toBeGreaterThanOrEqual(3)
  })
  it('never uses one room, or one section, for two classes at the same time', () => {
    for (const key of ['room', 'section']) {
      const used = DEMO_ENTRIES.flatMap((e) => (e.isLab ? [e.startSlot, e.endSlot] : [e.startSlot]).map((slot) => `${e[key]}|${e.day}|${slot}`))
      expect(count(used), key).toBe(used.length)
    }
  })
  it('says "to Saturday" only for plans with Saturday classes', () => {
    const noFreeWeekday = plans.filter((p) => !p.info.freeDays.some((d) => d < 5))
    const texts = noFreeWeekday.map((p) => [p.offers.some((o) => o.meetings.some((m) => m.day === 5)), planTitle(p.info, days)])
    expect(texts.some(([saturday]) => saturday)).toBe(true)
    expect(texts.some(([saturday]) => !saturday)).toBe(true)
    for (const [saturday, text] of texts) expect(text).toMatch(saturday ? /^Classes Monday to Saturday, / : /^Classes Monday to Friday, /)
  })
})
