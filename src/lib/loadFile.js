import { checkEntries } from './checkEntries.js'
import { settleLabs } from './courseInfo.js'
import { readTerm } from './term.js'

// The PDF parser is loaded only when it is needed, so the first page stays light.
const parsers = import.meta.glob('./parseTimetable.js')

export async function loadFile(file) {
  let data
  if (/\.json$/i.test(file.name)) {
    try { data = JSON.parse(await file.text()) } catch { throw new Error('This JSON file is damaged.') }
  } else if (/\.pdf$/i.test(file.name)) {
    const load = parsers['./parseTimetable.js']
    if (!load) throw new Error('The PDF reader is not connected yet.')
    const [{ parseTimetable }, pdfjs, worker] = await Promise.all([
      load(),
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      // Vite copies the worker into our own build, so nothing comes from a CDN.
      import('pdfjs-dist/legacy/build/pdf.worker.mjs?url'),
    ])
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const bytes = new Uint8Array(await file.arrayBuffer())
    data = await parseTimetable(bytes)
    // Without a clear semester the file still works.
    data.term = await readTerm(pdfjs, bytes).catch(() => null)
  } else {
    throw new Error('Please choose the timetable PDF.')
  }
  checkEntries(data)
  const { entries, warnings } = settleLabs({ entries: data.entries, warnings: data.warnings ?? [] })
  return {
    own: true,
    name: file.name,
    term: typeof data.term === 'string' ? data.term : null,
    version: data.version ? String(data.version) : null,
    entries,
    warnings: warnings.length,
  }
}
