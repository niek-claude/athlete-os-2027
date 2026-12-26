import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { createBackup, defaultSettings, parseBackup } from '../src/lib/backup'
import { loadAll, putCheck, putDay, putLog, putSettings, removeLog, replaceAll } from '../src/lib/db'
import { formatWater, parseNumber, parseSteps } from '../src/lib/format'
import { countsForGoal, longestPerWeek } from '../src/lib/logboek'
import { weekOf } from '../src/lib/plan'
import type { AppData, TrainingLog } from '../src/lib/types'

const log: TrainingLog = { id: 'a', date: '2027-01-05', sport: 'hardlopen', minutes: 20, km: 2.5, feeling: 'goed', note: 'voorbeeld', sessionId: 'w1-a' }
const data: AppData = {
  logs: [log],
  checks: [{ date: '2027-01-05', sleep: 'goed', legs: 'fris', pain: 'nee', sick: 'nee' }],
  days: [{ date: '2027-01-05', steps: 7600, water: 1250, commute: true, food: 'banaan vooraf' }],
  settings: { ...defaultSettings, answers: { feb: 'nee' }, raceEdits: { polen: { price: 45, status: 'ingeschreven' } }, welcomed: true },
}

describe('opslag', () => {
  it('bewaart, wijzigt en verwijdert', async () => {
    expect(await loadAll()).toEqual({ logs: [], checks: [], days: [], settings: defaultSettings })
    await putLog(log)
    await putLog({ ...log, minutes: 25 })
    await putCheck(data.checks[0]!)
    await putDay(data.days[0]!)
    await putSettings(data.settings)
    expect(await loadAll()).toEqual({ ...data, logs: [{ ...log, minutes: 25 }] })
    await removeLog('a')
    expect((await loadAll()).logs).toEqual([])
  })
  it('zet een back-up volledig terug', async () => {
    await putLog({ ...log, id: 'oud' })
    await replaceAll(parseBackup(createBackup(data)))
    expect(await loadAll()).toEqual(data)
  })
})

describe('import', () => {
  const broken = (change: (x: any) => void) => {
    const x = JSON.parse(createBackup(data))
    change(x)
    return () => parseBackup(JSON.stringify(x))
  }
  it('weigert verkeerde bestanden', () => {
    expect(() => parseBackup('hoi')).toThrow(/geen JSON/)
    expect(() => parseBackup('{}')).toThrow(/deze app/)
    expect(broken((x) => (x.version = 9))).toThrow(/andere versie/)
    expect(broken((x) => (x.data.logs[0].date = '2027-02-30'))).toThrow(/training/)
    expect(broken((x) => (x.data.logs[0].minutes = '20'))).toThrow(/training/)
    expect(broken((x) => delete x.data.checks)).toThrow(/ontbreken/)
  })
  it('leest een oude back-up zonder water en weigert onzin', () => {
    const x = JSON.parse(createBackup(data))
    delete x.data.settings.waterGoal
    delete x.data.days[0].water
    expect(parseBackup(JSON.stringify(x)).settings.waterGoal).toBe(2500)
    expect(broken((y) => (y.data.days[0].water = -5))).toThrow(/dag/)
    expect([750, 1000, 1250].map(formatWater)).toEqual(['750 ml', '1 l', '1,25 l'])
  })
  it('laat onbekende instellingen weg', () => {
    const s = parseBackup(createBackup({ ...data, settings: { ...data.settings, days: { easy: [1, 1], long: 6, strength: [0, 4] }, theme: 'roze' as never } })).settings
    expect(s.days).toEqual(defaultSettings.days)
    expect(s.theme).toBe('systeem')
  })
})

describe('jaardoel en invoer', () => {
  it('telt trainingen van minimaal 20 minuten in 2027', () => {
    expect(countsForGoal(log, false)).toBe(true)
    expect(countsForGoal({ ...log, minutes: 19 }, false)).toBe(false)
    expect(countsForGoal({ ...log, date: '2026-12-31' }, false)).toBe(false)
    expect(countsForGoal({ ...log, date: '2028-01-01' }, false)).toBe(false)
  })
  it('telt kracht alleen mee als je dat instelt', () => {
    expect(countsForGoal({ ...log, sport: 'kracht' }, false)).toBe(false)
    expect(countsForGoal({ ...log, sport: 'kracht' }, true)).toBe(true)
  })
  it('kiest per week de langste loop en slaat andere sporten over', () => {
    const logs = [log, { ...log, id: 'b', date: '2027-01-10', km: 3 }, { ...log, id: 'c', sport: 'fietsen' as const, km: 30 }, { ...log, id: 'd', date: '2027-01-12', km: 2 }]
    expect(longestPerWeek(logs, weekOf).map((l) => l.id)).toEqual(['b', 'd'])
  })
  it('leest stappen zoals je ze typt of plakt', () => {
    for (const s of ['8213', '8.213', '8,213', '8 213', '8213,0', '8213.4', ' 8213 stappen\n']) expect(parseSteps(s), s).toBe(8213)
    for (const s of ['', 'hoi', '-5', '8213\n4000', '9999999']) expect(parseSteps(s), s).toBeNull()
  })
  it('leest een komma als decimaal', () => {
    expect(parseNumber('5,2')).toBe(5.2)
    expect(parseNumber('5.2')).toBe(5.2)
    for (const s of ['', 'x', '-3', '1,2,3']) expect(parseNumber(s)).toBeNull()
  })
})
