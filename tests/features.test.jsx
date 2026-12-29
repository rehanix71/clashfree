import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_COURSES, DEMO_ENTRIES } from '../src/data/demo.js'
import { drawPlan, imageSize, shareFile, SITE, wrapText } from '../src/lib/shareImage.js'
import { picksFor, readPicks, upgradeChoices, writePicks } from '../src/lib/source.js'
import { breaksFilters, buildTimetable, checkSaved, clashBetween, coursesFor, describeDays, findPlans, otherSections } from '../src/lib/timetable.js'

const table = buildTimetable(DEMO_ENTRIES)
const { offers, days, slots } = table
const get = (id) => offers.find((o) => o.id === id)
const { plans } = findPlans(offers, DEMO_COURSES)
const nothing = () => {}
const colour = () => 'f-other s0'
const text = (html) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')

let SwapPanel, FullList, Compare, Notice, Info
beforeAll(async () => {
  SwapPanel = (await import('../src/components/SwapPanel.jsx')).default
  FullList = (await import('../src/components/FullList.jsx')).default
  Compare = (await import('../src/components/Compare.jsx')).default
  Notice = (await import('../src/components/Notice.jsx')).default
  Info = (await import('../src/components/Info.jsx')).default
})
afterEach(() => vi.unstubAllGlobals())

describe('swap', () => {
  it('offers every other section, and "swap" always gives a plan without a clash', () => {
    let swaps = 0
    let clashes = 0
    for (const plan of plans) for (const offer of plan.offers) {
      const others = otherSections(offer, plan.offers, offers, DEMO_COURSES)
      expect(others).toHaveLength(offers.filter((o) => o.course === offer.course).length - 1)
      for (const o of others) {
        const next = plan.offers.map((x) => (x === offer ? o.offer : x))
        expect(checkSaved(next.map((x) => x.id), offers).ok).toBe(o.action === 'swap')
        if (o.action === 'swap') swaps++
        else {
          clashes++
          expect(clashBetween(o.offer, plan.offers.find((x) => x.course === o.withCourse))).toEqual(o.at)
        }
      }
    }
    expect(swaps).toBeGreaterThan(0)
    expect(clashes).toBeGreaterThan(0)
  })
  it('uses only the chosen semester', () => {
    const two = buildTimetable([...DEMO_ENTRIES, { ...DEMO_ENTRIES.find((e) => e.course === 'UX'), section: 'DU-5A' }]).offers
    const mine = [two.find((o) => o.id === 'UX|DU-3A')]
    const ids = (choice) => otherSections(mine[0], mine, two, [choice]).map((o) => o.offer.id)
    expect(ids('UX (Sem 3)')).not.toContain('UX|DU-5A')
    expect(ids('UX')).toContain('UX|DU-5A')
  })
  it('knows which sections break a filter', () => {
    expect(breaksFilters(get('UX|DU-3A'), { noFirstSlot: true, freeDays: [] })).toBe(true)
    expect(breaksFilters(get('UX|DU-3B'), { noFirstSlot: true, freeDays: [] })).toBe(false)
    expect(breaksFilters(get('UX|DU-3B'), { noFirstSlot: false, freeDays: [2] })).toBe(true)
  })
  it('shows Swap, Clash with the reason, or the mark with Undo', () => {
    const plan = plans.find((p) => p.offers.some((o) => new Set(otherSections(o, p.offers, offers, DEMO_COURSES).map((x) => x.action)).size === 2)).offers
    const offer = plan.find((o) => new Set(otherSections(o, plan, offers, DEMO_COURSES).map((x) => x.action)).size === 2)
    const show = (fullIds) => renderToStaticMarkup(<SwapPanel offer={offer} plan={plan} table={table} courses={DEMO_COURSES} fullIds={fullIds} filters={{ noFirstSlot: false, freeDays: [] }} colour={colour} />)
    expect(text(show([]))).toMatch(/\|Swap\|/)
    expect(text(show([]))).toMatch(/\|Clashes with [\w ]+ on \w+day at \d+:\d+\|Clash\|/)
    expect(show([])).toMatch(/disabled=""[^>]*>Clash</)
    expect(text(show([]))).toContain('This section is full, find another')
    const other = otherSections(offer, plan, offers, DEMO_COURSES)[0].offer
    expect(text(show([other.id]))).toContain('|You marked this as full|Undo|')
  })
})

describe('sections marked as full', () => {
  beforeEach(() => {
    const store = new Map()
    vi.stubGlobal('localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) })
  })
  const picks = (fullIds) => ({ courses: [], mineIds: [], mineClasses: {}, fullIds })
  const sets = () => ({ default: readPicks('default'), own: readPicks('own') })

  it('are in no plan, and plans of other sections stay', () => {
    const id = plans[0].offers[0].id
    const left = findPlans(offers.filter((o) => o.id !== id), DEMO_COURSES).plans
    expect(left.length).toBeGreaterThan(0)
    expect(left).toHaveLength(plans.filter((p) => !p.offers.some((o) => o.id === id)).length)
  })
  it('are stored apart for the default timetable and an own file', () => {
    writePicks('default', picks(['UX|DU-3A']))
    writePicks('own', picks([]))
    expect(['default', 'own'].map((s) => picksFor(sets(), s).fullIds)).toEqual([['UX|DU-3A'], []])
    writePicks('own', picks(['Cloud|DU-5A']))
    expect(['default', 'own'].map((s) => picksFor(sets(), s).fullIds)).toEqual([['UX|DU-3A'], ['Cloud|DU-5A']])
    expect(localStorage.getItem('clashfree:own-full')).toBe('["Cloud|DU-5A"]')
  })
  it('can be missing or damaged in the browser', () => {
    localStorage.setItem('clashfree:my-courses', '["UX"]')
    expect(readPicks('default').fullIds).toEqual([])
    localStorage.setItem('clashfree:my-full', '{"a":1}')
    expect(readPicks('default').fullIds).toEqual([])
    localStorage.setItem('clashfree:my-full', '[1, null, "UX|DU-3A"]')
    expect(readPicks('default').fullIds).toEqual(['UX|DU-3A'])
    expect(upgradeChoices({ ...readPicks('default'), saved: [] }, table).fullIds).toEqual(['UX|DU-3A'])
  })
  it('are listed as the student\'s own note, with Undo', () => {
    const html = text(renderToStaticMarkup(<FullList offers={[get('UX|DU-3A')]} onUndo={nothing} />))
    expect(html).toContain('|You marked this as full|This is your own note, not live seat data.')
    expect(html).toContain('|UX|, section DU-3A|Undo|')
    expect(renderToStaticMarkup(<FullList offers={[]} onUndo={nothing} />)).toBe('')
  })
})

describe('opening a saved plan', () => {
  it('adds its missing courses to "Your courses", and keeps the others', () => {
    const opened = [get('UX|DU-3A'), get('Vision|DU-5A')]
    expect(coursesFor(opened, ['Cloud', 'UX'], offers)).toEqual({ courses: ['Cloud', 'UX', 'Vision'], changed: [], added: ['Vision'] })
    expect(coursesFor(opened, ['Vision', 'UX'], offers)).toEqual({ courses: ['Vision', 'UX'], changed: [], added: [] })
  })
  it('uses the semester of the saved section when there are two', () => {
    const two = buildTimetable([...DEMO_ENTRIES, { ...DEMO_ENTRIES.find((e) => e.course === 'UX'), section: 'DU-5A' }]).offers
    const opened = [two.find((o) => o.id === 'UX|DU-5A')]
    expect(coursesFor(opened, [], two).courses).toEqual(['UX (Sem 5)'])
    expect(coursesFor(opened, ['UX (Sem 3)'], two)).toEqual({ courses: ['UX (Sem 5)'], changed: ['UX (Sem 5)'], added: [] })
  })
})

describe('compare', () => {
  const save = (number, plan) => ({ number, ids: plan.offers.map((o) => o.id).sort() })
  const show = (saved) => text(renderToStaticMarkup(<Compare saved={saved} table={table} colour={colour} onOpen={nothing} onPlans={nothing} />))

  it('has the start, end and gaps of each day', () => {
    for (const plan of plans) {
      const list = describeDays(plan.offers, days)
      expect(list.map((d) => d.day)).toEqual(days)
      expect(list.reduce((n, d) => n + d.gaps, 0)).toBe(plan.info.gaps)
      expect(list.flatMap((d, i) => (d.starts ? [] : [i]))).toEqual(plan.info.freeDays)
    }
    expect(describeDays([get('UX|DU-3A')], days)[4]).toEqual({ day: 'Friday', gaps: 0, starts: '8:30', ends: '9:45' })
  })
  it('shows two saved timetables', () => {
    const html = show([save(1, plans[0]), save(4, plans.at(-1))])
    expect(html).toContain('|First timetable|')
    expect(html).toContain('|Second timetable|')
    expect(html.match(/on campus/g)).toHaveLength(2)
  })
  it('needs two timetables that are still fine', () => {
    expect(show([save(1, plans[0])])).toContain('Save two timetables first.')
    expect(show([save(1, plans[0]), { number: 2, ids: ['UX|DU-9Z'] }])).toContain('cannot be compared')
    expect(show([save(1, plans[0]), { number: 2, ids: [] }])).toContain('Save two timetables first.')
  })
})

describe('share image', () => {
  const draw = (planOffers) => {
    const texts = []
    const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (k === 'fillText' ? (s) => texts.push(s) : k === 'measureText' ? (s) => ({ width: s.length * 9 }) : nothing), set: (t, k, v) => { t[k] = v; return true } })
    drawPlan(ctx, { offers: planOffers, days, slots, colours: () => ({ bg: '#fff', rim: '#000', edge: false }), note: 'Demo data.' })
    return texts
  }
  it('has every class, the site address and the note, but no teacher', () => {
    const plan = plans[0].offers.map((o) => ({ ...o, meetings: o.meetings.map((m) => ({ ...m, teacher: 'Secret Name' })) }))
    const texts = draw(plan)
    for (const o of plan) expect(texts.filter((t) => t === o.section)).toHaveLength(plan.filter((x) => x.section === o.section).reduce((n, x) => n + x.meetings.length, 0))
    expect(texts).toContain(SITE)
    expect(texts).toContain('Demo data.')
    expect(texts.join()).not.toContain('Secret')
    expect(imageSize(slots).height).toBeGreaterThan(slots.length * 90)
  })
  it('breaks long names into lines that fit', () => {
    const measure = (t) => t.length
    expect(wrapText('Data Stores (Lab)', 11, measure)).toEqual(['Data Stores', '(Lab)'])
    expect(wrapText('One two three four', 7, measure)).toEqual(['One two', 'three…'])
    expect(wrapText('Extraordinary', 6, measure)).toEqual(['Extra…'])
  })
  it('uses the share menu of a phone, and downloads when there is none', async () => {
    const click = vi.fn()
    const share = vi.fn(async () => {})
    const stub = (coarse, canShare) => {
      vi.stubGlobal('matchMedia', () => ({ matches: coarse }))
      vi.stubGlobal('navigator', { canShare, share })
    }
    vi.stubGlobal('document', { createElement: () => ({ click, remove: nothing }), body: { append: nothing } })
    const file = new File(['x'], 'my-timetable.png', { type: 'image/png' })
    stub(true, () => true)
    expect(await shareFile(file)).toBe('shared')
    share.mockRejectedValueOnce(Object.assign(new Error(), { name: 'AbortError' }))
    expect(await shareFile(file)).toBe('closed')
    expect(click).not.toHaveBeenCalled()
    share.mockRejectedValueOnce(Object.assign(new Error(), { name: 'NotAllowedError' }))
    expect(await shareFile(file)).toBe('saved')
    stub(true, undefined)
    expect(await shareFile(file)).toBe('saved')
    stub(false, () => true)
    expect(await shareFile(file)).toBe('saved')
    expect(click).toHaveBeenCalledTimes(3)
  })
})

describe('small fixes', () => {
  it('says in the text parts that the timetable is invented, and has no link to another timetable', () => {
    const html = renderToStaticMarkup(<Info />)
    expect(html).toContain('Demo University and all its courses, sections and rooms are invented')
    expect(html).not.toContain('?demo')
  })
  it('has a short notice on a phone that still says "not official"', () => {
    const html = text(renderToStaticMarkup(<Notice phone onClose={nothing} />))
    expect(html).toContain('Demo data, not real classes. Not an official university website.')
    expect(html.length).toBeLessThan(90)
  })
})
