import { afterEach, describe, expect, it } from 'vitest'
import { LONG_KM } from '../src/data/schema'
import { createBackup, defaultSettings, parseBackup } from '../src/lib/backup'
import { compare, currentPaces } from '../src/lib/bijstellen'
import { addDays } from '../src/lib/dates'
import { buildPlan, missingUpdate, nextSession, weekStart } from '../src/lib/plan'
import { setLang } from '../src/lib/taal'
import type { Session, Settings, SkipReason, TrainingLog } from '../src/lib/types'

afterEach(() => setLang('nl'))
const run = (w: number, d: number, over: Partial<TrainingLog> = {}): TrainingLog => ({
  id: `${String(w).padStart(2, '0')}-${d}`, date: addDays(weekStart(w), d), sport: 'hardlopen', minutes: d === 6 ? LONG_KM[w - 1]! * 7 : 30, km: d === 6 ? LONG_KM[w - 1]! : 4, feeling: 'goed', sessionId: `w${w}-${d === 1 ? 'a' : d === 3 ? 'b' : 'lang'}`, ...over,
})
const upTo = (w: number) => Array.from({ length: w }, (_, i) => [1, 3, 6].map((d) => run(i + 1, d))).flat()
const base = [...upTo(8)]
/** Donderdag en zondag van week 9, na een update op dinsdag. */
const after = (over: Partial<TrainingLog>, s: Partial<Settings> = {}) => {
  const p = buildPlan({ ...defaultSettings, ...s }, [...base, run(9, 1, over)], addDays(weekStart(9), 1))
  const [, b, long] = p.weeks[8]!.sessions as [Session, Session, Session]
  return { p, b, long, next: p.weeks[9]!.sessions[0]! }
}
const skip = (reason: SkipReason) => ({ skips: { 'w9-a': { date: addDays(weekStart(9), 1), reason } } })

describe('schema reageert op je laatste training', () => {
  it('blijft gelijk als het goed ging', () => {
    const { p, b, long, next } = after({ pain: 'nee' })
    expect([b.minutes, b.kind, long.km, next.kind]).toEqual([42, 'doel', 11, 'rustig'])
    expect(p.weeks.every((w) => w.sessions.every((s) => !s.change))).toBe(true)
  })
  it('maakt na een zware loop alleen de volgende training korter', () => {
    const { b, long, next } = after({ feeling: 'zwaar' })
    expect(b).toMatchObject({ minutes: 30, kind: 'rustig', work: undefined, change: { was: '42 min' } })
    expect([long.km, next.minutes]).toEqual([11, 35])
  })
  it('telt zwaar en pijn niet dubbel', () => expect(after({ pain: 'beetje', feeling: 'zwaar' }).b.minutes).toBe(30))
  it('begint na pijn met wandelen en houdt een week rustig', () => {
    const { p, b, long, next } = after({ pain: 'ja', painAt: 'knie' })
    expect(b).toMatchObject({ kind: 'herstel', minutes: 20 })
    expect(long.km).toBe(8.5)
    expect(next).toMatchObject({ kind: 'rustig', work: undefined })
    expect(p.weeks[8]).toMatchObject({ longKm: 8.5, originalKm: 11, adjustment: { reason: 'te-veel' } })
    expect(p.weeks[9]!.sessions[2]!.change).toBeUndefined()
  })
  it('bouwt rustig op zodra de pijn weg is', () => {
    const logs = [...base, run(9, 1, { pain: 'ja' }), { ...run(9, 3, { pain: 'nee' }), sport: 'wandelen' as const, km: undefined, minutes: 20 }]
    const s = buildPlan(defaultSettings, logs, addDays(weekStart(9), 3)).weeks
    expect(s[8]!.sessions[2]).toMatchObject({ kind: 'lang', km: 8.5 })
    expect(s[9]!.sessions[1]!.change).toBeUndefined()
  })
  it('haalt bij een beetje pijn het snelle werk een week weg', () => {
    const { b, long, next } = after({ pain: 'beetje' })
    expect([b.minutes, long.km, next.work]).toEqual([30, 8.5, undefined])
    expect(b.work).toBeUndefined()
  })
  it('geeft na drie makkelijke lopen vijf minuten extra, maar niet in de eerste weken', () => {
    const easy = { feeling: 'makkelijk' as const }
    const logs = [...upTo(8).map((l) => ({ ...l, ...easy })), run(9, 1, easy)]
    const p = buildPlan(defaultSettings, logs, addDays(weekStart(9), 1))
    expect(p.weeks[8]!.sessions[1]!.minutes).toBe(42)
    expect(p.weeks[9]!.sessions[0]!.minutes).toBe(40)
    expect(p.weeks[8]!.sessions[2]!.km).toBe(11)
    const early = buildPlan(defaultSettings, upTo(3).map((l) => ({ ...l, ...easy })), weekStart(4))
    expect(early.weeks[3]!.sessions.every((s) => !s.change)).toBe(true)
  })
  it('kijkt bij overslaan naar de reden en haalt niets in', () => {
    const at = (r: SkipReason) => buildPlan({ ...defaultSettings, ...skip(r) }, base, addDays(weekStart(9), 1))
    expect(at('tijd').weeks[8]!.sessions[1]!.minutes).toBe(42)
    expect(at('moe').weeks[8]!.sessions[1]!.minutes).toBe(30)
    expect(at('ziek').weeks[8]!.sessions[1]!.minutes).toBe(25)
    expect(at('pijn').weeks[8]!.sessions[1]!.kind).toBe('herstel')
    expect(at('tijd').weeks[8]!.sessions[0]!.skipped).toBe('tijd')
    expect(nextSession(at('tijd'), base, addDays(weekStart(9), 1))!.id).toBe('w9-b')
  })
  it('werkt al in de aanloop', () => {
    const l = { ...run(1, 1, { pain: 'ja', sessionId: undefined }), date: '2026-12-27' }
    expect(buildPlan(defaultSettings, [l], '2026-12-27').runUp[1]).toMatchObject({ date: '2026-12-29', kind: 'herstel' })
  })
  it('laat een wedstrijd staan maar waarschuwt', () => {
    const p = buildPlan(defaultSettings, [...upTo(10), run(11, 1, { pain: 'ja' })], addDays(weekStart(11), 1))
    const race = p.weeks[10]!.sessions.find((s) => s.kind === 'wedstrijd')!
    expect(race.km).toBe(10)
    expect(race.change!.why).toMatch(/Start alleen/)
  })
  it('verandert niets als je de automatische aanpassing uitzet', () => {
    expect(after({ pain: 'ja' }, { dynamic: false }).b.minutes).toBe(42)
  })
  it('gaat zonder nieuwe updates na een week weer gewoon verder', () => {
    const p = buildPlan(defaultSettings, [...base, run(9, 1, { pain: 'ja' })], addDays(weekStart(9), 9))
    expect(p.weeks.flatMap((w) => w.sessions).some((s) => s.change)).toBe(false)
  })
})

describe('tempo schuift mee', () => {
  const settings = { ...defaultSettings, tests: [{ id: 'a', date: '2027-01-02', km: 5, seconds: 1800, hr: 150, effort: 7 }] }
  const pace = (logs: TrainingLog[]) => currentPaces(settings, logs, buildPlan(settings, logs, addDays(weekStart(9), 1)))!
  const start = pace([])
  it('rustiger bij een hoge hartslag, vlotter als het makkelijk gaat, met een grens', () => {
    expect(pace([run(1, 1, { hr: 150 })]).easy[0]).toBe(start.easy[0] + 10)
    expect(pace([run(1, 1, { feeling: 'makkelijk' })]).easy[0]).toBe(start.easy[0] - 5)
    expect(pace(upTo(8).map((l) => ({ ...l, feeling: 'zwaar' as const }))).easy[0]).toBe(start.easy[0] + 30)
  })
  it('past blokken aan als ze niet lukten, los van je rustige tempo', () => {
    const p = pace([run(9, 1, { blocks: 1, blocksPlanned: 3 })])
    expect([p.tempo[0], p.easy[0]]).toEqual([start.tempo[0] + 10, start.easy[0]])
  })
})

describe('uitkomst na een update', () => {
  const now = addDays(weekStart(9), 1)
  const state = (logs: TrainingLog[]) => ({ logs, settings: defaultSettings })
  it('noemt wat er verandert en waarom', () => {
    const log = run(9, 1, { pain: 'ja' })
    const o = compare(state(base), state([...base, log]), now, log)
    expect(o.why).toContain('Je had pijn.')
    expect(o.changes[0]).toMatchObject({ from: 'Tempoblokken, 42 min', to: 'Herstelwandeling, 20 min' })
    expect(o.notes[0]).toMatch(/fysio/)
    const fine = run(9, 1)
    expect(compare(state(base), state([...base, fine]), now, fine)).toEqual({ why: [], changes: [], notes: [] })
  })
  it('is ook helemaal Engels', () => {
    setLang('en')
    for (const over of [{ pain: 'ja' }, { pain: 'beetje' }, { feeling: 'zwaar' }, { fuel: 'slecht' }, { fuel: 'niets', km: 16 }] as Partial<TrainingLog>[]) {
      const log = run(9, 1, over)
      expect(JSON.stringify(compare(state(base), state([...base, log]), now, log))).not.toMatch(/\b(je|het|een|loop|rustig|pijn|niet)\b/i)
    }
  })
})

it('vraagt hooguit drie dagen terug naar een loop', () => {
  const p = (now: string, logs: TrainingLog[] = base) => missingUpdate(buildPlan(defaultSettings, logs, now), logs, now)?.id
  expect(p(addDays(weekStart(9), 2))).toBe('w9-a')
  expect(p(addDays(weekStart(9), 2), [...base, run(9, 1)])).toBeUndefined()
  expect(p(addDays(weekStart(9), 1))).toBeUndefined()
})

it('bewaart updates en overgeslagen trainingen in de back-up', () => {
  const log = run(9, 1, { pain: 'ja', painAt: 'knie', hr: 140, short: true, blocks: 2, blocksPlanned: 3, fuel: 'goed', feeling: 'makkelijk' })
  const settings = { ...defaultSettings, ...skip('moe') }
  const back = parseBackup(createBackup({ logs: [log], checks: [], days: [], settings }))
  expect(back.logs[0]).toEqual(log)
  expect(back.settings).toEqual(settings)
})
