// The default timetable, of "Demo University". Everything here is invented.
// The website shows this list, and scripts/makeDemoPdf.mjs makes the demo PDF from it.
// After a change here, give it a new DEMO_VERSION and run: npm run make-demo
const TIMES = [['8:30', '9:45'], ['10:00', '11:15'], ['11:30', '12:45'], ['13:30', '14:45'], ['15:00', '16:15']]
const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }

export const DEMO_VERSION = '1.0'
// The courses that are already chosen on the first visit.
export const DEMO_COURSES = ['Coding 2', 'Data Stores', 'UX', 'Cyber Safe', 'Num Logic']

// section, course, room, class times, lab room, lab time (first of two slots)
const ROWS = [
  ['DU-1A', 'Coding 1', 'DH-101', 'Thu4 Fri2', 'DH-LAB-1', 'Sat4'],
  ['DU-1A', 'Net Basics', 'DH-101', 'Mon1 Tue2', 'DH-LAB-1', 'Sat1'],
  ['DU-1A', 'Num Logic', 'DH-101', 'Mon4 Tue4'],
  ['DU-1A', 'Tech Talk', 'DH-102', 'Thu1 Sat3'],
  ['DU-1B', 'Coding 1', 'DH-101', 'Tue3 Thu1', 'DH-LAB-1', 'Wed4'],
  ['DU-1B', 'Net Basics', 'DH-101', 'Thu3 Sat2', 'DH-LAB-1', 'Tue1'],
  ['DU-1B', 'Num Logic', 'DH-101', 'Wed3 Thu2'],
  ['DU-1B', 'Tech Talk', 'DH-101', 'Tue5 Wed1'],
  ['DU-1C', 'Coding 1', 'DH-102', 'Mon3 Fri2', 'DH-LAB-1', 'Thu4'],
  ['DU-1C', 'Net Basics', 'DH-102', 'Mon5 Fri4', 'DH-LAB-1', 'Thu1'],
  ['DU-1C', 'Num Logic', 'DH-101', 'Fri1 Sat5'],
  ['DU-1C', 'Tech Talk', 'DH-102', 'Wed5 Fri5'],
  ['DU-1D', 'Coding 1', 'DH-101', 'Wed5 Thu5', 'DH-LAB-1', 'Fri1'],
  ['DU-1D', 'Net Basics', 'DH-102', 'Mon1 Wed2', 'DH-LAB-2', 'Thu1'],
  ['DU-1D', 'Num Logic', 'DH-102', 'Tue2 Wed3'],
  ['DU-1D', 'Tech Talk', 'DH-101', 'Mon3 Fri5'],
  ['DU-3A', 'Coding 2', 'DH-102', 'Tue3 Sat5', 'DH-LAB-2', 'Wed4'],
  ['DU-3A', 'Data Stores', 'DH-103', 'Wed2 Fri5', 'DH-LAB-2', 'Tue1'],
  ['DU-3A', 'UX', 'DH-102', 'Thu3 Fri1'],
  ['DU-3A', 'Cyber Safe', 'DH-103', 'Mon3 Fri3'],
  ['DU-3B', 'Coding 2', 'DH-103', 'Thu5 Sat3', 'DH-LAB-2', 'Fri1'],
  ['DU-3B', 'Data Stores', 'DH-101', 'Mon5 Sat4', 'DH-LAB-1', 'Fri4'],
  ['DU-3B', 'UX', 'DH-102', 'Wed4 Thu4'],
  ['DU-3B', 'Cyber Safe', 'DH-101', 'Wed2 Sat1'],
  ['DU-3C', 'Coding 2', 'DH-101', 'Tue1 Fri4', 'DH-LAB-1', 'Mon1'],
  ['DU-3C', 'Data Stores', 'DH-103', 'Mon5 Sat5', 'DH-LAB-2', 'Thu4'],
  ['DU-3C', 'UX', 'DH-102', 'Tue5 Thu2'],
  ['DU-3C', 'Cyber Safe', 'DH-102', 'Mon4 Sat1'],
  ['DU-3D', 'Coding 2', 'DH-104', 'Wed2 Thu2', 'DH-LAB-2', 'Mon1'],
  ['DU-3D', 'Data Stores', 'DH-104', 'Thu4 Fri5', 'DH-LAB-1', 'Mon4'],
  ['DU-3D', 'UX', 'DH-102', 'Thu5 Sat2'],
  ['DU-3D', 'Cyber Safe', 'DH-103', 'Tue5 Fri2'],
  ['DU-5A', 'App Studio', 'DH-103', 'Wed4 Thu3', 'DH-LAB-2', 'Sat1'],
  ['DU-5A', 'Smart Sys', 'DH-104', 'Mon4 Fri2', 'DH-LAB-2', 'Sat4'],
  ['DU-5A', 'Cloud', 'DH-104', 'Thu5 Fri1'],
  ['DU-5A', 'Vision', 'DH-103', 'Wed5 Thu2'],
  ['DU-5B', 'App Studio', 'DH-104', 'Thu3 Sat5', 'DH-LAB-2', 'Mon4'],
  ['DU-5B', 'Smart Sys', 'DH-101', 'Mon2 Sat3', 'DH-LAB-1', 'Tue4'],
  ['DU-5B', 'Cloud', 'DH-103', 'Tue1 Thu4'],
  ['DU-5B', 'Vision', 'DH-102', 'Wed1 Sat4'],
  ['DU-5C', 'App Studio', 'DH-105', 'Tue2 Thu3', 'DH-LAB-2', 'Fri4'],
  ['DU-5C', 'Smart Sys', 'DH-103', 'Mon4 Fri1', 'DH-LAB-1', 'Wed1'],
  ['DU-5C', 'Cloud', 'DH-104', 'Mon2 Wed3'],
  ['DU-5C', 'Vision', 'DH-104', 'Mon5 Thu1'],
]

const entry = (section, course, room, at, span) => {
  const from = Number(at[3])
  const to = from + span - 1
  return {
    section, day: DAYS[at.slice(0, 3)], startSlot: from, endSlot: to, start: TIMES[from - 1][0], end: TIMES[to - 1][1],
    course: span === 2 ? `${course} (Lab)` : course, room, isLab: span === 2,
  }
}

export const DEMO_ENTRIES = ROWS.flatMap(([section, course, room, times, labRoom, labAt]) => [
  ...times.split(' ').map((at) => entry(section, course, room, at, 1)),
  ...(labAt ? [entry(section, course, labRoom, labAt, 2)] : []),
])
