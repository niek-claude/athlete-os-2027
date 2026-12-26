import { describe, expect, it } from 'vitest'
import { defaultSettings as s } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { weakest, weekScore } from '../src/lib/score'
import { openQuestions } from '../src/lib/vragen'

const now = '2027-03-03' // woensdag
const ask = (over: object) => openQuestions({ now, hour: 7, settings: s, trainingOpen: false, ...over })
const check = { date: now, sleep: 'goed' as const, legs: 'fris' as const, pain: 'nee' as const, sick: 'nee' as const }

describe('vragen op Vandaag', () => {
  it('begint de ochtend met de dagcheck en vraagt nog niet naar de avond', () => {
    expect(ask({})).toEqual(['slaap', 'benen', 'pijn', 'ziek', 'gewicht', 'supplementen'])
  })
  it('vraagt in de avond naar de rest van de dag', () => {
    expect(ask({ hour: 21, check, trainingOpen: true, day: { date: now, weight: 80, supplements: s.supplements.map((x) => x.id) } }))
      .toEqual(['fiets-heen', 'eiwit-ontbijt', 'eiwit-lunch', 'fiets-terug', 'training', 'eiwit-avondeten', 'stappen', 'snoep', 'dagboek'])
  })
  it('vraagt niets dubbel, niets wat uit staat en niets wat je oversloeg', () => {
    expect(ask({ check, day: { date: now, answered: ['gewicht', 'supplementen'] } })).toEqual([])
    expect(ask({ check, settings: { ...s, track: { ...s.track, weight: false, supplements: false } } })).toEqual([])
  })
  it('vraagt alleen naar gisteren als je toen iets invulde, en in het weekend niet naar de fiets', () => {
    expect(ask({ check, yesterday: { date: '2027-03-02', water: 500 } })).toEqual(expect.arrayContaining(['stappen-gisteren', 'snoep-gisteren']))
    expect(ask({ now: '2027-03-06', hour: 21 })).not.toContain('fiets-heen')
  })
})

describe('weekscore', () => {
  const days = [
    { date: '2027-03-01', water: 2500, steps: 8000, noSweets: true },
    { date: '2027-03-02', water: 1000, steps: 8000, noSweets: true },
  ]
  it('telt gehaalde van ingevulde doelen', () => {
    expect(weekScore(days, [], now, s)).toMatchObject({ score: 83, done: 5, counted: 6 })
    expect(weakest(weekScore(days, [], now, s))?.id).toBe('water')
  })
  it('rekent vandaag alleen wat lukte, en vorige week niet', () => {
    const more = [...days, { date: now, water: 500, steps: 9000 }, { date: addDays(now, -5), water: 0 }]
    expect(weekScore(more, [], now, s)).toMatchObject({ done: 6, counted: 7 })
  })
  it('geeft geen score bij weinig invoer en straft pijn of ziekte niet', () => {
    expect(weekScore([], [], now, s).score).toBeNull()
    const low = [{ date: '2027-03-01', steps: 2000 }]
    expect(weekScore(low, [], now, s).counted).toBe(1)
    expect(weekScore(low, [{ date: '2027-03-01', pain: 'ja' }], now, s).counted).toBe(0)
    expect(weekScore(low, [{ date: '2027-03-01', sick: 'ziek' }], now, s).counted).toBe(0)
  })
  it('laat kcal en gewicht buiten de score', () => {
    expect(weekScore([{ date: '2027-03-01', weight: 80, kcal: { lunch: 100 } }], [], now, s).counted).toBe(0)
  })
  it('telt niet gefietst alleen als je dat zelf antwoordde', () => {
    expect(weekScore([{ date: '2027-03-01', water: 2500 }], [], now, s).goals.map((g) => g.id)).toEqual(['water'])
    expect(weekScore([{ date: '2027-03-01', answered: ['fiets-heen'] }], [], now, s).goals).toMatchObject([{ id: 'bike', done: 0, counted: 1 }])
  })
})
