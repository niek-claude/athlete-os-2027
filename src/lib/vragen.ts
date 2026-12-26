import { PROTEIN_MEALS } from './dagelijks'
import { t } from './taal'
import { weekday } from './dates'
import type { DayCheck, DayLog, ISODate, MealId, Settings } from './types'

/** Vragen op Vandaag, met het uur vanaf wanneer ze zin hebben. */
export type QuestionId =
  | 'slaap' | 'benen' | 'pijn' | 'ziek' | 'gewicht' | 'supplementen'
  | 'stappen-gisteren' | 'snoep-gisteren'
  | 'eiwit-ontbijt' | 'eiwit-lunch' | 'eiwit-avondeten'
  | 'fiets-heen' | 'fiets-terug' | 'training' | 'stappen' | 'snoep' | 'morgen' | 'dagboek'

interface Input {
  now: ISODate
  hour: number
  day?: DayLog
  yesterday?: DayLog
  check?: DayCheck
  settings: Pick<Settings, 'track' | 'bikeDays' | 'supplements'>
  /** Staat er vandaag nog een training open? */
  trainingOpen: boolean
  /** Staat er morgen een training? */
  trainingTomorrow?: boolean
}

/** Alles wat nu nog openstaat, belangrijkste eerst. Overgeslagen vragen komen die dag niet terug. */
export function openQuestions({ now, hour, day, yesterday, check, settings, trainingOpen, trainingTomorrow }: Input): QuestionId[] {
  const { track, bikeDays, supplements } = settings
  const bikeDay = track.bike && bikeDays.includes(weekday(now))
  const unwell = check?.pain === 'ja' || check?.sick === 'ziek' || check?.sick === 'koorts'
  const protein = (meal: (typeof PROTEIN_MEALS)[number]['id'], from: number) => track.protein && hour >= from && !day?.protein?.includes(meal)
  const list: [QuestionId, boolean | undefined][] = [
    ['slaap', !check?.sleep],
    ['benen', !check?.legs],
    ['pijn', !check?.pain],
    ['ziek', !check?.sick],
    // Naar gisteren vraag ik alleen als je toen iets invulde.
    ['stappen-gisteren', track.steps && yesterday && yesterday.steps === undefined],
    ['snoep-gisteren', track.sweets && yesterday && yesterday.noSweets === undefined],
    ['gewicht', track.weight && day?.weight === undefined],
    ['supplementen', track.supplements && supplements.length > 0 && !supplements.every((x) => day?.supplements?.includes(x.id))],
    ['fiets-heen', bikeDay && hour >= 8 && !day?.bikeTo],
    ['eiwit-ontbijt', protein('ontbijt', 9)],
    ['eiwit-lunch', protein('lunch', 13)],
    ['fiets-terug', bikeDay && hour >= 17 && !day?.bikeBack],
    ['training', trainingOpen && hour >= 17],
    ['eiwit-avondeten', protein('avondeten', 19)],
    ['stappen', track.steps && hour >= 20 && day?.steps === undefined],
    ['snoep', track.sweets && hour >= 20 && day?.noSweets === undefined],
    ['morgen', trainingTomorrow && !unwell && hour >= 18 && !day?.tomorrow],
    ['dagboek', hour >= 19 && !day?.note],
  ]
  return list.flatMap(([id, open]) => (open && !day?.answered?.includes(id) ? [id] : []))
}

export const BACKUPS = [
  { id: 'wandelen' as const, get label() { return t('20 minuten wandelen', 'Walk for 20 minutes') } },
  { id: 'kort' as const, get label() { return t('Een korte versie van 15 minuten', 'A short 15-minute version') } },
  { id: 'rust' as const, get label() { return t('Overslaan en rusten', 'Skip it and rest') } },
]

/** Vragen die je met "Alles ging goed" in één keer beantwoordt. De rest vraagt een echt antwoord van jou. */
const GOOD: Partial<Record<QuestionId, () => string>> = {
  slaap: () => t('Goed geslapen', 'Slept well'),
  benen: () => t('Frisse benen', 'Fresh legs'),
  pijn: () => t('Geen pijn', 'No pain'),
  ziek: () => t('Niet ziek', 'Not ill'),
  'snoep-gisteren': () => t('Gisteren niet gesnoept', 'No sweets yesterday'),
  supplementen: () => t('Alle supplementen', 'All supplements'),
  'fiets-heen': () => t('Heen gefietst', 'Cycled to work'),
  'eiwit-ontbijt': () => t('Eiwit bij ontbijt', 'Protein at breakfast'),
  'eiwit-lunch': () => t('Eiwit bij lunch', 'Protein at lunch'),
  'fiets-terug': () => t('Terug gefietst', 'Cycled back'),
  'eiwit-avondeten': () => t('Eiwit bij avondeten', 'Protein at dinner'),
  snoep: () => t('Niet gesnoept', 'No sweets'),
}
export const goodOptions = (questions: QuestionId[]) => questions.flatMap((id) => (GOOD[id] ? [{ id, label: GOOD[id]() }] : []))

/** Zet alleen de aangevinkte vragen op goed. Wat je uitvinkt, blijft gewoon openstaan. */
export function applyGood(ids: QuestionId[], day: DayLog | undefined, supplements: Settings['supplements']) {
  const has = (id: QuestionId) => ids.includes(id)
  const check: Partial<DayCheck> = {
    ...(has('slaap') && { sleep: 'goed' as const }), ...(has('benen') && { legs: 'fris' as const }),
    ...(has('pijn') && { pain: 'nee' as const }), ...(has('ziek') && { sick: 'nee' as const }),
  }
  const meals = ids.filter((id) => id.startsWith('eiwit-')).map((id) => id.slice(6) as MealId)
  const today: Partial<DayLog> = {
    ...(has('supplementen') && { supplements: [...new Set([...(day?.supplements ?? []), ...supplements.map((x) => x.id)])] }),
    ...(has('fiets-heen') && { bikeTo: true }), ...(has('fiets-terug') && { bikeBack: true }), ...(has('snoep') && { noSweets: true }),
    ...(meals.length > 0 && { protein: [...(day?.protein ?? []), ...meals] }),
  }
  const yesterday: Partial<DayLog> = has('snoep-gisteren') ? { noSweets: true } : {}
  return { check, today, yesterday }
}
