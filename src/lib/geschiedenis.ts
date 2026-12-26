import { filledDates } from './badges'
import { addDays, weekday } from './dates'
import { isRun } from './logboek'
import type { AppData, ISODate } from './types'

type History = Pick<AppData, 'logs' | 'days' | 'checks'>
/** Een maand als JJJJ-MM. */
export const monthOf = (d: ISODate) => d.slice(0, 7)
export const nextMonth = (month: string) => monthOf(addDays(`${month}-28`, 4))
export const previousMonth = (month: string) => monthOf(addDays(`${month}-01`, -1))

/** Alle dagen van de maand, met lege vakjes ervoor zodat maandag vooraan staat. */
export function monthCells(month: string): (ISODate | null)[] {
  const first = `${month}-01`
  const days: ISODate[] = []
  for (let d = first; monthOf(d) === month; d = addDays(d, 1)) days.push(d)
  return [...Array.from({ length: weekday(first) }, () => null), ...days]
}

/** De maand waarin je begon. Verder terug valt er niets te zien. */
export const firstMonth = (data: History, now: ISODate) => monthOf([...filledDates(data, now)].sort()[0] ?? now)

export function monthSummary(data: History, month: string, now: ISODate) {
  const logs = data.logs.filter((l) => monthOf(l.date) === month)
  return {
    days: [...filledDates(data, now)].filter((d) => monthOf(d) === month).length,
    trainings: logs.length,
    km: logs.filter(isRun).reduce((n, l) => n + (l.km ?? 0), 0),
  }
}
