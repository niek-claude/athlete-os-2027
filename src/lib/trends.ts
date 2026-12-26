import { STEP_GOAL } from '../data/schema'
import { COMPLAINTS, THEMES, TREND_DAYS, TREND_MIN, type Theme } from '../data/themas'
import { PROTEIN_MEALS, totalKcal } from './dagelijks'
import { addDays, formatDay, formatShort } from './dates'
import { formatKm, formatWater } from './format'
import { FEELINGS, sportLabel } from './logboek'
import { weekOf, type Plan } from './plan'
import type { AppData, DayLog, ISODate } from './types'

export interface Trend {
  theme: Theme
  dates: ISODate[]
}

/** Noemt de tekst het thema echt? "Geen last van mijn kuit" telt niet mee. */
export function mentions(text: string, theme: Theme): boolean {
  return text.split(/[.,;!?\n]|\bmaar\b/i).some((part) => {
    const match = theme.words.exec(part)
    if (!match) return false
    const around = part.slice(0, match.index)
    return !/\b(geen|niet|zonder|nooit|nergens)\b/i.test(around) && !/^\W*(is |zijn |was |waren )?(weg|over|voorbij)\b/i.test(part.slice(match.index + match[0].length))
  })
}

/** Klachten die uit je cijfers blijken. Een leeg veld telt nooit als klacht. */
function fromNumbers(d: DayLog): string[] {
  const kcal = totalKcal(d)
  const allMeals = PROTEIN_MEALS.every((m) => d.kcal?.[m.id])
  return [
    d.steps !== undefined && d.steps < STEP_GOAL && 'stappen',
    d.noSweets === false && 'snoep',
    d.water !== undefined && d.water < LOW_WATER && 'water',
    ((allMeals && kcal! < LOW_KCAL) || (d.protein !== undefined && d.protein.length <= 1)) && 'voeding',
  ].filter((x) => x !== false)
}
/** Ruim onder je doel: pas dan is het een signaal. */
const LOW_WATER = 1500
const LOW_KCAL = 1600

type TrendInput = Pick<AppData, 'days' | 'logs' | 'checks'>

/** Thema's die in de laatste twee weken op minstens drie dagen terugkomen. Je lijf eerst, dan vaakst. */
export function findTrends({ days, logs, checks }: TrendInput, now: ISODate): Trend[] {
  const from = addDays(now, 1 - TREND_DAYS)
  const recent = <T extends { date: ISODate }>(list: T[]) => list.filter((x) => x.date >= from && x.date <= now)
  const texts = [...recent(days), ...recent(logs)].flatMap((x) => (x.note ? [{ date: x.date, text: x.note }] : []))
  // Vandaag is nog niet af, dus cijfers tellen pas vanaf gisteren.
  const reported = recent(days).flatMap((d) => [...(d.complaints ?? []), ...(d.date < now ? fromNumbers(d) : [])].map((id) => ({ id, date: d.date })))
  return THEMES.map((theme) => {
    const dates = new Set(texts.filter((t) => mentions(t.text, theme)).map((t) => t.date))
    reported.filter((r) => r.id === theme.id).forEach((r) => dates.add(r.date))
    for (const c of recent(checks)) {
      if ((theme.id === 'pijn' && c.pain === 'ja') || (theme.id === 'moe' && c.legs === 'zwaar') || (theme.id === 'slaap' && c.sleep === 'slecht')) dates.add(c.date)
    }
    return { theme, dates: [...dates].sort() }
  }).filter((t) => t.dates.length >= TREND_MIN).sort((a, b) => Number(b.theme.lighter ?? false) - Number(a.theme.lighter ?? false) || b.dates.length - a.dates.length)
}

/** Overzicht van vier weken om zelf met Claude te delen. Verlaat het toestel alleen als jij het plakt. */
export function buildReport(data: TrendInput, plan: Plan, now: ISODate): string {
  const from = addDays(now, -27)
  const inRange = <T extends { date: ISODate }>(list: T[]) => list.filter((x) => x.date >= from && x.date <= now).sort((a, b) => a.date.localeCompare(b.date))
  const lines = [
    `Mijn Athlete OS, ${formatDay(from)} t/m ${formatDay(now)}.`,
    'Zoek trends en verbeter mijn aanpak en training. Zie je een wens of ergernis over de app, verbeter dan ook de app.',
    '', 'SCHEMA (lange loop)',
    ...plan.weeks.filter((w) => w.end >= from && w.week <= weekOf(now) + 2).map((w) => `Week ${w.week}: ${formatKm(w.longKm)} km${w.longKm < w.originalKm ? ` (was ${formatKm(w.originalKm)})` : ''}${w.adjustment ? ` - ${w.adjustment.text}` : ''}`),
    '', 'TRAININGEN',
    ...inRange(data.logs).map((l) => `${formatShort(l.date)}: ${sportLabel(l.sport)}, ${l.minutes} min${l.km ? `, ${formatKm(l.km)} km` : ''}, ${FEELINGS.find((f) => f.id === l.feeling)!.label.toLowerCase()}${l.note ? ` - ${l.note}` : ''}`),
    '', 'DAGCHECK (alleen wat minder was)',
    ...inRange(data.checks).flatMap((c) => {
      const bad = [c.sleep === 'slecht' && 'slecht geslapen', c.legs === 'zwaar' && 'zware benen', c.pain === 'ja' && 'pijn', c.sick && c.sick !== 'nee' && c.sick].filter(Boolean)
      return bad.length ? [`${formatShort(c.date)}: ${bad.join(', ')}`] : []
    }),
    '', 'DAGEN',
    ...inRange(data.days).flatMap((d) => {
      const kcal = totalKcal(d)
      const parts = [d.weight && `${formatKm(d.weight)} kg`, kcal !== null && `${kcal} kcal`, d.water && `${formatWater(d.water)} water`, d.steps !== undefined && `${d.steps} stappen`, d.noSweets === false && 'gesnoept', d.protein && `eiwit bij ${d.protein.length} van 3`, d.supplements && `${d.supplements.length} van 3 supplementen`, d.complaints?.length && `klachten: ${COMPLAINTS.filter((c) => d.complaints!.includes(c.id)).map((c) => c.label.toLowerCase()).join(' + ')}`, d.food && `eten: ${d.food}`, d.note && `dagboek: ${d.note}`].filter(Boolean)
      return parts.length ? [`${formatShort(d.date)}: ${parts.join(', ')}`] : []
    }),
    '', 'TRENDS VOLGENS DE APP',
    ...findTrends(data, now).map((t) => `${t.theme.label}: ${t.dates.map(formatShort).join(', ')}`),
  ]
  return lines.join('\n')
}
