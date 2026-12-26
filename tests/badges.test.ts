import { afterEach, describe, expect, it } from 'vitest'
import { LONG_KM } from '../src/data/schema'
import { BADGE_IDS, listBadges, nextBadge, weekStreak } from '../src/lib/badges'
import { defaultSettings, readSettings } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { buildPlan } from '../src/lib/plan'
import { setLang } from '../src/lib/taal'
import type { AppData, TrainingLog } from '../src/lib/types'

const now = '2027-03-10' // woensdag week 10
const empty: AppData = { logs: [], days: [], checks: [], settings: defaultSettings }
const plan = buildPlan(defaultSettings)
const run = (date: string, km: number, over: Partial<TrainingLog> = {}): TrainingLog => ({ id: date + km, date, sport: 'hardlopen', minutes: km * 7, km, feeling: 'goed', ...over })
const all = (d: Partial<AppData>) => listBadges({ ...empty, ...d }, plan, now)
const reached = (d: Partial<AppData>) => all(d).filter((b) => b.value >= b.goal).map((b) => b.id)

describe('badges', () => {
  it('begint leeg en kent alle ids', () => {
    expect(reached({})).toEqual([])
    expect(all({}).map((b) => b.id)).toEqual(BADGE_IDS)
  })
  it('geeft een afstandsbadge alleen voor een loop die bij je schema past', () => {
    expect(reached({ logs: [run('2027-03-07', 10)] })).toEqual(['eerste-training', 'km-5', 'km-10'])
    expect(reached({ logs: [run('2027-01-10', 10)] })).toEqual(['eerste-training'])
  })
  it('telt gewoontes met je eigen doelen en verbergt wat uit staat', () => {
    const days = Array.from({ length: 10 }, (_, i) => ({ date: addDays(now, -i), water: 2500, steps: 5000 }))
    expect(reached({ days })).toEqual(['water-10'])
    expect(nextBadge(all({ days }).map((b) => (b.id === 'water-10' ? { ...b, earned: now } : b)))?.id).toBe('water-50')
    expect(all({ settings: { ...defaultSettings, track: { ...defaultSettings.track, water: false } } }).some((b) => b.id === 'water-10')).toBe(false)
  })
  it('beloont rust bij pijn, maar niet doorlopen met pijn', () => {
    const checks = [{ date: '2027-03-08', pain: 'ja' as const }]
    expect(reached({ checks })).toEqual(['rust'])
    expect(reached({ checks, logs: [run('2027-03-08', 3)] })).not.toContain('rust')
  })
  it('telt weken in balans, niet weken met te veel', () => {
    const weeks = (km: number) => [0, 1, 2, 3].flatMap((w) => [run(addDays('2027-01-05', w * 7), 3), run(addDays('2027-01-10', w * 7), km)])
    expect(reached({ logs: weeks(4) })).toContain('balans-4')
    expect(reached({ logs: weeks(12) })).not.toContain('balans-4')
  })
  it('houdt een badge, ook als je log weg is, en leest hem uit een back-up', () => {
    const settings = readSettings({ badges: { 'km-5': '2027-02-01', onzin: '2027-02-01', rust: 'x' } })
    expect(settings.badges).toEqual({ 'km-5': '2027-02-01' })
    expect(all({ settings }).find((b) => b.id === 'km-5')?.earned).toBe('2027-02-01')
  })
  afterEach(() => setLang('nl'))
  it('is ook in het Engels compleet', () => {
    setLang('en')
    expect(all({}).flatMap((b) => [b.label, b.how]).filter((x) => /\b(je|een|van|dagen|keer|weken)\b/i.test(x))).toEqual([])
  })
})

describe('weekreeks', () => {
  const fill = (monday: string, n: number) => Array.from({ length: n }, (_, i) => ({ date: addDays(monday, i), water: 250 }))
  it('telt weken met vier ingevulde dagen; de lopende week breekt niets', () => {
    const days = [...fill('2027-02-22', 4), ...fill('2027-03-01', 5), ...fill('2027-03-08', 1)]
    expect(weekStreak({ ...empty, days }, now)).toEqual({ weeks: 2, days: 1, possible: true })
    expect(weekStreak({ ...empty, days: [...fill('2027-02-22', 4), ...fill('2027-03-01', 3)] }, now).weeks).toBe(0)
  })
  it('breekt niet door een week met ziekte of pijn', () => {
    const days = [...fill('2027-02-22', 4), ...fill('2027-03-01', 1)]
    expect(weekStreak({ ...empty, days, checks: [{ date: '2027-03-02', sick: 'ziek' }] }, now).weeks).toBe(1)
  })
  it('telt lege dagen niet en ziet dat een week niet meer kan', () => {
    expect(weekStreak({ ...empty, days: [{ date: now, water: 0 }] }, now).days).toBe(0)
    expect(weekStreak(empty, '2027-03-13').possible).toBe(false)
  })
})

it('bouwt na Polen op met een rustige week ertussen', () => {
  expect(LONG_KM.slice(31, 40)).toEqual([12, 22, 25, 16, 28, 16.1, 18, 12, 42.2])
  expect(LONG_KM).toHaveLength(52)
  expect(plan.weeks.filter((w) => w.bigJump)).toEqual([])
})
