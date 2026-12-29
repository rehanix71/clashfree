// Makes public/demo-timetable.pdf from the invented classes in src/data/demo.js.
// Usage: npm run make-demo
// The layout is the one that src/lib/parseTimetable.js reads. No package is needed.
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEMO_ENTRIES, DEMO_VERSION } from '../src/data/demo.js'

const OUTPUT = fileURLToPath(new URL('../public/demo-timetable.pdf', import.meta.url))

// The page (A3, sideways), in points. Here y goes down, as on paper.
const PAGE = { width: 1191, height: 842 }
const LEFT = 40
const NAMES = 111 // The column with the section names.
const TOP = 84
const DAY_ROW = 26
const SLOT_ROW = 36
const ROW = 58

// Widths of the Helvetica letters from " " to "~", in 1/1000 of the font size.
const WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556,
  556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]
const widthOf = (text, size) => [...text].reduce((sum, c) => sum + WIDTHS[c.charCodeAt(0) - 32], 0) * size / 1000

const unique = (list) => [...new Set(list)]
const n = (number) => Number(number.toFixed(2))

function drawPage(entries, version) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const sections = unique(entries.map((e) => e.section))
  const times = new Map(entries.flatMap((e) => [[e.startSlot, { start: e.start }]]))
  for (const e of entries) times.set(e.endSlot, { ...times.get(e.endSlot), end: e.end })
  const count = Math.max(...times.keys())
  const first = LEFT + NAMES
  const right = PAGE.width - LEFT
  const slot = (right - first) / (days.length * count)
  const bodyTop = TOP + DAY_ROW + SLOT_ROW
  const bottom = bodyTop + sections.length * ROW

  const out = ['0.6 w']
  const line = (x1, y1, x2, y2) => out.push(`${n(x1)} ${n(PAGE.height - y1)} m ${n(x2)} ${n(PAGE.height - y2)} l S`)
  // The text is centred on x, and y is its baseline.
  const write = (text, x, y, size) => {
    const safe = text.replace(/[\\()]/g, '\\$&')
    out.push(`BT /F1 ${size} Tf ${n(x - widthOf(text, size) / 2)} ${n(PAGE.height - y)} Td (${safe}) Tj ET`)
  }

  write(`Demo University - DEMO DATA, not a real timetable - V ${version}`, PAGE.width / 2, 40, 13)
  write('Summary timetable of classes', PAGE.width / 2, 60, 15)
  write('Demo data. All courses, sections and rooms are invented.', PAGE.width / 2, bottom + 24, 10)

  for (const y of [TOP, TOP + DAY_ROW, bodyTop, ...sections.map((_, i) => bodyTop + (i + 1) * ROW)]) line(LEFT, y, right, y)
  for (const x of [LEFT, first, right]) line(x, TOP, x, bottom)

  days.forEach((day, d) => {
    const x = first + d * count * slot
    write(day, x + count * slot / 2, TOP + 18, 12)
    if (d) line(x, TOP, x, bodyTop)
    for (let i = 0; i < count; i++) {
      const left = x + i * slot
      const { start, end } = times.get(i + 1)
      if (i) line(left, TOP + DAY_ROW, left, bodyTop)
      ;[String(i + 1), start, end].forEach((text, row) => write(text, left + slot / 2, TOP + DAY_ROW + 11 + row * 9, 6))
    }
  })

  sections.forEach((section, i) => {
    const y = bodyTop + i * ROW
    write(section, LEFT + NAMES / 2, y + ROW / 2 + 5, 15)
    days.forEach((day, d) => {
      const classes = entries.filter((e) => e.section === section && e.day === day)
      const x = (number) => first + (d * count + number - 1) * slot
      for (let number = 1; number <= count; number++) {
        // No border inside a lab: the reader sees two joined slots as one class.
        const inLab = classes.some((e) => e.startSlot < number && e.endSlot >= number)
        if (!inLab && (d || number > 1)) line(x(number), y, x(number), y + ROW)
      }
      for (const e of classes) {
        const middle = (x(e.startSlot) + x(e.endSlot + 1)) / 2
        write(e.room, middle, y + 12, 5)
        write(e.course, middle, y + ROW / 2 + 2, 6)
        // The reader needs a third line, where a real PDF has a name. The demo has no names.
        write('Staff', middle, y + ROW - 7, 5)
      }
    })
  })
  return out.join('\n')
}

/** The whole PDF. The same classes always give the same file. */
export function makeDemoPdf(entries = DEMO_ENTRIES, version = DEMO_VERSION) {
  const content = drawPage(entries, version)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 126 /Widths [${WIDTHS.join(' ')}] >>`,
    '<< /Title (Demo University - demo data) >>',
  ]
  let file = '%PDF-1.4\n'
  const places = objects.map((object, i) => {
    const at = file.length
    file += `${i + 1} 0 obj\n${object}\nendobj\n`
    return at
  })
  const table = file.length
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${table}\n%%EOF\n`
  return Buffer.from(file, 'latin1')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await writeFile(OUTPUT, makeDemoPdf())
  console.log(`Saved to ${OUTPUT}`)
  console.log(`Sections: ${unique(DEMO_ENTRIES.map((e) => e.section)).length}, classes: ${DEMO_ENTRIES.length}`)
}
