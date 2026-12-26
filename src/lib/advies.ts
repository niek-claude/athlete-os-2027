import { daysBetween } from './dates'
import type { DayCheck } from './types'
import { t } from './taal'

export type AdviceLevel = 'stop' | 'rust' | 'rustig' | 'gaan'

export interface Advice {
  level: AdviceLevel
  title: string
  text: string
  extra?: string
}

export const safety = () => t('Duizelig of koorts terug: stop en bel je huisarts.', 'Dizzy or fever back: stop and call your doctor.')
export const disclaimer = () => t('Dit is een vuistregel, geen medisch oordeel.', 'This is a rule of thumb, not medical advice.')

const MAX_GAP = 3
const PAIN_DAYS = 7

/** Aantal dagen dat de pijn tot en met deze check aanhoudt. Eén check zonder pijn begint opnieuw. */
export function painDays(check: DayCheck, history: DayCheck[]): number {
  if (check.pain !== 'ja') return 0
  const earlier = history.filter((c) => c.date < check.date && c.pain).sort((a, b) => b.date.localeCompare(a.date))
  let first = check.date
  for (const c of earlier) {
    if (c.pain !== 'ja' || daysBetween(c.date, first) > MAX_GAP) break
    first = c.date
  }
  return daysBetween(first, check.date) + 1
}

/** Advies bij de dagcheck. Geeft null zolang er nog niet genoeg is ingevuld. */
export function advise(check: DayCheck | undefined, history: DayCheck[], hasTraining: boolean, hasStrength = false): Advice | null {
  if (!check) return null
  const longPain = painDays(check, history) >= PAIN_DAYS ? t('Je hebt al een week pijn. Ga langs bij je fysio of huisarts.', 'You have had pain for a week. See your physio or doctor.') : undefined

  if (check.sick === 'koorts') return { level: 'stop', title: t('Niet trainen', "Don't train"), text: t('Je hebt koorts. Bel je huisarts en rust uit.', 'You have a fever. Call your doctor and rest.'), extra: longPain }
  if (check.sick === 'ziek') return { level: 'stop', title: t('Niet trainen', "Don't train"), text: t('Je bent ziek. Rust tot je weer beter bent. Inhalen hoeft niet.', 'You are ill. Rest until you are better. No need to catch up.'), extra: longPain }
  if (check.pain === 'ja') return { level: 'stop', title: t('Niet lopen', "Don't run"), text: hasStrength ? t('Geef de pijn rust. Overleg met je trainer voordat je kracht doet.', 'Rest the sore spot. Check with your trainer before you do strength.') : t('Geef de pijn rust. Inhalen hoeft niet.', 'Rest the sore spot. No need to catch up.'), extra: longPain }
  if (!check.sleep || !check.legs || !check.pain || !check.sick) return null

  const signals = [check.sleep === 'slecht', check.legs === 'zwaar'].filter(Boolean).length
  if (signals >= 2) return { level: 'rust', title: t('Rustdag', 'Rest day'), text: t('Neem rust of wandel 20 minuten.', 'Rest or walk for 20 minutes.') }
  if (signals === 1) {
    return {
      level: 'rustig', title: t('Korter en rustig', 'Shorter and easy'),
      text: hasTraining ? t('Maak je training vandaag korter en houd het rustig.', 'Make your session shorter today and keep it easy.') : t('Vandaag staat er niets gepland. Ga je toch, houd het dan kort en rustig.', 'Nothing is planned today. If you go anyway, keep it short and easy.'),
    }
  }
  return hasTraining
    ? { level: 'gaan', title: t('Klaar om te gaan', 'Ready to go'), text: t('Doe je training zoals gepland, zonder haast.', 'Do your session as planned, no rush.') }
    : { level: 'gaan', title: t('Alles goed', 'All good'), text: t('Vandaag staat er niets gepland. Geniet van je rustdag.', 'Nothing is planned today. Enjoy your rest day.') }
}
