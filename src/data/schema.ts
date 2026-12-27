import type { Decision, Workout } from '../lib/types'
import { t } from '../lib/taal'

/** Maandag van week 1. */
export const PLAN_START = '2027-01-04'
/** Aanloop tot het schema: rustige korte loops op je loopdagen, te beginnen op deze dag. */
export const RUN_UP_START = '2026-12-27'
export const WEEKS = 52

/**
 * Lange loop per week in km. In een wedstrijdweek is de wedstrijd de lange loop.
 * Vaste lijn: twee tot vier weken opbouwen, dan een lichtere week.
 */
export const LONG_KM: number[] = [
  6, 7, 8, 5, 8, 5, // 1-6 wennen
  9, 10, 11, 8, 10, 12, 10, // 7-13 basis
  14, 15, 16, 18, 12, 21.1, // 14-19 halve
  8, 12, // 20-21 herstel
  14, 13, 16, 18, 13, 17, 19, 21, 14, 20.7, // 22-31 heuvels
  14, 22, 25, 16, 28, 16.1, // 32-37 marathon
  18, 12, 42.2, // 38-40 afbouw
  4, 5, 6, 8, 8, 10, 5, 12, 15, 8, 8, 8, // 41-52
]

/** Rustige loop per week in minuten. Beweegt mee met opbouwen en herstellen. */
export const EASY_MINUTES: number[] = [
  30, 30, 35, 30, 35, 30,
  40, 40, 45, 35, 35, 45, 35,
  45, 45, 50, 45, 35, 30,
  30, 40,
  45, 40, 50, 50, 40, 40, 50, 50, 40, 30,
  40, 50, 50, 40, 55, 40,
  40, 30, 20,
  30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
]
export const RUN_UP_MINUTES = 25

/** T/m deze week wissel je 4 minuten rennen af met 1 minuut wandelen. */
export const RUN_WALK_UNTIL = 2

/** Eerst zoveel weken alleen rustig lopen: je pezen wennen langzamer dan je conditie. */
export const EASY_ONLY_WEEKS = 6

const strides: Workout = { type: 'versnellingen', reps: 6, work: 0, rest: 0 }
const test: Workout = { type: 'test', reps: 1, work: 30, rest: 0 }
const tempo = (reps: number, work: number): Workout => ({ type: 'tempo', reps, work, rest: work >= 10 ? 3 : 2 })
const hills = (reps: number, work: number): Workout => ({ type: 'heuvels', reps, work, rest: work + 1 })
const marathon = (reps: number, work: number): Workout => ({ type: 'marathon', reps, work, rest: 3 })

/** De belangrijkste doordeweekse training, op donderdag als je loopt op di, do en zo. Elk blok heeft één soort, die steeds een stap langer wordt. */
export const WORKOUTS: Record<number, Workout> = {
  // Basis: 15, 18, 24 minuten tempo
  7: test, 8: tempo(3, 5), 9: tempo(3, 6), 10: strides, 12: tempo(3, 8),
  // Halve: 24, 30, 30 minuten tempo in steeds langere blokken
  14: test, 15: tempo(2, 12), 16: tempo(3, 10), 17: tempo(2, 15), 18: strides,
  21: strides,
  // Heuvels: 6, 8, 10, 12, 14 minuten omhoog
  22: hills(6, 1), 24: hills(8, 1), 25: hills(10, 1), 26: strides, 28: hills(6, 2), 29: hills(7, 2), 30: strides,
  // Marathon: doordeweeks 30 en 40 minuten op tempo, om en om met de lange loop
  33: test, 34: marathon(2, 15), 35: strides, 36: marathon(2, 20),
  38: strides, 39: marathon(2, 8),
}
export const WARM_UP = 10
export const COOL_DOWN = { normal: 10, test: 5 }

/** Lange lopen waarvan je de laatste km op marathontempo loopt: [week, km]. */
export const FAST_FINISH: Record<number, number> = { 35: 8, 38: 10 }

export interface Phase {
  until: number
  title: string
  /** Waarom dit blok er is. */
  text: string
  /** Hoe de training met een doel groeit. */
  key?: string
}
/** De blokken van 0-meting tot marathon. */
export const PHASES: Phase[] = [
  { until: 0, get title() { return t('Aanloop', 'Run-up') }, get text() { return t('Korte, rustige loops om weer te wennen.', 'Short, easy runs to get used to it again.') } },
  { until: 6, get title() { return t('Weer wennen', 'Getting used to it') }, get text() { return t('Alles rustig. Je conditie is er al, je pezen moeten nog volgen.', 'Everything easy. Your fitness is there, your tendons still have to follow.') }, get key() { return t('3 keer rustig lopen', '3 easy runs') } },
  { until: 13, get title() { return t('Basis', 'Base') }, get text() { return t('Je leert een stevig tempo beheerst vol te houden.', 'You learn to hold a brisk pace under control.') }, get key() { return t('Tempo van 15 naar 24 minuten', 'Tempo from 15 to 24 minutes') } },
  { until: 19, get title() { return t('Halve marathon', 'Half marathon') }, get text() { return t('Dezelfde inspanning, in steeds langere blokken.', 'The same effort, in longer and longer blocks.') }, get key() { return t('Tempo naar 30 minuten', 'Tempo up to 30 minutes') } },
  { until: 21, get title() { return t('Herstel', 'Recovery') }, get text() { return t('Twee lichte weken, zodat je de winst vasthoudt.', 'Two light weeks, so you keep what you gained.') }, get key() { return t('Wandelen en rustig lopen', 'Walking and easy running') } },
  { until: 31, get title() { return t('Heuvels', 'Hills') }, get text() { return t('Sterke benen voor Polen, en voor de laatste 10 km in Eindhoven.', 'Strong legs for Poland, and for the last 10 km in Eindhoven.') }, get key() { return t('Heuvels van 6 naar 14 minuten omhoog', 'Hills from 6 to 14 minutes uphill') } },
  { until: 37, get title() { return t('Marathon', 'Marathon') }, get text() { return t('Lang lopen en je marathontempo leren kennen.', 'Running long and getting to know your marathon pace.') }, get key() { return t('Marathontempo van 30 minuten naar 16 km', 'Marathon pace from 30 minutes to 16 km') } },
  { until: 40, get title() { return t('Afbouwen', 'Tapering') }, get text() { return t('Minder km, zelfde tempo. Zo sta je uitgerust aan de start.', 'Fewer km, same pace. That way you start rested.') }, get key() { return t('Kort op marathontempo', 'Short at marathon pace') } },
  { until: 52, get title() { return t('Herstel en plezier', 'Recovery and fun') }, get text() { return t('Eerst wandelen en daarna rustig weer opbouwen.', 'Walking first, then building up gently again.') } },
]

/** Hoeveel van de weg naar je doeltijd je op deze momenten hebt afgelegd. */
export const MILESTONES: { week: number; share: number; race?: string }[] = [
  { week: 7, share: 0.2 }, { week: 14, share: 0.45 }, { week: 19, share: 0.6, race: 'bijlmer' }, { week: 33, share: 0.9 },
]

/** Na deze wedstrijd zijn beide trainingen in de week erna 30 minuten wandelen. */
export const FULL_RECOVERY_RACE = 'eindhoven'
export const RECOVERY_MINUTES = 30

/**
 * Keuzemomenten. Bij "nee" worden de genoemde lopen korter en bouwt het schema
 * vanaf `restartKm` geleidelijk op tot het weer op het gewone schema zit.
 */
export const DECISIONS: Decision[] = [
  { id: 'feb', date: '2027-02-28', get question() { return t('10 km zonder pijn?', '10 km without pain?') }, askKm: 10, get yes() { return t('10 km in maart en april', '10 km in March and April') }, get no() { return t('5 km in maart en april', '5 km in March and April') }, raceIds: ['amstelveen', 'amersfoort'], noKm: 5, restartKm: 5 },
  { id: 'apr', date: '2027-04-25', get question() { return t('16 km rustig?', '16 km at an easy pace?') }, askKm: 16, get yes() { return t('Halve in mei', 'Half marathon in May') }, get no() { return t('10 km in mei', '10 km in May') }, raceIds: ['bijlmer'], noKm: 10, restartKm: 8 },
  { id: 'aug', date: '2027-08-29', get question() { return t('25 km zonder klachten?', '25 km without complaints?') }, askKm: 25, get yes() { return t('Hele in Eindhoven', 'Full marathon in Eindhoven') }, get no() { return t('Halve in Eindhoven', 'Half marathon in Eindhoven') }, raceIds: ['eindhoven'], noKm: 21.1, restartKm: 14 },
]

/** Dagelijks stappendoel. */
export const STEP_DEFAULT = 7500

/** Water in ml: één tik, en andere hoeveelheden. */
export const GLASS_DEFAULT = 250
export const WATER_SIZES = [
  { get label() { return t('Kopje', 'Cup') }, ml: 150 },
  { get label() { return t('Glas', 'Glass') }, ml: 250 },
  { get label() { return t('Flesje', 'Small bottle') }, ml: 500 },
  { get label() { return t('Bidon', 'Sports bottle') }, ml: 750 },
]
export const WATER_DEFAULT = 2500

/** Kcal per dag: een richtlijn, geen score. */
export const KCAL_DEFAULT = 2000

/** Grenzen voor wat je bij Instellingen kunt invullen. */
export const LIMITS = {
  stepGoal: { min: 1000, max: 40_000 },
  waterGoal: { min: 500, max: 6000 },
  glass: { min: 50, max: 1000 },
  kcalGoal: { min: 1500, max: 6000 },
}
export const MAX_SUPPLEMENTS = 8
