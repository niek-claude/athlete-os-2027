import { describe, expect, it } from 'vitest'
import { defaultSettings as s, parseBackup } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { weakest, weekScore } from '../src/lib/score'
import { applyGood, goodOptions, openQuestions } from '../src/lib/vragen'

const now = '2027-03-03' // woensdag
const ask = (over: object) => openQuestions({ now, hour: 7, settings: s, trainingOpen: false, ...over })
const check = { date: now, sleep: 'goed' as const, legs: 'fris' as const, pain: 'nee' as const, sick: 'nee' as const }

describe('vragen op Vandaag', () => {
  it('begint de ochtend met de dagcheck en vraagt nog niet naar de avond', () => {
    expect(ask({})).toEqual(['slaap', 'benen', 'pijn', 'ziek', 'gewicht', 'supplementen'])
  })
  it('vraagt in de avond naar de rest van de dag', () => {
    expect(ask({ hour: 21, check, trainingOpen: true, day: { date: now, weight: 80, supplements: s.supplements.map((x) => x.id) } }))
      .toEqual(['fiets-heen', 'fiets-terug', 'training', 'stappen', 'voeding', 'snoep', 'dagboek'])
  })
  it('vraagt je kcal één keer, aan het eind van de dag, en anders de dag erna', () => {
    expect(ask({ hour: 19, check })).not.toContain('voeding')
    expect(ask({ hour: 20, check, day: { date: now, kcal: { totaal: 2100 } } })).not.toContain('voeding')
    expect(ask({ check, yesterday: { date: '2027-03-02', water: 500 } })).toContain('voeding-gisteren')
    expect(ask({ check, yesterday: { date: '2027-03-02', kcal: { lunch: 500 } } })).not.toContain('voeding-gisteren')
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

describe('alles ging goed', () => {
  it('biedt alleen vragen aan met een goed antwoord, geen metingen of dagboek', () => {
    expect(goodOptions(['slaap', 'gewicht', 'training', 'stappen', 'snoep', 'morgen', 'dagboek']).map((x) => x.id)).toEqual(['slaap', 'snoep'])
  })
  it('vult precies in wat aangevinkt is en houdt wat er al stond', () => {
    const r = applyGood(['slaap', 'supplementen', 'fiets-terug'], { date: now, supplements: ['eigen'] }, s.supplements)
    expect(r.check).toEqual({ sleep: 'goed' })
    expect(r.today).toEqual({ supplements: ['eigen', 'vitamine-d', 'creatine', 'omega'], bikeBack: true })
    expect(r.yesterday).toEqual({})
  })
})

describe('plan voor morgen', () => {
  it('vraagt alleen in de avond voor een training, en niet bij pijn of ziekte', () => {
    expect(ask({ hour: 18, check, trainingTomorrow: true })).toContain('morgen')
    expect(ask({ hour: 17, check, trainingTomorrow: true })).not.toContain('morgen')
    expect(ask({ hour: 20, check })).not.toContain('morgen')
    expect(ask({ hour: 20, check: { ...check, pain: 'ja' }, trainingTomorrow: true })).not.toContain('morgen')
    expect(ask({ hour: 20, check, trainingTomorrow: true, day: { date: now, tomorrow: { time: '07:30', backup: 'kort' } } })).not.toContain('morgen')
  })
  it('gaat mee in een back-up en weigert onzin', () => {
    const read = (tomorrow: unknown) => parseBackup(JSON.stringify({ app: 'athlete-os-2027', version: 1, data: { logs: [], checks: [], days: [{ date: now, tomorrow }], settings: {} } })).days[0]!.tomorrow
    expect(read({ time: '18:30', backup: 'wandelen' })).toEqual({ time: '18:30', backup: 'wandelen' })
    expect(read({ time: '25:00', backup: 'wandelen' })).toBeUndefined()
    expect(read({ time: '18:30', backup: 'x' })).toBeUndefined()
  })
})
