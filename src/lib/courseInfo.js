// Names and fields of the courses come from src/data/courses.json. Edit them there.
import COURSES from '../data/courses.json' with { type: 'json' }
import { baseCourse } from './courseRules.js'

export * from './courseRules.js'

// The fields that courses.json can use. Each one has its own colour.
export const FIELDS = {
  programming: 'Programming',
  systems: 'Systems and networks',
  software: 'Software and web',
  ai: 'AI',
  databases: 'Databases',
  maths: 'Maths',
  english: 'English',
  business: 'Business and career',
  social: 'Social studies',
  other: 'Other',
}

const INFO = new Map(Object.entries(COURSES))

// "" when we do not have the full name.
export const fullName = (course) => String(INFO.get(course)?.name ?? '').trim()

// A course that is not in the list, or has an unknown field, is grey ("Other").
export function fieldOf(course) {
  const field = INFO.get(course)?.field
  return Object.keys(FIELDS).includes(field) ? field : 'other'
}

// The colour classes of a course. Courses of one field in `all` get different shades:
// base, stronger, pale, and then the same three with a coloured edge.
export function colourOf(course, all) {
  const field = fieldOf(course)
  const place = Math.max(0, [...new Set(all)].filter((c) => fieldOf(c) === field).indexOf(course))
  return `f-${field} s${place % 3}${place % 6 > 2 ? ' edge' : ''}`
}

// Finds a course by its short or full name. The words can be in any order.
export function matchesSearch(course, text) {
  const all = `${course} ${fullName(course)}`.toLowerCase()
  return text.toLowerCase().split(/\s+/).every((word) => all.includes(word))
}

// "DU-3A" -> 3. Returns null when the section has no clear semester.
export function semesterOf(section) {
  const hit = section.match(/-(\d{1,2})[A-Z]*$/i)
  return hit ? Number(hit[1]) : null
}

// The same short name is one course, even in two semesters. A student's choice is
// "UX" (sections of every semester) or "UX (Sem 3)" (only that semester).
export const choiceFor = (course, semester) => (semester === null ? course : `${course} (Sem ${semester})`)

export function readChoice(choice) {
  const hit = choice.match(/^(.*) \(Sem (\d+)\)$/)
  return hit ? { course: baseCourse(hit[1]), semester: Number(hit[2]) } : { course: baseCourse(choice), semester: null }
}
