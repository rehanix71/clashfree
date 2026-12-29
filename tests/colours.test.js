import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { colourOf, fieldOf, FIELDS } from '../src/lib/courseInfo.js'

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
const block = (start) => {
  const from = css.indexOf(`${start} {`)
  expect(from, start).toBeGreaterThan(-1)
  return Object.fromEntries([...css.slice(from, css.indexOf('}', from)).matchAll(/--([\w-]+): (#[0-9a-f]+)/g)].map((m) => [m[1], m[2]]))
}
const rgb = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => c + c) : hex.slice(1).match(/../g)).map((c) => parseInt(c, 16))
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}
const distance = (a, b) => Math.hypot(...rgb(a).map((c, i) => c - rgb(b)[i]))

describe('page colours', () => {
  const day = block(':root')
  const modes = { light: day, dark: { ...day, ...block(":root[data-theme='dark']") } }
  it.each(Object.entries(modes))('are easy to read in %s mode', (_, c) => {
    for (const back of ['page', 'card', 'soft', 'hover', 'pick', 'pick-hover', 'free']) {
      for (const front of ['text', 'muted', 'link']) expect(contrast(c[front], c[back]), `${front} on ${back}`).toBeGreaterThanOrEqual(4.5)
    }
    for (const [front, back] of [['#ffffff', c.top], [c['menu-text'], c.menu], [c['menu-text'], c['menu-hover']], [c['menu-link'], c.menu], [c['btn-ink'], c.btn], [c['btn-ink'], c['btn-hover']], [c['free-ink'], c.free]]) {
      expect(contrast(front, back), `${front} on ${back}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('subject colours', () => {
  it('are light, easy to read, and clearly different shades', () => {
    for (const field of Object.keys(FIELDS)) {
      const { base, strong, pale } = block(`.f-${field}`)
      for (const shade of [base, strong, pale]) expect(contrast('#152029', shade), `${field} ${shade}`).toBeGreaterThanOrEqual(7)
      expect(distance(base, strong), field).toBeGreaterThan(50)
    }
  })
  it('do not change in dark mode', () => expect(css).not.toMatch(/data-theme='dark'\][^{]*\.f-/))
  it('put each computing course in its own field', () => {
    expect(['Coding 1', 'Cloud', 'Cyber Safe', 'App Studio', 'Vision', 'Data Stores'].map(fieldOf)).toEqual(['programming', 'systems', 'systems', 'software', 'ai', 'databases'])
  })
  it('are different for the courses of one field in a plan', () => {
    const all = ['Cloud', 'Vision', 'Tech Talk', 'Num Logic', 'Cyber Safe']
    expect(all.map((c) => colourOf(c, all))).toEqual(['f-systems s0', 'f-ai s0', 'f-english s0', 'f-maths s0', 'f-systems s1'])
    // No field has six courses in the list, but every unknown course is in "Other".
    const six = ['One', 'Two', 'Three', 'Four', 'Five', 'Six']
    expect(new Set(six.map((c) => colourOf(c, six))).size).toBe(6)
    expect(colourOf('Net Basics', ['Cloud', 'Cyber Safe'])).toBe('f-systems s0')
  })
})
