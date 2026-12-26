import { describe, expect, it } from 'vitest'
import { foodTips } from '../src/data/voeding'
import { defaultSettings } from '../src/lib/backup'
import { averageWeight, lastKcal, losesFast, normalizeDay, totalKcal, weekStatus, weekSummary } from '../src/lib/dagelijks'
import { addDays } from '../src/lib/dates'
import { PLAN_START } from '../src/data/schema'
import { buildPlan, sessionsOn } from '../src/lib/plan'

describe('dagelijks', () => {
  it('telt alleen deze week en ziet een lege dag niet als nul', () => {
    const days = [
      { date: '2027-01-10', steps: 100, bikeTo: true, bikeBack: true }, // zondag ervoor
      { date: '2027-01-11', steps: 8000, bikeTo: true, bikeBack: true, water: 1500 },
      { date: '2027-01-12', bikeTo: true, bikeBack: true, water: 2000 },
      { date: '2027-01-13', steps: 7000 },
    ]
    expect(weekSummary(days, '2027-01-13')).toEqual({ averageSteps: 7500, averageWater: 1750, rides: 4 })
    expect(weekSummary([], '2027-01-13')).toEqual({ averageSteps: null, averageWater: null, rides: 0 })
  })
})

describe('eten en gewoontes', () => {
  const day = { date: '2027-01-11', kcal: { ontbijt: 450, lunch: 600 }, protein: ['ontbijt', 'lunch', 'avondeten'] as const, bikeTo: true, water: 2500, steps: 7500, noSweets: true }
  const days = [{ ...day, protein: [...day.protein] }]
  it('telt maaltijden op en onderscheidt niets van nul', () => {
    expect(totalKcal(days[0])).toBe(1050)
    expect(totalKcal({ date: '2027-01-11' })).toBeNull()
  })
  it('onthoudt je vorige maaltijd', () => {
    expect(lastKcal(days, 'ontbijt', '2027-01-12')).toBe(450)
    expect(lastKcal(days, 'ontbijt', '2027-01-11')).toBeUndefined()
  })
  it('toont per dag wat gelukt is; fietsen telt heen en terug', () => {
    const week = weekStatus(days, '2027-01-13', defaultSettings)
    expect(week).toHaveLength(7)
    expect(week[0]).toEqual({ date: '2027-01-11', kcal: 1050, protein: true, steps: true, bike: false, water: true, noSweets: true, supplements: false })
    expect(week[5]!.bike).toBeNull()
    expect(week[1]).toMatchObject({ kcal: null, bike: false, protein: false, water: false })
  })
  it('middelt gewicht over 7 dagen en meldt alleen een snelle daling', () => {
    const series = (step: number) => Array.from({ length: 14 }, (_, i) => ({ date: addDays('2027-01-04', i), weight: 80 + i * step }))
    expect(averageWeight(series(0), '2027-01-17')).toBe(80)
    expect(averageWeight([], '2027-01-17')).toBeNull()
    expect(losesFast(series(-0.05), '2027-01-17')).toBe(false)
    expect(losesFast(series(-0.2), '2027-01-17')).toBe(true)
    expect(losesFast(series(0.2), '2027-01-17')).toBe(false)
    expect(losesFast(series(-0.2).slice(-8), '2027-01-17')).toBe(false)
  })
  it('zet het oude fietsvinkje om', () => {
    expect(normalizeDay({ date: '2027-01-11', commute: true })).toEqual({ date: '2027-01-11', bikeTo: true, bikeBack: true })
  })
})

describe('voeding', () => {
  const plan = buildPlan(defaultSettings)
  const tips = (d: string) => foodTips(sessionsOn(plan, d), sessionsOn(plan, addDays(d, 1)))
  it('past bij de dag', () => {
    expect(tips('2027-10-10').title).toBe('Wedstrijddag')
    expect(tips('2027-10-09').title).toBe('Morgen wedstrijd')
    expect(tips('2027-01-04').title).toBe('Krachtdag')
    expect(tips('2027-01-06').title).toBe('Rustdag')
  })
  it('raadt eten onderweg pas aan bij een echt lange loop', () => {
    expect(tips('2027-01-10').tips.join()).toMatch(/niet nodig/)
    expect(tips('2027-08-29').tips.join()).toMatch(/gel/)
  })
  it('raadt het hele jaar geen gluten aan', () => {
    for (let i = -7; i < 364; i++) {
      const text = tips(addDays(PLAN_START, i)).tips.join(' ').replace(/glutenvrije? (brood|pasta|gel|eten)/gi, '')
      expect(text).not.toMatch(/brood|pasta|havermout|haver|volkoren|tarwe|spelt|rogge|gerst|couscous|bulgur|cracker|ontbijtkoek|muesli|\bgel\b|bier/i)
    }
  })
  it('noemt nooit kcal, gewicht of scores', () => {
    for (let i = -7; i < 364; i++) expect(tips(addDays(PLAN_START, i)).tips.join()).not.toMatch(/kcal|gewicht|score|afvallen/i)
  })
})
