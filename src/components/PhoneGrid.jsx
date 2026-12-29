import { Fragment } from 'react'

const place = (day, from, to = from) => ({ gridColumn: day + 2, gridRow: `${from + 1} / ${to + 2}` })
// "Net.Basics" can go to a new line after the dot, and "UX(Lab)" before the bracket.
const wrapName = (name) => name.split(/(?<=\.)(?=\S)|(?<=\S)(?=\()/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>)

// The whole week on a phone, as wide as the screen. It gets the same things as PhoneWeek.
// The classes are in the page day by day, so a screen reader reads one day after the other.
export default function PhoneGrid({ days, slots, blocks, colour, cells, isPicked, onPick, activeId, onClass }) {
  return (
    <div className="mini-grid" style={{ '--days': days.length, '--slots': slots.length }}>
      {slots.map((s) => <div key={s.number} className="mini-time" aria-hidden="true" style={{ gridColumn: 1, gridRow: s.number + 1 }}>{s.start}</div>)}
      {days.map((day, d) => {
        const today = blocks.filter((b) => b.day === d).sort((a, b) => a.from - b.from)
        // An empty timetable in "Build myself" has no free days yet.
        const free = !today.length && (!onPick || blocks.length > 0)
        return (
          <div key={day} className="mini-day" role="group" aria-label={free ? `${day}, free day` : day}>
            <div className={`mini-name${free ? ' free' : ''}`} style={{ gridColumn: d + 2, gridRow: 1 }}>
              <span aria-hidden="true">{day.slice(0, 3)}</span>
              {free && <b>Free</b>}
            </div>
            {slots.map((s) => {
              const block = today.find((b) => s.number >= b.from && s.number <= b.to)
              if (block && s.number > block.from) return null
              if (block) {
                const { offer, change } = block
                const picked = onPick ? isPicked(d, block.from, block.to) : activeId === offer.id
                return (
                  <button type="button" key={s.number} data-day={d} data-from={block.from} data-to={block.to} data-course={offer.course}
                    className={`block ${colour(offer.course)}${picked ? ' picked' : ''}`} style={place(d, block.from, block.to)}
                    onClick={() => (onPick ? onPick(d, block.from) : onClass(offer))}
                    aria-label={`${block.name}, section ${offer.section}, ${day} ${block.start} to ${block.end}${change ? `, ${change}` : ''}. ${onPick ? 'Change or remove' : 'See other sections'}`}>
                    {change && <span className="change">{change}</span>}
                    <b>{wrapName(block.name)}</b>
                    <span>{offer.section}</span>
                  </button>
                )
              }
              const n = cells?.(d, s.number) ?? 0
              const cls = `mini-cell${free ? ' free' : ''}`
              if (!n) return <div key={s.number} className={`${cls} empty`} style={place(d, s.number)} />
              const text = n === 1 ? 'class' : 'classes'
              return (
                <button type="button" key={s.number} data-day={d} data-from={s.number} data-to={s.number} className={`${cls} open`} aria-pressed={!!isPicked(d, s.number)} style={place(d, s.number)}
                  onClick={() => onPick(d, s.number)} aria-label={`${day} ${s.start}, ${n} ${text} to choose from`}>
                  {n} {text}
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
