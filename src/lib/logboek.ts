import type { Feeling, Session, Sport, TrainingLog } from './types'
import { t } from './taal'

export const SPORTS: { id: Sport; label: string }[] = [
  { id: 'hardlopen', get label() { return t('Hardlopen', 'Running') } },
  { id: 'trail', label: 'Trail' },
  { id: 'ruck', label: 'Ruck' },
  { id: 'krav-maga', label: 'Krav maga' },
  { id: 'wandelen', get label() { return t('Stevig wandelen', 'Brisk walking') } },
  { id: 'fietsen', get label() { return t('Fietsen', 'Cycling') } },
  { id: 'kracht', get label() { return t('Kracht', 'Strength') } },
]
export const FEELINGS: { id: Feeling; label: string }[] = [
  { id: 'makkelijk', get label() { return t('Makkelijk', 'Easy') } },
  { id: 'goed', get label() { return t('Goed', 'Good') } },
  { id: 'oke', get label() { return t('Oké', 'OK') } },
  { id: 'zwaar', get label() { return t('Zwaar', 'Hard') } },
]
export const sportLabel = (s: Sport) => SPORTS.find((x) => x.id === s)!.label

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
