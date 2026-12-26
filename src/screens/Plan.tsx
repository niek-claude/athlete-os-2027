import { useState } from 'react'
import { DecisionList } from '../components/DecisionCard'
import { Icon } from '../components/Icon'
import { LongRunTips } from '../components/LongRunCard'
import { YearChart } from '../components/YearChart'
import { PLAN_START, RUN_UP_START } from '../data/schema'
import { formatDate, formatDay, formatDayShort, formatShort } from '../lib/dates'
import { formatKm } from '../lib/format'
import { allSessions, isDone, weekOf } from '../lib/plan'
import type { PlanWeek, Session } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function Plan() {
  const { plan, now, settings } = useStore()
  const [past, setPast] = useState(false)
  const current = Math.max(1, weekOf(now))
  const before = plan.weeks.filter((w) => w.week < current)
  return (
    <>
      <YearChart />
      {settings.dynamic && <p className="note">{t('Je schema volgt je logs. Loop je veel meer dan gepland, dan wordt het even lichter. Loop je minder, dan bouwt het op vanaf wat je echt deed.', 'Your plan follows your logs. If you run much more than planned, it gets lighter for a while. If you run less, it builds up from what you really did.')}</p>}
      {now < PLAN_START && (
        <section className="card">
          <h2>{t('Aanloop', 'Run-up')}</h2>
          <p>{t(`Je eerste training is op ${formatDay(RUN_UP_START)}. Week 1 van het schema volgt op ${formatDate(PLAN_START)}.`, `Your first session is on ${formatDay(RUN_UP_START)}. Week 1 of the plan follows on ${formatDate(PLAN_START)}.`)}</p>
          <SessionList sessions={plan.runUp} />
        </section>
      )}
      <h2>{t('Weken', 'Weeks')}</h2>
      {before.length > 0 && <button className="wide" aria-expanded={past} onClick={() => setPast(!past)}>{past ? t('Verberg eerdere weken', 'Hide earlier weeks') : t('Toon eerdere weken', 'Show earlier weeks')}</button>}
      <div className="weeks">
        {(past ? plan.weeks : plan.weeks.slice(before.length)).map((w) => <Week key={w.week} week={w} open={w.week === current} />)}
      </div>
      <h2>{t('Keuzemomenten', 'Decisions')}</h2>
      <DecisionList />
    </>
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
