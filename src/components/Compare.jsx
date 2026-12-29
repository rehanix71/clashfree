import { useState } from 'react'
import { checkSaved, describeDays, describePlan, planFacts } from '../lib/timetable.js'

const slotsText = (n) => (n ? `${n} ${n === 1 ? 'slot' : 'slots'}` : 'None')

// Two saved timetables side by side. On a phone the second one is below the first.
export default function Compare({ saved, table, colour, phone, onOpen, onPlans }) {
  const { days, offers } = table
  // A timetable with a removed section or a clash cannot be compared.
  const good = saved.filter((s) => s.ids.length && checkSaved(s.ids, offers).ok)
  const [picked, setPicked] = useState([null, null])
  const first = good.find((s) => s.number === picked[0]) ?? good.find((s) => s.number !== picked[1])
  const second = good.find((s) => s.number === picked[1] && s !== first) ?? good.find((s) => s !== first)
  const pair = [first, second]
  // Choosing the timetable of the other side changes the two around.
  const pick = (side, number) => {
    const next = pair.map((s) => s.number)
    if (next[1 - side] === number) next[1 - side] = next[side]
    next[side] = number
    setPicked(next)
  }

  return (
    <>
      <div className={`view-head${phone ? ' navy' : ''}`}><div><h1>Compare</h1>{second && <p>Two saved timetables</p>}</div></div>
      {!second ? (
        <div className="notice">
          <p><b>Save two timetables first.</b> {saved.length > good.length ? 'A saved timetable with a clash or a removed section cannot be compared.' : 'Then you can see them side by side here.'}</p>
          <button type="button" className="btn primary" onClick={onPlans}>Go to plans</button>
        </div>
      ) : (
        <div className="compare">
          {pair.map((s, side) => {
            const mine = offers.filter((o) => s.ids.includes(o.id))
            return (
              <section key={side} aria-label={`Timetable ${s.number}`}>
                <label className="field">{side ? 'Second timetable' : 'First timetable'}
                  <select value={s.number} onChange={(e) => pick(side, Number(e.target.value))}>
                    {good.map((x) => <option key={x.number} value={x.number}>Timetable {x.number}</option>)}
                  </select>
                </label>
                <ul className="compare-facts">{planFacts(describePlan(mine, days.length), days.length).map(([strong, text]) => <li key={text}><b>{strong}</b><span className="muted">{text}</span></li>)}</ul>
                <table>
                  <thead><tr><th scope="col">Day</th><th scope="col">Classes</th><th scope="col">Free slots</th></tr></thead>
                  <tbody>
                    {describeDays(mine, days).map((d) => (
                      <tr key={d.day} className={d.starts ? undefined : 'free'}>
                        <th scope="row">{d.day}</th>
                        <td>{d.starts ? `${d.starts} to ${d.ends}` : 'Free day'}</td>
                        <td>{d.starts ? slotsText(d.gaps) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="compare-courses">{mine.map((o) => <li key={o.id}><span className={`dot ${colour(o.course)}`} />{o.course} <span className="muted">{o.section}</span></li>)}</ul>
                <button type="button" className="btn" onClick={() => onOpen(s.ids, s.classes)} aria-label={`Open Timetable ${s.number}`}>Open</button>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
