import { afterEach, describe, expect, it } from 'vitest'
import { analyse } from '../src/lib/analyse'
import { defaultSettings } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { buildPlan } from '../src/lib/plan'
import { setLang } from '../src/lib/taal'
import type { DayCheck, DayLog, Settings, TrainingLog } from '../src/lib/types'

const now = '2027-03-01'
const back = (n: number) => addDays(now, -n)
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const run = (n: number, x: Partial<TrainingLog> = {}): TrainingLog => ({ id: `r${n}`, date: back(n), sport: 'hardlopen', minutes: 35, km: 5, feeling: 'goed', ...x })
const look = (x: { days?: DayLog[]; checks?: DayCheck[]; logs?: TrainingLog[]; settings?: Partial<Settings>; now?: string }) => {
  const settings = { ...defaultSettings, ...x.settings }
  const date = x.now ?? now
  const data = { days: x.days ?? [], checks: x.checks ?? [], logs: x.logs ?? [], settings }
  return analyse(data, buildPlan(settings, data.logs, date), date)
}
const ids = (l: { id: string }[]) => l.map((x) => x.id)
const tests = [{ id: 't', date: back(40), km: 5, seconds: 1800, hr: 160 }]

describe('analyse', () => {
  afterEach(() => setLang('nl'))

  it('zegt nog niets bij te weinig invoer', () => {
    const a = look({ checks: [{ date: back(1), pain: 'ja' }] })
    expect([a.better, a.good, a.headline]).toEqual([[], [], 'Nog even verzamelen'])
  })
  it('ziet leeg niet als slecht', () => {
    const a = look({ days: range(10).map((n) => ({ date: back(n), note: 'x' })) })
    expect(ids(a.better).filter((x) => x !== 'regelmaat' && x !== 'kracht')).toEqual([])
  })
  it('noemt goede en zwakke gewoontes met aantallen', () => {
    const a = look({ days: range(8).map((n) => ({ date: back(n), water: 2500, steps: n <= 2 ? 9000 : 4000 })) })
    expect(a.good.find((x) => x.id === 'water')!.text).toMatch(/^8 van 8 dagen gelukt/)
    expect(a.better.find((x) => x.id === 'stappen')!.text).toMatch(/^2 van 8 dagen gelukt\. Gemiddeld 5\.250/)
  })
  it('telt de dag van vandaag nog niet mee', () => {
    const a = look({ days: [0, ...range(4)].map((n) => ({ date: back(n), water: n ? 2500 : 250 })) })
    expect(a.good.find((x) => x.id === 'water')!.text).toMatch(/^4 van 4/)
  })
  it('zet pijn bovenaan en biedt een lichtere week aan', () => {
    const a = look({ checks: range(6).map((n) => ({ date: back(n), pain: n < 3 ? 'ja' : 'nee', sleep: 'slecht' })) })
    expect([a.better[0]!.id, a.better[0]!.lighter, a.headline]).toEqual(['pijn', true, 'Je lijf gaat nu voor'])
  })
  it('rekent lopen die je met pijn of ziekte mist niet aan', () => {
    const checks = range(27).map((n): DayCheck => ({ date: back(n), sick: 'ziek' }))
    expect(ids(look({ checks }).better)).not.toContain('regelmaat')
  })
  it('ziet te snelle rustige lopen, op hartslag of tempo', () => {
    const easy = (x: Partial<TrainingLog>) => look({ settings: { tests }, logs: [2, 5, 9, 12].map((n) => run(n, { sessionId: 'los', ...x })) })
    expect(ids(easy({ hr: 175 }).better)).toContain('te-snel')
    expect(ids(easy({ minutes: 26 }).better)).toContain('te-snel')
    expect(ids(easy({ hr: 130, minutes: 38 }).good)).toContain('rustig')
    expect(ids(look({ logs: [2, 5, 9].map((n) => run(n, { hr: 175 })) }).better)).not.toContain('te-snel')
  })
  it('vergelijkt twee periodes', () => {
    const days = range(28).map((n) => ({ date: back(n), steps: n < 14 ? 9000 : 6000 }))
    const a = look({ days })
    expect([a.span, a.metrics.find((m) => m.id === 'stappen')]).toEqual([14, { id: 'stappen', label: 'Stappen per dag', now: '9.000', before: '6.000', verdict: 'beter' }])
  })
  it('geeft over gewicht en kcal geen oordeel', () => {
    const days = range(28).map((n) => ({ date: back(n), weight: 80 + n / 20, kcal: { totaal: n < 14 ? 1900 : 2100 } }))
    expect(look({ days }).metrics.filter((m) => ['gewicht', 'kcal'].includes(m.id)).map((m) => m.verdict)).toEqual([null, null])
  })
  it('noemt een verband pas bij genoeg dagen en een duidelijk verschil', () => {
    const make = (n: number) => range(n).map((i): DayCheck => ({ date: back(i), sleep: i % 2 ? 'slecht' : 'goed', legs: i % 2 ? 'zwaar' : 'fris' }))
    expect(look({ checks: make(10) }).links).toEqual(['Na een slechte nacht waren je benen 5 van 5 keer zwaar. Na een goede nacht 0 van 5 keer.'])
    expect(look({ checks: make(4) }).links).toEqual([])
    expect(look({ checks: range(10).map((i): DayCheck => ({ date: back(i), sleep: i % 2 ? 'slecht' : 'goed', legs: 'zwaar' })) }).links).toEqual([])
  })
  it('noemt pas na twee schemaweken iets over kracht', () => {
    const days = (d: string) => range(5).map((n) => ({ date: addDays(d, -n), water: 2500 }))
    expect(ids(look({ now: '2027-01-15', days: days('2027-01-15') }).better)).not.toContain('kracht')
    expect(ids(look({ days: days(now) }).better)).toContain('kracht')
  })
  it('telt km per week vanaf je eerste loop', () => {
    expect(look({ logs: [run(0), run(8), run(9)] }).weeks).toEqual([{ start: '2027-02-15', km: 10 }, { start: '2027-02-22', km: 0 }, { start: now, km: 5 }])
  })
  it('is ook helemaal in het Engels', () => {
    setLang('en')
    const days = range(28).map((n): DayLog => ({ date: back(n), steps: 3000, water: n % 2 ? 2500 : 500, noSweets: n % 2 === 0, supplements: [], kcal: { totaal: 1200 }, weight: 80, complaints: ['alcohol', 'stress', 'buik'] }))
    const checks = range(28).map((n): DayCheck => ({ date: back(n), sleep: n % 2 ? 'slecht' : 'goed', legs: n % 2 ? 'zwaar' : 'fris', pain: n < 4 ? 'ja' : 'nee' }))
    const { headline, summary, better, good, metrics, links, missing } = look({ days, checks, logs: [2, 5, 9, 12].map((n) => run(n, { feeling: 'zwaar', painAt: 'knie', pain: 'ja' })), settings: { tests } })
    const all = [headline, summary, ...[...better, ...good].flatMap((x) => [x.title, x.text, x.action ?? '']), ...metrics.flatMap((m) => [m.label, m.now]), ...links, ...missing]
    expect(all.length).toBeGreaterThan(30)
    expect(all.filter((x) => /\b(de|het|een|je|van|en|niet|geen|voor|naar|met|dagen?|keer)\b/i.test(x))).toEqual([])
  })
})
