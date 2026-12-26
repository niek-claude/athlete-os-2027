import { PROTEIN_MEALS } from './dagelijks'
import { addDays, weekday } from './dates'
import type { DayCheck, DayLog, ISODate, Settings, TrackId } from './types'
import { t } from './taal'

export interface GoalScore {
  id: TrackId
  label: string
  done: number
  counted: number
}
export interface WeekScore {
  /** 0-100, of null als er nog te weinig is ingevuld. */
  score: number | null
  done: number
  counted: number
  goals: GoalScore[]
}

/** Vanaf zoveel ingevulde doelen zegt een score iets. */
export const SCORE_MIN = 5

type ScoreSettings = Pick<Settings, 'track' | 'waterGoal' | 'stepGoal' | 'supplements' | 'bikeDays'>
/** true = gehaald, false = niet, null = niet ingevuld of niet van toepassing. */
type Rule = (d: DayLog, s: ScoreSettings, unwell: boolean) => boolean | null

/**
 * Calorieën, gewicht en gemiste trainingen tellen bewust niet mee: minder eten
 * of doorlopen met pijn mag nooit punten opleveren.
 */
const GOALS: { id: TrackId; label: string; rule: Rule }[] = [
  { id: 'water', get label() { return t('Water', 'Water') }, rule: (d, s) => (d.water === undefined ? null : d.water >= s.waterGoal) },
  { id: 'steps', get label() { return t('Stappen', 'Steps') }, rule: (d, s, unwell) => (d.steps === undefined ? null : d.steps >= s.stepGoal || (unwell ? null : false)) },
  { id: 'protein', get label() { return t('Voeding', 'Food') }, rule: (d) => (d.protein === undefined ? null : PROTEIN_MEALS.every((m) => d.protein!.includes(m.id))) },
  { id: 'supplements', get label() { return t('Supplementen', 'Supplements') }, rule: (d, s) => (d.supplements === undefined || !s.supplements.length ? null : s.supplements.every((x) => d.supplements!.includes(x.id))) },
  { id: 'sweets', get label() { return t('Niet snoepen', 'No sweets') }, rule: (d) => d.noSweets ?? null },
  {
    id: 'bike', get label() { return t('Fietsen', 'Cycling') }, rule: (d, s, unwell) => {
      if (d.bikeTo && d.bikeBack) return true
      const answered = d.bikeTo || d.bikeBack || d.answered?.some((x) => x.startsWith('fiets-'))
      return answered && !unwell && s.bikeDays.includes(weekday(d.date)) ? false : null
    },
  },
]

/** Score van de week waar `now` in valt. Vandaag telt alleen mee wat al gelukt is. */
export function weekScore(days: DayLog[], checks: DayCheck[], now: ISODate, settings: ScoreSettings): WeekScore {
  const from = addDays(now, -weekday(now))
  const week = days.filter((d) => d.date >= from && d.date <= now)
  const goals = GOALS.filter((g) => settings.track[g.id]).map(({ id, label, rule }) => {
    const results = week.map((d) => {
      const check = checks.find((c) => c.date === d.date)
      const unwell = check?.pain === 'ja' || check?.sick === 'ziek' || check?.sick === 'koorts'
      const result = rule(d, settings, unwell)
      return d.date === now && !result ? null : result
    }).filter((r) => r !== null)
    return { id, label, done: results.filter(Boolean).length, counted: results.length }
  }).filter((g) => g.counted > 0)
  const done = goals.reduce((n, g) => n + g.done, 0)
  const counted = goals.reduce((n, g) => n + g.counted, 0)
  return { score: counted >= SCORE_MIN ? Math.round((done / counted) * 100) : null, done, counted, goals }
}

/** Het doel waar je het meest wint, of niets als alles lukt. */
export const weakest = (s: WeekScore): GoalScore | null =>
  s.goals.filter((g) => g.counted >= 2 && g.done < g.counted).sort((a, b) => a.done / a.counted - b.done / b.counted)[0] ?? null
