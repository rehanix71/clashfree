// The rows of one day in the phone view, in order of time.
// A class is one row, also when it is a lab across two times: { from, to, item }.
// Times without a class: one row for each when everySlot is true ("Build myself"),
// or one row for each gap between two classes ("Auto plans").
export function dayRows(classes, slots, everySlot = false) {
  const sorted = [...classes].sort((a, b) => a.from - b.from || a.to - b.to)
  const rows = []
  const addEmpty = (from, to) => {
    if (from > to) return
    if (!everySlot) rows.push({ from, to, start: slots[from - 1].start, end: slots[to - 1].end, item: null })
    else for (const s of slots.slice(from - 1, to)) rows.push({ from: s.number, to: s.number, start: s.start, end: s.end, item: null })
  }
  let next = everySlot ? 1 : sorted[0]?.from ?? 1
  for (const item of sorted) {
    addEmpty(next, item.from - 1)
    rows.push({ from: item.from, to: item.to, start: item.start, end: item.end, item })
    next = Math.max(next, item.to + 1)
  }
  if (everySlot) addEmpty(next, slots.length)
  return rows
}
