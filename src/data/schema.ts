import type { Decision, Workout } from '../lib/types'
import { t } from '../lib/taal'

/** Maandag van week 1. */
export const PLAN_START = '2027-01-04'
/** Aanloop tot het schema: rustige korte loops op je loopdagen, te beginnen op deze dag. */
export const RUN_UP_START = '2026-12-27'
export const WEEKS = 52

/** Lange loop per week in km. In een wedstrijdweek is de wedstrijd de lange loop. */
export const LONG_KM: number[] = [
  6, 6, 7, 5, 7, 5, 7, 8, 9, 10, 10, 8, 10, // week 1-13
  12, 14, 16, 18, 10, 21.1, 8, 12, 14, 13, 16, 18, 12, // week 14-26
  17, 18, 20, 14, 20.7, 12, 22, 25, 16, 28, 16.1, 18, 12, // week 27-39
  42.2, 4, 5, 6, 8, 8, 10, 5, 12, 15, 8, 8, 8, // week 40-52
]

/** Duur van een rustige training: [t/m week, minuten]. */
export const EASY_MINUTES: [number, number][] = [
  [2, 25], [4, 30], [13, 35], [19, 40], [32, 45], [34, 50], [35, 40], [36, 50], [39, 35], [40, 20], [52, 30],
]

/** T/m deze week wissel je 4 minuten rennen af met 1 minuut wandelen. */
export const RUN_WALK_UNTIL = 2

/** Eerst zoveel weken alleen rustig lopen: je pezen wennen langzamer dan je conditie. */
export const EASY_ONLY_WEEKS = 6

/** De eerste training van de week met een doel. Weken zonder regel zijn rustig, een wedstrijd of heuvels. */
export const WORKOUTS: Record<number, Workout> = {
  7: { type: 'test', reps: 1, work: 30, rest: 0 },
  8: { type: 'versnellingen', reps: 6, work: 0, rest: 0 },
  9: { type: 'tempo', reps: 3, work: 5, rest: 2 },
  10: { type: 'interval', reps: 6, work: 1, rest: 2 },
  12: { type: 'test', reps: 1, work: 30, rest: 0 },
  14: { type: 'tempo', reps: 3, work: 6, rest: 2 },
  15: { type: 'interval', reps: 5, work: 2, rest: 2 },
  16: { type: 'test', reps: 1, work: 30, rest: 0 },
  17: { type: 'tempo', reps: 3, work: 8, rest: 2 },
  18: { type: 'interval', reps: 4, work: 2, rest: 2 },
  21: { type: 'versnellingen', reps: 6, work: 0, rest: 0 },
  33: { type: 'test', reps: 1, work: 30, rest: 0 },
  34: { type: 'marathon', reps: 2, work: 15, rest: 3 },
  35: { type: 'versnellingen', reps: 6, work: 0, rest: 0 },
  38: { type: 'versnellingen', reps: 6, work: 0, rest: 0 },
  39: { type: 'marathon', reps: 2, work: 8, rest: 2 },
}
export const WARM_UP = 10
export const COOL_DOWN = { normal: 10, test: 5 }

/** Lange lopen waarvan je de laatste km op marathontempo loopt: [week, km]. */
export const FAST_FINISH: Record<number, number> = { 35: 6, 38: 8 }

/** Waar je naartoe werkt: [t/m week, titel, uitleg]. */
export const PHASES: { until: number; title: string; text: string }[] = [
  { until: 0, get title() { return t('Aanloop', 'Run-up') }, get text() { return t('Korte, rustige loops om weer te wennen.', 'Short, easy runs to get used to it again.') } },
  { until: 6, get title() { return t('Weer wennen', 'Getting used to it') }, get text() { return t('Alleen rustig lopen. Je conditie komt snel terug, je pezen hebben langer nodig.', 'Easy running only. Your fitness comes back fast, your tendons need longer.') } },
  { until: 13, get title() { return t('Basis bouwen', 'Building a base') }, get text() { return t('Eén keer per week iets sneller. De rest blijft rustig.', 'A bit faster once a week. The rest stays easy.') } },
  { until: 19, get title() { return t('Naar de halve in mei', 'Towards the half in May') }, get text() { return t('Langere tempoblokken en een lange loop tot 18 km.', 'Longer tempo blocks and a long run up to 18 km.') } },
  { until: 21, get title() { return t('Herstellen', 'Recovering') }, get text() { return t('Even gas terug na de halve.', 'Easing off after the half.') } },
  { until: 31, get title() { return t('Kracht in je benen', 'Strength in your legs') }, get text() { return t('Heuvels en rugzak voor Polen. Dat maakt je ook sterker voor de marathon.', 'Hills and backpack for Poland. It also makes you stronger for the marathon.') } },
  { until: 37, get title() { return t('Marathonopbouw', 'Marathon build') }, get text() { return t('De langste lopen van het jaar en wennen aan je marathontempo.', 'The longest runs of the year and getting used to your marathon pace.') } },
  { until: 40, get title() { return t('Fris aan de start', 'Fresh at the start') }, get text() { return t('Minder km, zodat je uitgerust bent op 10 oktober.', 'Fewer km, so you are rested on 10 October.') } },
  { until: 52, get title() { return t('Herstel en plezier', 'Recovery and fun') }, get text() { return t('Eerst wandelen en daarna rustig weer opbouwen.', 'Walking first, then building up gently again.') } },
]

/** In deze weken is één van de twee trainingen heuvels, om de week een rugzakwandeling. */
export const HILLS = { from: 22, to: 30 }

/** Na deze wedstrijd zijn beide trainingen in de week erna 30 minuten wandelen. */
export const FULL_RECOVERY_RACE = 'eindhoven'
export const RECOVERY_MINUTES = 30

/**
 * Keuzemomenten. Bij "nee" worden de genoemde lopen korter en bouwt het schema
 * vanaf `restartKm` geleidelijk op tot het weer op het gewone schema zit.
 */
export const DECISIONS: Decision[] = [
  { id: 'feb', date: '2027-02-28', get question() { return t('8 km zonder pijn?', '8 km without pain?') }, askKm: 8, get yes() { return t('10 km in maart en april', '10 km in March and April') }, get no() { return t('5 km in maart en april', '5 km in March and April') }, raceIds: ['amstelveen', 'amersfoort'], noKm: 5, restartKm: 5 },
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
