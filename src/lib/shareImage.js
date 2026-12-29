// Draws a plan as a picture and shares it. Everything happens in the browser.

export const SITE = 'clashfree-7zu.pages.dev'
const WIDTH = 1200
const EDGE = 40
const TIMES = 70
const TOP = 104
const DAY_ROW = 42
const SLOT = 98
const FOOT = 64
const TITLE = "'Plus Jakarta Sans', Arial, sans-serif"
const TEXT = 'Inter, Arial, sans-serif'

// Breaks a text into lines that fit. The last line gets "…" when there is more.
export function wrapText(text, width, measure, most = 2) {
  const cut = (line, end = '') => {
    let short = line
    while (short && measure(short + end) > width) short = short.slice(0, -1)
    return short.trimEnd() + end
  }
  const lines = []
  for (const word of text.split(' ')) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word
    if (lines.length && measure(longer) <= width) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  const kept = lines.slice(0, most)
  return kept.map((line, i) => {
    if (i === most - 1 && lines.length > most) return cut(line, '…')
    return measure(line) > width ? cut(line, '…') : line
  })
}

export const imageSize = (slots) => ({ width: WIDTH, height: TOP + DAY_ROW + slots.length * SLOT + FOOT })

// colours: gives { bg, rim, edge } for a course. note: such as the version of the timetable.
export function drawPlan(ctx, { offers, days, slots, colours, note }) {
  const { width, height } = imageSize(slots)
  const day = (width - 2 * EDGE - TIMES) / days.length
  const bottom = height - FOOT
  const write = (text, x, y, font, colour = '#121b30', align = 'left') => {
    ctx.font = font
    ctx.fillStyle = colour
    ctx.textAlign = align
    ctx.fillText(text, x, y)
  }
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#16233f'
  ctx.fillRect(0, 0, width, TOP - 24)
  write('My timetable', EDGE, 52, `700 30px ${TITLE}`, '#ffffff')
  write(SITE, width - EDGE, 50, `600 20px ${TEXT}`, '#ffffff', 'right')

  ctx.strokeStyle = '#d3dbe9'
  ctx.lineWidth = 1
  days.forEach((name, i) => {
    const x = EDGE + TIMES + i * day
    const free = !offers.some((o) => o.meetings.some((m) => m.day === i))
    if (free) { ctx.fillStyle = '#ecf1f9'; ctx.fillRect(x, TOP, day, bottom - TOP) }
    write(name, x + 10, TOP + 27, `600 16px ${TEXT}`)
    if (free) write('Free day', x + 10, TOP + DAY_ROW + 28, `600 15px ${TEXT}`, '#24407a')
  })
  slots.forEach((s, i) => {
    const y = TOP + DAY_ROW + i * SLOT
    line(EDGE, y, width - EDGE, y)
    write(s.start, EDGE + 4, y + 24, `500 15px ${TEXT}`, '#4d5a75')
  })
  days.forEach((_, i) => line(EDGE + TIMES + i * day, TOP, EDGE + TIMES + i * day, bottom))
  ctx.strokeRect(EDGE, TOP, width - 2 * EDGE, bottom - TOP)

  for (const o of offers) {
    const { bg, rim, edge } = colours(o.course)
    for (const m of o.meetings) {
      const x = EDGE + TIMES + m.day * day + 5
      const y = TOP + DAY_ROW + (m.from - 1) * SLOT + 5
      const w = day - 9
      const h = (m.to - m.from + 1) * SLOT - 9
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 8)
      ctx.clip()
      ctx.fillStyle = bg
      ctx.fillRect(x, y, w, h)
      if (edge) { ctx.fillStyle = '#5a6780'; ctx.fillRect(x, y, 7, h) }
      ctx.restore()
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 8)
      ctx.strokeStyle = rim
      ctx.lineWidth = 2
      ctx.stroke()
      const left = x + (edge ? 15 : 11)
      const bold = `600 17px ${TEXT}`
      ctx.font = bold
      const lines = wrapText(m.name, x + w - 8 - left, (t) => ctx.measureText(t).width)
      lines.forEach((t, i) => write(t, left, y + 24 + i * 20, bold, '#152029'))
      const under = y + 24 + lines.length * 20
      write(o.section, left, under, `400 14px ${TEXT}`, '#152029')
      if (m.room) write(m.room, left, under + 18, `400 14px ${TEXT}`, '#152029')
    }
  }
  write(note, EDGE, height - 26, `500 15px ${TEXT}`, '#4d5a75')
}

// The shades of a course, from styles.css.
function readColours(className) {
  const el = document.createElement('span')
  el.className = className
  document.body.append(el)
  const style = getComputedStyle(el)
  const get = (name) => style.getPropertyValue(name).trim()
  const result = { bg: get('--bg'), rim: get('--rim'), edge: !!get('--edge') }
  el.remove()
  return result
}

export async function makeImage({ offers, days, slots, colour, note }) {
  await Promise.all([`700 30px ${TITLE}`, ...[400, 500, 600].map((w) => `${w} 16px ${TEXT}`)].map((f) => document.fonts?.load(f))).catch(() => {})
  const { width, height } = imageSize(slots)
  const canvas = document.createElement('canvas')
  canvas.width = width * 2
  canvas.height = height * 2
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  drawPlan(ctx, { offers, days, slots, colours: (course) => readColours(colour(course)), note })
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new Error('The image could not be made.')
  return new File([blob], 'my-timetable.png', { type: 'image/png' })
}

// Opens the share menu of a phone, or downloads the picture. Gives "shared", "closed" or "saved".
export async function shareFile(file) {
  const data = { files: [file], title: 'My timetable' }
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.(data)) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (error) {
      // The student closed the menu. Any other problem: download it.
      if (error.name === 'AbortError') return 'closed'
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  return 'saved'
}
