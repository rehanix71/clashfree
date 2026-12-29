import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEMO_ENTRIES } from '../src/data/demo.js'
import { baseCourse, FIELDS } from '../src/lib/courseInfo.js'

const text = readFileSync(new URL('../src/data/courses.json', import.meta.url), 'utf8')
const courses = JSON.parse(text)
const names = Object.keys(courses)

describe('courses.json', () => {
  it('has one course on each line, A to Z, with a name and a known field', () => {
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')))
    expect(text.trim().split(/\r?\n/)).toHaveLength(names.length + 2)
    for (const { name, field } of Object.values(courses)) {
      expect(typeof name).toBe('string')
      expect(Object.keys(FIELDS)).toContain(field)
    }
  })
  it('has only the invented courses of the demo, and all of them', () => {
    expect(names).toEqual([...new Set(DEMO_ENTRIES.map((e) => baseCourse(e.course)))].sort((a, b) => a.localeCompare(b, 'en')))
  })
})
