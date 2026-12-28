import { DECISIONS, GLASS_DEFAULT, KCAL_DEFAULT, LIMITS, MAX_SUPPLEMENTS, PLAN_START, STEP_DEFAULT, WATER_DEFAULT, WEEKS } from '../data/schema'
import { COMPLAINTS, TREND_DEFAULT } from '../data/themas'
import { RACES } from '../data/wedstrijden'
import { BADGE_IDS } from './badges'
import { PAIN_SPOTS, SKIP_REASONS } from './bijstellen'
import { DEFAULT_SUPPLEMENTS, TRACKS, WEIGHT, normalizeDay } from './dagelijks'
import { isISODate } from './dates'
import { MAX_KCAL } from './format'
import { FEELINGS, SPORTS } from './logboek'
import { PLAN_END, daysAreValid, defaultDays } from './plan'
import { FOCUS_IDS } from './terugblik'
import { GOALS, TEST_LIMITS, sortTests } from './tempo'
import type { AppData, DayCheck, DayLog, MealId, RaceEdit, RunTest, Settings, TrainingLog } from './types'
import { t } from './taal'

const APP = 'athlete-os-2027'
const VERSION = 1
export const MAX_WATER = 10_000

export const defaultSettings: Settings = { days: defaultDays, raceEdits: {}, lighterWeeks: [], snoozed: {}, badges: {}, stepGoal: STEP_DEFAULT, glass: GLASS_DEFAULT, supplements: DEFAULT_SUPPLEMENTS, bikeDays: [0, 1, 2, 3, 4], strengthWith: 'Mario',
  track: Object.fromEntries(TRACKS.map((t) => [t.id, true])) as Settings['track'], dynamic: true, build: 'normaal', tips: true, trendMin: TREND_DEFAULT,
  tests: [], goalMinutes: 0, skips: {}, answers: {}, theme: 'systeem', lang: 'nl', welcomed: false, hintHidden: false, waterGoal: WATER_DEFAULT, kcalGoal: KCAL_DEFAULT }

export const createBackup = (data: AppData, now = new Date()): string =>
  JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), data }, null, 2)

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const oneOf = <T extends string>(v: unknown, options: readonly T[]): v is T => options.includes(v as T)
const fail = (what: string): never => {
  throw new Error(t(`Dit bestand klopt niet: ${what}. Er is niets veranderd.`, `This file is not right: ${what}. Nothing was changed.`))
}

function readLog(v: unknown): TrainingLog {
  if (
    !isObj(v) || typeof v.id !== 'string' || !v.id || !isISODate(v.date) || !oneOf(v.sport, SPORTS.map((s) => s.id)) ||
    !isNum(v.minutes, 1, 1440) || !oneOf(v.feeling, FEELINGS.map((f) => f.id)) || (v.km !== undefined && !isNum(v.km, 0, 300))
  ) return fail(t('een training is onleesbaar', 'a session is unreadable'))
  return {
    id: v.id, date: v.date, sport: v.sport, minutes: v.minutes, feeling: v.feeling,
    ...(v.km !== undefined && { km: v.km as number }),
    ...(typeof v.note === 'string' && v.note && { note: v.note }),
    ...(typeof v.sessionId === 'string' && { sessionId: v.sessionId }),
    ...(isNum(v.hr, TEST_LIMITS.hr[0], TEST_LIMITS.hr[1]) && { hr: Math.round(v.hr) }),
    ...(v.short === true && { short: true as const }),
    ...(oneOf(v.pain, ['nee', 'beetje', 'ja']) && { pain: v.pain }),
    ...(oneOf(v.painAt, PAIN_SPOTS.map((x) => x.id)) && { painAt: v.painAt }),
    ...(isNum(v.blocks, 0, 20) && { blocks: Math.round(v.blocks) }),
    ...(isNum(v.blocksPlanned, 1, 20) && { blocksPlanned: Math.round(v.blocksPlanned) }),
    ...(oneOf(v.fuel, ['goed', 'slecht', 'niets']) && { fuel: v.fuel }),
  }
}

function readCheck(v: unknown): DayCheck {
  if (!isObj(v) || !isISODate(v.date)) return fail(t('een dagcheck is onleesbaar', 'a daily check is unreadable'))
  const c: DayCheck = { date: v.date }
  if (oneOf(v.sleep, ['goed', 'slecht'])) c.sleep = v.sleep
  if (oneOf(v.legs, ['fris', 'zwaar'])) c.legs = v.legs
  if (oneOf(v.pain, ['nee', 'ja'])) c.pain = v.pain
  if (oneOf(v.sick, ['nee', 'ziek', 'koorts'])) c.sick = v.sick
  return c
}

function readDay(v: unknown): DayLog {
  if (!isObj(v) || !isISODate(v.date) || (v.steps !== undefined && !isNum(v.steps, 0, 200_000)) || (v.water !== undefined && !isNum(v.water, 0, MAX_WATER))) return fail(t('een dag is onleesbaar', 'a day is unreadable'))
  if (v.weight !== undefined && !isNum(v.weight, WEIGHT.min, WEIGHT.max)) return fail(t('een gewicht is onleesbaar', 'a weight is unreadable'))
  const ids: MealId[] = ['ontbijt', 'lunch', 'avondeten', 'tussendoor']
  const kcal = isObj(v.kcal) ? Object.entries(v.kcal) : []
  if (!kcal.every(([id, n]) => oneOf(id, [...ids, 'totaal']) && isNum(n, 0, MAX_KCAL))) return fail(t('een maaltijd is onleesbaar', 'a meal is unreadable'))
  return normalizeDay({
    date: v.date,
    ...(v.steps !== undefined && { steps: v.steps as number }),
    ...(v.water !== undefined && { water: v.water as number }),
    ...(v.commute === true && { commute: true }),
    ...(v.bikeTo === true && { bikeTo: true }),
    ...(v.bikeBack === true && { bikeBack: true }),
    ...(v.weight !== undefined && { weight: v.weight as number }),
    ...(Array.isArray(v.supplements) && { supplements: (v.supplements as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, 50) }),
    ...(typeof v.noSweets === 'boolean' && { noSweets: v.noSweets }),
    ...(Array.isArray(v.complaints) && { complaints: COMPLAINTS.map((c) => c.id).filter((id) => (v.complaints as unknown[]).includes(id)) }),
    ...(Array.isArray(v.answered) && { answered: v.answered.filter((x): x is string => typeof x === 'string').slice(0, 30) }),
    ...(isObj(v.tomorrow) && /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v.tomorrow.time)) && oneOf(v.tomorrow.backup, ['wandelen', 'kort', 'rust']) && { tomorrow: { time: String(v.tomorrow.time), backup: v.tomorrow.backup } }),
    ...(kcal.length > 0 && { kcal: Object.fromEntries(kcal) }),
    ...(Array.isArray(v.protein) && { protein: ids.filter((id) => (v.protein as unknown[]).includes(id)) }),
    ...(typeof v.food === 'string' && v.food && { food: v.food }),
    ...(typeof v.note === 'string' && v.note && { note: v.note }),
  })
}

function readTest(v: unknown): RunTest[] {
  if (!isObj(v) || typeof v.id !== 'string' || !isISODate(v.date) || !isNum(v.km, TEST_LIMITS.km[0], TEST_LIMITS.km[1]) || !isNum(v.seconds, TEST_LIMITS.seconds[0], TEST_LIMITS.seconds[1])) return []
  return [{ id: v.id, date: v.date, km: v.km, seconds: Math.round(v.seconds),
    ...(isNum(v.hr, TEST_LIMITS.hr[0], TEST_LIMITS.hr[1]) && { hr: Math.round(v.hr) }),
    ...(isNum(v.effort, 1, 10) && { effort: Math.round(v.effort) }) }]
}

/** Vult ontbrekende instellingen aan en laat onbekende waarden weg. */
export function readSettings(v: unknown): Settings {
  const s: Settings = structuredClone(defaultSettings)
  if (!isObj(v)) return s
  if (isObj(v.days) && Array.isArray(v.days.easy) && Array.isArray(v.days.strength) && v.days.easy.length === 2) {
    const all = [...v.days.easy, v.days.long, ...v.days.strength]
    const days = { easy: v.days.easy as [number, number], long: v.days.long as number, strength: v.days.strength as number[] }
    if (all.every((d) => Number.isInteger(d) && isNum(d, 0, 6)) && daysAreValid(days)) s.days = days
  }
  if (isObj(v.raceEdits)) {
    for (const { id } of RACES) {
      const e = v.raceEdits[id]
      if (!isObj(e)) continue
      const edit: RaceEdit = {}
      if (isISODate(e.date) && e.date >= PLAN_START && e.date <= PLAN_END) edit.date = e.date
      if (isNum(e.km, 0.1, 100)) edit.km = e.km
      if (isNum(e.price, 0, 10_000)) edit.price = e.price
      if (oneOf(e.status, ['open', 'ingeschreven', 'niet'])) edit.status = e.status
      s.raceEdits[id] = edit
    }
  }
  if (isObj(v.answers)) {
    for (const { id } of DECISIONS) if (oneOf(v.answers[id], ['ja', 'nee'])) s.answers[id] = v.answers[id]
  }
  if (oneOf(v.theme, ['systeem', 'licht', 'donker'])) s.theme = v.theme
  s.welcomed = v.welcomed === true
  if (Array.isArray(v.lighterWeeks)) s.lighterWeeks = [...new Set(v.lighterWeeks as number[])].filter((w) => Number.isInteger(w) && w >= 1 && w <= WEEKS)
  if (isObj(v.badges)) for (const id of BADGE_IDS) if (isISODate(v.badges[id])) s.badges[id] = v.badges[id]
  if (isObj(v.review) && isISODate(v.review.week) && oneOf(v.review.focus, FOCUS_IDS)) s.review = { week: v.review.week, focus: v.review.focus }
  if (isISODate(v.backupDue)) s.backupDue = v.backupDue
  if (isObj(v.snoozed)) for (const { id } of COMPLAINTS) if (isISODate(v.snoozed[id])) s.snoozed[id] = v.snoozed[id]
  for (const key of ['stepGoal', 'waterGoal', 'glass', 'kcalGoal'] as const) {
    const n = v[key]
    if (Number.isInteger(n) && isNum(n, LIMITS[key].min, LIMITS[key].max)) s[key] = n
  }
  if (isObj(v.track)) for (const { id } of TRACKS) if (typeof v.track[id] === 'boolean') s.track[id] = v.track[id]
  if (Array.isArray(v.supplements)) {
    s.supplements = v.supplements.flatMap((x) => (isObj(x) && typeof x.id === 'string' && typeof x.label === 'string' && x.label ? [{ id: x.id, label: x.label.slice(0, 24) }] : [])).slice(0, MAX_SUPPLEMENTS)
  }
  if (Array.isArray(v.bikeDays)) s.bikeDays = [...new Set(v.bikeDays as number[])].filter((d) => Number.isInteger(d) && isNum(d, 0, 6)).sort()
  if (typeof v.strengthWith === 'string') s.strengthWith = v.strengthWith.slice(0, 24)
  if (typeof v.dynamic === 'boolean') s.dynamic = v.dynamic
  if (oneOf(v.build, ['voorzichtig', 'normaal'])) s.build = v.build
  if (oneOf(v.lang, ['nl', 'en'])) s.lang = v.lang
  if (typeof v.tips === 'boolean') s.tips = v.tips
  if (Number.isInteger(v.trendMin) && isNum(v.trendMin, 2, 7)) s.trendMin = v.trendMin
  s.hintHidden = v.hintHidden === true
  if (isObj(v.skips)) for (const [id, x] of Object.entries(v.skips)) if (isObj(x) && isISODate(x.date) && oneOf(x.reason, SKIP_REASONS.map((r) => r.id))) s.skips[id] = { date: x.date, reason: x.reason }
  if (Array.isArray(v.tests)) s.tests = sortTests(v.tests.flatMap(readTest).slice(0, 100))
  if (Number.isInteger(v.goalMinutes) && GOALS.some((g) => g.id === v.goalMinutes)) s.goalMinutes = v.goalMinutes as number
  return s
}

export function parseBackup(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return fail(t('het is geen JSON', 'it is not JSON'))
  }
  if (!isObj(raw) || raw.app !== APP || !isObj(raw.data)) return fail(t('het komt niet uit deze app', 'it does not come from this app'))
  if (raw.version !== VERSION) return fail(t('het komt uit een andere versie van de app', 'it comes from a different version of the app'))
  const { logs, checks, days, settings } = raw.data
  if (!Array.isArray(logs) || !Array.isArray(checks) || !Array.isArray(days) || !isObj(settings)) return fail(t('er ontbreken gegevens', 'data is missing'))
  return { logs: logs.map(readLog), checks: checks.map(readCheck), days: days.map(readDay), settings: readSettings(settings) }
}
