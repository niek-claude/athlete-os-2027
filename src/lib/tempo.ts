import type { RunTest } from './types'
import { t } from './taal'

/** Rekenregels van meting naar trainingstempo. Vuistregels, geen medisch oordeel. */
export const TEST_LIMITS = { km: [2, 42.2], seconds: [480, 21_600], hr: [80, 220], perKm: [150, 900] } as const
export const MARATHON_KM = 42.195

export const GOALS: { id: number; label: string }[] = [
  { id: 0, get label() { return t('Uitlopen', 'Finish') } },
  { id: 255, get label() { return t('Rond 4:15', 'Around 4:15') } },
  { id: 240, get label() { return t('Onder 4 uur', 'Under 4 hours') } },
]

export const sortTests = (tests: RunTest[]) => [...tests].sort((a, b) => a.date.localeCompare(b.date))
export const paceOf = (x: Pick<RunTest, 'km' | 'seconds'>) => x.seconds / x.km

/** Riegel: hoe lang je over een andere afstand doet. */
const EXPONENT = 1.06
export const predict = (test: Pick<RunTest, 'km' | 'seconds'>, km: number) => test.seconds * (km / test.km) ** EXPONENT

export type Range = [from: number, to: number]
export interface Paces {
  /** Seconden per km, op 5 seconden afgerond. */
  easy: Range
  tempo: Range
  marathon: Range
  /** Hartslag: bovengrens voor rustig, en het gebied voor tempoblokken. */
  easyHr?: number
  tempoHr?: Range
  /** Schatting van je marathontijd nu, in seconden. */
  estimate: number
  /** Je doeltijd is nog te snel om op te trainen. */
  goalFar: boolean
}

const round = (n: number) => Math.round(n / 5) * 5
/** Je doeltempo mag hoogstens 3% sneller zijn dan je schatting. */
const REACH = 0.97

export function pacesFrom(tests: RunTest[], goalMinutes: number): Paces | null {
  const test = sortTests(tests).at(-1)
  if (!test) return null
  // Tempo dat je ongeveer een uur volhoudt.
  const hour = paceOf(test) * (3600 / test.seconds) ** ((EXPONENT - 1) / EXPONENT)
  const estimate = predict(test, MARATHON_KM)
  const goal = goalMinutes * 60
  const goalFar = goal > 0 && goal < estimate * REACH
  const marathon = (goal && !goalFar ? goal : estimate) / MARATHON_KM
  // Alleen een stevige meting zegt iets over je tempohartslag.
  const hr = test.hr && (test.effort ?? 7) >= 6 ? test.hr : undefined
  return {
    easy: [round(hour * 1.18), round(hour * 1.32)],
    tempo: [round(hour * 0.98), round(hour * 1.02)],
    marathon: [round(marathon) - 5, round(marathon) + 5],
    ...(hr && { easyHr: Math.round(hr * 0.89), tempoHr: [hr - 4, hr + 3] as Range }),
    estimate, goalFar,
  }
}

/** Tempo van een meting, een stuk op weg naar je doeltijd. Zonder doeltijd, of als je er al bent: null. */
export function milestoneFactor(first: RunTest, goalMinutes: number, share: number): number | null {
  const ratio = (goalMinutes * 60) / predict(first, MARATHON_KM)
  return goalMinutes && ratio < 1 ? 1 - share * (1 - ratio) : null
}

const pad = (n: number) => String(n).padStart(2, '0')
/** 325 wordt 5:25. */
export const formatPace = (s: number) => `${Math.floor(Math.round(s) / 60)}:${pad(Math.round(s) % 60)}`
export const formatRange = ([a, b]: Range) => `${formatPace(a)}–${formatPace(b)}`
/** 14.976 seconden wordt 4:10 (uren en minuten). */
export const formatHours = (s: number) => {
  const min = Math.round(s / 60)
  return `${Math.floor(min / 60)}:${pad(min % 60)}`
}

/** Hoeveel seconden per km sneller dan de eerste meting, omgerekend naar dezelfde hartslag. */
export function progress(test: RunTest, first: RunTest): number | null {
  if (test.id === first.id || !test.hr || !first.hr) return null
  return Math.round(paceOf(first) - paceOf(test) * (test.hr / first.hr))
}
