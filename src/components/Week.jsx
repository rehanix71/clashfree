import { usePhone } from '../lib/usePhone.js'
import PhoneWeek from './PhoneWeek.jsx'

const place = (day, from, to) => ({ gridColumn: day + 2, gridRow: `${from + 1} / ${to + 2}` })

// The week as a grid. A phone has its own day view and week view.
// cells: free slots that can be clicked (only in "Build myself").
// onClass: a class can be clicked, and activeId is the section that was clicked (only in "Auto plans").
// changed: the mark of a class that changed, such as "Moved" (only in "Build myself").
export default function Week({ days, slots, offers, colour, changed, cells, picked, onPick, activeId, onClass }) {
  const phone = usePhone()
  const blocks = offers.flatMap((o) => o.meetings.map((m) => ({ ...m, offer: o, change: changed?.(o, m) })))
  const free = days.map((_, day) => !blocks.some((b) => b.day === day))
  const isPicked = (day, from, to = from) => picked && picked.day === day && picked.slot >= from && picked.slot <= to
  const Block = onPick || onClass ? 'button' : 'div'

  if (phone) return <PhoneWeek days={days} slots={slots} blocks={blocks} colour={colour} cells={cells} isPicked={isPicked} onPick={onPick} activeId={activeId} onClass={onClass} />
  return (
    <div className="week">
      <div className="grid" style={{ '--days': days.length, '--slots': slots.length }}>
        {days.map((day, i) => <div key={day} className={`day-name${free[i] && !cells ? ' free' : ''}`} style={{ gridColumn: i + 2, gridRow: 1 }}>{day}</div>)}
        {slots.map((s) => <div key={s.number} className="time" style={{ gridColumn: 1, gridRow: s.number + 1 }}>{s.start}</div>)}
        {days.flatMap((day, d) => slots.map((s) => {
          const block = blocks.find((b) => b.day === d && s.number >= b.from && s.number <= b.to)
          // Only the lines around a class.
          if (block) return <div key={day + s.number} className={`cell under${s.number > block.from ? ' inside' : ''}`} style={place(d, s.number, s.number)} />
          const count = cells?.(d, s.number) ?? 0
          const cls = `cell${free[d] ? ' free' : ''}`
          if (!count) return <div key={day + s.number} className={`${cls} empty`} style={place(d, s.number, s.number)}>{free[d] && s.number === 1 && !cells ? 'Free day' : ''}</div>
          return (
            <button type="button" key={day + s.number} data-day={d} data-from={s.number} data-to={s.number} className={`${cls} open`} aria-pressed={!!isPicked(d, s.number)} style={place(d, s.number, s.number)}
              onClick={() => onPick(d, s.number)} aria-label={`${day} ${s.start}, ${count} ${count === 1 ? 'class' : 'classes'} to choose from`}>
              {count} {count === 1 ? 'class' : 'classes'}
            </button>
          )
        }))}
        {blocks.map((b) => (
          <Block key={`${b.offer.id}${b.day}${b.from}`} data-day={b.day} data-from={b.from} data-to={b.to} data-course={b.offer.course}
            {...(onClass ? { type: 'button', onClick: () => onClass(b.offer), 'aria-pressed': activeId === b.offer.id, 'aria-label': `${b.name}, section ${b.offer.section}, ${days[b.day]} ${b.start}. See other sections` } : {})}
            {...(onPick ? { type: 'button', onClick: () => onPick(b.day, b.from), 'aria-label': `${b.name}, section ${b.offer.section}, ${days[b.day]} ${b.start}${b.change ? `, ${b.change}` : ''}. Change or remove` } : {})}
            className={`block ${colour(b.offer.course)}${isPicked(b.day, b.from, b.to) || activeId === b.offer.id ? ' picked' : ''}`} style={place(b.day, b.from, b.to)}>
            {b.change && <span className="change">{b.change}</span>}
            <b>{b.name}</b>
            <span>{b.offer.section}</span>
            <span>{b.room}</span>
          </Block>
        ))}
      </div>
    </div>
  )
}
