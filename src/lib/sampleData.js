// Made-up sections, used only by the tests. The website must never import this file.
const TIMES = [['8:00', '9:15'], ['9:30', '10:45'], ['11:00', '12:15'], ['12:30', '13:45'], ['14:00', '15:15'], ['15:30', '16:45']]
const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }

// course, section, room, class times, lab room, lab time (first of two slots)
const ROWS = [
  ['Cloud', 'DU-5A', 'DH-201', ['Mon2', 'Wed2'], 'DH-LAB-3', 'Tue3'],
  ['Cloud', 'DU-5C', 'DH-202', ['Mon4', 'Thu2'], 'DH-LAB-3', 'Fri1'],
  ['Cloud', 'DU-5F', 'DH-201', ['Tue2', 'Thu4'], 'DH-LAB-4', 'Wed5'],
  ['Cloud', 'DU-5H', 'DH-203', ['Mon1', 'Wed1'], 'DH-LAB-3', 'Thu1'],
  ['Net Basics', 'DU-6A', 'DH-202', ['Mon3', 'Wed3'], 'DH-LAB-4', 'Thu5'],
  ['Net Basics', 'DU-6D', 'DH-205', ['Mon2', 'Thu3'], 'DH-LAB-4', 'Tue5'],
  ['Net Basics', 'DU-6F', 'DH-202', ['Tue1', 'Thu1'], 'DH-LAB-3', 'Mon5'],
  ['Num Logic', 'DU-3B', 'DH-204', ['Tue2', 'Thu2']],
  ['Num Logic', 'DU-3F', 'DH-204', ['Mon2', 'Wed4']],
  ['Num Logic', 'DU-3K', 'DH-203', ['Wed2', 'Fri3']],
  ['Tech Talk', 'DU-2C', 'DH-203', ['Mon4', 'Thu3']],
  ['Tech Talk', 'DU-2E', 'DH-204', ['Mon2', 'Wed5']],
  ['Tech Talk', 'DU-2A', 'DH-203', ['Tue4', 'Thu4']],
  ['UX', 'DU-8A', 'DH-206', ['Tue5', 'Thu4']],
  ['UX', 'DU-8C', 'DH-206', ['Wed2', 'Fri2']],
  ['Coding 2', 'DU-2B', 'DH-201', ['Mon3', 'Wed4'], 'DH-LAB-3', 'Fri3'],
  ['Smart Sys', 'DU-2A', 'DH-201', ['Mon6', 'Wed3'], 'DH-LAB-(A&B)', 'Thu5'],
  // The same short name in two semesters: one course, two semesters.
  ['Vision', 'DU-4A', 'DH-202', ['Mon1', 'Wed6'], 'DH-LAB-3', 'Fri5'],
  ['Vision', 'DU-8A', 'DH-206', ['Tue1', 'Thu6']],
]

const entry = (course, section, room, at, span) => {
  const from = Number(at[3])
  const to = from + span - 1
  return {
    section, course: span === 2 ? `${course} (Lab)` : course, day: DAYS[at.slice(0, 3)],
    startSlot: from, endSlot: to, start: TIMES[from - 1][0], end: TIMES[to - 1][1],
    room, teacher: '', isLab: span === 2,
  }
}

export const SAMPLE = {
  isSample: true,
  version: 'Sample timetable',
  entries: ROWS.flatMap(([course, section, room, times, labRoom, labAt]) => [
    ...times.map((at) => entry(course, section, room, at, 1)),
    ...(labAt ? [entry(course, section, labRoom, labAt, 2)] : []),
  ]),
}
export const SAMPLE_COURSES = ['Cloud (Sem 5)', 'Net Basics (Sem 6)', 'Num Logic (Sem 3)', 'Tech Talk (Sem 2)', 'UX (Sem 8)']
