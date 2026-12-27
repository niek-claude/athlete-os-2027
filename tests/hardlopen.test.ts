import { describe, expect, it } from 'vitest'
import { EASY_ONLY_WEEKS, FAST_FINISH, LONG_KM, WORKOUTS } from '../src/data/schema'
import { createBackup, defaultSettings, parseBackup, readSettings } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { describe as describeRun, phaseOf, weekKm } from '../src/lib/looptraining'
import { buildPlan, weekStart } from '../src/lib/plan'
import { formatHours, formatPace, milestoneFactor, pacesFrom, predict, progress } from '../src/lib/tempo'
import type { RunTest, TrainingLog } from '../src/lib/types'

// Verzonnen cijfers.
const test: RunTest = { id: 'a', date: '2027-01-02', km: 5, seconds: 1800, hr: 150, effort: 7 }
const plan = () => buildPlan(defaultSettings)

describe('tempo uit een meting', () => {
  it('rekent met Riegel', () => {
    expect(formatPace(predict(test, 10) / 10)).toBe('6:15')
    expect(formatHours(predict(test, 42.195))).toBe('4:48')
    expect(formatPace(359.7)).toBe('6:00')
    expect(formatHours(3 * 3600 - 10)).toBe('3:00')
  })
  it('zet rustig altijd langzamer dan marathon, en tempo', () => {
    for (const [km, seconds] of [[5, 1200], [5, 1800], [10, 3000], [10, 4200], [3, 1500], [21.1, 7200]] as const) {
      const p = pacesFrom([{ ...test, km, seconds }], 0)!
      expect(p.easy[0]).toBeGreaterThan(p.marathon[1])
      expect(p.marathon[0]).toBeGreaterThan(p.tempo[0])
      for (const r of [p.easy, p.marathon, p.tempo]) expect(r[0]).toBeLessThan(r[1])
    }
  })
  it('traint pas op je doeltijd als die binnen bereik is', () => {
    const own = pacesFrom([test], 0)!
    expect(pacesFrom([test], 240)).toMatchObject({ goalFar: true, marathon: own.marathon })
    const fast = pacesFrom([{ ...test, seconds: 1500 }], 240)!
    expect(fast.goalFar).toBe(false)
    expect(fast.marathon).toEqual([335, 345])
  })
  it('gebruikt de nieuwste meting, en hartslag alleen van een stevige meting', () => {
    const newer = { ...test, id: 'b', date: '2027-02-16', seconds: 1700 }
    expect(pacesFrom([newer, test], 0)).toEqual(pacesFrom([newer], 0))
    expect(pacesFrom([test], 0)!.easyHr).toBe(134)
    expect(pacesFrom([{ ...test, effort: 3 }], 0)!.easyHr).toBeUndefined()
    expect(pacesFrom([], 240)).toBeNull()
  })
  it('vergelijkt metingen bij dezelfde hartslag', () => {
    expect(progress({ ...test, id: 'b', seconds: 1750 }, test)).toBe(10)
    expect(progress({ ...test, id: 'b', hr: 160 }, test)).toBeLessThan(0)
    expect(progress(test, test)).toBeNull()
    expect(progress({ ...test, id: 'b', hr: undefined }, test)).toBeNull()
  })
})

describe('trainingen met een doel', () => {
  it('staan op hun week, na zes rustige weken en niet in wedstrijdweken', () => {
    const got = plan().weeks.filter((w) => w.sessions.some((s) => s.work)).map((w) => w.week)
    expect(got).toEqual(Object.keys(WORKOUTS).map(Number))
    expect(Math.min(...got)).toBeGreaterThan(EASY_ONLY_WEEKS)
    for (const w of plan().weeks) {
      expect(w.sessions.filter((s) => s.work).length).toBeLessThanOrEqual(1)
      if (w.races.length) expect(w.sessions.some((s) => s.work)).toBe(false)
      expect(w.sessions.find((s) => s.kind === 'lang')?.finishKm).toBe(FAST_FINISH[w.week])
    }
  })
  it('komen pas als je echt zes weken liep', () => {
    const p = buildPlan(defaultSettings, [], weekStart(9))
    expect(p.weeks.slice(8, 13).some((w) => w.sessions.some((s) => s.work))).toBe(false)
  })
  it('vervallen in een lichtere week, ook halverwege de week', () => {
    expect(buildPlan({ ...defaultSettings, lighterWeeks: [9] }, [], weekStart(8)).weeks[8]!.sessions.some((s) => s.work)).toBe(false)
    const runs = (w: number, over: Partial<TrainingLog> = {}) => [1, 3, 6].map((d) => ({ id: `${w}-${d}`, date: addDays(weekStart(w), d), sport: 'hardlopen' as const, minutes: 30, km: d === 6 ? LONG_KM[w - 1]! : 3, feeling: 'goed' as const, ...over }))
    const before = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((w) => runs(w))
    const heavy = [0, 0].map((d, i) => ({ ...runs(9)[0]!, id: `z${i}`, date: addDays(weekStart(9), d), feeling: 'zwaar' as const }))
    const normal = buildPlan(defaultSettings, before, weekStart(9)).weeks[8]!
    const light = buildPlan(defaultSettings, [...before, ...heavy], weekStart(9)).weeks[8]!
    expect(normal.sessions[1]!.work?.type).toBe('tempo')
    expect(light.sessions[1]).toMatchObject({ kind: 'rustig', work: undefined, minutes: 30 })
  })
  it('telt de minuten van de stappen op tot de hele training', () => {
    for (const s of plan().weeks.flatMap((w) => w.sessions).filter((x) => x.work && x.work.type !== 'versnellingen')) {
      const { reps, work, rest } = s.work!
      const around = describeRun(s, null).steps.filter((x) => /^\d+ min (in|uit)lopen/.test(x.title)).reduce((sum, x) => sum + parseInt(x.title), 0)
      expect(around + reps * work + (reps - 1) * rest, s.id).toBe(s.minutes)
    }
  })
})

describe('uitleg per training', () => {
  it('is er voor elke looptraining, met en zonder meting', () => {
    for (const p of [null, pacesFrom([test], 240)]) for (const s of [...plan().runUp, ...plan().weeks.flatMap((w) => w.sessions)]) {
      const d = describeRun(s, p)
      expect(d.why.length).toBeGreaterThan(5)
      expect(d.steps.length).toBeGreaterThan(0)
      expect(JSON.stringify(d)).not.toMatch(/undefined|NaN|null/)
      if (!p) expect(d.steps.every((x) => !x.target)).toBe(true)
    }
  })
  it('kent voor elke week een fase en een weektotaal', () => {
    for (const w of plan().weeks) {
      expect(phaseOf(w.week).title).toBeTruthy()
      expect(weekKm(w, null)).toBeGreaterThanOrEqual(w.longKm)
    }
    expect(phaseOf(0).until).toBe(0)
  })
})

it('bewaart metingen en doel in de back-up en laat rommel weg', () => {
  const settings = { ...defaultSettings, tests: [test], goalMinutes: 240 }
  expect(parseBackup(createBackup({ logs: [], checks: [], days: [], settings })).settings).toEqual(settings)
  expect(readSettings({})).toMatchObject({ tests: [], goalMinutes: 0 })
  expect(readSettings({ tests: [{ ...test, km: 900 }, 'x', { ...test, hr: 5 }], goalMinutes: 17 })).toMatchObject({ tests: [{ id: 'a', km: 5 }], goalMinutes: 0 })
})

it('zet richtpunten op een lijn van je 0-meting naar je doeltijd', () => {
  const f = (share: number) => milestoneFactor(test, 270, share)!
  expect(f(0)).toBe(1)
  expect(formatHours(predict(test, 42.195) * f(1))).toBe('4:30')
  expect(f(0.2)).toBeGreaterThan(f(0.6))
  expect(milestoneFactor(test, 0, 0.5)).toBeNull()
  expect(milestoneFactor(test, 300, 0.5)).toBeNull()
})
