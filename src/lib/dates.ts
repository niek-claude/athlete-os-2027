import type { ISODate } from './types'
import { t } from './taal'

/**
 * Kalenderdatums als tekst (JJJJ-MM-DD). "Vandaag" komt uit de tijdzone van
 * Amsterdam. Rekenen gaat met hele dagnummers, dus zomertijd speelt geen rol.
 */
export const TIME_ZONE = 'Europe/Amsterdam'

const DAY_MS = 86_400_000
const amsterdam = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })

export function today(now: Date = new Date()): ISODate {
  const p = Object.fromEntries(amsterdam.formatToParts(now).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

/** Uur van de dag in Amsterdam, 0-23. */
export const hourNow = (now: Date = new Date()): number =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hourCycle: 'h23' }).format(now))

function dayNumber(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, day) / DAY_MS
}

function fromDayNumber(n: number): ISODate {
  return new Date(n * DAY_MS).toISOString().slice(0, 10)
}

export function isISODate(v: unknown): v is ISODate {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const n = dayNumber(v)
  return Number.isFinite(n) && fromDayNumber(n) === v
}

export const addDays = (d: ISODate, n: number): ISODate => fromDayNumber(dayNumber(d) + n)
export const daysBetween = (a: ISODate, b: ISODate): number => dayNumber(b) - dayNumber(a)
/** 0 = maandag ... 6 = zondag (1 januari 1970 was een donderdag). */
export const weekday = (d: ISODate): number => (((dayNumber(d) + 3) % 7) + 7) % 7

const DAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag']
const DAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const dayNames = () => t(DAYS, DAYS_EN)
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_SHORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']

const monthIndex = (d: ISODate) => Number(d.slice(5, 7)) - 1
export const dayOfMonth = (d: ISODate) => Number(d.slice(8, 10))
export const monthName = (d: ISODate) => t(MONTHS, MONTHS_EN)[monthIndex(d)]!
export const formatDate = (d: ISODate) => `${dayOfMonth(d)} ${monthName(d)}`
export const formatShort = (d: ISODate) => `${dayOfMonth(d)} ${t(MONTHS_SHORT[monthIndex(d)]!, MONTHS_EN[monthIndex(d)]!.slice(0, 3))}`
export const formatDay = (d: ISODate) => `${dayNames()[weekday(d)]} ${formatDate(d)}`
export const formatDayShort = (d: ISODate) => `${dayNames()[weekday(d)]!.slice(0, 2)} ${formatShort(d)}`

export function relativeDay(d: ISODate, now: ISODate): string {
  const n = daysBetween(now, d)
  if (n === 0) return t('vandaag', 'today')
  if (n === 1) return t('morgen', 'tomorrow')
  if (n === -1) return t('gisteren', 'yesterday')
  return n > 0 ? t(`over ${n} dagen`, `in ${n} days`) : t(`${-n} dagen geleden`, `${-n} days ago`)
}
