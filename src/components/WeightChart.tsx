import { weightTrend } from '../lib/dagelijks'
import { daysBetween, formatShort } from '../lib/dates'
import { formatKm } from '../lib/format'
import { useStore } from '../store'
import { t } from '../lib/taal'

const W = 328
const H = 130

/** Metingen als stippen, met het gemiddelde over 7 dagen als lijn. */
export function WeightChart() {
  const { days, now } = useStore()
  const points = weightTrend(days, now)
  if (points.length < 2) return null
  const all = points.flatMap((p) => [p.weight, p.average])
  const low = Math.floor(Math.min(...all) - 0.5)
  const high = Math.ceil(Math.max(...all) + 0.5)
  const first = points[0]!
  const last = points.at(-1)!
  const span = Math.max(1, daysBetween(first.date, last.date))
  const x = (d: string) => 34 + (daysBetween(first.date, d) / span) * (W - 44)
  const y = (kg: number) => 8 + ((high - kg) / (high - low)) * (H - 34)
  return (
    <figure className="weight card">
      <figcaption><h2>{t('Gewicht', 'Weight')}</h2><p><strong>{formatKm(last.average)} kg</strong> {t('gemiddeld over 7 dagen', 'average over 7 days')}</p></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`Gemiddelde van ${formatKm(first.average)} naar ${formatKm(last.average)} kg tussen ${formatShort(first.date)} en ${formatShort(last.date)}`, `Average from ${formatKm(first.average)} to ${formatKm(last.average)} kg between ${formatShort(first.date)} and ${formatShort(last.date)}`)}>
        {[low, high].map((kg) => <g key={kg}><path className="axis" d={`M34 ${y(kg)}H${W - 10}`} /><text x="0" y={y(kg) + 4}>{kg}</text></g>)}
        {points.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.weight)} r="2.5" />)}
        <path className="line" d={`M${points.map((p) => `${x(p.date).toFixed(1)} ${y(p.average).toFixed(1)}`).join('L')}`} />
        <text x="34" y={H - 4}>{formatShort(first.date)}</text>
        <text x={W - 10} y={H - 4} textAnchor="end">{formatShort(last.date)}</text>
      </svg>
    </figure>
  )
}
