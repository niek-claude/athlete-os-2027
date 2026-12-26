import { describe, expect, it } from 'vitest'
import { foodTips } from '../src/data/voeding'
import { defaultSettings } from '../src/lib/backup'
import { weekSummary } from '../src/lib/dagelijks'
import { addDays } from '../src/lib/dates'
import { PLAN_START } from '../src/data/schema'
import { buildPlan, sessionsOn } from '../src/lib/plan'

describe('dagelijks', () => {
  it('telt alleen deze week en ziet een lege dag niet als nul', () => {
    const days = [
      { date: '2027-01-10', steps: 100, commute: true }, // zondag ervoor
      { date: '2027-01-11', steps: 8000, commute: true },
      { date: '2027-01-12', commute: true },
      { date: '2027-01-13', steps: 7000 },
    ]
    expect(weekSummary(days, '2027-01-13')).toEqual({ averageSteps: 7500, commutes: 2 })
    expect(weekSummary([], '2027-01-13')).toEqual({ averageSteps: null, commutes: 0 })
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
  it('noemt nooit calorieën, gewicht of scores', () => {
    for (let i = -7; i < 364; i++) expect(tips(addDays(PLAN_START, i)).tips.join()).not.toMatch(/calorie|kcal|gewicht|score|afvallen/i)
  })
})
