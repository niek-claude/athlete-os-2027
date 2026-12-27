import { COOL_DOWN, DECISIONS, EASY_MINUTES, EASY_ONLY_WEEKS, FAST_FINISH, FULL_RECOVERY_RACE, LONG_KM, PLAN_START, RECOVERY_MINUTES, RUN_UP_MINUTES, RUN_UP_START, RUN_WALK_UNTIL, WARM_UP, WEEKS, WORKOUTS } from '../data/schema'
import { RACES } from '../data/wedstrijden'
import { addDays, daysBetween, weekday } from './dates'
import { adapt } from './bijstellen'
import { BUILD, RULES, overload, usualPace, weekLoad, type Overload, type WeekLoad } from './belasting'
import { formatKm } from './format'
import { isRun } from './logboek'
import type { ActiveRace, Answer, BuildPace, Decision, DecisionId, ISODate, PlanWeek, Session, SessionKind, Settings, TrainingDays, TrainingLog, Workout, WorkoutType } from './types'
import { t } from './taal'

export const PLAN_END = addDays(PLAN_START, WEEKS * 7 - 1)

/** Weeknummer in het plan. Kan buiten 1-52 vallen. */
export const weekOf = (d: ISODate): number => Math.floor(daysBetween(PLAN_START, d) / 7) + 1
export const weekStart = (week: number): ISODate => addDays(PLAN_START, (week - 1) * 7)
export const easyMinutes = (week: number): number => EASY_MINUTES[Math.min(WEEKS, Math.max(1, week)) - 1]!

export interface Outcome {
  answer: Answer
  /** Nog niet beantwoord: het schema gaat uit van dit antwoord. */
  provisional: boolean
  /** Lange loop die in de week van de vraag op het schema stond. */
  plannedKm: number
}

export interface Plan {
  /** Rustige loops voor de start van het schema. */
  runUp: Session[]
  weeks: PlanWeek[]
  races: ActiveRace[]
  outcomes: Record<DecisionId, Outcome>
}

type PlanInput = Pick<Settings, 'days' | 'raceEdits' | 'answers' | 'lighterWeeks' | 'strengthWith' | 'dynamic' | 'build' | 'skips'>

const LOOKBACK = 4
/** Een wedstrijd is een grote sprong vanaf dit deel van je langste loop. 28 km is genoeg basis voor een marathon. */
const BIG_JUMP = 1.52
const halfDown = (n: number) => Math.floor(n * 2 + 1e-9) / 2
/** Normaal hoogstens 15% erbij, met minimaal 1 en maximaal 2 km. */
export const nextStep = (km: number, build: BuildPace = 'normaal') => halfDown(km + Math.min(BUILD[build].maxStep, Math.max(1, km * BUILD[build].step)))

export function applyEdits(edits: Settings['raceEdits']): ActiveRace[] {
  return RACES.map((race) => {
    const e = edits[race.id] ?? {}
    const km = e.km ?? race.km
    return {
      ...race,
      date: e.date ?? race.date,
      km,
      price: e.price ?? race.price,
      // De kanttekening klopt niet meer zodra je zelf een waarde invult.
      dateNote: e.date && e.date !== race.date ? undefined : race.dateNote,
      priceNote: e.price !== undefined && e.price !== race.price ? undefined : race.priceNote,
      status: e.status ?? 'open',
      runKm: km,
    }
  }).sort((a, b) => a.date.localeCompare(b.date))
}

/** Lange loop volgens het gewone schema, ook als de wedstrijd uit die week weg is. */
function baseLong(week: number, hasRace: boolean): number {
  const km = LONG_KM[week - 1]!
  const wasRaceWeek = RACES.some((r) => weekOf(r.date) === week)
  if (hasRace || !wasRaceWeek) return km
  return Math.min(km, LONG_KM[week - 2] ?? km, LONG_KM[week] ?? km)
}

/**
 * Bouwt het jaar op. Met logs en de datum van vandaag volgt het schema wat je echt deed:
 * voorbije weken tellen met je eigen lopen, komende weken met de planning.
 */
export function buildPlan(input: PlanInput, logs: TrainingLog[] = [], now: ISODate = PLAN_START): Plan {
  const original = simulate({ ...input, lighterWeeks: [] }, [], PLAN_START)
  if (now < PLAN_START) return adapt(original, logs, input.skips, now, input.dynamic)
  // Uit: alleen je keuzemomenten en je eigen lichtere weken tellen.
  const plan = input.dynamic ? simulate(input, logs, now) : simulate(input, [], PLAN_START)
  plan.weeks.forEach((w, i) => {
    w.originalKm = original.weeks[i]!.longKm
  })
  return adapt(plan, logs, input.skips, now, input.dynamic)
}

interface Rebuild {
  week: number
  km: number
}

function simulate({ days, raceEdits, answers, lighterWeeks, strengthWith, build }: PlanInput, logs: TrainingLog[], now: ISODate): Plan {
  const races = applyEdits(raceEdits)
  const running = races.filter((r) => r.status !== 'niet')
  const outcomes = {} as Record<DecisionId, Outcome>
  const current = weekOf(now)
  const pace = usualPace(logs)
  const weeks: PlanWeek[] = []
  /** Per week de km waarop je verder bouwt: gelopen als de week voorbij is, anders gepland. */
  const built: number[] = []
  const loads: WeekLoad[] = []
  /** Geplande km zonder tijdelijke lichtere week: één drukke week keert een keuzemoment niet om. */
  const unlightened: number[] = []
  let rebuild: Rebuild | null = null
  let activeWeeks = 0
  let overBefore: Overload | null = null

  for (let week = 1; week <= WEEKS; week++) {
    const planned = weeks.map((w) => w.longKm)
    let saidNo = false
    for (const d of DECISIONS.filter((x) => weekOf(x.date) === week - 1)) {
      const plannedKm = planned[week - 2]!
      const given = answers[d.id]
      const answer = given ?? (unlightened[week - 2]! >= d.askKm * RULES.onTrack ? 'ja' : 'nee')
      outcomes[d.id] = { answer, provisional: !given, plannedKm }
      if (given === 'ja') {
        rebuild = null
        built[week - 2] = Math.max(built[week - 2]!, d.askKm)
      }
      if (given === 'nee') {
        rebuild = { week, km: d.restartKm }
        saidNo = true
      }
      if (answer === 'nee') shorten(races, d)
    }

    // Te weinig gedaan: ga verder vanaf wat je echt liep.
    let behind = false
    if (week > 1 && week <= current) {
      const limit = limitFromLogs(built, planned, loads, build)
      if (limit !== null) {
        behind = true
        rebuild = { week, km: saidNo ? Math.min(limit, rebuild!.km) : limit }
      }
    }

    const weekRaces = running.filter((r) => weekOf(r.date) === week)
    const base = baseLong(week, weekRaces.length > 0)
    let km = base
    let share = 1
    if (rebuild) {
      const recent = built.slice(Math.max(rebuild.week, week - LOOKBACK) - 1, week - 1)
      const limit = recent.length ? nextStep(Math.max(...recent), build) : rebuild.km
      km = Math.min(base, limit)
      if (logs.length || behind) share = Math.min(1, limit / Math.max(...LONG_KM.slice(Math.max(0, week - LOOKBACK), week)))
    }

    // Te veel gedaan: deze week lichter. Meer doen dan gepland verhoogt het schema nooit.
    unlightened.push(km)
    const light = overBefore ?? (lighterWeeks.includes(week) ? 'zelf' : null)
    if (light) {
      km = Math.max(RULES.minKm, halfDown(km * RULES.lighterLong))
      rebuild ??= { week: Math.max(1, week - LOOKBACK + 1), km }
      share *= RULES.lighterEasy
    }
    if (weekRaces.length) km = Math.max(...weekRaces.map((r) => r.runKm))

    // De opbouw met wandelpauzes telt alleen weken waarin je echt liep.
    const buildWeek = activeWeeks + 1 <= RUN_WALK_UNTIL ? Math.min(week, activeWeeks + 1) : Math.max(week, RUN_WALK_UNTIL + 1)
    const normal = easyMinutes(week)
    const easy = Math.min(normal, easyMinutes(buildWeek), share < 1 ? lighter(normal, share) : normal)
    // Sneller lopen mag pas na een paar weken lopen, en nooit in een week die lichter is dan normaal.
    const ready = activeWeeks >= EASY_ONLY_WEEKS && !weekRaces.length && km >= base && easy >= normal
    const start = weekStart(week)
    const recentBest = Math.max(...built.slice(Math.max(0, week - 1 - LOOKBACK)))
    const w: PlanWeek = {
      week, start, end: addDays(start, 6), longKm: km, originalKm: km, races: weekRaces, strength: [],
      sessions: weekSessions(week, buildWeek, km, easy, weekRaces, running, days, ready),
      bigJump: week > 1 && weekRaces.length > 0 && km > recentBest * BIG_JUMP && km - recentBest > 2,
    }
    const reduced = (!weekRaces.length && km < base) || easy < normal
    if (reduced && light) w.adjustment = { reason: 'te-veel', text: light === 'zelf' ? t('Je koos zelf voor een lichtere week. Goed dat je luistert naar je lijf.', 'You chose a lighter week yourself. Good that you listen to your body.') : overText(light, loads.at(-1)!, planned.at(-1)!) }
    else if (reduced && behind) w.adjustment = { reason: 'te-weinig', text: behindText(loads, built) }
    else if (reduced && logs.length && rebuild) w.adjustment = { reason: 'te-weinig', text: t('Je bouwt rustig op naar je gewone schema.', 'You are building back up to your normal plan.') }
    weeks.push(w)

    const load = weekLoad(logs.filter((l) => weekOf(l.date) === week), pace, (id) => w.sessions.find((s) => s.id === id)?.km)
    loads.push(load)
    const past = week < current
    built.push(past ? load.longKm : km)
    if (!past || load.runs > 0) activeWeeks++
    overBefore = week <= current ? overload(load, km, w.sessions.reduce((sum, s) => sum + (s.minutes ?? 0), 0), build) : null
    // Al te veel gedaan in deze week: maak ook de rest van de week lichter.
    if (overBefore && week === current) lightenRest(w, logs, now, overText(overBefore, load, km, true))

    if (rebuild) {
      const from = Math.max(rebuild.week, week - LOOKBACK + 1) - 1
      const target = Math.max(...LONG_KM.slice(from, week)) * (past ? RULES.onTrack : 1)
      if (Math.max(...built.slice(from, week)) >= target) rebuild = null
    }
  }

  addRecovery(weeks, running)
  for (const w of weeks) w.strength = strengthSessions(w, running, days, strengthWith)
  return { runUp: runUpSessions(days), weeks, races, outcomes }
}

const lighter = (min: number, share: number) => Math.min(min, Math.max(RULES.minMinutes, Math.floor((min * share) / 5) * 5))

/** Hoogste lange loop die past bij je laatste weken, of null als je op schema ligt. */
function limitFromLogs(built: number[], planned: number[], loads: WeekLoad[], build: BuildPace): number | null {
  const best = Math.max(...built.slice(-LOOKBACK))
  let gap = 0
  while (gap < loads.length && loads[loads.length - 1 - gap]!.runs === 0) gap++
  if (gap >= 2) {
    const before = Math.max(0, ...built.slice(0, built.length - gap).slice(-LOOKBACK))
    return Math.max(RULES.minKm, halfDown(before * RULES.restart[Math.min(gap, 8)]!))
  }
  // Twee weken met hooguit één loop: nog even niet verder omhoog.
  const thin = loads.length >= 2 && loads.slice(-2).every((l) => l.runs <= 1)
  if (best >= Math.max(...planned.slice(-LOOKBACK)) * RULES.onTrack && !thin) return null
  return Math.max(RULES.minKm, gap || thin ? halfDown(best) : nextStep(best, build))
}

function overText(why: Overload, load: WeekLoad, plannedKm: number, thisWeek = false): string {
  const when = thisWeek ? t('Deze week', 'This week') : t('Vorige week', 'Last week')
  const what = why === 'afstand' ? t(`${when} liep je ${formatKm(load.longKm)} km, gepland was ${formatKm(plannedKm)} km.`, `${when} you ran ${formatKm(load.longKm)} km, planned was ${formatKm(plannedKm)} km.`)
    : why === 'minuten' ? t(`${when} liep je flink meer dan gepland.`, `${when} you ran a lot more than planned.`)
    : t(`${when} voelden ${load.heavy} lopen zwaar.`, `${when} ${load.heavy} runs felt hard.`)
  return t(`${what} Je pezen krijgen nu wat extra rust.`, `${what} Your tendons now get some extra rest.`)
}

function behindText(loads: WeekLoad[], built: number[]): string {
  const best = Math.max(...built.slice(-LOOKBACK))
  const start = loads.at(-1)!.runs === 0 && loads.at(-2)?.runs === 0 ? t('Je hebt een paar weken niet gelopen. Je begint rustig opnieuw.', 'You have not run for a few weeks. You start again gently.')
    : best > 0 ? t(`Je langste loop van de laatste weken was ${formatKm(best)} km. Daar bouw je op verder.`, `Your longest run of the last weeks was ${formatKm(best)} km. You build on from there.`)
    : t('Je begint rustig, op jouw moment.', 'You start gently, when it suits you.')
  return t(`${start} Inhalen hoeft niet. Wel gelopen? Log het alsnog, dan past je schema zich aan.`, `${start} No need to catch up. Did you run after all? Log it and your plan adjusts.`)
}

function lightenRest(w: PlanWeek, logs: TrainingLog[], now: ISODate, text: string) {
  let changed = false
  for (const s of w.sessions) {
    if (s.date < now || s.kind === 'wedstrijd' || isDone(s, logs)) continue
    const km = s.km && Math.max(RULES.minKm, halfDown(s.km * RULES.lighterLong))
    const min = s.minutes && lighter(s.work ? easyMinutes(w.week) : s.minutes, RULES.lighterEasy)
    if (km !== s.km || min !== s.minutes) changed = true
    s.km = km
    s.minutes = min
    if (s.work) Object.assign(s, easyRun(), { work: undefined })
    if (s.finishKm) Object.assign(s, { finishKm: undefined, detail: longDetail() })
  }
  if (changed) w.adjustment = { reason: 'te-veel', text }
}

function shorten(races: ActiveRace[], d: Decision) {
  for (const r of races) {
    if (!d.raceIds.includes(r.id) || r.date <= d.date || r.km <= d.noKm) continue
    r.runKm = d.noKm
    r.shortenedBy = d.id
  }
}

function weekSessions(week: number, buildWeek: number, longKm: number, minutes: number, weekRaces: ActiveRace[], allRaces: ActiveRace[], days: TrainingDays, ready: boolean): Session[] {
  const start = weekStart(week)
  const taken = new Set<number>()
  // Geen training op de dag voor, van of na een wedstrijd.
  const isFree = (day: number) => {
    if (day < 0 || day > 6 || taken.has(day)) return false
    const date = addDays(start, day)
    return !allRaces.some((r) => Math.abs(daysBetween(r.date, date)) <= 1)
  }
  const place = (preferred: number): ISODate | null => {
    for (let gap = 0; gap < 7; gap++) {
      for (const day of [preferred - gap, preferred + gap]) {
        if (isFree(day)) {
          taken.add(day)
          return addDays(start, day)
        }
      }
    }
    return null
  }

  const sessions: Session[] = weekRaces.map((race) => ({
    id: `race-${race.id}`, week, date: race.date, kind: 'wedstrijd', title: race.name, km: race.runKm, race,
    detail: race.goal ? t('Hoofddoel. Start rustig en eet en drink op tijd.', 'Main goal. Start easy, and eat and drink in time.') : t('Training met een startnummer. De tijd telt niet.', 'A training run with a race number. Your time does not count.'),
  }))
  if (!weekRaces.length) {
    const date = place(days.long)
    const finishKm = ready ? FAST_FINISH[week] : undefined
    if (date) {
      sessions.push({
        id: `w${week}-lang`, week, date, kind: 'lang', title: t('Lange loop', 'Long run'), km: longKm,
        detail: buildWeek <= RUN_WALK_UNTIL ? t('Rustig aan. Wissel rennen af met wandelen.', 'Take it easy. Alternate running and walking.')
          : finishKm ? t(`Rustig, met de laatste ${finishKm} km op marathontempo.`, `Easy, with the last ${finishKm} km at marathon pace.`) : longDetail(),
        ...(finishKm && { finishKm }),
      })
    }
  }
  const easy = [...days.easy].sort((a, b) => a - b).map(place).filter((d): d is ISODate => d !== null).sort()
  const key = keyRun(easy.map(weekday), days.long)
  easy.forEach((date, i) => {
    sessions.push({ id: `w${week}-${i === 0 ? 'a' : 'b'}`, week, date, minutes, ...easyKind(buildWeek), ...(i === key && ready && WORKOUTS[week] && workoutSession(WORKOUTS[week], minutes)) })
  })
  return sessions.sort((a, b) => a.date.localeCompare(b.date))
}

/** De training met een doel komt op de dag die het verst van je lange loop af ligt, ervoor en erna. */
const keyRun = (easy: number[], long: number): number => {
  const room = easy.map((d) => Math.min((d - long + 7) % 7, (long - d + 7) % 7))
  return room.indexOf(Math.max(...room))
}

/** Kracht houdt de dagen rond een wedstrijd vrij en schuift dan naar een dag zonder loop. */
function strengthSessions(w: PlanWeek, races: ActiveRace[], days: TrainingDays, partner: string): Session[] {
  const who = partner || t('je trainer', 'your trainer')
  const taken = new Set<ISODate>()
  const nearRace = (d: ISODate) => races.some((r) => Math.abs(daysBetween(r.date, d)) <= 1)
  const recovering = races.some((r) => r.goal && weekOf(r.date) === w.week - 1)
  const all = Array.from({ length: 7 }, (_, i) => addDays(w.start, i))
  for (const day of [...days.strength].sort((a, b) => a - b)) {
    const wanted = all[day]!
    const distance = (d: ISODate) => Math.abs(daysBetween(d, wanted))
    const date = [wanted, ...all.filter((d) => !w.sessions.some((s) => s.date === d)).sort((a, b) => distance(a) - distance(b))]
      .find((d) => !nearRace(d) && !taken.has(d))
    if (date) taken.add(date)
  }
  return [...taken].sort().map((date, i) => ({
    id: `w${w.week}-kracht-${i + 1}`, week: w.week, date, kind: 'kracht', title: partner ? t(`Kracht met ${partner}`, `Strength with ${partner}`) : t('Krachttraining', 'Strength training'),
    detail: recovering ? t(`Je herstelt van een hoofddoel. Vraag ${who} om het licht te houden.`, `You are recovering from a main goal. Ask ${who} to keep it light.`)
      : w.races.length ? t(`Wedstrijdweek. Vraag ${who} om je benen te sparen.`, `Race week. Ask ${who} to spare your legs.`)
      : w.sessions.some((s) => s.work && s.work.work > 0 && s.date === addDays(date, 1)) ? t(`Morgen is je belangrijkste loop van de week. Vraag ${who} om je benen te sparen.`, `Tomorrow is your key run of the week. Ask ${who} to spare your legs.`)
      : w.sessions.some((s) => s.date === date) ? t('Loop eerst en doe later op de dag kracht.', 'Run first and do strength later in the day.')
      : days.long === (weekday(date) + 6) % 7 ? t(`Gisteren was je lange loop. Vraag ${who} om je benen licht te houden.`, `Your long run was yesterday. Ask ${who} to go easy on your legs.`)
      : w.sessions.some((s) => s.kind === 'lang' && s.date === addDays(date, 1)) ? t(`Morgen is je lange loop. Vraag ${who} om je benen te sparen.`, `Your long run is tomorrow. Ask ${who} to spare your legs.`)
      : t(`Vertel ${who} wat je deze week loopt, dan stem je het samen af.`, `Tell ${who} what you are running this week, so you can plan it together.`),
  }))
}

/** Alles van een week op volgorde van datum. */
export const allSessions = (w: PlanWeek): Session[] => [...w.sessions, ...w.strength].sort((a, b) => a.date.localeCompare(b.date))

function runUpSessions(days: TrainingDays): Session[] {
  return Array.from({ length: daysBetween(RUN_UP_START, PLAN_START) }, (_, i) => addDays(RUN_UP_START, i))
    .filter((date) => [...days.easy, days.long].includes(weekday(date)))
    .map((date) => ({ id: `aanloop-${date}`, week: weekOf(date), date, minutes: RUN_UP_MINUTES, ...easyKind(1), title: t('Hardlopen', 'Running') }))
}

function easyKind(buildWeek: number): { kind: SessionKind; title: string; detail: string } {
  if (buildWeek <= RUN_WALK_UNTIL) return { kind: 'rennen-wandelen', title: t('Rennen en wandelen', 'Run and walk'), detail: t('Wissel 4 minuten rennen af met 1 minuut wandelen.', 'Alternate 4 minutes of running with 1 minute of walking.') }
  return easyRun()
}

const longDetail = () => t('Op praattempo. Een wandelpauze mag altijd.', 'At talking pace. A walking break is always fine.')
export const easyRun = (): { kind: SessionKind; title: string; detail: string } => ({ kind: 'rustig', title: t('Rustige loop', 'Easy run'), detail: t('Op praattempo: je kunt een heel gesprek voeren.', 'At talking pace: you can hold a full conversation.') })

/** Hele duur van een training met een doel, inclusief in- en uitlopen. */
const workoutMinutes = (w: Workout, easy: number) =>
  w.type === 'versnellingen' ? easy : WARM_UP + w.reps * w.work + (w.reps - 1) * w.rest + (w.type === 'test' ? COOL_DOWN.test : COOL_DOWN.normal)

function workoutSession(w: Workout, easy: number): Pick<Session, 'kind' | 'title' | 'detail' | 'minutes' | 'work'> {
  const blocks = `${w.reps} × ${w.work} min`
  const text: Record<WorkoutType, [string, string]> = {
    versnellingen: [t('Rustig met versnellingen', 'Easy with strides'), t(`Rustige loop met ${w.reps} korte versnellingen aan het eind.`, `Easy run with ${w.reps} short strides at the end.`)],
    tempo: [t('Tempoblokken', 'Tempo blocks'), t(`${blocks} stevig, maar onder controle.`, `${blocks} brisk, but under control.`)],
    heuvels: [t('Heuvels', 'Hills'), t(`${blocks} omhoog, wandelend naar beneden.`, `${blocks} uphill, walking back down.`)],
    marathon: [t('Marathontempo', 'Marathon pace'), t(`${blocks} op het tempo van Eindhoven.`, `${blocks} at your Eindhoven pace.`)],
    test: [t('Hertest', 'Retest'), t(`${w.work} minuten zoals bij je 0-meting. Zo zie je hoeveel je vooruitgaat.`, `${w.work} minutes like your baseline test. It shows how much you improve.`)],
  }
  return { kind: 'doel', title: text[w.type][0], detail: text[w.type][1], minutes: workoutMinutes(w, easy), work: w }
}

export const recoveryWalk = (minutes: number) => ({ kind: 'herstel' as const, title: t('Herstelwandeling', 'Recovery walk'), detail: t('Alleen wandelen. Je lijf is nog aan het herstellen.', 'Walk only. Your body is still recovering.'), minutes, km: undefined, work: undefined, finishKm: undefined })

function addRecovery(weeks: PlanWeek[], races: ActiveRace[]) {
  const all = weeks.flatMap((w) => w.sessions)
  const recover = (s: Session) => {
    if (s.kind === 'wedstrijd') return
    Object.assign(s, recoveryWalk(RECOVERY_MINUTES))
  }
  for (const race of races.filter((r) => r.goal)) {
    const first = all.find((s) => s.date > race.date)
    if (first) recover(first)
    if (race.id === FULL_RECOVERY_RACE) {
      weeks[weekOf(race.date)]?.sessions.filter((s) => s.kind !== 'lang').forEach(recover)
    }
  }
}

/** Hoort deze training bij dit onderdeel van het schema? */
export function isDone(s: Session, logs: TrainingLog[]): boolean {
  return logs.some((l) => {
    // Je lange loop op een andere dag in dezelfde week telt ook.
    if (s.kind === 'lang' && !l.sessionId && isRun(l) && weekOf(l.date) === s.week && (l.km ?? 0) >= s.km! * RULES.onTrack) return true
    if (l.sessionId) return l.sessionId === s.id
    if (l.date !== s.date) return false
    if (s.kind === 'kracht') return l.sport === 'kracht'
    if (s.kind === 'herstel') return l.sport === 'wandelen'
    return l.sport === 'hardlopen' || l.sport === 'trail'
  })
}

/** Eerstvolgende training. Wat voorbij is, telt niet meer mee en wordt nooit ingehaald. */
export const nextSession = (plan: Plan, logs: TrainingLog[], now: ISODate): Session | null =>
  [...plan.runUp, ...plan.weeks.flatMap(allSessions)].find((s) => s.date >= now && !s.skipped && !isDone(s, logs)) ?? null

/** Een log hoort alleen bij een schematraining als hij in dezelfde week valt. */
export const linkSession = (s: Session | undefined, logDate: ISODate): string | undefined =>
  s && weekOf(s.date) === weekOf(logDate) ? s.id : undefined

/** Laatste loop van de afgelopen dagen waar je nog niets over vertelde. */
export const missingUpdate = (plan: Plan, logs: TrainingLog[], now: ISODate): Session | null =>
  [...plan.runUp, ...plan.weeks.flatMap((w) => w.sessions)].findLast((s) => s.date < now && daysBetween(s.date, now) <= 3 && !s.skipped && !isDone(s, logs)) ?? null

export const nextRace = (races: ActiveRace[], now: ISODate): ActiveRace | null =>
  races.find((r) => r.status !== 'niet' && r.date >= now) ?? null

/** Keuzemoment dat nu een antwoord nodig heeft: vanaf de datum tot de laatste loop waar het over gaat. */
export function openDecision(settings: PlanInput, races: ActiveRace[], now: ISODate): Decision | null {
  return DECISIONS.find((d) => {
    const until = races.filter((r) => d.raceIds.includes(r.id)).map((r) => r.date).sort().at(-1)!
    return !settings.answers[d.id] && now >= d.date && now <= until
  }) ?? null
}

export const totalFee = (races: ActiveRace[]) => races.filter((r) => r.status !== 'niet').reduce((sum, r) => sum + r.price, 0)
export const paidFee = (races: ActiveRace[]) => races.filter((r) => r.status === 'ingeschreven').reduce((sum, r) => sum + r.price, 0)

export const daysAreValid = (d: TrainingDays) => new Set([...d.easy, d.long]).size === 3 && new Set(d.strength).size === d.strength.length
/** Drie dagen met steeds minstens één rustdag ertussen, ook van zondag op maandag. */
export const daysAreSpread = (d: TrainingDays) => {
  const all = [...d.easy, d.long]
  return !all.some((x) => all.includes((x + 1) % 7))
}
export const defaultDays: TrainingDays = { easy: [1, 3], long: 6, strength: [0, 4] }
export const sessionsOn = (plan: Plan, d: ISODate): Session[] => {
  const w = plan.weeks[weekOf(d) - 1]
  return (w ? allSessions(w) : plan.runUp).filter((s) => s.date === d)
}
