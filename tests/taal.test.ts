import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DECISIONS, PHASES, WATER_SIZES } from '../src/data/schema'
import { THEMES } from '../src/data/themas'
import { longRunTips } from '../src/data/langeloop'
import { foodTips } from '../src/data/voeding'
import { advise, disclaimer, safety } from '../src/lib/advies'
import { defaultSettings, parseBackup, readSettings } from '../src/lib/backup'
import { TRACKS } from '../src/lib/dagelijks'
import { addDays, formatDay, relativeDay } from '../src/lib/dates'
import { formatEuro, formatKm, formatWater, inputNumber, parseSteps } from '../src/lib/format'
import { FEELINGS, SPORTS } from '../src/lib/logboek'
import { allSessions, buildPlan } from '../src/lib/plan'
import { describe as describeRun } from '../src/lib/looptraining'
import { GOALS, pacesFrom } from '../src/lib/tempo'
import { setLang } from '../src/lib/taal'
import { BACKUPS } from '../src/lib/vragen'
import { FOCUS_IDS, focusLabel } from '../src/lib/terugblik'
import { buildReport, mentions } from '../src/lib/trends'

const DUTCH = /\b(de|het|een|je|jouw|van|en|niet|geen|voor|naar|met|dan|bij|aan|dag|dagen|vandaag|loop|loopt|rustig|zwaar|eten|eiwit|stappen|kracht|gisteren|ja|nee|januari|maart|mei|maandag|zondag)\b/i

/** Verzamelt alle zichtbare tekst uit een object, ook uit getters. */
const texts = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : v instanceof RegExp || !v || typeof v !== 'object' ? [] : Object.entries(v).flatMap(([k, x]) => (['id', 'kind', 'reason', 'status', 'answer', 'level', 'raceIds', 'shortenedBy'].includes(k) ? [] : texts(x)))

beforeEach(() => setLang('en'))
afterEach(() => setLang('nl'))

describe('Engels', () => {
  it('laat nergens Nederlands staan in schema, tips en lijsten', () => {
    const now = '2027-03-10'
    const logs = [0, 2, 5].map((i) => ({ id: `${i}`, date: addDays('2027-03-01', i), sport: 'hardlopen' as const, minutes: 90, km: 14, feeling: 'zwaar' as const }))
    const plans = [buildPlan(defaultSettings), buildPlan(defaultSettings, logs, now), buildPlan({ ...defaultSettings, lighterWeeks: [10] }, [], now), buildPlan(defaultSettings, [], '2027-06-01')]
    const advice = [{ sick: 'koorts' }, { sick: 'ziek' }, { pain: 'ja' }, { sleep: 'slecht', legs: 'zwaar', pain: 'nee', sick: 'nee' }, { sleep: 'goed', legs: 'zwaar', pain: 'nee', sick: 'nee' }, { sleep: 'goed', legs: 'fris', pain: 'nee', sick: 'nee' }]
      .flatMap((c) => [true, false].map((x) => advise({ date: now, ...c } as never, [], x, x)))
    const all = plans[0]!.weeks.flatMap(allSessions)
    const food = [[], ...all.map((s) => [s])].flatMap((s) => [foodTips(s, []), foodTips([], s)])
    const paces = pacesFrom([{ id: 'a', date: now, km: 5, seconds: 1800, hr: 150 }], 0)
    const found = texts([plans, advice, food, DECISIONS, WATER_SIZES, THEMES, TRACKS, FOCUS_IDS.map(focusLabel), SPORTS, FEELINGS, safety(), disclaimer(), longRunTips('Mario'), BACKUPS, plans[0]!.weeks.flatMap((w) => w.sessions).map((s) => describeRun(s, paces)), PHASES, GOALS, buildReport({ days: [{ date: now, water: 500, noSweets: false, steps: 100 }], logs, checks: [{ date: now, sick: 'ziek', pain: 'ja' }] }, plans[1]!, now)])
    expect(found.length).toBeGreaterThan(500)
    expect([...new Set(found.filter((x) => DUTCH.test(x)))]).toEqual([])
  })
  it('schrijft datums en getallen op zijn Engels', () => {
    expect(formatDay('2026-12-26')).toBe('Saturday 26 December')
    expect(relativeDay('2027-01-04', '2026-12-26')).toBe('in 9 days')
    expect([formatKm(21.1), formatWater(2500), formatEuro(27.5), inputNumber(80.4)]).toEqual(['21.1', '2.5 l', '€27.50', '80.4'])
    expect([parseSteps('8,213'), parseSteps('8213 steps')]).toEqual([8213, 8213])
  })
  it('meldt een verkeerd back-upbestand in het Engels', () => {
    const app = 'athlete-os-2027'
    const message = (text: string) => {
      try {
        parseBackup(text)
      } catch (e) {
        return (e as Error).message
      }
      return 'geen fout'
    }
    const found = ['hoi', '{}', JSON.stringify({ app, version: 9, data: {} }), JSON.stringify({ app, version: 1, data: {} })].map(message)
    expect(found.map((x) => x.replace('This file is not right: ', '').replace('. Nothing was changed.', ''))).toEqual([
      'it is not JSON', 'it does not come from this app', 'it comes from a different version of the app', 'data is missing',
    ])
  })
})

it('begint in het Nederlands en onthoudt je keuze', () => {
  expect(readSettings({}).lang).toBe('nl')
  expect(readSettings({ lang: 'en' }).lang).toBe('en')
  expect(readSettings({ lang: 'fr' }).lang).toBe('nl')
  setLang('nl')
  expect([formatDay('2026-12-26'), formatKm(21.1), inputNumber(80.4)]).toEqual(['zaterdag 26 december', '21,1', '80,4'])
})

it('herkent dagboektekst in beide talen, wat je ook kiest', () => {
  const hit = (id: string, text: string) => mentions(text, THEMES.find((x) => x.id === id)!)
  expect([hit('pezen', 'My calf is tight'), hit('slaap', 'Slept badly'), hit('alcohol', 'Twee biertjes op'), hit('alcohol', 'Bit hungover')]).toEqual([true, true, true, true])
  expect([hit('pezen', 'No calf issues'), hit('pijn', 'not painful'), hit('alcohol', 'geen alcohol'), hit('pezen', 'fine, but my calf hurts')]).toEqual([false, false, false, true])
})
