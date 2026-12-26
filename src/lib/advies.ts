import { daysBetween } from './dates'
import type { DayCheck } from './types'

export type AdviceLevel = 'stop' | 'rust' | 'rustig' | 'gaan'

export interface Advice {
  level: AdviceLevel
  title: string
  text: string
  extra?: string
}

export const SAFETY = 'Pijn op de borst: stop en bel 112. Duizelig of koorts terug: stop en bel je huisarts.'
export const DISCLAIMER = 'Dit is een vuistregel, geen medisch oordeel.'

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
  const longPain = painDays(check, history) >= PAIN_DAYS ? 'Je hebt al een week pijn. Ga langs bij je fysio of huisarts.' : undefined

  if (check.sick === 'koorts') return { level: 'stop', title: 'Niet trainen', text: 'Je hebt koorts. Bel je huisarts en rust uit.', extra: longPain }
  if (check.sick === 'ziek') return { level: 'stop', title: 'Niet trainen', text: 'Je bent ziek. Rust tot je weer beter bent. Inhalen hoeft niet.', extra: longPain }
  if (check.pain === 'ja') return { level: 'stop', title: 'Niet lopen', text: hasStrength ? 'Geef de pijn rust. Overleg met Mario voordat je kracht doet.' : 'Geef de pijn rust. Inhalen hoeft niet.', extra: longPain }
  if (!check.sleep || !check.legs || !check.pain || !check.sick) return null

  const signals = [check.sleep === 'slecht', check.legs === 'zwaar'].filter(Boolean).length
  if (signals >= 2) return { level: 'rust', title: 'Rustdag', text: 'Neem rust of wandel 20 minuten.' }
  if (signals === 1) {
    return {
      level: 'rustig', title: 'Korter en rustig',
      text: hasTraining ? 'Maak je training vandaag korter en houd het rustig.' : 'Vandaag staat er niets gepland. Ga je toch, houd het dan kort en rustig.',
    }
  }
  return hasTraining
    ? { level: 'gaan', title: 'Klaar om te gaan', text: 'Doe je training zoals gepland, zonder haast.' }
    : { level: 'gaan', title: 'Alles goed', text: 'Vandaag staat er niets gepland. Geniet van je rustdag.' }
}
