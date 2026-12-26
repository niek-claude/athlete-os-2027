import type { Decision } from '../lib/types'
import { t } from '../lib/taal'

/** Maandag van week 1. */
export const PLAN_START = '2027-01-04'
/** Aanloop tot het schema: rustige korte loops op je loopdagen, te beginnen op deze dag. */
export const RUN_UP_START = '2026-12-27'
export const WEEKS = 52

/** Lange loop per week in km. In een wedstrijdweek is de wedstrijd de lange loop. */
export const LONG_KM: number[] = [
  3, 4, 5, 5, 6, 5, 7, 8, 9, 10, 10, 8, 10, // week 1-13
  12, 14, 16, 18, 10, 21.1, 8, 12, 14, 13, 16, 18, 12, // week 14-26
  17, 18, 20, 14, 20.7, 12, 22, 25, 16, 28, 16.1, 18, 12, // week 27-39
  42.2, 4, 5, 6, 8, 8, 10, 5, 12, 15, 8, 8, 8, // week 40-52
]

/** Duur van de twee rustige trainingen: [t/m week, minuten]. */
export const EASY_MINUTES: [number, number][] = [
  [2, 20], [4, 25], [13, 30], [19, 35], [32, 40], [34, 50], [35, 40], [36, 50], [39, 35], [40, 20], [52, 30],
]

/** T/m deze week wissel je 1 minuut rennen af met 1 minuut wandelen. */
export const RUN_WALK_UNTIL = 4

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
