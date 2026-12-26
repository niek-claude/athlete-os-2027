import { PROTEIN_MEALS } from './dagelijks'
import { weekday } from './dates'
import type { DayCheck, DayLog, ISODate, Settings } from './types'

/** Vragen op Vandaag, met het uur vanaf wanneer ze zin hebben. */
export type QuestionId =
  | 'slaap' | 'benen' | 'pijn' | 'ziek' | 'gewicht' | 'supplementen'
  | 'stappen-gisteren' | 'snoep-gisteren'
  | 'eiwit-ontbijt' | 'eiwit-lunch' | 'eiwit-avondeten'
  | 'fiets-heen' | 'fiets-terug' | 'training' | 'stappen' | 'snoep' | 'dagboek'

interface Input {
  now: ISODate
  hour: number
  day?: DayLog
  yesterday?: DayLog
  check?: DayCheck
  settings: Pick<Settings, 'track' | 'bikeDays' | 'supplements'>
  /** Staat er vandaag nog een training open? */
  trainingOpen: boolean
}

/** Alles wat nu nog openstaat, belangrijkste eerst. Overgeslagen vragen komen die dag niet terug. */
export function openQuestions({ now, hour, day, yesterday, check, settings, trainingOpen }: Input): QuestionId[] {
  const { track, bikeDays, supplements } = settings
  const bikeDay = track.bike && bikeDays.includes(weekday(now))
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
    ['dagboek', hour >= 19 && !day?.note],
  ]
  return list.flatMap(([id, open]) => (open && !day?.answered?.includes(id) ? [id] : []))
}
