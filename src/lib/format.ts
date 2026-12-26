export const formatKm = (km: number) => km.toLocaleString('nl-NL', { maximumFractionDigits: 1 })

export const formatEuro = (n: number) =>
  `€${n.toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`

/** Leest "5,2" en "5.2". Geeft null bij een lege of ongeldige waarde. */
export function parseNumber(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  return Number(t)
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
