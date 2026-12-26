import { PROTEIN_MEALS } from './dagelijks'
import { formatWater } from './format'
import type { DayCheck, DayLog, Settings } from './types'

const nl = (n: number) => n.toLocaleString('nl-NL')
/** Rustig doorwandelen is ongeveer 100 stappen per minuut. */
const STEPS_PER_MINUTE = 100

/** Eén tip die past bij dit moment van de dag, of niets. */
export function tipForNow(day: DayLog | undefined, check: DayCheck | undefined, hour: number, settings: Pick<Settings, 'waterGoal' | 'glass' | 'stepGoal' | 'track'>, sweetTrend: boolean): string | null {
  const unwell = check?.pain === 'ja' || (check?.sick !== undefined && check.sick !== 'nee')
  const water = day?.water ?? 0
  // Verspreid over 8.00 tot 22.00 uur; pas bij twee glazen achterstand een tip.
  const expected = settings.waterGoal * Math.min(1, Math.max(0, (hour - 8) / 14))
  const { track } = settings
  if (track.water && hour >= 11 && hour < 21 && expected - water >= settings.glass * 2) return `Je zit op ${formatWater(water)} water. Neem nu een groot glas, dan hoef je vanavond niet in te halen.`
  if (track.sweets && sweetTrend && hour >= 14 && hour < 17 && day?.noSweets === undefined) return 'Dit is vaak het snoepmoment. Eet nu iets dat vult, zoals fruit met noten of een bak kwark.'
  const left = settings.stepGoal - (day?.steps ?? 0)
  if (track.steps && !unwell && hour >= 15 && hour < 22 && day?.steps !== undefined && left > 0) return `Nog ${nl(left)} stappen. Dat is ongeveer ${Math.ceil(left / STEPS_PER_MINUTE / 5) * 5} minuten wandelen.`
  const protein = PROTEIN_MEALS.filter((m) => m.id !== 'avondeten' && day?.protein?.includes(m.id)).length
  if (track.protein && hour >= 16 && hour < 20 && protein === 0 && !day?.protein?.includes('avondeten')) return 'Kies vanavond iets met eiwit, zoals kip, vis, eieren, bonen of tofu.'
  if (track.steps && hour >= 20 && day?.steps === undefined) return 'Vul je stappen van vandaag nog even in.'
  return null
}
