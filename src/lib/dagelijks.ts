import { addDays, weekday } from './dates'
import type { DayLog, ISODate } from './types'

/** Overzicht van maandag tot en met vandaag. Dagen zonder invoer tellen niet als nul. */
export function weekSummary(days: DayLog[], now: ISODate) {
  const from = addDays(now, -weekday(now))
  const week = days.filter((d) => d.date >= from && d.date <= now)
  const average = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null)
  const steps = week.flatMap((d) => (d.steps === undefined ? [] : [d.steps]))
  return {
    averageSteps: average(steps),
    averageWater: average(week.flatMap((d) => (d.water ? [d.water] : []))),
    commutes: week.filter((d) => d.commute).length,
  }
}
