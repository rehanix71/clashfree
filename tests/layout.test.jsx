import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { DEMO_COURSES, DEMO_ENTRIES } from '../src/data/demo.js'
import { buildTimetable, findPlans, planFacts } from '../src/lib/timetable.js'

const table = buildTimetable(DEMO_ENTRIES)
const filters = { noFirstSlot: false, freeDays: [], sort: 'gaps' }
const found = findPlans(table.offers, DEMO_COURSES, { ...filters, dayCount: table.days.length })
const search = (now, more = {}) => ({ filters, used: filters, ...found, now, plan: found.plans[now], change: () => {}, choose: () => {}, ...more })
const nothing = () => {}
const colour = () => 'f-other s0'
const text = (html) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')
let AutoPlans, MyCourses, Sidebar, Source, Info

beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }))
  AutoPlans = (await import('../src/components/AutoPlans.jsx')).default
  MyCourses = (await import('../src/components/MyCourses.jsx')).default
  Sidebar = (await import('../src/components/Sidebar.jsx')).default
  Source = (await import('../src/components/Source.jsx')).default
  Info = (await import('../src/components/Info.jsx')).default
})
const plans = (now, phone = false, more) => renderToStaticMarkup(<AutoPlans table={table} courses={DEMO_COURSES} search={search(now, more)} colour={colour} phone={phone} fullIds={[]} onSave={nothing} onEdit={nothing} onAddCourse={nothing} />)
const sidebar = (view, phone) => renderToStaticMarkup(<Sidebar view={view} onView={nothing} savedCount={2} onSaved={nothing} phone={phone} />)

describe('the plan on the page', () => {
  it('has its number, and only the first one is called the best', () => {
    expect(text(plans(0))).toContain('|Your best plan|Plan 1 of 138 with no clashes|')
    expect(text(plans(4))).toContain('|Your plan|Plan 5 of 138 with no clashes|')
  })
  it('has no Previous at the start and no Next at the end', () => {
    expect(plans(0)).toMatch(/disabled=""[^>]*>Previous</)
    expect(plans(0)).not.toMatch(/disabled=""[^>]*>Next</)
    expect(plans(found.plans.length - 1)).toMatch(/disabled=""[^>]*>Next</)
  })
  it('cannot be saved when nothing fits', () => {
    const html = plans(-1, false, { plans: [], plan: undefined })
    expect(html).toContain('No plan fits')
    expect(html).not.toMatch(/Save|Next/)
  })
  it('has a line with its days, free slots and times', () => {
    expect(planFacts({ freeDays: [0], gaps: 2, starts: '8:30', ends: '16:15' }, 6).map((f) => f.join(' '))).toEqual(['5 days on campus', '2 free slots between classes', '8:30 to 16:15 earliest and latest'])
    expect(planFacts({ freeDays: [0, 1, 2, 3, 4], gaps: 0, starts: '8:30', ends: '9:45' }, 6).map((f) => f[0])).toEqual(['1 day', 'No free slots', '8:30 to 9:45'])
  })
})

describe('the menu', () => {
  it('marks the open part, and has Courses only on a phone', () => {
    expect(sidebar('build', false)).toMatch(/aria-current="page"[^>]*>Build myself</)
    expect(sidebar('auto', false)).not.toContain('Courses')
    expect(text(sidebar('courses', true))).toContain('|Plans|Courses|Build|Saved |2|')
    expect(text(sidebar('auto', false))).toContain('|Plans|Build myself|Compare|Saved |2|')
  })
  it('has every chosen course with its section', () => {
    const { offers } = found.plans[0]
    const html = text(renderToStaticMarkup(<MyCourses courses={[...DEMO_COURSES, 'Vision']} offers={table.offers} shown={offers} none="No plan yet" colour={colour} />))
    for (const o of offers) expect(html).toContain(`|${o.course}|Section ${o.section}|`)
    expect(html).toContain('|Vision|No plan yet|')
  })
})

describe('the page', () => {
  it('has no buttons for things that do not exist yet', () => {
    const all = [plans(0), plans(0, true), sidebar('auto', false), sidebar('auto', true)].join()
    expect(all).not.toMatch(/add to calendar/i)
  })
  it('always has the label "Demo data", the demo PDF and "Use my own file"', () => {
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
    for (const words of ['Demo data', 'Download demo PDF', 'demo-timetable.pdf']) expect(app).toContain(words)
    const source = (own) => text(renderToStaticMarkup(<Source version="Demo University, version 1.0." own={own} />))
    expect(source(false)).toContain('|Use my own file|Demo University, version 1.0.|')
    expect(source(true)).toContain('|Use another file|')
  })
  it('has the name ClashFree in the menu and at the end', () => {
    expect(text(sidebar('auto', false))).toContain('|ClashFree|')
    expect(text(renderToStaticMarkup(<Info />))).toContain('|ClashFree|')
  })
})
