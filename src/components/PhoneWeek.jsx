import { useState } from 'react'
import { read, write } from '../lib/storage.js'
import { dayRows } from '../lib/week.js'
import PhoneGrid from './PhoneGrid.jsx'

const count = (n) => `${n} ${n === 1 ? 'class' : 'classes'}`

// The week on a phone: one day at a time with a button for each day, or the whole week
// as a small grid. It gets the same things as Week. In the day view the other days are in the page too, because printing shows them all.
export default function PhoneWeek({ days, slots, blocks, colour, cells, isPicked, onPick, activeId, onClass }) {
  // It opens on the first day with a class, and stays on a day when the plan changes.
  const [current, setCurrent] = useState(() => Math.max(0, days.findIndex((_, i) => blocks.some((b) => b.day === i))))

  // "day" or "week". Plans and "Build myself" use the same choice.
  const [view, setView] = useState(() => (read('phone-view', 'day') === 'week' ? 'week' : 'day'))
  const choose = (next) => { setView(next); write('phone-view', next) }
  const viewSwitch = (
    <div className="view-switch" role="group" aria-label="Show">
      <button type="button" aria-pressed={view === 'day'} onClick={() => choose('day')}>Day</button>
      <button type="button" aria-pressed={view === 'week'} onClick={() => choose('week')}>Week</button>
    </div>
  )

  const row = (r, day) => {
    const key = r.item ? `${r.item.offer.id}${r.from}` : r.from
    const place = { 'data-day': day, 'data-from': r.from, 'data-to': r.to }
    if (!r.item && !onPick) return <li key={key} className="gap">Free {r.start}{r.end && ` to ${r.end}`}</li>
    const time = <span className="row-time">{r.start}</span>
    if (!r.item) {
      const n = cells(day, r.from)
      return (
        <li key={key} className="row">
          {time}
          {n
            ? <button type="button" {...place} className="cell open" aria-pressed={!!isPicked(day, r.from)} onClick={() => onPick(day, r.from)} aria-label={`${days[day]} ${r.start}, ${count(n)} to choose from`}>{count(n)}</button>
            : <span className="cell empty">No class</span>}
        </li>
      )
    }
    const { item } = r
    const cls = `block ${colour(item.offer.course)}`
    const inside = <>{item.change && <span className="change">{item.change}</span>}<b>{item.name}</b><span>{item.offer.section}, room {item.room}</span><span>until {r.end}</span></>
    return (
      <li key={key} className={`row${r.to > r.from ? ' long' : ''}`}>
        {time}
        {onPick
          ? <button type="button" {...place} className={`${cls}${isPicked(day, r.from, r.to) ? ' picked' : ''}`} onClick={() => onPick(day, r.from)} aria-label={`${item.name}, section ${item.offer.section}, ${days[day]} ${r.start} to ${r.end}, ${item.room}${item.change ? `, ${item.change}` : ''}. Change or remove`}>{inside}</button>
          : onClass
            ? <button type="button" {...place} data-course={item.offer.course} className={`${cls}${activeId === item.offer.id ? ' picked' : ''}`} onClick={() => onClass(item.offer)} aria-label={`${item.name}, section ${item.offer.section}, ${days[day]} ${r.start} to ${r.end}, ${item.room}. See other sections`}>{inside}</button>
            : <div className={cls}>{inside}</div>}
      </li>
    )
  }

  if (view === 'week') return (
    <div className="week phone-week">
      {viewSwitch}
      <PhoneGrid days={days} slots={slots} blocks={blocks} colour={colour} cells={cells} isPicked={isPicked} onPick={onPick} activeId={activeId} onClass={onClass} />
    </div>
  )
  return (
    <div className={`week phone-week${onPick ? ' picking' : ''}`}>
      {viewSwitch}
      <div className="day-tabs" role="group" aria-label="Day">
        {days.map((day, i) => {
          const n = blocks.filter((b) => b.day === i).length
          return (
            <button type="button" key={day} aria-pressed={current === i} aria-label={`${day}, ${n || onPick ? count(n) : 'free'}`} onClick={() => setCurrent(i)}>
              <b>{day.slice(0, 3)}</b><span>{n || onPick ? n : 'Free'}</span>
            </button>
          )
        })}
      </div>
      {days.map((day, i) => {
        const rows = dayRows(blocks.filter((b) => b.day === i), slots, !!onPick)
        return (
          <section key={day} className={`day${current === i ? '' : ' other'}`} aria-label={day}>
            <h2>{rows.length ? day : `${day}: free day`}</h2>
            {rows.length > 0 && <ul>{rows.map((r) => row(r, i))}</ul>}
          </section>
        )
      })}
    </div>
  )
}
