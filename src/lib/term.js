// The semester of a timetable, such as "Fall 2026", from the heading of its PDF.

/** "... - FALL 2026 V 1.6" -> "Fall 2026" */
export function findTerm(text) {
  const found = new Set([...text.matchAll(/\b(spring|summer|fall|autumn|winter)\s+(20\d\d)\b/gi)]
    .map(([, name, year]) => `${name[0].toUpperCase()}${name.slice(1).toLowerCase()} ${year}`))
  return found.size === 1 ? [...found][0] : null
}

/** The term on the first page, or null. `pdfjs` is the PDF reader that is already loaded. */
export async function readTerm(pdfjs, bytes) {
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes).slice() })
  try {
    const page = await (await task.promise).getPage(1)
    return findTerm((await page.getTextContent()).items.map((item) => item.str).join(' '))
  } finally {
    await task.destroy()
  }
}
