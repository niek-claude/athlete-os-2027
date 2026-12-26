import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, formatDay, isISODate, relativeDay, today, weekday } from '../src/lib/dates'

describe('datums', () => {
  it('neemt vandaag uit Amsterdam, niet uit UTC', () => {
    expect(today(new Date('2027-01-04T23:30:00Z'))).toBe('2027-01-05') // wintertijd, +1
    expect(today(new Date('2027-07-10T22:30:00Z'))).toBe('2027-07-11') // zomertijd, +2
    expect(today(new Date('2027-07-10T21:30:00Z'))).toBe('2027-07-10')
  })
  it('telt goed over de zomer- en wintertijd en het jaar heen', () => {
    expect(addDays('2027-03-27', 1)).toBe('2027-03-28')
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(daysBetween('2027-10-30', '2027-11-01')).toBe(2)
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
  })
  it('kent de weekdagen', () => {
    expect(weekday('2027-01-04')).toBe(0)
    expect(formatDay('2027-10-10')).toBe('zondag 10 oktober')
    expect(formatDay('2027-05-15')).toBe('zaterdag 15 mei')
  })
  it('keurt onmogelijke datums af', () => {
    expect(isISODate('2027-02-28')).toBe(true)
    for (const d of ['2027-02-30', '2027-13-01', '28-02-2027', '', null]) expect(isISODate(d)).toBe(false)
  })
  it('schrijft relatieve dagen', () => {
    expect(relativeDay('2027-01-05', '2027-01-04')).toBe('morgen')
    expect(relativeDay('2027-01-08', '2027-01-04')).toBe('over 4 dagen')
  })
})
