// Rules for course names. This file does not read courses.json.

// Same course, two spellings in a PDF. Add a pair only if you are sure.
const SAME_COURSE = { 'Net. Basics': 'Net Basics' }

// "UX (Lab)", "UX (LAB)", "UX(Lab)" and "UX (2hr)" -> "UX"
export function baseCourse(name) {
  const clean = name.replace(/\s*\((lab|2\s*hr)\)\s*/gi, '').replace(/\s+/g, ' ').trim()
  return SAME_COURSE[clean] ?? clean
}

// Normal classes that are held in a lab room. The PDF does not say this.
const NOT_LABS = ['Tech Talk']

// The parser cannot know if a class in a lab room without a lab mark is a lab.
// For the courses in NOT_LABS we do know, so they are not unclear any more.
export function settleLabs({ entries, warnings = [], ...rest }) {
  const key = (x) => [x.page, x.section, x.day, x.startSlot].join('|')
  const known = entries.filter((e) => e.isLab === null && e.course && NOT_LABS.includes(baseCourse(e.course)))
  const keys = new Set(known.map(key))
  return {
    ...rest,
    entries: entries.map((e) => (known.includes(e) ? { ...e, isLab: false } : e)),
    warnings: warnings.filter((w) => !(/isLab is unclear/.test(w.message) && keys.has(key(w)))),
  }
}
