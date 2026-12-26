import { COMPLAINTS, THEMES, TREND_DAYS, type Theme } from '../data/themas'
import { defaultSettings } from './backup'
import { PROTEIN_MEALS, totalKcal } from './dagelijks'
import { addDays, formatDay, formatShort } from './dates'
import { formatKm, formatWater } from './format'
import { FEELINGS, sportLabel } from './logboek'
import { weekOf, type Plan } from './plan'
import type { AppData, DayLog, ISODate, Settings } from './types'
import { t } from './taal'

export interface Trend {
  theme: Theme
  dates: ISODate[]
}

/** Noemt de tekst het thema echt? "Geen last van mijn kuit" telt niet mee. */
export function mentions(text: string, theme: Theme): boolean {
  return text.split(/[.,;!?\n]|\b(?:maar|but)\b/i).some((part) => {
    const match = theme.words.exec(part)
    if (!match) return false
    const around = part.slice(0, match.index)
    return !/\b(geen|niet|zonder|nooit|nergens|no|not|without|never|isn't|wasn't)\b/i.test(around) && !/^\W*(is |zijn |was |waren |are |were )?(weg|over|voorbij|gone|better)\b/i.test(part.slice(match.index + match[0].length))
  })
}

/** Klachten die uit je cijfers blijken. Een leeg veld telt nooit als klacht. */
function fromNumbers(d: DayLog, { track, stepGoal, waterGoal, kcalGoal }: TrendPrefs): string[] {
  const kcal = totalKcal(d)
  const allMeals = PROTEIN_MEALS.every((m) => d.kcal?.[m.id])
  return [
    track.steps && d.steps !== undefined && d.steps < stepGoal && 'stappen',
    track.sweets && d.noSweets === false && 'snoep',
    track.water && d.water !== undefined && d.water < waterGoal * LOW_WATER && 'water',
    ((track.kcal && allMeals && kcal! < kcalGoal * LOW_KCAL) || (track.protein && d.protein !== undefined && d.protein.length <= 1)) && 'voeding',
  ].filter((x) => x !== false)
}
/** Ruim onder je doel: pas dan is het een signaal. */
const LOW_WATER = 0.6
const LOW_KCAL = 0.8

type TrendPrefs = Pick<Settings, 'track' | 'stepGoal' | 'waterGoal' | 'kcalGoal' | 'trendMin'>

type TrendInput = Pick<AppData, 'days' | 'logs' | 'checks'>

/** Thema's die in de laatste twee weken op genoeg dagen terugkomen. Je lijf eerst, dan vaakst. */
export function findTrends({ days, logs, checks }: TrendInput, now: ISODate, prefs: TrendPrefs = defaultSettings): Trend[] {
  const from = addDays(now, 1 - TREND_DAYS)
  const recent = <T extends { date: ISODate }>(list: T[]) => list.filter((x) => x.date >= from && x.date <= now)
  const texts = [...recent(days), ...recent(logs)].flatMap((x) => (x.note ? [{ date: x.date, text: x.note }] : []))
  // Vandaag is nog niet af, dus cijfers tellen pas vanaf gisteren.
  const reported = recent(days).flatMap((d) => [...(d.complaints ?? []), ...(d.date < now ? fromNumbers(d, prefs) : [])].map((id) => ({ id, date: d.date })))
  return THEMES.map((theme) => {
    const dates = new Set(texts.filter((t) => mentions(t.text, theme)).map((t) => t.date))
    reported.filter((r) => r.id === theme.id).forEach((r) => dates.add(r.date))
    for (const c of recent(checks)) {
      if ((theme.id === 'pijn' && c.pain === 'ja') || (theme.id === 'moe' && c.legs === 'zwaar') || (theme.id === 'slaap' && c.sleep === 'slecht')) dates.add(c.date)
    }
    return { theme, dates: [...dates].sort() }
  }).filter((t) => t.dates.length >= prefs.trendMin).sort((a, b) => Number(b.theme.lighter ?? false) - Number(a.theme.lighter ?? false) || b.dates.length - a.dates.length)
}

/** Overzicht van vier weken om zelf met Claude te delen. Verlaat het toestel alleen als jij het plakt. */
export function buildReport(data: TrendInput, plan: Plan, now: ISODate, prefs: TrendPrefs = defaultSettings): string {
  const from = addDays(now, -27)
  const inRange = <T extends { date: ISODate }>(list: T[]) => list.filter((x) => x.date >= from && x.date <= now).sort((a, b) => a.date.localeCompare(b.date))
  const lines = [
    t(`Mijn Athlete OS, ${formatDay(from)} t/m ${formatDay(now)}.`, `My Athlete OS, ${formatDay(from)} to ${formatDay(now)}.`),
    t('Zoek trends en verbeter mijn aanpak en training. Zie je een wens of ergernis over de app, verbeter dan ook de app.', 'Look for trends and improve my approach and training. If you see a wish or annoyance about the app, improve the app too.'),
    '', t('SCHEMA (lange loop)', 'PLAN (long run)'),
    ...plan.weeks.filter((w) => w.end >= from && w.week <= weekOf(now) + 2).map((w) => `Week ${w.week}: ${formatKm(w.longKm)} km${w.longKm < w.originalKm ? ` (${t('was', 'was')} ${formatKm(w.originalKm)})` : ''}${w.adjustment ? ` - ${w.adjustment.text}` : ''}`),
    '', t('TRAININGEN', 'SESSIONS'),
    ...inRange(data.logs).map((l) => `${formatShort(l.date)}: ${sportLabel(l.sport)}, ${l.minutes} min${l.km ? `, ${formatKm(l.km)} km` : ''}, ${FEELINGS.find((f) => f.id === l.feeling)!.label.toLowerCase()}${l.note ? ` - ${l.note}` : ''}`),
    '', t('DAGCHECK (alleen wat minder was)', 'DAILY CHECK (only what was off)'),
    ...inRange(data.checks).flatMap((c) => {
      const bad = [c.sleep === 'slecht' && t('slecht geslapen', 'slept badly'), c.legs === 'zwaar' && t('zware benen', 'heavy legs'), c.pain === 'ja' && t('pijn', 'pain'), c.sick && c.sick !== 'nee' && (c.sick === 'ziek' ? t('ziek', 'ill') : t('koorts', 'fever'))].filter(Boolean)
      return bad.length ? [`${formatShort(c.date)}: ${bad.join(', ')}`] : []
    }),
    '', t('DAGEN', 'DAYS'),
    ...inRange(data.days).flatMap((d) => {
      const kcal = totalKcal(d)
      const parts = [d.weight && `${formatKm(d.weight)} kg`, kcal !== null && `${kcal} kcal`, d.water && `${formatWater(d.water)} ${t('water', 'of water')}`, d.steps !== undefined && `${d.steps} ${t('stappen', 'steps')}`, d.noSweets === false && t('gesnoept', 'had sweets'), d.protein && t(`eiwit bij ${d.protein.length} van 3`, `protein at ${d.protein.length} of 3`), d.supplements && `${d.supplements.length} ${t('supplementen', 'supplements')}`, d.complaints?.length && `${t('klachten', 'complaints')}: ${COMPLAINTS.filter((c) => d.complaints!.includes(c.id)).map((c) => c.label.toLowerCase()).join(' + ')}`, d.food && `${t('eten', 'food')}: ${d.food}`, d.note && `${t('dagboek', 'diary')}: ${d.note}`].filter(Boolean)
      return parts.length ? [`${formatShort(d.date)}: ${parts.join(', ')}`] : []
    }),
    '', t('TRENDS VOLGENS DE APP', 'TRENDS ACCORDING TO THE APP'),
    ...findTrends(data, now, prefs).map((t) => `${t.theme.label}: ${t.dates.map(formatShort).join(', ')}`),
  ]
  return lines.join('\n')
}
