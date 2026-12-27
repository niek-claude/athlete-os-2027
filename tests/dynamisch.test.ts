import { describe, expect, it } from 'vitest'
import { LONG_KM } from '../src/data/schema'
import { defaultSettings } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { buildPlan, isDone, nextStep, weekOf, weekStart } from '../src/lib/plan'
import type { Settings, TrainingLog } from '../src/lib/types'

let n = 0
const run = (date: string, over: Partial<TrainingLog> = {}): TrainingLog => ({ id: `r${n++}`, date, sport: 'hardlopen', minutes: 30, km: 3, feeling: 'goed', ...over })
/** Alles precies volgens het gewone schema, voor week 1 t/m `until`. `long` past een week aan; null is een lege week. */
const follow = (until: number, long: Record<number, number | null> = {}) =>
  Array.from({ length: until }, (_, i) => i + 1).flatMap((w) => {
    const km = long[w] === undefined ? LONG_KM[w - 1]! : long[w]
    if (km === null) return []
    const m = weekStart(w)
    return [run(addDays(m, 1), { km: Math.min(3, km) }), run(addDays(m, 3), { km: Math.min(3, km) }), run(addDays(m, 6), { km, minutes: Math.round(km * 7) })]
  })
const at = (week: number, logs: TrainingLog[], s: Partial<Settings> = {}) => buildPlan({ ...defaultSettings, ...s }, logs, weekStart(week))
const longs = (p: ReturnType<typeof at>) => p.weeks.map((w) => w.longKm)
const easy = (p: ReturnType<typeof at>, week: number) => p.weeks[week - 1]!.sessions.find((s) => s.id === `w${week}-b`)!

describe('schema volgt je logs', () => {
  it('verandert niets als je het schema volgt, in geen enkele week', () => {
    const all = follow(52)
    for (let w = 1; w <= 52; w++) {
      const p = at(w, all.filter((l) => l.date < weekStart(w)))
      expect(longs(p), `week ${w}`).toEqual(LONG_KM)
      expect(p.weeks.every((x) => !x.adjustment && !x.bigJump), `week ${w}`).toBe(true)
    }
  })
  it('verandert niets voor de start', () => expect(longs(buildPlan(defaultSettings, [], '2026-12-26'))).toEqual(LONG_KM))
  it('vindt een gemiste rustige week niet erg', () => {
    expect(longs(at(13, follow(12, { 12: null })))).toEqual(LONG_KM)
  })

  describe('te weinig', () => {
    it('gaat na een gemiste lange loop verder vanaf wat je liep', () => {
      const p = at(17, follow(16, { 15: 3, 16: 3 })) // 14 km in week 14, daarna gemist
      expect(p.weeks[16]).toMatchObject({ longKm: nextStep(14), originalKm: 18, adjustment: { reason: 'te-weinig' } })
    })
    it('begint na weken zonder loop lager en met kortere trainingen', () => {
      const p = at(27, follow(26, { 24: null, 25: null, 26: null }))
      const q = at(28, follow(27, { 25: null, 26: null, 27: null }))
      expect(p.weeks[26]!.races).toHaveLength(1)
      expect(q.weeks[27]!.longKm).toBe(9.5) // 60% van 16
      expect(easy(q, 28).minutes).toBeLessThan(40)
    })
    it('verschuift de start en de wandelpauzes als je later begint', () => {
      const p = at(5, [])
      expect(p.weeks[4]!.longKm).toBe(3)
      expect(easy(p, 5)).toMatchObject({ kind: 'rennen-wandelen', minutes: 20 })
      expect(easy(p, 9).kind).toBe('rustig')
    })
    it('groeit niet door als je twee weken maar één keer liep', () => {
      const logs = follow(16).filter((l) => l.date < weekStart(15) || l.km! > 3)
      expect(at(17, logs).weeks[16]!.longKm).toBe(16)
    })
    it('maakt nooit een sprong en komt nooit boven het gewone schema', () => {
      for (let missed = 1; missed <= 40; missed++) for (const length of [1, 2, 3, 5]) {
        const gaps = Object.fromEntries(Array.from({ length }, (_, i) => [missed + i, null]))
        const week = missed + length
        const p = at(week, follow(week - 1, gaps))
        const km = longs(p)
        km.forEach((v, i) => expect(v).toBeLessThanOrEqual(LONG_KM[i]!))
        const done = follow(week - 1, gaps)
        const best = (w: number) => Math.max(0, ...done.filter((l) => l.date >= weekStart(w - 4 - length) && l.date < weekStart(w)).map((l) => l.km!))
        const w = p.weeks[week - 1]!
        if (!w.races.length && length >= 2) expect(w.longKm).toBeLessThanOrEqual(Math.max(3, best(week) * 0.75))
      }
    })
    it('neemt een ja bij een keuzemoment serieus, ook zonder log', () => {
      const logs = follow(16, { 15: 3, 16: 3 })
      expect(at(17, logs).weeks[16]!.longKm).toBe(nextStep(14))
      expect(at(17, logs, { answers: { feb: 'ja', apr: 'ja' } }).weeks[16]!.longKm).toBe(18)
    })
    it('waarschuwt als een wedstrijd een grote sprong wordt', () => {
      const p = at(19, follow(18, { 14: 5, 15: 5, 16: 5, 17: 5, 18: 5 }), { answers: { feb: 'ja', apr: 'ja' } })
      const q = at(31, follow(30, { 27: 5, 28: 5, 29: 5, 30: 5 }))
      expect(p.weeks[18]!.races).toHaveLength(1)
      expect(q.weeks[30]!.bigJump).toBe(true)
    })
  })

  describe('te veel', () => {
    it('maakt de week na een te lange loop lichter', () => {
      const p = at(9, follow(8, { 8: 14 }))
      expect(p.weeks[8]).toMatchObject({ longKm: 8.5, originalKm: 11, adjustment: { reason: 'te-veel' } })
      expect(easy(p, 9).minutes).toBe(30)
      expect(p.weeks[8]!.sessions.some((s) => s.work)).toBe(false)
      expect(p.weeks[9]!.longKm).toBe(8)
    })
    it('reageert op veel extra lopen en op zware lopen', () => {
      const extra = [...follow(8), ...[0, 2, 4].map((d) => run(addDays(weekStart(8), d)))]
      expect(at(9, extra).weeks[8]!.longKm).toBe(8.5)
      const heavy = follow(8).map((l) => (l.date >= weekStart(8) ? { ...l, feeling: 'zwaar' as const } : l))
      expect(at(9, heavy).weeks[8]!.adjustment!.text).toMatch(/voelden 3 lopen zwaar/)
    })
    it('maakt ook de rest van deze week lichter', () => {
      const m = weekStart(9)
      const logs = [...follow(8), ...[0, 1, 2].map((d) => run(addDays(m, d), { minutes: 70, km: 7 }))]
      const p = buildPlan(defaultSettings, logs, addDays(m, 3))
      const long = p.weeks[8]!.sessions.find((s) => s.kind === 'lang')!
      expect(long.km).toBe(8.5)
      expect(p.weeks[8]!.adjustment!.text).toMatch(/^Deze week/)
      expect(p.weeks[9]!.longKm).toBe(6)
    })
    it('verhoogt het schema nooit en laat een wedstrijd staan', () => {
      for (let w = 2; w <= 52; w++) {
        const p = at(w, follow(w - 1, { [w - 1]: LONG_KM[w - 2]! + 12 }))
        longs(p).forEach((v, i) => expect(v).toBeLessThanOrEqual(LONG_KM[i]!))
        for (const x of p.weeks.filter((y) => y.races.length)) expect(x.longKm).toBe(LONG_KM[x.week - 1])
      }
    })
    it('rekent fietsen, wandelen, kracht en krav maga niet als te veel lopen', () => {
      const other = (['fietsen', 'wandelen', 'kracht', 'krav-maga'] as const).map((sport) => run(addDays(weekStart(8), 2), { sport, minutes: 180, km: undefined, feeling: 'zwaar' }))
      expect(longs(at(9, [...follow(8), ...other]))).toEqual(LONG_KM)
    })
  })

  it('ziet een lange loop op een andere dag en zonder km', () => {
    const p = at(9, follow(8))
    const long = p.weeks[8]!.sessions.find((s) => s.kind === 'lang')!
    expect(isDone(long, [run(addDays(weekStart(9), 5), { km: 11 })])).toBe(true)
    expect(isDone(long, [run(addDays(weekStart(9), 5), { km: 4 })])).toBe(false)
    const logs = follow(15).map((l) => (l.km! > 3 ? { ...l, km: undefined, sessionId: `w${weekOf(l.date)}-lang` } : l))
    expect(longs(at(16, logs))[15]).toBeGreaterThan(13)
  })
})
