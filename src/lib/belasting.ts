import { isRun } from './logboek'
import type { BuildPace, TrainingLog } from './types'

/** Vuistregels waarmee het schema op jouw logs reageert. */
export const RULES = {
  /** Onder dit deel van de geplande lange loop loop je achter. */
  onTrack: 0.9,
  /** Zoveel verder dan gepland is te veel, met minimaal `overKm` extra. */
  overLong: 1.2,
  overKm: 2,
  /** Zoveel extra minuten naast de lange loop is te veel, met minimaal `overMinutes` extra. */
  overEasy: 1.5,
  overMinutes: 30,
  /** Zoveel zware lopen in één week is te veel. */
  heavyRuns: 2,
  /** Een lichtere week: deel van de lange loop en van de korte trainingen. */
  lighterLong: 0.8,
  lighterEasy: 0.75,
  /** Herstart na zoveel weken zonder loop: deel van je langste loop daarvoor. */
  restart: { 2: 0.75, 3: 0.6, 4: 0.5, 5: 0.4, 6: 0.3, 7: 0.2, 8: 0.1 } as Record<number, number>,
  minKm: 3,
  minMinutes: 20,
}

/** Zonder ingevulde km schatten we met je eigen tempo, of anders met 8 minuten per km. */
export function usualPace(logs: TrainingLog[]): number {
  const paces = logs.filter((l) => isRun(l) && l.km).map((l) => l.minutes / l.km!).sort((a, b) => a - b)
  return paces[Math.floor(paces.length / 2)] ?? 8
}

export interface WeekLoad {
  runs: number
  longKm: number
  /** Loop- en rugzakminuten naast de langste loop. */
  otherMinutes: number
  heavy: number
}

export function weekLoad(logs: TrainingLog[], pace: number, plannedKm: (sessionId: string) => number | undefined): WeekLoad {
  const runs = logs
    .filter(isRun)
    .map((l) => ({ ...l, km: l.km ?? (l.sessionId ? plannedKm(l.sessionId) : undefined) ?? l.minutes / pace }))
    .sort((a, b) => b.km - a.km)
  const other = [...runs.slice(1), ...logs.filter((l) => l.sport === 'ruck')]
  return {
    runs: runs.length,
    longKm: runs[0]?.km ?? 0,
    otherMinutes: other.reduce((sum, l) => sum + l.minutes, 0),
    heavy: runs.filter((l) => l.feeling === 'zwaar').length,
  }
}

/** Hoe snel je opbouwt als het schema zich aanpast, en wanneer iets te veel is. */
export const BUILD = {
  normaal: { step: 0.15, maxStep: 2, overLong: RULES.overLong, overKm: RULES.overKm },
  voorzichtig: { step: 0.1, maxStep: 1.5, overLong: 1.1, overKm: 1.5 },
}

export type Overload = 'afstand' | 'minuten' | 'zwaar' | 'zelf'

export function overload(load: WeekLoad, plannedLong: number, plannedMinutes: number, build: BuildPace = 'normaal'): Overload | null {
  if (load.longKm > plannedLong * BUILD[build].overLong && load.longKm - plannedLong >= BUILD[build].overKm) return 'afstand'
  if (load.otherMinutes > plannedMinutes * RULES.overEasy && load.otherMinutes - plannedMinutes >= RULES.overMinutes) return 'minuten'
  return load.heavy >= RULES.heavyRuns ? 'zwaar' : null
}
