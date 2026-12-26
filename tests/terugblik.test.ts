import { describe, expect, it } from 'vitest'
import { defaultSettings, readSettings } from '../src/lib/backup'
import { addDays } from '../src/lib/dates'
import { backupDue } from '../src/lib/export'
import { parseKcal } from '../src/lib/format'
import { weekScore } from '../src/lib/score'
import { currentFocus, reviewWeek, weekReview } from '../src/lib/terugblik'
import type { AppData } from '../src/lib/types'

const week = '2027-03-01' // maandag
const sunday = '2027-03-07'
const day = (i: number, over: object) => ({ date: addDays(week, i), ...over })
const data: AppData = {
  settings: defaultSettings,
  logs: [{ id: 'a', date: week, sport: 'hardlopen', minutes: 30, km: 4.5, feeling: 'goed' }, { id: 'b', date: sunday, sport: 'kracht', minutes: 45, feeling: 'goed' }],
  checks: [day(0, { sleep: 'slecht' }), day(1, { sleep: 'slecht', pain: 'ja' })] as AppData['checks'],
  days: [day(0, { water: 2500, steps: 3000 }), day(1, { water: 2600, steps: 4000 }), day(2, { water: 2500, steps: 9000 }), day(6, { water: 100 })],
}

describe('weekterugblik', () => {
  it('komt zondag vanaf 17 uur, en maandag en dinsdag nog als je hem miste', () => {
    expect(reviewWeek(data, sunday, 16)).toBeNull()
    expect(reviewWeek(data, sunday, 17)).toBe(week)
    expect(reviewWeek(data, '2027-03-09', 8)).toBe(week)
    expect(reviewWeek(data, '2027-03-10', 8)).toBeNull()
    expect(reviewWeek({ ...data, settings: { ...defaultSettings, review: { week, focus: 'water' } } }, sunday, 20)).toBeNull()
    expect(reviewWeek({ ...data, logs: [], days: [], checks: [] }, sunday, 20)).toBeNull()
  })
  it('noemt eerst wat goed ging en geeft keuzes die passen bij wat opviel', () => {
    const r = weekReview(data, week, sunday)
    expect(r.good).toEqual(['2 trainingen, samen 4,5 km gelopen', 'Water: 3 van 3 dagen'])
    expect(r.noticed).toEqual(['Pijn: 1 dag', 'Slecht geslapen: 2 dagen', 'Stappen: 1 van 2 dagen'])
    expect(r.options).toEqual(['slaap', 'steps', 'doorgaan'])
  })
  it('telt op maandag de hele vorige week mee', () => {
    expect(weekReview(data, week, '2027-03-08').good).toContain('Water: 3 van 4 dagen')
  })
  it('laat je keuze alleen de week erna zien', () => {
    const settings = { ...defaultSettings, review: { week, focus: 'water' as const } }
    const at = (now: string) => currentFocus({ checks: [], settings }, weekScore([{ date: '2027-03-08', water: 2500 }], [], now, settings), now)
    expect(at('2027-03-09')).toEqual({ label: 'Water drinken', done: 1 })
    expect(at(sunday)).toBeNull()
    expect(at('2027-03-15')).toBeNull()
  })
})

describe('back-up en kcal', () => {
  it('herinnert na 30 dagen, of op de dag die je afsprak', () => {
    expect(backupDue({ ...data, logs: [], days: [], checks: [] }, sunday)).toBe(false)
    expect(backupDue(data, addDays(week, 29))).toBe(false)
    expect(backupDue(data, addDays(week, 30))).toBe(true)
    expect(backupDue({ ...data, settings: { ...defaultSettings, backupDue: '2027-05-01' } }, '2027-04-30')).toBe(false)
  })
  it('bewaart keuze en datum in een back-up en weigert onzin', () => {
    expect(readSettings({ review: { week, focus: 'slaap' }, backupDue: sunday })).toMatchObject({ review: { week, focus: 'slaap' }, backupDue: sunday })
    expect(readSettings({ review: { week, focus: 'x' }, backupDue: 'x' })).toEqual(defaultSettings)
  })
  it('leest een dagtotaal', () => {
    expect(['2100', '2.100', '2100 kcal', '', '0', '12,5', '20000'].map(parseKcal)).toEqual([2100, 2100, 2100, null, null, null, null])
  })
})
