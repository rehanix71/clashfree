const NEEDED = ['section', 'day', 'course', 'start', 'end']

// Checks an own file, and the own file that this browser stored.
export function checkEntries(data) {
  const entries = data?.entries
  if (!Array.isArray(entries) || !entries.length) throw new Error('No classes were found in this file.')
  const bad = entries.find((e) => NEEDED.some((k) => typeof e[k] !== 'string' || !e[k])
    || !Number.isInteger(e.startSlot) || !Number.isInteger(e.endSlot) || e.endSlot < e.startSlot)
  if (bad) throw new Error('This file does not have the timetable layout we expect.')
  return entries
}
