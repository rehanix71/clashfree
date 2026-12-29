import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_COURSES, DEMO_ENTRIES } from '../src/data/demo.js'
import { SAMPLE } from '../src/lib/sampleData.js'
import { buildTimetable, findPlans } from '../src/lib/timetable.js'

const sample = buildTimetable(SAMPLE.entries)
const demo = buildTimetable(DEMO_ENTRIES)
const nothing = () => {}
const colour = () => 'f-other s0'
const decode = (html) => html.replaceAll('&amp;', '&')
const classButtons = (html) => decode(html).match(/<button[^>]*class="block[^>]*>.*?<\/button>/g) ?? []
const visible = (html) => html.replace(/<wbr\/?>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')
let Week, stored

beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: nothing, removeEventListener: nothing }))
  vi.stubGlobal('localStorage', { getItem: () => stored })
  Week = (await import('../src/components/Week.jsx')).default
})
beforeEach(() => { stored = '"week"' })
const plans = ({ days, slots }, offers) => renderToStaticMarkup(<Week days={days} slots={slots} offers={offers} colour={colour} onClass={nothing} />)
const build = ({ days, slots }, offers, more) => renderToStaticMarkup(<Week days={days} slots={slots} offers={offers} colour={colour} cells={() => 2} onPick={nothing} {...more} />)

describe('Day or Week on a phone', () => {
  const [plan] = findPlans(demo.offers, DEMO_COURSES).plans
  it('starts with Day, also when the stored choice is damaged', () => {
    for (const value of [null, '"day"', '"month"', '{"week"', '7']) {
      stored = value
      const html = plans(demo, plan.offers)
      expect(html).toContain('day-tabs')
      expect(html).toMatch(/aria-pressed="true"[^>]*>Day</)
      expect(html).not.toContain('mini-grid')
    }
  })
  it('opens Week when that was chosen, without the day buttons', () => {
    for (const html of [plans(demo, plan.offers), build(demo, plan.offers)]) {
      expect(html).toContain('mini-grid')
      expect(html).toMatch(/aria-pressed="true"[^>]*>Week</)
      expect(html).not.toContain('day-tabs')
    }
  })
})

describe('the week on a phone', () => {
  it('has every section of two timetables, with name and section but no room', () => {
    for (const table of [sample, demo]) for (const offer of table.offers) {
      const buttons = classButtons(plans(table, [offer]))
      expect(buttons).toHaveLength(offer.meetings.length)
      offer.meetings.forEach((m, i) => {
        expect(visible(buttons[i])).toBe(`|${m.name}|${offer.section}|`)
        expect(buttons[i]).toContain(`aria-label="${m.name}, section ${offer.section}, ${table.days[m.day]} ${m.start} to ${m.end}. See other sections"`)
      })
    }
  })
  it('marks every free day, in words too', () => {
    const [plan] = findPlans(demo.offers, DEMO_COURSES, { freeDays: [1], dayCount: demo.days.length }).plans
    const html = plans(demo, plan.offers)
    expect(html).toContain('aria-label="Tuesday, free day"')
    expect(html.match(/<b>Free<\/b>/g)).toHaveLength(plan.info.freeDays.length)
  })
  it('has a button for each empty time in "Build myself"', () => {
    const [offer] = demo.offers
    const used = offer.meetings.reduce((n, m) => n + m.to - m.from + 1, 0)
    const html = build(demo, [offer], { changed: () => 'Moved' })
    expect(html.match(/2 classes to choose from/g)).toHaveLength(demo.days.length * demo.slots.length - used)
    expect(html).toContain(`aria-label="Monday ${demo.slots[0].start}, 2 classes to choose from"`)
    expect(html).toMatch(/, Moved\. Change or remove"/)
    expect(build(demo, [])).not.toContain('free day')
  })
})
