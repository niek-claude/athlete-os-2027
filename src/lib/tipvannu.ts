import { num, t } from './taal'
import { PROTEIN_MEALS } from './dagelijks'
import { formatWater } from './format'
import type { DayCheck, DayLog, Settings } from './types'

/** Rustig doorwandelen is ongeveer 100 stappen per minuut. */
const STEPS_PER_MINUTE = 100

/** Eén tip die past bij dit moment van de dag, of niets. */
export function tipForNow(day: DayLog | undefined, check: DayCheck | undefined, hour: number, settings: Pick<Settings, 'waterGoal' | 'glass' | 'stepGoal' | 'track'>, sweetTrend: boolean): string | null {
  const unwell = check?.pain === 'ja' || (check?.sick !== undefined && check.sick !== 'nee')
  const water = day?.water ?? 0
  // Verspreid over 8.00 tot 22.00 uur; pas bij twee glazen achterstand een tip.
  const expected = settings.waterGoal * Math.min(1, Math.max(0, (hour - 8) / 14))
  const { track } = settings
  if (track.water && hour >= 11 && hour < 21 && expected - water >= settings.glass * 2) return t(`Je zit op ${formatWater(water)} water. Neem nu een groot glas, dan hoef je vanavond niet in te halen.`, `You are at ${formatWater(water)} of water. Have a big glass now, so you have nothing to catch up on tonight.`)
  if (track.sweets && sweetTrend && hour >= 14 && hour < 17 && day?.noSweets === undefined) return t('Dit is vaak het snoepmoment. Eet nu iets dat vult, zoals fruit met noten of een bak kwark.', 'This is often when cravings hit. Eat something filling now, such as fruit with nuts or a bowl of quark.')
  const left = settings.stepGoal - (day?.steps ?? 0)
  if (track.steps && !unwell && hour >= 15 && hour < 22 && day?.steps !== undefined && left > 0) return t(`Nog ${num(left)} stappen. Dat is ongeveer ${Math.ceil(left / STEPS_PER_MINUTE / 5) * 5} minuten wandelen.`, `${num(left)} steps to go. That is about ${Math.ceil(left / STEPS_PER_MINUTE / 5) * 5} minutes of walking.`)
  const protein = PROTEIN_MEALS.filter((m) => m.id !== 'avondeten' && day?.protein?.includes(m.id)).length
  if (track.protein && hour >= 16 && hour < 20 && protein === 0 && !day?.protein?.includes('avondeten')) return t('Kies vanavond iets met eiwit, zoals kip, vis, eieren, bonen of tofu.', 'Pick something with protein tonight, such as chicken, fish, eggs, beans or tofu.')
  if (track.steps && hour >= 20 && day?.steps === undefined) return t('Vul je stappen van vandaag nog even in.', "Don't forget to fill in today's steps.")
  return null
}
