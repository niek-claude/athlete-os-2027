import { useMemo } from 'react'
import { LighterButton } from '../components/LighterButton'
import { WeightChart } from '../components/WeightChart'
import { disclaimer } from '../lib/advies'
import { ANALYSIS_MIN, analyse, type Analysis, type Insight, type Metric } from '../lib/analyse'
import { formatShort } from '../lib/dates'
import { formatKm } from '../lib/format'
import { t } from '../lib/taal'
import { useStore } from '../store'

const MORE = 3
const VERDICT: Record<NonNullable<Metric['verdict']>, () => string> = {
  beter: () => t('Beter', 'Better'),
  minder: () => t('Minder', 'Worse'),
  gelijk: () => t('Gelijk', 'Same'),
}

/** Eén pagina met wat je trainer zou opmerken. */
export function Analyse() {
  const { logs, checks, days, settings, plan, now } = useStore()
  const a = useMemo(() => analyse({ logs, checks, days, settings }, plan, now), [logs, checks, days, settings, plan, now])
  const [first, ...rest] = a.better
  return (
    <>
      <section className="card score">
        <h2>{a.headline}</h2>
        <p>{a.summary}</p>
        {a.filled < ANALYSIS_MIN && <a className="more" href="#vandaag">{t('Vul vandaag in', 'Fill in today')}</a>}
      </section>

      {first && (
        <section className="card adjusted">
          <h2>{t('Pak dit eerst aan', 'Work on this first')}</h2>
          <Item item={first} />
          {first.lighter && <LighterButton />}
        </section>
      )}
      {a.good.length > 0 && <Items title={t('Dit gaat goed', 'This is going well')} items={a.good} />}
      {rest.length > 0 && <Items title={t('Dit kan ook beter', 'This can improve too')} items={rest.slice(0, MORE)} lighter={!first?.lighter && rest.slice(0, MORE).some((x) => x.lighter)} />}

      {a.filled >= ANALYSIS_MIN && a.metrics.length > 0 && <Trends metrics={a.metrics} span={a.span} />}
      {a.weeks.length > 1 && <KmChart weeks={a.weeks} />}
      {settings.track.weight && <WeightChart />}

      {a.links.length > 0 && (
        <section className="card">
          <h2>{t('Verbanden', 'Connections')}</h2>
          <ul>{a.links.map((x) => <li key={x}>{x}</li>)}</ul>
          <small className="muted">{t('Dit komt vaak samen voor. Het hoeft niet de oorzaak te zijn.', 'These often go together. One does not have to cause the other.')}</small>
        </section>
      )}
      {a.filled >= ANALYSIS_MIN && a.missing.length > 0 && (
        <section className="card">
          <h2>{t('Dit mis ik nog', 'What I am still missing')}</h2>
          <ul>{a.missing.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      )}
      <small className="muted">{disclaimer()}</small>
    </>
  )
}

const Item = ({ item }: { item: Insight }) => (
  <div className="theme">
    <h3>{item.title}</h3>
    <p>{item.text}</p>
    {item.action && <p><strong>{t('Doe dit:', 'Do this:')}</strong> {item.action}</p>}
  </div>
)

const Items = ({ title, items, lighter }: { title: string; items: Insight[]; lighter?: boolean }) => (
  <section className="card">
    <h2>{title}</h2>
    {items.map((x) => <Item key={x.id} item={x} />)}
    {lighter && <LighterButton />}
  </section>
)

function Trends({ metrics, span }: { metrics: Metric[]; span: number }) {
  const [now, before] = span === 7 ? [t('Laatste 7 dagen', 'Last 7 days'), t('7 dagen ervoor', '7 days before')] : [t('Laatste 2 weken', 'Last 2 weeks'), t('2 weken ervoor', '2 weeks before')]
  return (
    <section className="card">
      <h2>{t('Je trends', 'Your trends')}</h2>
      <table className="metrics">
        <thead><tr><td /><th scope="col">{now}</th><th scope="col">{before}</th></tr></thead>
        <tbody>
          {metrics.map((m) => (
            <tr key={m.id}>
              <th scope="row">{m.label}{m.verdict && <span className={`verdict ${m.verdict}`}>{VERDICT[m.verdict]()}</span>}</th>
              <td><strong>{m.now}</strong></td>
              <td>{m.before ?? <span className="muted">{t('te weinig', 'too little')}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {metrics.some((m) => m.id === 'tempo') && <small className="muted">{t('Meer meters per 100 hartslagen op rustige lopen betekent: je conditie groeit.', 'More metres per 100 heartbeats on easy runs means your fitness is growing.')}</small>}
    </section>
  )
}

const W = 328
const H = 150

/** Gelopen km per week. Elke staaf heeft zijn eigen getal, dus een as is niet nodig. */
function KmChart({ weeks }: { weeks: Analysis['weeks'] }) {
  const top = Math.max(...weeks.map((w) => w.km))
  const step = W / weeks.length
  const width = Math.min(24, step - 8)
  const base = H - 24
  return (
    <figure className="weight card">
      <figcaption><h2>{t('Kilometers per week', 'Kilometres per week')}</h2><p className="muted">{t('De laatste week is nog bezig.', 'The last week is still running.')}</p></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={weeks.map((w) => `${formatShort(w.start)}: ${formatKm(w.km)} km`).join(', ')}>
        <path className="axis" d={`M0 ${base}H${W}`} />
        {weeks.map((w, i) => {
          const h = (w.km / top) * (base - 22)
          const x = step * i + (step - width) / 2
          const r = Math.min(4, h)
          return (
            <g key={w.start}>
              {h > 0 && <path className="bar" d={`M${x} ${base}V${base - h + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${base}z`} />}
              <text x={x + width / 2} y={base - h - 6} textAnchor="middle">{formatKm(Math.round(w.km * 10) / 10)}</text>
              <text x={x + width / 2} y={H - 6} textAnchor="middle">{formatShort(w.start).split(' ')[0]}{(i === 0 || w.start.slice(8) <= '07') && ` ${formatShort(w.start).split(' ')[1]}`}</text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
