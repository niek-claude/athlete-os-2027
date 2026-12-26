import { GOAL } from '../data/schema'
import type { Feeling, Session, Sport, TrainingLog } from './types'

export const SPORTS: { id: Sport; label: string }[] = [
  { id: 'hardlopen', label: 'Hardlopen' },
  { id: 'trail', label: 'Trail' },
  { id: 'ruck', label: 'Ruck' },
  { id: 'krav-maga', label: 'Krav maga' },
  { id: 'wandelen', label: 'Stevig wandelen' },
  { id: 'fietsen', label: 'Fietsen' },
  { id: 'kracht', label: 'Kracht' },
]
export const FEELINGS: { id: Feeling; label: string }[] = [
  { id: 'goed', label: 'Goed' },
  { id: 'oke', label: 'Oké' },
  { id: 'zwaar', label: 'Zwaar' },
]
export const sportLabel = (s: Sport) => SPORTS.find((x) => x.id === s)!.label

export const countsForGoal = (l: TrainingLog, strengthCounts: boolean) =>
  (l.sport !== 'kracht' || strengthCounts) && l.minutes >= GOAL.minMinutes && l.date.startsWith(`${GOAL.year}-`)
export const isRun = (l: TrainingLog) => l.sport === 'hardlopen' || l.sport === 'trail'

/** De langste loop van elke week, voor de bergkam. */
export function longestPerWeek(logs: TrainingLog[], weekOf: (d: string) => number): (TrainingLog & { km: number })[] {
  const best = new Map<number, TrainingLog & { km: number }>()
  for (const l of logs) {
    if (!isRun(l) || !l.km) continue
    const week = weekOf(l.date)
    if (l.km > (best.get(week)?.km ?? 0)) best.set(week, { ...l, km: l.km })
  }
  return [...best.values()]
}

/** Nieuwste eerst. */
export const sortLogs = (logs: TrainingLog[]) => [...logs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))

export function sportFor(s: Session): Sport {
  if (s.kind === 'kracht') return 'kracht'
  if (s.kind === 'herstel') return 'wandelen'
  if (s.kind === 'rugzak') return 'ruck'
  return s.race?.kind === 'trail' ? 'trail' : 'hardlopen'
}

export const hasDistance = (s: Sport) => s !== 'kracht' && s !== 'krav-maga'

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
