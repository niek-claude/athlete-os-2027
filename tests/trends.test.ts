import { describe, expect, it } from 'vitest'
import { THEMES } from '../src/data/themas'
import { defaultSettings, readSettings } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { buildPlan } from '../src/lib/plan'
import { tipForNow } from '../src/lib/tipvannu'
import { buildReport, findTrends, mentions } from '../src/lib/trends'

const theme = (id: string) => THEMES.find((t) => t.id === id)!
const now = '2027-03-03' // woensdag in week 9
const note = (ago: number, text: string) => ({ date: addDays(now, -ago), note: text })
const none = { days: [], logs: [], checks: [] }

describe('trends uit je dagboek', () => {
  it('herkent klachten, maar niet als je schrijft dat ze er niet zijn', () => {
    for (const t of ['Kuit wat stijf', 'mijn kuiten trekken', 'Achillespees gevoelig', 'Ging prima, maar kuit zeurt']) expect(mentions(t, theme('pezen')), t).toBe(true)
    for (const t of ['Geen last van mijn kuit', 'zonder zere kuiten', 'kuit is weg', 'Lekker gelopen', 'circuit gedaan']) expect(mentions(t, theme('pezen')), t).toBe(false)
    expect(mentions('Had geen zin', theme('zin'))).toBe(true)
    expect(mentions('niet moe', theme('moe'))).toBe(false)
    expect(mentions('buikpijn na de lunch', theme('buik'))).toBe(true)
  })
  it('ziet pas een trend bij drie verschillende dagen in twee weken', () => {
    expect(findTrends({ ...none, days: [note(0, 'kuit'), note(2, 'kuit')] }, now)).toEqual([])
    expect(findTrends({ ...none, days: [note(0, 'kuit'), note(2, 'kuit'), note(14, 'kuit')] }, now)).toEqual([])
    expect(findTrends({ ...none, days: [note(0, 'kuit'), note(2, 'kuit'), note(13, 'kuit')] }, now)[0]!.theme.id).toBe('pezen')
  })
  it('telt notities bij trainingen en de dagcheck mee, maar een dag maar één keer', () => {
    const logs = [{ id: 'a', date: now, sport: 'hardlopen' as const, minutes: 30, feeling: 'oke' as const, note: 'erg moe' }]
    const checks = [{ date: now, legs: 'zwaar' as const }, { date: addDays(now, -1), legs: 'zwaar' as const }]
    expect(findTrends({ days: [], logs, checks }, now)).toEqual([])
    expect(findTrends({ days: [note(3, 'uitgeput')], logs, checks }, now)[0]!.dates).toHaveLength(3)
  })
})

describe('trends uit je cijfers en meldingen', () => {
  const days = (over: object, from = 1) => [0, 1, 2].map((i) => ({ date: addDays(now, -from - i), ...over }))
  const ids = (d: object[]) => findTrends({ ...none, days: d as never }, now).map((t) => t.theme.id)
  it('ziet gemiste stappen, snoepen, weinig water en matig eten', () => {
    expect(ids(days({ steps: 5000 }))).toEqual(['stappen'])
    expect(ids(days({ noSweets: false }))).toEqual(['snoep'])
    expect(ids(days({ water: 1000 }))).toEqual(['water'])
    expect(ids(days({ protein: ['lunch'] }))).toEqual(['voeding'])
    expect(ids(days({ kcal: { ontbijt: 300, lunch: 400, avondeten: 500 } }))).toEqual(['voeding'])
  })
  it('telt leeg, gehaald, half ingevuld en vandaag niet als klacht', () => {
    expect(ids(days({}))).toEqual([])
    expect(ids(days({ steps: 7500, noSweets: true, water: 2500, protein: ['ontbijt', 'lunch', 'avondeten'], kcal: { ontbijt: 400 } }))).toEqual([])
    expect(ids(days({ steps: 5000 }, 0))).toEqual([])
  })
  it('zet klachten aan je lijf vóór gewoontes', () => {
    const more = [...days({ steps: 5000, note: 'kuit' }), { date: addDays(now, -5), steps: 5000 }]
    expect(ids(more)).toEqual(['pezen', 'stappen'])
  })
  it('telt je eigen meldingen, ook die van vandaag', () => expect(ids(days({ complaints: ['voeding'] }, 0))).toEqual(['voeding']))
  it('raadt nergens gluten aan', () => {
    for (const t of THEMES) expect([t.advice, ...(t.tips ?? [])].join(' ')).not.toMatch(/brood|pasta|haver|volkoren|tarwe|cracker|muesli|ontbijtkoek/i)
  })
})

describe('tip voor nu', () => {
  const s = { waterGoal: 2500 }
  const ok = { date: now, water: 2500, protein: ['lunch' as const] }
  it('past bij het moment van de dag', () => {
    expect(tipForNow(undefined, undefined, 8, s, false)).toBeNull()
    expect(tipForNow({ date: now, water: 250 }, undefined, 14, s, false)).toMatch(/250 ml water/)
    expect(tipForNow({ ...ok, steps: 5000 }, undefined, 16, s, false)).toBe('Nog 2.500 stappen. Dat is ongeveer 25 minuten wandelen.')
    expect(tipForNow(ok, undefined, 15, s, true)).toMatch(/snoepmoment/)
    expect(tipForNow({ ...ok, protein: [] }, undefined, 17, s, false)).toMatch(/eiwit/)
    expect(tipForNow({ ...ok, steps: 8000 }, undefined, 16, s, false)).toBeNull()
  })
  it('stuurt je niet wandelen met pijn of als je ziek bent', () => {
    expect(tipForNow({ ...ok, steps: 5000 }, { date: now, pain: 'ja' }, 16, s, false)).toBeNull()
    expect(tipForNow({ ...ok, steps: 5000 }, { date: now, sick: 'ziek' }, 16, s, false)).toBeNull()
  })
})

describe('zelf een week lichter maken', () => {
  const plan = buildPlan({ ...defaultSettings, lighterWeeks: [9] }, [], '2027-01-04')
  it('verlaagt alleen die week en maakt daarna geen sprong', () => {
    expect(plan.weeks[8]).toMatchObject({ longKm: 7, originalKm: 9, adjustment: { reason: 'te-veel' } })
    expect(plan.weeks[7]!.longKm).toBe(8)
    expect(plan.weeks[9]!.longKm).toBeLessThanOrEqual(10)
  })
  it('laat een wedstrijd staan en negeert onzin', () => {
    expect(buildPlan({ ...defaultSettings, lighterWeeks: [19] }, [], '2027-01-04').weeks[18]!.longKm).toBe(21.1)
    expect(readSettings({ lighterWeeks: [9, 99, 'x', 9] }).lighterWeeks).toEqual([9])
  })
})

it('maakt een overzicht met dagboek, trends en schema, zonder oude dagen', () => {
  const days = [note(0, 'kuit stijf'), note(1, 'kuit stijf'), note(2, 'kuit stijf'), note(40, 'lang geleden')]
  const text = buildReport({ ...none, days }, buildPlan(defaultSettings), now)
  expect(text).toMatch(/dagboek: kuit stijf/)
  expect(text).toMatch(/Kuiten en pezen: 1 mrt, 2 mrt, 3 mrt/)
  expect(text).toMatch(/Week 9: 9 km/)
  expect(text).not.toMatch(/lang geleden/)
})
