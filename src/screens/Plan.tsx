import { useState } from 'react'
import { DecisionList } from '../components/DecisionCard'
import { Icon } from '../components/Icon'
import { YearChart } from '../components/YearChart'
import { formatDayShort, formatShort } from '../lib/dates'
import { formatKm } from '../lib/format'
import { allSessions, isDone, weekOf } from '../lib/plan'
import type { PlanWeek } from '../lib/types'
import { useStore } from '../store'

export function Plan() {
  const { plan, now } = useStore()
  const [past, setPast] = useState(false)
  const current = Math.max(1, weekOf(now))
  const before = plan.weeks.filter((w) => w.week < current)
  return (
    <>
      <YearChart />
      <p className="note">Je schema volgt je logs. Loop je veel meer dan gepland, dan wordt het even lichter. Loop je minder, dan bouwt het op vanaf wat je echt deed.</p>
      <h2>Weken</h2>
      {before.length > 0 && <button className="wide" aria-expanded={past} onClick={() => setPast(!past)}>{past ? 'Verberg' : 'Toon'} eerdere weken</button>}
      <div className="weeks">
        {(past ? plan.weeks : plan.weeks.slice(before.length)).map((w) => <Week key={w.week} week={w} open={w.week === current} />)}
      </div>
      <h2>Keuzemomenten</h2>
      <DecisionList />
    </>
  )
}

function Week({ week: w, open }: { week: PlanWeek; open: boolean }) {
  const { logs } = useStore()
  const race = w.races.map((r) => r.name).join(', ')
  return (
    <details open={open} className={w.races.some((r) => r.goal) ? 'goal' : undefined}>
      <summary>
        <span className="week-no">{w.week}</span>
        <span>{race || 'Lange loop'}<br /><small className="muted">{formatShort(w.start)} t/m {formatShort(w.end)}{w.adjustment && (w.longKm < w.originalKm ? `, was ${formatKm(w.originalKm)} km` : ', kortere trainingen')}</small></span>
        <strong>{formatKm(w.longKm)} km</strong>
      </summary>
      {w.adjustment && <p className="week-note">{w.adjustment.text}</p>}
      <ul className="sessions">
        {allSessions(w).map((s) => (
          <li key={s.id}>
            <span className="muted">{formatDayShort(s.date)}</span>
            <span>{s.title}{isDone(s, logs) && <span className="done"><Icon name="check" /> gedaan</span>}</span>
            <span>{s.km ? `${formatKm(s.km)} km` : s.minutes ? `${s.minutes} min` : ''}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
