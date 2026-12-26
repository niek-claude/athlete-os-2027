import { locale, t } from './taal'

export const formatKm = (km: number) => km.toLocaleString(locale(), { maximumFractionDigits: 1 })

export const formatEuro = (n: number) =>
  `€${n.toLocaleString(locale(), { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`

export const formatWater = (ml: number) =>
  ml < 1000 ? `${ml} ml` : `${(ml / 1000).toLocaleString(locale(), { maximumFractionDigits: 2 })} l`

/** Leest "5,2" en "5.2". Geeft null bij een lege of ongeldige waarde. */
export function parseNumber(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  return Number(t)
}

/** Leest stappen: "8213", "8.213" of "8213,0". Geeft null bij iets anders. */
export function parseSteps(s: string): number | null {
  const t = s.trim().replace(/\s*(stappen|steps)$/i, '')
  const n = /^\d{1,3}([.,\s]\d{3})+$/.test(t) ? Number(t.replace(/\D/g, '')) : parseNumber(t)
  return n === null || n > 200_000 ? null : Math.round(n)
}

/** Kcal van een hele dag: een geheel getal tot 10.000. */
export const MAX_KCAL = 10_000
export function parseKcal(s: string): number | null {
  const text = s.replace(/\s*kcal$/i, '').trim().replace(/[.,](?=\d{3}$)/, '')
  return /^\d+$/.test(text) && Number(text) > 0 && Number(text) <= MAX_KCAL ? Number(text) : null
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Getal zoals je het in een invoerveld typt. */
export const inputNumber = (n: number | undefined) => (n === undefined ? '' : t(String(n).replace('.', ','), String(n)))
