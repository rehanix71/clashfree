import { readFileSync } from 'node:fs'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_COURSES, DEMO_ENTRIES } from '../src/data/demo.js'
import { loadFile } from '../src/lib/loadFile.js'
import { keepFull, picksFor, readPicks, upgradeChoices, writePicks } from '../src/lib/source.js'
import { readTerm } from '../src/lib/term.js'
import { breaksFilters, buildTimetable, checkSaved, describeFull, findPlans, planBefore, planKey, planWithout } from '../src/lib/timetable.js'

const table = buildTimetable(DEMO_ENTRIES)
const { offers } = table
const { plans } = findPlans(offers, DEMO_COURSES)
const without = (id) => offers.filter((o) => o.id !== id)
const changes = (before, after) => after.filter((o) => !before.includes(o)).length
// Every plan with every one of its sections marked as full.
const cases = plans.flatMap(({ offers: plan }) => plan.map((full) => ({ plan, full })))

describe('a section is full', () => {
  it.each(['gaps', 'free', 'early'])('changes as few sections as possible, and takes the best of them by "%s"', (sort) => {
    const seen = { a: 0, b: 0 }
    for (const { plan, full } of cases) {
      // The slow but simple way: look through every plan that is left, best first.
      const left = findPlans(without(full.id), DEMO_COURSES, { sort }).plans.map((p) => p.offers)
      const fewest = Math.min(...left.map((p) => changes(plan, p)))
      const best = left.filter((p) => changes(plan, p) === fewest)
      const next = planWithout(full, plan, offers, DEMO_COURSES, { sort })
      expect(next.changed).toHaveLength(fewest - 1)
      expect(best.map(planKey)).toContain(planKey(next.offers))
      const info = (p) => { const { info: i } = findPlans(p, p.map((o) => o.course)).plans[0]; return [i.gaps, i.freeDays.length, i.ends] }
      expect(info(next.offers)).toEqual(info(best[0]))
      expect(checkSaved(next.offers.map((o) => o.id), offers).ok).toBe(true)
      seen[fewest === 1 ? 'a' : 'b']++
    }
    expect(seen.a).toBeGreaterThan(0)
    expect(seen.b).toBeGreaterThan(0)
  })
  it('a: keeps all other sections when one section fits', () => {
    const { plan, full, next } = cases.map((c) => ({ ...c, next: planWithout(c.full, c.plan, offers, DEMO_COURSES) })).find((c) => !c.next.changed.length)
    expect(next.offers.filter((o) => o.course !== full.course)).toEqual(plan.filter((o) => o.course !== full.course))
    expect(next.offers.some((o) => o.id === full.id)).toBe(false)
    expect(describeFull(full, next)).toMatch(/ is marked as full\. .+ is now DU-\w+\. Your other sections are the same\.$/)
  })
  it('b: says which other sections changed', () => {
    const { plan, full, next } = cases.map((c) => ({ ...c, next: planWithout(c.full, c.plan, offers, DEMO_COURSES) })).find((c) => c.next.changed.length)
    for (const o of next.changed) {
      expect(plan).not.toContain(o)
      expect(describeFull(full, next)).toContain(`${o.course} also changed to ${o.section}.`)
    }
  })
  it('keeps to the filters', () => {
    const filters = { noFirstSlot: true, freeDays: [] }
    for (const { offers: plan } of findPlans(offers, DEMO_COURSES, filters).plans) for (const full of plan) {
      const next = planWithout(full, plan, offers, DEMO_COURSES, filters)
      const left = findPlans(without(full.id), DEMO_COURSES, filters).plans
      expect(!!next).toBe(left.length > 0)
      if (next) expect(next.offers.some((o) => breaksFilters(o, filters))).toBe(false)
    }
  })
  it('c: finds nothing when no plan is left, and says so', () => {
    const only = offers.filter((o) => o.course !== 'UX' || o.id === 'UX|DU-3A')
    const { offers: plan } = findPlans(only, DEMO_COURSES).plans[0]
    const full = plan.find((o) => o.course === 'UX')
    expect(planWithout(full, plan, only, DEMO_COURSES)).toBeNull()
    expect(describeFull(full, null)).toBe('UX DU-3A is marked as full. No plan is left without it.')
  })
  it('c: the page names the section and has Undo', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
    const AutoPlans = (await import('../src/components/AutoPlans.jsx')).default
    const filters = { noFirstSlot: false, freeDays: [], sort: 'gaps' }
    const show = (fullIds) => renderToStaticMarkup(<AutoPlans table={table} courses={DEMO_COURSES} fullIds={fullIds} fullBefore={{}} search={{ filters, used: filters, plans: [], missing: ['UX'], now: -1 }} />).replace(/<[^>]+>/g, '|')
    const html = show(offers.filter((o) => o.course === 'UX').map((o) => o.id))
    expect(html).toContain('No plan is left without UX DU-3A, UX DU-3B, UX DU-3C and UX DU-3D.')
    expect(html).toMatch(/Undo the last mark[^|]*\|+Undo\|/)
    expect(show([])).not.toContain('No plan is left')
    vi.unstubAllGlobals()
  })
})

describe('Undo', () => {
  it('brings back the exact plan from before', () => {
    for (const { plan, full } of cases) {
      const ids = plan.map((o) => o.id)
      expect(planBefore(ids, offers, DEMO_COURSES)).toEqual(plan)
      expect(planBefore(ids, without(full.id), DEMO_COURSES)).toBeNull()
    }
  })
  it('does not bring back a plan that no longer fits', () => {
    const ids = plans[0].offers.map((o) => o.id)
    expect(planBefore(ids, offers, [...DEMO_COURSES, 'Vision'])).toBeNull()
    expect(planBefore(ids, offers, DEMO_COURSES.slice(1))).toBeNull()
    expect(planBefore(undefined, offers, DEMO_COURSES)).toBeNull()
    expect(planBefore([], offers, [])).toBeNull()
  })
})

describe('full marks and the semester', () => {
  beforeEach(() => {
    const store = new Map()
    vi.stubGlobal('localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) })
  })
  afterEach(() => vi.unstubAllGlobals())
  const marks = { fullIds: ['UX|DU-3A'], fullBefore: { 'UX|DU-3A': ['UX|DU-3A'] }, fullTerm: 'Fall 2026' }

  it('stay for a new version of the same semester', () => {
    expect(keepFull(marks, 'Fall 2026')).toEqual({ ...marks, cleared: false })
  })
  it('are cleared when the semester changes', () => {
    expect(keepFull(marks, 'Spring 2027')).toEqual({ fullIds: [], fullBefore: {}, fullTerm: 'Spring 2027', cleared: true })
    expect(keepFull({ ...marks, fullIds: [], fullBefore: {} }, 'Spring 2027').cleared).toBe(false)
  })
  it('stay when a semester is not known, and older marks get the one on the page', () => {
    expect(keepFull(marks, null)).toEqual({ ...marks, cleared: false })
    expect(keepFull({ ...marks, fullTerm: null }, 'Fall 2026')).toEqual({ ...marks, cleared: false })
  })
  it('are stored with their semester, apart for each timetable, and damaged parts are left out', () => {
    const picks = { courses: [], mineIds: [], mineClasses: {}, ...marks }
    writePicks('default', picks)
    writePicks('own', { ...picks, fullIds: [], fullBefore: {}, fullTerm: null })
    expect(readPicks('default')).toEqual(picks)
    expect(readPicks('own').fullIds).toEqual([])
    expect(upgradeChoices({ ...picks, saved: [] }, table)).toMatchObject(marks)
    // An own file from another semester starts with a copy, and the copy is cleared.
    expect(keepFull(picksFor({ default: readPicks('default') }, 'own'), 'Spring 2027').cleared).toBe(true)
    localStorage.setItem('clashfree:my-full-before', '{"a":"x","b":[1],"c":["UX|DU-3A"]}')
    localStorage.setItem('clashfree:my-full-term', '{"a":1}')
    expect(readPicks('default')).toMatchObject({ fullBefore: { c: ['UX|DU-3A'] }, fullTerm: null })
  })
  it('get the semester of an own file', async () => {
    const json = (term) => loadFile(new File([JSON.stringify({ version: '1', term, entries: DEMO_ENTRIES })], 'a.json'))
    expect((await json('Spring 2027')).term).toBe('Spring 2027')
    expect((await json(undefined)).term).toBeNull()
    const pdf = readFileSync(new URL('../public/demo-timetable.pdf', import.meta.url))
    expect(await readTerm(pdfjs, pdf)).toBeNull()
  })
})
