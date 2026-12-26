import { describe, expect, it } from 'vitest'
import { advise, painDays } from '../src/lib/advies'
import { addDays } from '../src/lib/dates'
import type { DayCheck } from '../src/lib/types'

const ok: DayCheck = { date: '2027-02-10', sleep: 'goed', legs: 'fris', pain: 'nee', sick: 'nee' }
const get = (over: Partial<DayCheck>, history: DayCheck[] = []) => advise({ ...ok, ...over }, history, true)

describe('advies', () => {
  it('stuurt bij koorts naar de huisarts, ook als de rest nog leeg is', () => {
    expect(get({ sick: 'koorts' })).toMatchObject({ level: 'stop', title: 'Niet trainen' })
    expect(advise({ date: ok.date, sick: 'koorts' }, [], true)?.text).toMatch(/huisarts/)
  })
  it('laat je bij ziekte niet trainen', () => expect(get({ sick: 'ziek' })?.level).toBe('stop'))
  it('laat ziekte voor pijn gaan', () => expect(get({ sick: 'ziek', pain: 'ja' })?.title).toBe('Niet trainen'))
  it('laat je bij pijn niet lopen', () => expect(get({ pain: 'ja' })).toMatchObject({ level: 'stop', title: 'Niet lopen' }))
  it('geeft bij twee mindere signalen rust of 20 minuten wandelen', () => {
    expect(get({ sleep: 'slecht', legs: 'zwaar' })).toMatchObject({ level: 'rust', text: expect.stringContaining('20 minuten') })
  })
  it('maakt het bij één minder signaal korter en rustig', () => {
    expect(get({ sleep: 'slecht' })?.level).toBe('rustig')
    expect(get({ legs: 'zwaar' })?.level).toBe('rustig')
  })
  it('laat je gaan als alles goed is', () => expect(get({})?.level).toBe('gaan'))
  it('wacht tot de check compleet is', () => {
    expect(advise(undefined, [], true)).toBeNull()
    expect(advise({ date: ok.date, sleep: 'goed' }, [], true)).toBeNull()
  })

  const pain = (...ago: number[]): DayCheck[] => ago.map((n) => ({ ...ok, date: addDays(ok.date, -n), pain: 'ja' }))
  it('stuurt je na een week pijn naar fysio of huisarts', () => {
    expect(get({ pain: 'ja' }, pain(1, 2, 4, 5))?.extra).toBeUndefined()
    expect(get({ pain: 'ja' }, pain(1, 3, 5, 6))?.extra).toMatch(/fysio of huisarts/)
  })
  it('begint opnieuw na een dag zonder pijn of een lang gat', () => {
    expect(painDays({ ...ok, pain: 'ja' }, [...pain(1, 5, 6, 7), { ...ok, date: addDays(ok.date, -3) }])).toBe(2)
    expect(painDays({ ...ok, pain: 'ja' }, pain(10, 11))).toBe(1)
  })
})
