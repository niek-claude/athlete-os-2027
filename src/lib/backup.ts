import { DECISIONS, KCAL_DEFAULT, KCAL_GOALS, PLAN_START, WEEKS, WATER_DEFAULT, WATER_GOALS } from '../data/schema'
import { COMPLAINTS } from '../data/themas'
import { RACES } from '../data/wedstrijden'
import { MEALS, SUPPLEMENTS, WEIGHT, normalizeDay } from './dagelijks'
import { isISODate } from './dates'
import { FEELINGS, SPORTS } from './logboek'
import { PLAN_END, daysAreValid, defaultDays } from './plan'
import type { AppData, DayCheck, DayLog, RaceEdit, Settings, TrainingLog } from './types'

const APP = 'athlete-os-2027'
const VERSION = 1
export const MAX_KCAL = 10_000
export const MAX_WATER = 10_000

export const defaultSettings: Settings = { days: defaultDays, raceEdits: {}, lighterWeeks: [], snoozed: {}, answers: {}, theme: 'systeem', welcomed: false, hintHidden: false, waterGoal: WATER_DEFAULT, kcalGoal: KCAL_DEFAULT }

export const createBackup = (data: AppData, now = new Date()): string =>
  JSON.stringify({ app: APP, version: VERSION, exportedAt: now.toISOString(), data }, null, 2)

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const oneOf = <T extends string>(v: unknown, options: readonly T[]): v is T => options.includes(v as T)
const fail = (what: string): never => {
  throw new Error(`Dit bestand klopt niet: ${what}. Er is niets veranderd.`)
}

function readLog(v: unknown): TrainingLog {
  if (
    !isObj(v) || typeof v.id !== 'string' || !v.id || !isISODate(v.date) || !oneOf(v.sport, SPORTS.map((s) => s.id)) ||
    !isNum(v.minutes, 1, 1440) || !oneOf(v.feeling, FEELINGS.map((f) => f.id)) || (v.km !== undefined && !isNum(v.km, 0, 300))
  ) return fail('een training is onleesbaar')
  return {
    id: v.id, date: v.date, sport: v.sport, minutes: v.minutes, feeling: v.feeling,
    ...(v.km !== undefined && { km: v.km as number }),
    ...(typeof v.note === 'string' && v.note && { note: v.note }),
    ...(typeof v.sessionId === 'string' && { sessionId: v.sessionId }),
  }
}

function readCheck(v: unknown): DayCheck {
  if (!isObj(v) || !isISODate(v.date)) return fail('een dagcheck is onleesbaar')
  const c: DayCheck = { date: v.date }
  if (oneOf(v.sleep, ['goed', 'slecht'])) c.sleep = v.sleep
  if (oneOf(v.legs, ['fris', 'zwaar'])) c.legs = v.legs
  if (oneOf(v.pain, ['nee', 'ja'])) c.pain = v.pain
  if (oneOf(v.sick, ['nee', 'ziek', 'koorts'])) c.sick = v.sick
  return c
}

function readDay(v: unknown): DayLog {
  if (!isObj(v) || !isISODate(v.date) || (v.steps !== undefined && !isNum(v.steps, 0, 200_000)) || (v.water !== undefined && !isNum(v.water, 0, MAX_WATER))) return fail('een dag is onleesbaar')
  if (v.weight !== undefined && !isNum(v.weight, WEIGHT.min, WEIGHT.max)) return fail('een gewicht is onleesbaar')
  const ids = MEALS.map((m) => m.id)
  const kcal = isObj(v.kcal) ? Object.entries(v.kcal) : []
  if (!kcal.every(([id, n]) => oneOf(id, ids) && isNum(n, 0, MAX_KCAL))) return fail('een maaltijd is onleesbaar')
  return normalizeDay({
    date: v.date,
    ...(v.steps !== undefined && { steps: v.steps as number }),
    ...(v.water !== undefined && { water: v.water as number }),
    ...(v.commute === true && { commute: true }),
    ...(v.bikeTo === true && { bikeTo: true }),
    ...(v.bikeBack === true && { bikeBack: true }),
    ...(v.weight !== undefined && { weight: v.weight as number }),
    ...(Array.isArray(v.supplements) && { supplements: SUPPLEMENTS.map((x) => x.id).filter((id) => (v.supplements as unknown[]).includes(id)) }),
    ...(typeof v.noSweets === 'boolean' && { noSweets: v.noSweets }),
    ...(Array.isArray(v.complaints) && { complaints: COMPLAINTS.map((c) => c.id).filter((id) => (v.complaints as unknown[]).includes(id)) }),
    ...(kcal.length > 0 && { kcal: Object.fromEntries(kcal) }),
    ...(Array.isArray(v.protein) && { protein: ids.filter((id) => (v.protein as unknown[]).includes(id)) }),
    ...(typeof v.food === 'string' && v.food && { food: v.food }),
    ...(typeof v.note === 'string' && v.note && { note: v.note }),
  })
}

/** Vult ontbrekende instellingen aan en laat onbekende waarden weg. */
export function readSettings(v: unknown): Settings {
  const s: Settings = structuredClone(defaultSettings)
  if (!isObj(v)) return s
  if (isObj(v.days) && Array.isArray(v.days.easy) && Array.isArray(v.days.strength) && v.days.easy.length === 2 && v.days.strength.length === 2) {
    const all = [...v.days.easy, v.days.long, ...v.days.strength]
    const days = { easy: v.days.easy as [number, number], long: v.days.long as number, strength: v.days.strength as [number, number] }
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
  if (isObj(v.snoozed)) for (const { id } of COMPLAINTS) if (isISODate(v.snoozed[id])) s.snoozed[id] = v.snoozed[id]
  if (KCAL_GOALS.includes(v.kcalGoal as number)) s.kcalGoal = v.kcalGoal as number
  if (WATER_GOALS.includes(v.waterGoal as number)) s.waterGoal = v.waterGoal as number
  s.hintHidden = v.hintHidden === true
  return s
}

export function parseBackup(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return fail('het is geen JSON')
  }
  if (!isObj(raw) || raw.app !== APP || !isObj(raw.data)) return fail('het komt niet uit deze app')
  if (raw.version !== VERSION) return fail('het komt uit een andere versie van de app')
  const { logs, checks, days, settings } = raw.data
  if (!Array.isArray(logs) || !Array.isArray(checks) || !Array.isArray(days) || !isObj(settings)) return fail('er ontbreken gegevens')
  return { logs: logs.map(readLog), checks: checks.map(readCheck), days: days.map(readDay), settings: readSettings(settings) }
}
