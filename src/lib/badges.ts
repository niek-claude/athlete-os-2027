import type { IconName } from '../components/Icon'
import { overload, usualPace, weekLoad } from './belasting'
import { addDays, weekday } from './dates'
import { isRun } from './logboek'
import { weekOf, type Plan } from './plan'
import { t } from './taal'
import type { AppData, DayLog, ISODate, TrackId } from './types'

export type BadgeGroup = 'mijlpaal' | 'gewoonte' | 'slim'
export const GROUPS: { id: BadgeGroup; label: string }[] = [
  { id: 'mijlpaal', get label() { return t('Mijlpalen', 'Milestones') } },
  { id: 'gewoonte', get label() { return t('Gewoontes', 'Habits') } },
  { id: 'slim', get label() { return t('Slim getraind', 'Trained smart') } },
]

export interface Badge {
  id: string
  group: BadgeGroup
  icon: IconName
  label: string
  how: string
  goal: number
  value: number
  /** Datum waarop je hem haalde. Een badge raak je nooit meer kwijt. */
  earned?: ISODate
}

/** Verder dan je schema toelaat levert geen afstandsbadge op, zodat te veel lopen nooit loont. */
const LONGEST_BEFORE_PLAN = 3
function sensibleDistance(logs: AppData['logs'], plan: Plan): number {
  return Math.max(0, ...logs.filter((l) => isRun(l) && l.km).filter((l) => {
    const week = plan.weeks[weekOf(l.date) - 1]
    const planned = week ? Math.max(week.longKm, week.originalKm) : LONGEST_BEFORE_PLAN
    return l.km! <= planned * 1.2 || l.km! - planned < 2
  }).map((l) => l.km!))
}

/** Voorbije weken met minstens twee lopen, zonder te veel te doen. */
function balancedWeeks({ logs }: AppData, plan: Plan, now: ISODate): number {
  const pace = usualPace(logs)
  return plan.weeks.filter((w) => {
    if (w.end >= now) return false
    const load = weekLoad(logs.filter((l) => l.date >= w.start && l.date <= w.end), pace, (id) => w.sessions.find((s) => s.id === id)?.km)
    const minutes = w.sessions.reduce((sum, s) => sum + (s.kind === 'lang' ? 0 : s.minutes ?? 0), 0)
    return load.runs >= 2 && !overload(load, w.longKm, minutes)
  }).length
}

export function listBadges(data: AppData, plan: Plan, now: ISODate): Badge[] {
  const { logs, days, checks, settings } = data
  const distance = sensibleDistance(logs, plan)
  const count = (ok: (d: DayLog) => unknown) => days.filter(ok).length
  const water = count((d) => (d.water ?? 0) >= settings.waterGoal)
  const steps = count((d) => (d.steps ?? 0) >= settings.stepGoal)
  const rides = days.reduce((n, d) => n + Number(d.bikeTo ?? false) + Number(d.bikeBack ?? false), 0)
  const strength = logs.filter((l) => l.sport === 'kracht').length
  const unwell = checks.filter((c) => c.date < now && (c.pain === 'ja' || c.sick === 'ziek' || c.sick === 'koorts'))
  const make = (id: string, group: BadgeGroup, icon: IconName, label: string, how: string, value: number, goal: number, track?: TrackId): Badge[] => {
    const earned = settings.badges[id]
    if (track && !settings.track[track] && !earned) return []
    return [{ id, group, icon, label, how, goal, value: Math.min(value, goal), ...(earned && { earned }) }]
  }
  const km = (id: string, label: string, goal: number) =>
    make(id, 'mijlpaal', 'mountain', label, t('In één loop, passend bij je schema.', 'In one run, in line with your plan.'), distance, goal)
  return [
    ...make('eerste-training', 'mijlpaal', 'star', t('De eerste is binnen', 'First one done'), t('Log je eerste training.', 'Log your first session.'), logs.length, 1),
    ...km('km-5', '5 km', 5),
    ...km('km-10', '10 km', 10),
    ...km('km-21', t('Halve marathon', 'Half marathon'), 21),
    ...km('km-42', 'Marathon', 42),
    ...make('eerste-trail', 'mijlpaal', 'flag', t('Eerste trail', 'First trail run'), t('Log je eerste trail.', 'Log your first trail run.'), logs.filter((l) => l.sport === 'trail').length, 1),

    ...make('water-10', 'gewoonte', 'drop', t('Goed gedronken', 'Well hydrated'), t('Haal 10 dagen je water.', 'Reach your water goal on 10 days.'), water, 10, 'water'),
    ...make('water-50', 'gewoonte', 'drop', t('Waterdrager', 'Water carrier'), t('Haal 50 dagen je water.', 'Reach your water goal on 50 days.'), water, 50, 'water'),
    ...make('stappen-10', 'gewoonte', 'sun', t('In beweging', 'On the move'), t('Haal 10 dagen je stappen.', 'Reach your steps on 10 days.'), steps, 10, 'steps'),
    ...make('stappen-50', 'gewoonte', 'sun', t('Altijd onderweg', 'Always moving'), t('Haal 50 dagen je stappen.', 'Reach your steps on 50 days.'), steps, 50, 'steps'),
    ...make('fiets-25', 'gewoonte', 'bike', t('Vaste fietser', 'Regular cyclist'), t('Fiets 25 ritten van of naar je werk.', 'Cycle 25 rides to or from work.'), rides, 25, 'bike'),
    ...make('kracht-5', 'gewoonte', 'weight', t('Sterk begin', 'Strong start'), t('Doe 5 keer kracht.', 'Do strength 5 times.'), strength, 5),
    ...make('kracht-20', 'gewoonte', 'weight', t('IJzersterk', 'Iron strong'), t('Doe 20 keer kracht.', 'Do strength 20 times.'), strength, 20),
    ...make('voeding-10', 'gewoonte', 'check', t('Goed bijgehouden', 'Well tracked'), t('Vul 10 dagen je kcal in. Hoeveel maakt niet uit.', 'Fill in your kcal on 10 days. The amount does not matter.'), count((d) => d.kcal && Object.keys(d.kcal).length), 10, 'kcal'),
    ...make('dagboek-10', 'gewoonte', 'edit', t('Schrijver', 'Writer'), t('Schrijf 10 keer in je dagboek.', 'Write in your diary 10 times.'), count((d) => d.note), 10),

    ...make('rust', 'slim', 'moon', t('Op tijd gestopt', 'Stopped in time'), t('Neem rust op een dag met pijn of ziekte.', 'Rest on a day with pain or illness.'), unwell.filter((c) => !logs.some((l) => l.date === c.date)).length, 1),
    ...make('lichter', 'slim', 'moon', t('Gas terug', 'Eased off'), t('Kies zelf voor een lichtere week als je lijf dat vraagt.', 'Choose a lighter week when your body asks for it.'), settings.lighterWeeks.length, 1),
    ...make('dagcheck-10', 'slim', 'grid', t('Goede luisteraar', 'Good listener'), t('Vul 10 keer je dagcheck in.', 'Complete your daily check 10 times.'), checks.filter((c) => c.sleep && c.legs && c.pain && c.sick).length, 10),
    ...make('balans-4', 'slim', 'star', t('Mooi in balans', 'Nicely balanced'), t('Loop 4 weken minstens 2 keer, zonder te veel te doen.', 'Run at least twice in 4 weeks, without doing too much.'), balancedWeeks(data, plan, now), 4),
  ]
}

export const BADGE_IDS = ['eerste-training', 'km-5', 'km-10', 'km-21', 'km-42', 'eerste-trail', 'water-10', 'water-50', 'stappen-10', 'stappen-50', 'fiets-25', 'kracht-5', 'kracht-20', 'voeding-10', 'dagboek-10', 'rust', 'lichter', 'dagcheck-10', 'balans-4']

/** De badge die het dichtst bij is, als je al begonnen bent. */
export const nextBadge = (badges: Badge[]): Badge | null =>
  badges.filter((b) => !b.earned && b.goal > 1 && b.value > 0 && !b.id.startsWith('km-')).sort((a, b) => b.value / b.goal - a.value / a.goal)[0] ?? null

/** Dagen waarop je iets invulde. */
export const filledDates = ({ logs, days, checks }: Pick<AppData, 'logs' | 'days' | 'checks'>, now: ISODate): Set<ISODate> =>
  new Set([
    ...logs.map((l) => l.date), ...checks.map((c) => c.date),
    ...days.filter((d) => Object.entries(d).some(([k, v]) => k !== 'date' && v !== undefined && v !== 0 && v !== '' && !(Array.isArray(v) && !v.length))).map((d) => d.date),
    ].filter((d) => d <= now))

export const STREAK_DAYS = 4

export interface Streak {
  weeks: number
  /** Ingevulde dagen in deze week. */
  days: number
  /** Haal je deze week nog? */
  possible: boolean
}

/** Een week telt bij vier ingevulde dagen. Een week met pijn of ziekte breekt de reeks nooit. */
export function weekStreak({ logs, days, checks }: Pick<AppData, 'logs' | 'days' | 'checks'>, now: ISODate): Streak {
  const filled = filledDates({ logs, days, checks }, now)
  const inWeek = (monday: ISODate) => Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((d) => filled.has(d)).length
  const monday = addDays(now, -weekday(now))
  const current = inWeek(monday)
  const first = [...filled].sort()[0] ?? now
  let weeks = current >= STREAK_DAYS ? 1 : 0
  for (let m = addDays(monday, -7); addDays(m, 6) >= first; m = addDays(m, -7)) {
    if (inWeek(m) >= STREAK_DAYS) weeks++
    else if (!checks.some((c) => c.date >= m && c.date <= addDays(m, 6) && (c.pain === 'ja' || c.sick === 'ziek' || c.sick === 'koorts'))) break
  }
  const left = 6 - weekday(now) + (filled.has(now) ? 0 : 1)
  return { weeks, days: current, possible: current + left >= STREAK_DAYS }
}
