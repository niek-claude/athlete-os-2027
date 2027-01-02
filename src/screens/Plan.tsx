import { DecisionList } from '../components/DecisionCard'
import { Icon } from '../components/Icon'
import { LongRunTips } from '../components/LongRunCard'
import { YearChart } from '../components/YearChart'
import { PLAN_START, RUN_UP_START } from '../data/schema'
import { formatDate, formatDay, formatDayShort, formatShort, monthName } from '../lib/dates'
import { capitalize, formatKm } from '../lib/format'
import { allSessions, isDone, weekOf } from '../lib/plan'
import type { PlanWeek, Session } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function Plan() {
  const { plan, now, settings } = useStore()
  const current = Math.max(1, weekOf(now))
  // Een week hoort bij de maand van de maandag.
  const months = [...new Set(plan.weeks.map((w) => w.start.slice(0, 7)))].map((m) => plan.weeks.filter((w) => w.start.startsWith(m)))
  return (
    <>
      <a className="card row-link" href="#wedstrijden"><Icon name="flag" /><strong>{t('Wedstrijden', 'Races')}</strong><Icon name="next" /></a>
      <YearChart />
      {settings.dynamic && <p className="note">{t('Je schema volgt je logs. Loop je veel meer dan gepland, dan wordt het even lichter. Loop je minder, dan bouwt het op vanaf wat je echt deed.', 'Your plan follows your logs. If you run much more than planned, it gets lighter for a while. If you run less, it builds up from what you really did.')}</p>}
      {now < PLAN_START && (
        <section className="card">
          <h2>{t('Aanloop', 'Run-up')}</h2>
          <p>{t(`Je eerste training is op ${formatDay(RUN_UP_START)}. Week 1 van het schema volgt op ${formatDate(PLAN_START)}.`, `Your first session is on ${formatDay(RUN_UP_START)}. Week 1 of the plan follows on ${formatDate(PLAN_START)}.`)}</p>
          <SessionList sessions={plan.runUp} />
        </section>
      )}
      <h2>{t('Per maand', 'By month')}</h2>
      <div>{months.map((weeks) => <Month key={weeks[0]!.start} weeks={weeks} current={current} />)}</div>
      <h2>{t('Keuzemomenten', 'Decisions')}</h2>
      <DecisionList />
    </>
  )
}

function Month({ weeks, current }: { weeks: PlanWeek[]; current: number }) {
  const goals = weeks.flatMap((w) => w.races.filter((r) => r.goal).map((r) => r.name))
  const first = weeks[0]!
  return (
    <details className={`plan-month ${goals.length ? 'goal' : ''}`} open={weeks.some((w) => w.week === current)}>
      <summary>
        <span><b>{capitalize(monthName(first.start))}</b><br /><small className="muted">Week {first.week} {t('t/m', 'to')} {weeks.at(-1)!.week}{goals.length > 0 && `, ${goals.join(', ')}`}</small></span>
        <strong><small>{t('langste', 'longest')}</small> {formatKm(Math.max(...weeks.map((w) => w.longKm)))} km</strong>
      </summary>
      <div className="weeks">{weeks.map((w) => <Week key={w.week} week={w} open={w.week === current} />)}</div>
    </details>
  )
}

function Week({ week: w, open }: { week: PlanWeek; open: boolean }) {
  const race = w.races.map((r) => r.name).join(', ')
  return (
    <details open={open} className={w.races.some((r) => r.goal) ? 'goal' : undefined}>
      <summary>
        <span className="week-no">{w.week}</span>
        <span>{race || t('Lange loop', 'Long run')}<br /><small className="muted">{formatShort(w.start)} {t('t/m', 'to')} {formatShort(w.end)}{w.adjustment && (w.longKm < w.originalKm ? t(`, was ${formatKm(w.originalKm)} km`, `, was ${formatKm(w.originalKm)} km`) : t(', kortere trainingen', ', shorter sessions'))}</small></span>
        <strong>{formatKm(w.longKm)} km</strong>
      </summary>
      {w.adjustment && <p className="week-note">{w.adjustment.text}</p>}
      <SessionList sessions={allSessions(w)} />
      <LongRunTips className="week-tips" sessions={w.sessions} />
    </details>
  )
}

function SessionList({ sessions }: { sessions: Session[] }) {
  const { logs } = useStore()
  return (
    <ul className="sessions">
      {sessions.map((s) => (
        <li key={s.id}>
          <span className="muted">{formatDayShort(s.date)}</span>
          <span>{s.title}{isDone(s, logs) && <span className="done"><Icon name="check" /> {t('gedaan', 'done')}</span>}</span>
          <span>{s.km ? `${formatKm(s.km)} km` : s.minutes ? `${s.minutes} min` : ''}</span>
        </li>
      ))}
    </ul>
  )
}
