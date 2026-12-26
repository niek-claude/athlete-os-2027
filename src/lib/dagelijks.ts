import { addDays, weekday } from './dates'
import type { DayLog, ISODate, MealId, Settings, Supplement, TrackId } from './types'
import { t } from './taal'

export const MEALS: { id: MealId; label: string }[] = [
  { id: 'ontbijt', get label() { return t('Ontbijt', 'Breakfast') } },
  { id: 'lunch', get label() { return t('Lunch', 'Lunch') } },
  { id: 'avondeten', get label() { return t('Avondeten', 'Dinner') } },
  { id: 'tussendoor', get label() { return t('Tussendoor', 'Snacks') } },
]
/** Bij deze maaltijden houd je eiwit bij. */
export const PROTEIN_MEALS = MEALS.filter((m) => m.id !== 'tussendoor')

export const DEFAULT_SUPPLEMENTS: Supplement[] = [
  { id: 'vitamine-d', label: 'Vitamine D' },
  { id: 'creatine', label: 'Creatine' },
  { id: 'omega', label: 'Omega' },
]
/** Een eigen naam blijft staan; alleen de standaardnaam vertaalt mee. */
export const supplementLabel = (x: Supplement) => (x.id === 'vitamine-d' && x.label === 'Vitamine D' ? t('Vitamine D', 'Vitamin D') : x.label)
export const TRACKS: { id: TrackId; label: string }[] = [
  { id: 'water', get label() { return t('Water', 'Water') } },
  { id: 'steps', get label() { return t('Stappen', 'Steps') } },
  { id: 'kcal', get label() { return t('Voeding: kcal', 'Food: kcal') } },
  { id: 'protein', get label() { return t('Voeding: eiwit', 'Food: protein') } },
  { id: 'supplements', get label() { return t('Supplementen', 'Supplements') } },
  { id: 'weight', get label() { return t('Gewicht', 'Weight') } },
  { id: 'bike', get label() { return t('Fietsen naar werk', 'Cycling to work') } },
  { id: 'sweets', get label() { return t('Niet snoepen', 'No sweets') } },
]
export const WEIGHT = { min: 30, max: 250 }

/** Gemiddelde van de metingen in de 7 dagen tot en met deze datum. */
export function averageWeight(days: DayLog[], date: ISODate): number | null {
  const from = addDays(date, -6)
  const values = days.flatMap((d) => (d.weight && d.date >= from && d.date <= date ? [d.weight] : []))
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
}

/** Metingen van de laatste 90 dagen met hun gemiddelde. */
export const weightTrend = (days: DayLog[], now: ISODate) =>
  days
    .filter((d) => d.weight && d.date <= now && d.date > addDays(now, -90))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ date: d.date, weight: d.weight!, average: averageWeight(days, d.date)! }))

/** Zakt je gemiddelde meer dan 1% in een week? Vraagt minstens 3 metingen in beide weken. */
export function losesFast(days: DayLog[], now: ISODate): boolean {
  const before = addDays(now, -7)
  const count = (end: ISODate) => days.filter((d) => d.weight && d.date > addDays(end, -7) && d.date <= end).length
  if (count(now) < 3 || count(before) < 3) return false
  return averageWeight(days, now)! < averageWeight(days, before)! * 0.99
}

/** Totaal van de ingevulde maaltijden, of null als er nog niets staat. */
export function totalKcal(day: DayLog | undefined): number | null {
  const values = Object.values(day?.kcal ?? {})
  return values.length ? values.reduce((a, b) => a + b, 0) : null
}

/** Laatst ingevulde waarde voor een maaltijd, om met één tik over te nemen. */
export const lastKcal = (days: DayLog[], meal: MealId, before: ISODate): number | undefined =>
  days.filter((d) => d.date < before && d.kcal?.[meal]).sort((a, b) => b.date.localeCompare(a.date))[0]?.kcal?.[meal]

/** Eerdere versies kenden één vinkje voor heen en terug samen. */
export function normalizeDay({ commute, ...day }: DayLog & { commute?: boolean }): DayLog {
  return commute ? { ...day, bikeTo: true, bikeBack: true } : day
}

export interface DayStatus {
  date: ISODate
  kcal: number | null
  protein: boolean
  steps: boolean
  /** null op een dag waarop je niet naar werk fietst. */
  bike: boolean | null
  water: boolean
  noSweets: boolean
  supplements: boolean
}

/** De zeven dagen van deze week, voor het overzicht in het logboek. */
export function weekStatus(days: DayLog[], now: ISODate, settings: Pick<Settings, 'waterGoal' | 'stepGoal' | 'supplements' | 'bikeDays'>): DayStatus[] {
  const monday = addDays(now, -weekday(now))
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i)
    const d = days.find((x) => x.date === date)
    return {
      date,
      kcal: totalKcal(d),
      protein: PROTEIN_MEALS.every((m) => d?.protein?.includes(m.id)),
      steps: (d?.steps ?? 0) >= settings.stepGoal,
      bike: d?.bikeTo && d.bikeBack ? true : settings.bikeDays.includes(i) ? false : null,
      water: (d?.water ?? 0) >= settings.waterGoal,
      noSweets: d?.noSweets === true,
      supplements: settings.supplements.length > 0 && settings.supplements.every((x) => d?.supplements?.includes(x.id)),
    }
  })
}

/** Overzicht van maandag tot en met vandaag. Dagen zonder invoer tellen niet als nul. */
export function weekSummary(days: DayLog[], now: ISODate) {
  const from = addDays(now, -weekday(now))
  const week = days.filter((d) => d.date >= from && d.date <= now)
  const average = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null)
  return {
    averageSteps: average(week.flatMap((d) => (d.steps === undefined ? [] : [d.steps]))),
    averageWater: average(week.flatMap((d) => (d.water ? [d.water] : []))),
    rides: week.reduce((n, d) => n + Number(d.bikeTo ?? false) + Number(d.bikeBack ?? false), 0),
  }
}
