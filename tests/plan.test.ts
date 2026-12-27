import { describe, expect, it } from 'vitest'
import { DECISIONS, EASY_MINUTES, LONG_KM, PHASES, WORKOUTS } from '../src/data/schema'
import { RACES } from '../src/data/wedstrijden'
import { defaultSettings } from '../src/lib/backup'
import { daysBetween, weekday } from '../src/lib/dates'
import { buildPlan, daysAreSpread, isDone, linkSession, nextRace, nextSession, openDecision, paidFee, sessionsOn, totalFee, weekOf } from '../src/lib/plan'
import type { Answers, Settings, TrainingLog } from '../src/lib/types'

const plan = (over: Partial<Settings> = {}) => buildPlan({ ...defaultSettings, ...over })
const week = (n: number, over: Partial<Settings> = {}) => plan(over).weeks[n - 1]!
const longs = (answers: Answers) => plan({ answers }).weeks.map((w) => w.longKm)
const log = (over: Partial<TrainingLog>): TrainingLog => ({ id: 'x', date: '2027-01-05', sport: 'hardlopen', minutes: 20, feeling: 'goed', ...over })

describe('schema', () => {
  it('heeft 52 weken vanaf maandag 4 januari', () => {
    const { weeks } = plan()
    expect(LONG_KM).toHaveLength(52)
    expect(weeks).toHaveLength(52)
    expect(weeks[0]!.start).toBe('2027-01-04')
    expect(weeks[51]!.end).toBe('2028-01-02')
  })
  it('laat week 19, 31 en 40 op de hoofddoelen uitkomen', () => {
    const goals = [19, 31, 40].map((n) => week(n).sessions.find((s) => s.kind === 'wedstrijd')!)
    expect(goals.map((s) => s.date)).toEqual(['2027-05-15', '2027-08-08', '2027-10-10'])
    expect(goals.map((s) => s.km)).toEqual([21.1, 20.7, 42.2])
    expect(goals.every((s) => s.race?.goal)).toBe(true)
  })
  it('heeft voor elke wedstrijd de juiste afstand in de juiste week', () => {
    for (const r of RACES) expect(LONG_KM[weekOf(r.date) - 1], r.name).toBe(r.km)
    expect(plan().weeks.map((w) => w.longKm)).toEqual(LONG_KM)
  })
  it('volgt de minuten per week', () => {
    for (const w of plan().weeks) if (w.week !== 41) expect(w.sessions.find((s) => s.id === `w${w.week}-a`)!.minutes).toBe(w.week === 20 || w.week === 32 ? 30 : EASY_MINUTES[w.week - 1])
    expect([EASY_MINUTES.length, LONG_KM.length]).toEqual([52, 52])
  })
  it('traint standaard op dinsdag, donderdag en zondag', () => {
    for (const w of plan().weeks.filter((x) => !x.races.length)) expect(w.sessions.map((s) => weekday(s.date))).toEqual([1, 3, 6])
  })
  it('heeft per blok één soort training, die alleen maar groeit', () => {
    let from = 1
    for (const p of PHASES.filter((x) => x.until > 0 && x.until < 38)) {
      const main = Object.entries(WORKOUTS).filter(([w]) => Number(w) >= from && Number(w) <= p.until).map(([, x]) => x).filter((x) => !['test', 'versnellingen'].includes(x.type))
      expect(new Set(main.map((x) => x.type)).size, p.title).toBeLessThanOrEqual(1)
      main.forEach((x, i) => i && expect(x.reps * x.work, p.title).toBeGreaterThanOrEqual(main[i - 1]!.reps * main[i - 1]!.work))
      from = p.until + 1
    }
  })
  it('bouwt nooit langer dan vier weken door zonder lichtere week', () => {
    let up = 0
    LONG_KM.slice(0, 40).forEach((km, i) => {
      up = i && km < LONG_KM[i - 1]! ? 0 : up + 1
      expect(up, `week ${i + 1}`).toBeLessThanOrEqual(4)
    })
  })
  it('laat trainingslopen hooguit drie km verder gaan dan de langste van de laatste zes weken', () => {
    LONG_KM.slice(0, 39).forEach((km, i) => {
      if (i && !RACES.some((r) => weekOf(r.date) === i + 1)) expect(km - Math.max(...LONG_KM.slice(Math.max(0, i - 6), i)), `week ${i + 1}`).toBeLessThanOrEqual(3)
    })
  })
  it('waarschuwt de krachttrainer voor de belangrijkste loop', () => {
    expect(week(9).strength[0]!.detail).toMatch(/Gisteren was je lange loop/)
    expect(week(9, { days: { easy: [1, 3], long: 6, strength: [2, 5] } }).strength.map((s) => s.detail)).toEqual([expect.stringMatching(/belangrijkste loop/), expect.stringMatching(/Morgen is je lange loop/)])
  })
  it('zet de training met een doel zo ver mogelijk van de lange loop', () => {
    const day = (easy: [number, number], long: number) => weekday(week(9, { days: { easy, long, strength: [0, 4] } }).sessions.find((s) => s.work)!.date)
    expect([day([1, 3], 6), day([0, 3], 5), day([2, 4], 6)]).toEqual([3, 0, 2])
  })
  it('begint na de hoofddoelen met 30 minuten wandelen', () => {
    const rec = plan().weeks.flatMap((w) => w.sessions).filter((s) => s.kind === 'herstel')
    expect(rec.map((s) => s.id)).toEqual(['w20-a', 'w32-a', 'w41-a', 'w41-b'])
    expect(rec.every((s) => s.minutes === 30)).toBe(true)
  })
  it('houdt bij elke dagkeuze de dagen rond een wedstrijd vrij en verliest geen training', () => {
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) for (let long = 0; long < 7; long++) {
      if (long === a || long === b) continue
      const p = plan({ days: { easy: [a, b], long, strength: [0, 4] } })
      for (const w of p.weeks) {
        expect(w.sessions).toHaveLength(3)
        expect(new Set(w.sessions.map((s) => s.date)).size).toBe(3)
        expect(w.sessions.every((s) => weekOf(s.date) === w.week)).toBe(true)
        for (const s of w.sessions.filter((x) => x.kind !== 'wedstrijd'))
          for (const r of p.races) expect(Math.abs(daysBetween(r.date, s.date))).toBeGreaterThan(1)
      }
    }
  })
  it('herkent trainingsdagen zonder rustdag ertussen', () => {
    expect(daysAreSpread({ easy: [1, 3], long: 6, strength: [0, 4] })).toBe(true)
    expect(daysAreSpread({ easy: [0, 3], long: 6, strength: [1, 4] })).toBe(false)
  })
})

describe('kracht met Mario', () => {
  it('staat twee keer per week op maandag en vrijdag', () => {
    expect(week(1).strength.map((s) => s.date)).toEqual(['2027-01-04', '2027-01-08'])
  })
  it('schuift weg van een wedstrijd', () => {
    expect(week(19).strength.map((s) => weekday(s.date))).toEqual([0, 2]) // wedstrijd op zaterdag
    expect(week(41).strength.map((s) => weekday(s.date))).toEqual([2, 4]) // dag na de marathon vrij
  })
  it('blijft bij elke dagkeuze twee keer staan en nooit vlak bij een wedstrijd', () => {
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
      const p = plan({ days: { easy: [1, 3], long: 6, strength: [a, b] } })
      for (const w of p.weeks) {
        expect(w.strength).toHaveLength(2)
        for (const s of w.strength) for (const r of p.races) expect(Math.abs(daysBetween(r.date, s.date))).toBeGreaterThan(1)
      }
    }
  })
  it('verandert niets aan de looptrainingen', () => {
    const other = plan({ days: { easy: [1, 3], long: 6, strength: [2, 5] } })
    expect(other.weeks.map((w) => w.sessions)).toEqual(plan().weeks.map((w) => w.sessions))
  })
})

describe('wedstrijd aanpassen', () => {
  it('verplaatst de wedstrijd en vult de oude week zonder uitschieter', () => {
    const p = plan({ raceEdits: { bruggenloop: { date: '2027-12-19' } } })
    expect(p.weeks[49]!.longKm).toBe(15)
    expect(p.weeks[48]!.races).toHaveLength(0)
    expect(p.weeks[48]!.longKm).toBe(8)
    expect(p.races.find((r) => r.id === 'bruggenloop')!.dateNote).toBeUndefined()
  })
  it('neemt een nieuwe afstand over', () => {
    expect(week(27, { raceEdits: { amerongen: { km: 12 } } }).longKm).toBe(12)
  })
  it('haalt een afgezegde loop uit schema en startgeld', () => {
    const p = plan({ raceEdits: { eindhoven: { status: 'niet' }, polen: { status: 'ingeschreven' } } })
    expect(p.weeks[39]!.longKm).toBeLessThanOrEqual(12)
    expect(p.weeks[40]!.sessions.every((s) => s.kind !== 'herstel')).toBe(true)
    expect(totalFee(plan().races)).toBe(411)
    expect(totalFee(p.races)).toBe(296)
    expect(paidFee(p.races)).toBe(40)
  })
})

describe('keuzemomenten', () => {
  const recent = (km: number[], i: number) => Math.max(...km.slice(Math.max(0, i - 4), i))

  it('valt op zondag in de week met de gevraagde afstand', () => {
    for (const d of DECISIONS) {
      expect(weekday(d.date)).toBe(6)
      expect(LONG_KM[weekOf(d.date) - 1]).toBe(d.askKm)
    }
  })
  it('houdt bij drie keer ja het gewone schema', () => {
    expect(longs({ feb: 'ja', apr: 'ja', aug: 'ja' })).toEqual(LONG_KM)
  })
  it('maakt na nee in februari de lopen in maart en april 5 km', () => {
    const km = longs({ feb: 'nee' })
    expect(km.slice(0, 8)).toEqual(LONG_KM.slice(0, 8))
    expect([km[10], km[12]]).toEqual([5, 5])
    expect(km[8]).toBe(5)
  })
  it('gaat na nee in februari voorlopig uit van 10 km in mei, tot je ja zegt', () => {
    expect(plan({ answers: { feb: 'nee' } }).outcomes.apr).toMatchObject({ answer: 'nee', provisional: true })
    expect(longs({ feb: 'nee' })[18]).toBe(10)
    expect(longs({ feb: 'nee', apr: 'ja' })[18]).toBe(21.1)
  })
  it('maakt na nee in april de Bijlmer Run 10 km', () => {
    const p = plan({ answers: { feb: 'ja', apr: 'nee' } })
    expect(p.races.find((r) => r.id === 'bijlmer')).toMatchObject({ km: 21.1, runKm: 10, shortenedBy: 'apr' })
    expect(p.weeks[16]!.longKm).toBe(8)
  })
  it('maakt na nee in augustus van Eindhoven een halve', () => {
    const km = longs({ aug: 'nee' })
    expect(km[39]).toBe(21.1)
    expect(Math.max(...km.slice(34))).toBe(21.1)
  })
  it('bouwt na elk nee op zonder sprong en komt nooit boven het gewone schema', () => {
    const options = ['ja', 'nee', undefined] as const
    for (const feb of options) for (const apr of options) for (const aug of options) {
      const answers = { feb, apr, aug }
      const p = plan({ answers })
      const km = p.weeks.map((w) => w.longKm)
      km.forEach((v, i) => expect(v).toBeLessThanOrEqual(LONG_KM[i]!))
      // Zodra je nee zegt, gaan de weken tot het volgende keuzemoment hooguit 2 km omhoog
      // en vraagt een wedstrijd nooit meer dan 3,5 km extra.
      DECISIONS.forEach((d, n) => {
        if (answers[d.id] !== 'nee') return
        const from = weekOf(d.date) + 1
        const to = DECISIONS[n + 1] ? weekOf(DECISIONS[n + 1]!.date) : 52
        for (let w = from + 1; w <= to; w++) {
          const step = km[w - 1]! - Math.max(...km.slice(Math.max(from, w - 4) - 1, w - 1))
          expect(step, `week ${w} ${JSON.stringify(answers)}`).toBeLessThanOrEqual(p.weeks[w - 1]!.races.length ? 3.5 : 3)
        }
      })
      if (feb === 'nee' && apr !== 'ja') km.slice(9, 31).forEach((v, i) => expect(v - recent(km, i + 9)).toBeLessThanOrEqual(3))
    }
  })
  it('stelt de vraag op de datum zelf en niet eerder', () => {
    const { races } = plan()
    expect(openDecision(defaultSettings, races, '2027-02-27')).toBeNull()
    expect(openDecision(defaultSettings, races, '2027-02-28')?.id).toBe('feb')
    expect(openDecision({ ...defaultSettings, answers: { feb: 'ja' } }, races, '2027-02-28')).toBeNull()
    expect(openDecision(defaultSettings, races, '2027-04-25')?.id).toBe('apr')
    expect(openDecision(defaultSettings, races, '2027-08-29')?.id).toBe('aug')
  })
})

describe('eerstvolgende training', () => {
  const p = plan()
  it('begint met kracht op maandag en lopen op dinsdag 5 januari', () => {
    expect(sessionsOn(p, '2026-12-26')).toEqual([])
    expect(nextSession(p, [], '2026-12-26')).toMatchObject({ kind: 'rennen-wandelen', date: '2026-12-27', minutes: 25 })
    expect(p.runUp.map((s) => s.date)).toEqual(['2026-12-27', '2026-12-29', '2026-12-31', '2027-01-03'])
    expect(nextSession(p, [log({ date: '2026-12-27' })], '2026-12-27')?.date).toBe('2026-12-29')
    expect(nextSession(p, [], '2027-01-04')).toMatchObject({ id: 'w1-kracht-1' })
    expect(nextSession(p, [], '2027-01-05')).toMatchObject({ id: 'w1-a', date: '2027-01-05', minutes: 30 })
  })
  it('gaat na loggen door naar de volgende', () => {
    expect(nextSession(p, [log({ sessionId: 'w1-a' })], '2027-01-05')?.id).toBe('w1-b')
    expect(nextSession(p, [log({ sessionId: 'w1-b' })], '2027-01-07')?.id).toBe('w1-kracht-2')
  })
  it('haalt een gemiste training niet in en telt hem nergens bij op', () => {
    const next = nextSession(p, [], '2027-01-06')!
    expect(next.id).toBe('w1-b')
    expect(next.minutes).toBe(30)
  })
  it('streept een run van dezelfde dag af, maar krav maga niet', () => {
    const s = p.weeks[0]!.sessions[0]!
    expect(isDone(s, [log({})])).toBe(true)
    expect(isDone(s, [log({ sport: 'krav-maga' })])).toBe(false)
  })
  it('koppelt een log alleen binnen dezelfde week', () => {
    const s = p.weeks[0]!.sessions[0]!
    expect(linkSession(s, '2027-01-06')).toBe('w1-a')
    expect(linkSession(s, '2026-12-26')).toBeUndefined()
  })
  it('kent de volgende wedstrijd', () => {
    expect(nextRace(p.races, '2027-01-30')?.id).toBe('parkrun-jan')
    expect(nextRace(p.races, '2027-01-31')?.id).toBe('diemercross')
    expect(nextRace(p.races, '2027-12-13')).toBeNull()
  })
})
