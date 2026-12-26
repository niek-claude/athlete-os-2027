import { useState } from 'react'
import { PLAN_START, WEEKS } from '../data/schema'
import { daysBetween, formatDate } from '../lib/dates'
import { formatKm } from '../lib/format'
import { longestPerWeek } from '../lib/logboek'
import { PLAN_END, weekOf } from '../lib/plan'
import type { ISODate } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

const W = 360
const H = 236
const TOP = 46
const BASE = 212
const MAX_KM = 45
const MONTHS = ['j', 'f', 'm', 'a', 'm', 'j', 'j', 'a', 's', 'o', 'n', 'd']

const x = (d: ISODate) => ((daysBetween(PLAN_START, d) + 0.5) / (WEEKS * 7)) * W
const y = (km: number) => BASE - (Math.min(km, MAX_KM) / MAX_KM) * (BASE - TOP)

export function YearChart() {
  const { plan, logs, now } = useStore()
  const [picked, setPicked] = useState<number | null>(null)
  const week = picked ?? Math.min(WEEKS, Math.max(1, weekOf(now)))
  const w = plan.weeks[week - 1]!

  const points = plan.weeks.map((p) => {
    const long = p.races.length ? p.races.reduce((a, b) => (b.runKm > a.runKm ? b : a)) : p.sessions.find((s) => s.kind === 'lang')
    return { x: x(long?.date ?? p.end), y: y(p.longKm) }
  })
  const changed = plan.weeks.some((p) => p.longKm !== p.originalKm)
  const original = points.map((p, i) => `${p.x.toFixed(1)} ${y(plan.weeks[i]!.originalKm).toFixed(1)}`).join('L')
  const crest = points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')
  const runs = longestPerWeek(logs, weekOf).filter((l) => l.date >= PLAN_START && l.date <= PLAN_END)
  const flags = plan.races.filter((r) => r.goal && r.status !== 'niet')
  const inPlan = now >= PLAN_START && now <= PLAN_END
  const todayX = Math.min(W - 1, Math.max(1, x(now)))
  const best = runs.find((l) => weekOf(l.date) === week)?.km ?? 0
  const sel = points[week - 1]!

  return (
    <figure className="year">
      <div className="year-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`Je jaar als berglandschap. De hoogte is de lange loop per week. Hoogste punt: ${formatKm(Math.max(...plan.weeks.map((p) => p.longKm)))} km.`, `Your year as a mountain range. The height is the long run per week. Highest point: ${formatKm(Math.max(...plan.weeks.map((p) => p.longKm)))} km.`)}>
          <defs>
            <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#32163c" />
              <stop offset=".5" stopColor="#7d3a60" />
              <stop offset="1" stopColor="#e58e6f" />
            </linearGradient>
            <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4a2350" />
              <stop offset="1" stopColor="#1f0f26" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="url(#dusk)" />
          {[10, 20, 30, 40].map((km) => (
            <g key={km}>
              <path className="grid" d={`M0 ${y(km)}H${W}`} />
              <text x="4" y={y(km) - 3}>{km} km</text>
            </g>
          ))}
          <path fill="url(#rock)" d={`M0 ${H}V${y(2)}L${crest}L${W} ${points.at(-1)!.y}V${H}z`} />
          <path className="crest" d={`M0 ${y(2)}L${crest}L${W} ${points.at(-1)!.y}`} />
          {changed && <path className="original" d={`M${original}`} />}
          {MONTHS.map((m, i) => <text key={i} className="month" x={x(`2027-${String(i + 1).padStart(2, '0')}-15`)} y={H - 8}>{m}</text>)}
          <path className="today" d={`M${todayX} ${TOP - 22}V${H - 24}`} />
          <text className="today-label" x={Math.min(W - 6, todayX + 5)} y={TOP - 13} textAnchor={todayX > W - 60 ? 'end' : 'start'} dx={todayX > W - 60 ? -8 : 0}>
            {inPlan ? t('vandaag', 'today') : now < PLAN_START ? 'week 1' : t('klaar', 'done')}
          </text>
          {flags.map((r) => {
            const fx = x(r.date)
            const fy = y(r.runKm)
            return (
              <g key={r.id} className="flag">
                <path className="pole" d={`M${fx} ${fy}V${fy - 26}`} />
                <path className="cloth" d={`M${fx} ${fy - 26}l15 5-15 5z`} />
                <text x={fx} y={fy - 31}>{r.flag}</text>
              </g>
            )
          })}
          {runs.map((l) => <circle key={l.id} className="run" cx={x(l.date)} cy={y(l.km)} r="4" />)}
          {picked && <circle className="picked" cx={sel.x} cy={sel.y} r="6" />}
        </svg>
        <input type="range" min={1} max={WEEKS} value={week} aria-label={t('Bekijk een week', 'View a week')} aria-valuetext={`Week ${week}, ${formatKm(w.longKm)} km`} onChange={(e) => setPicked(Number(e.target.value))} />
      </div>
      <figcaption>
        <p className="legend"><span className="key-plan">{t('schema', 'plan')}</span>{changed && <span className="key-original">{t('oorspronkelijk', 'original')}</span>}<span className="key-run">{t('jouw langste loop', 'your longest run')}</span></p>
        <p aria-live="polite">
          <strong>Week {week}: {formatKm(w.longKm)} km</strong> {w.races.map((r) => r.name).join(', ') || t('lange loop', 'long run')}
          <br /><span className="muted">{formatDate(w.start)} {t('t/m', 'to')} {formatDate(w.end)}{best > 0 && t(`, jouw langste: ${formatKm(best)} km`, `, your longest: ${formatKm(best)} km`)}</span>
        </p>
        <p className="muted">{t('Schuif over de bergen om een week te bekijken.', 'Slide across the mountains to view a week.')}</p>
      </figcaption>
    </figure>
  )
}
