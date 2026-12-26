import type { Race } from '../lib/types'
import { t } from '../lib/taal'

/**
 * De 12 lopen van 2027. Pas hier de standaardwaarden aan.
 * Wijzigingen die je in de app maakt, staan los hiervan op je telefoon.
 */
export const RACES: Race[] = [
  { id: 'parkrun-jan', name: 'Parkrun Amsterdamse Bos', date: '2027-01-30', km: 5, price: 0, kind: 'weg', get dateNote() { return t('zaterdag 9.00 uur', 'Saturday 9:00') } },
  { id: 'diemercross', name: 'DiemerCross', date: '2027-02-14', km: 5, price: 12, kind: 'weg', get priceNote() { return t('bedrag geschat', 'estimated amount') } },
  { id: 'amstelveen', name: 'Lentemarathon Amstelveen', date: '2027-03-21', km: 10, price: 32, kind: 'weg' },
  { id: 'amersfoort', name: 'Amersfoort', date: '2027-04-04', km: 10, price: 30, kind: 'weg' },
  { id: 'bijlmer', name: 'Bijlmer Run', date: '2027-05-15', km: 21.1, price: 40, kind: 'weg', goal: true, flag: 'Bijlmer', get note() { return t('limiet 2.30 uur', '2:30 h limit') } },
  { id: 'hooge-vuursche', name: 'Hooge Vuursche Trail', date: '2027-06-12', km: 13, price: 27.5, kind: 'trail', get note() { return t('eerste trail', 'first trail run') } },
  { id: 'amerongen', name: 'Amerongse Berg Trail', date: '2027-07-11', km: 17, price: 31.5, kind: 'trail', get note() { return t('12 km kan ook', '12 km is an option too') } },
  { id: 'polen', get name() { return t('Mała Rycerzowa, Polen', 'Mała Rycerzowa, Poland') }, date: '2027-08-08', km: 20.7, price: 40, kind: 'trail', goal: true, get flag() { return t('Polen', 'Poland') }, get note() { return t('1.150 meter omhoog, limiet 5 uur', '1,150 metres of climbing, 5 h limit') }, get priceNote() { return t('bedrag geschat', 'estimated amount') } },
  { id: 'damloop', name: 'Dam tot Damloop', date: '2027-09-19', km: 16.1, price: 39, kind: 'weg', get note() { return t('rustig lopen', 'run easy') }, get priceNote() { return t('prijs van 2026', '2026 price') } },
  { id: 'eindhoven', name: 'Marathon Eindhoven', date: '2027-10-10', km: 42.2, price: 115, kind: 'weg', goal: true, flag: 'Eindhoven', get priceNote() { return t('hoogste prijs van 2026', 'highest 2026 price') } },
  { id: 'parkrun-nov', name: 'Parkrun', date: '2027-11-27', km: 5, price: 0, kind: 'weg', get note() { return t('herstel', 'recovery') } },
  { id: 'bruggenloop', name: 'Bruggenloop Rotterdam', date: '2027-12-12', km: 15, price: 44, kind: 'weg', get dateNote() { return t('datum nog niet bevestigd', 'date not confirmed yet') }, get priceNote() { return t('prijs van 2026', '2026 price') } },
]
