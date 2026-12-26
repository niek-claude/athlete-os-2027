import { addDays, weekday } from './dates'
import { formatKm } from './format'
import { isRun } from './logboek'
import { weekScore, type WeekScore } from './score'
import { t } from './taal'
import type { AppData, FocusId, ISODate } from './types'

const REVIEW_HOUR = 17
const mondayOf = (d: ISODate) => addDays(d, -weekday(d))

/** Maandag van de week waar je nu op terugkijkt: zondag vanaf 17 uur, en anders nog op maandag en dinsdag. */
export function reviewWeek({ logs, checks, days, settings }: AppData, now: ISODate, hour: number): ISODate | null {
  const day = weekday(now)
  const week = day === 6 && hour >= REVIEW_HOUR ? mondayOf(now) : day <= 1 ? addDays(mondayOf(now), -7) : null
  if (!week || settings.review?.week === week) return null
  return [...logs, ...checks, ...days].some((x) => x.date >= week && x.date <= addDays(week, 6)) ? week : null
}

const FOCUS: Record<FocusId, () => string> = {
  water: () => t('Water drinken', 'Drinking water'),
  steps: () => t('Mijn stappen halen', 'Reaching my steps'),
  supplements: () => t('Supplementen nemen', 'Taking supplements'),
  sweets: () => t('Niet snoepen', 'No sweets'),
  bike: () => t('Op de fiets naar werk', 'Cycling to work'),
  slaap: () => t('Op tijd naar bed', 'Going to bed on time'),
  doorgaan: () => t('Gewoon zo doorgaan', 'Just keep going'),
}
export const FOCUS_IDS = Object.keys(FOCUS) as FocusId[]
export const focusLabel = (id: FocusId) => FOCUS[id]()

export interface Review {
  good: string[]
  noticed: string[]
  options: FocusId[]
}

/** Wat goed ging, wat opviel en waar je volgende week op kunt letten. Een gemiste training staat er nooit bij. */
export function weekReview({ logs, checks, days, settings }: AppData, week: ISODate, now: ISODate): Review {
  const end = addDays(week, 6)
  const inWeek = <T extends { date: ISODate }>(list: T[]) => list.filter((x) => x.date >= week && x.date <= end)
  const done = inWeek(logs)
  const km = done.filter(isRun).reduce((n, l) => n + (l.km ?? 0), 0)
  const checked = inWeek(checks)
  const { goals } = weekScore(days, checks, end, settings, now > end)
  const share = (g: WeekScore['goals'][number]) => g.done / g.counted
  const line = (g: WeekScore['goals'][number]) => t(`${g.label}: ${g.done} van ${g.counted} dagen`, `${g.label}: ${g.done} of ${g.counted} days`)
  const strong = goals.filter((g) => share(g) >= 0.7).sort((a, b) => b.done - a.done)
  const weak = goals.filter((g) => g.counted >= 2 && share(g) < 0.7).sort((a, b) => share(a) - share(b))
  const count = (n: number, nl: string, en: string) => (n ? [t(`${nl}: ${n} ${n === 1 ? 'dag' : 'dagen'}`, `${en}: ${n} ${n === 1 ? 'day' : 'days'}`)] : [])
  const badSleep = checked.filter((c) => c.sleep === 'slecht').length
  return {
    good: [
      ...(done.length ? [`${done.length} ${done.length === 1 ? t('training', 'session') : t('trainingen', 'sessions')}${km ? t(`, samen ${formatKm(km)} km gelopen`, `, ${formatKm(km)} km of running in total`) : ''}`] : []),
      ...strong.slice(0, 3).map(line),
    ],
    noticed: [
      ...count(checked.filter((c) => c.pain === 'ja').length, 'Pijn', 'Pain'),
      ...count(checked.filter((c) => c.sick === 'ziek' || c.sick === 'koorts').length, 'Ziek', 'Ill'),
      ...count(badSleep, 'Slecht geslapen', 'Slept badly'),
      ...weak.slice(0, 2).map(line),
    ],
    options: [...[...(badSleep >= 2 ? ['slaap' as const] : []), ...weak.map((g) => g.id)].slice(0, 3), 'doorgaan'],
  }
}

/** Waar je deze week op let, met hoe vaak het al lukte. */
export function currentFocus({ checks, settings }: Pick<AppData, 'checks' | 'settings'>, score: WeekScore, now: ISODate): { label: string; done: number } | null {
  const { review } = settings
  if (!review || review.focus === 'doorgaan' || review.week !== addDays(mondayOf(now), -7)) return null
  const done = review.focus === 'slaap'
    ? checks.filter((c) => c.date > addDays(review.week, 6) && c.date <= now && c.sleep === 'goed').length
    : score.goals.find((g) => g.id === review.focus)?.done ?? 0
  return { label: focusLabel(review.focus), done }
}
