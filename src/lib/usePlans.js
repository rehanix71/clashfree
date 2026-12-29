import { useDeferredValue, useMemo, useState } from 'react'
import { describePlan, findPlans, planKey } from './timetable.js'

const START = { filters: { noFirstSlot: false, freeDays: [], sort: 'gaps' }, index: 0, wanted: null }

// The filters, the plans that fit and the plan on the page. They are kept while the
// student looks at another part of the page. `set` is the timetable they belong to:
// another timetable starts without filters. Nothing is searched while `on` is false.
// Sections in `fullIds` are in no plan.
export function usePlans(table, courses, fullIds, set, on) {
  const [state, setState] = useState({ ...START, set })
  const { filters, index, wanted } = state.set === set ? state : START
  const used = useDeferredValue(filters)
  const { days } = table
  const offers = useMemo(() => table.offers.filter((o) => !fullIds.includes(o.id)), [table, fullIds])
  const { plans, missing, capped } = useMemo(
    () => (on ? findPlans(offers, courses, { ...used, dayCount: days.length }) : { plans: [], missing: [], capped: false }),
    [offers, courses, used, days.length, on],
  )
  // `wanted` is a plan that must stay on the page, such as the one after a swap.
  const place = useMemo(() => {
    if (!wanted || !on) return { at: -1 }
    const at = plans.findIndex((p) => planKey(p.offers) === wanted.key)
    if (at >= 0 || wanted.courses !== courses || !wanted.offers.every((o) => offers.includes(o))) return { at }
    // It has no clash, but it is not in the list, because of a filter.
    return { at, own: { offers: wanted.offers, info: describePlan(wanted.offers, days.length) } }
  }, [wanted, plans, offers, courses, days.length, on])
  const now = place.at >= 0 ? place.at : Math.min(index, plans.length - 1)
  return {
    filters, used, plans, missing, capped, now, plan: place.own ?? plans[now], changed: !!place.own,
    change: (patch) => setState({ filters: { ...filters, ...patch }, index: 0, wanted: null, set }),
    choose: (next) => setState({ filters, index: next, wanted: null, set }),
    keep: (planOffers) => setState({ filters, index: Math.max(0, now), wanted: { key: planKey(planOffers), offers: planOffers, courses }, set }),
  }
}
