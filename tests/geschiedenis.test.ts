import { expect, it } from 'vitest'
import { firstMonth, monthCells, monthSummary, nextMonth, previousMonth } from '../src/lib/geschiedenis'

const now = '2027-03-10'
const data = {
  logs: [{ id: 'a', date: '2027-03-02', sport: 'hardlopen' as const, minutes: 30, km: 4, feeling: 'goed' as const }, { id: 'b', date: '2027-03-02', sport: 'kracht' as const, minutes: 45, feeling: 'goed' as const }],
  checks: [{ date: '2026-12-27', sleep: 'goed' as const }],
  days: [{ date: '2027-03-01', water: 0 }, { date: '2027-03-03', water: 500 }],
}
it('zet elke maand goed neer, ook in de zomertijd en over het jaar heen', () => {
  const march = monthCells('2027-03')
  expect(march[0]).toBe('2027-03-01')
  expect(march).toHaveLength(31)
  expect(monthCells('2027-02')).toHaveLength(28)
  expect(monthCells('2026-12').indexOf('2026-12-01')).toBe(1)
  expect([nextMonth('2026-12'), nextMonth('2027-01'), previousMonth('2027-01')]).toEqual(['2027-01', '2027-02', '2026-12'])
})
it('begint bij je eerste invoer en vat de maand samen', () => {
  expect(firstMonth(data, now)).toBe('2026-12')
  expect(firstMonth({ logs: [], checks: [], days: [] }, now)).toBe('2027-03')
  expect(monthSummary(data, '2027-03', now)).toEqual({ days: 2, trainings: 2, km: 4 })
})
