import { describe, expect, it } from 'vitest'
import { SAMPLE } from './sampleData.js'
import { buildTimetable } from './timetable.js'
import { dayRows } from './week.js'

const { slots } = buildTimetable(SAMPLE.entries)
const at = (from, to = from) => ({ from, to, start: slots[from - 1].start, end: slots[to - 1].end })
const text = (rows) => rows.map((r) => `${r.item ? 'class' : 'free'} ${r.start} to ${r.end}`)

describe('rows of one day on a phone', () => {
  it('shows only the classes and the gaps between them', () => {
    expect(text(dayRows([at(4), at(2)], slots))).toEqual(['class 9:30 to 10:45', 'free 11:00 to 12:15', 'class 12:30 to 13:45'])
  })
  it('joins a long gap into one row', () => {
    expect(text(dayRows([at(1), at(5)], slots))).toEqual(['class 8:00 to 9:15', 'free 9:30 to 13:45', 'class 14:00 to 15:15'])
  })
  it('shows a lab across two times once', () => {
    expect(text(dayRows([at(3, 4), at(5)], slots))).toEqual(['class 11:00 to 13:45', 'class 14:00 to 15:15'])
    const rows = dayRows([at(3, 4)], slots, true)
    expect(rows.map((r) => [r.from, r.to, !!r.item])).toEqual([[1, 1, false], [2, 2, false], [3, 4, true], [5, 5, false], [6, 6, false]])
  })
  it('gives nothing, or every time, for a day with no class', () => {
    expect(dayRows([], slots)).toEqual([])
    expect(dayRows([], slots, true)).toHaveLength(slots.length)
  })
  it('never hides a class that clashes after a new version', () => {
    expect(dayRows([at(3, 4), at(4)], slots, true).filter((r) => r.item)).toHaveLength(2)
  })
})
