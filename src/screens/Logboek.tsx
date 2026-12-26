import { useState } from 'react'
import { Icon } from '../components/Icon'
import { LogSheet } from '../components/LogSheet'
import { GOAL } from '../data/schema'
import { capitalize, formatKm } from '../lib/format'
import { formatDay } from '../lib/dates'
import { FEELINGS, countsForGoal, sortLogs, sportLabel } from '../lib/logboek'
import type { TrainingLog } from '../lib/types'
import { useStore } from '../store'

export function Logboek() {
  const { logs, settings } = useStore()
  const [sheet, setSheet] = useState<{ log?: TrainingLog } | null>(null)
  const count = logs.filter((l) => countsForGoal(l, settings.strengthCounts)).length
  return (
    <>
      <section className="stamps">
        <p><strong>{count}</strong> van {GOAL.count} trainingen</p>
        <div role="img" aria-label={`${count} van ${GOAL.count} vakjes gevuld`}>
          {Array.from({ length: GOAL.count }, (_, i) => <i key={i} className={i < count ? 'on' : ''} />)}
        </div>
        <small className="muted">Elke training van {GOAL.minMinutes} minuten of langer in {GOAL.year} vult een vakje.{!settings.strengthCounts && ' Kracht houd je hier ook bij, maar telt los.'}</small>
      </section>
      <button className="primary wide" onClick={() => setSheet({})}><Icon name="plus" /> Training loggen</button>
      {logs.length === 0 && <p className="empty">Nog geen trainingen. Je eerste komt hier te staan.</p>}
      <ul className="logs">
        {sortLogs(logs).map((l) => (
          <li key={l.id}>
            <button onClick={() => setSheet({ log: l })} aria-label={`${sportLabel(l.sport)} van ${formatDay(l.date)} wijzigen`}>
              <span>
                <strong>{sportLabel(l.sport)}</strong>
                <small className="muted">{capitalize(formatDay(l.date))}, voelde {FEELINGS.find((f) => f.id === l.feeling)!.label.toLowerCase()}</small>
                {l.note && <small>{l.note}</small>}
              </span>
              <span className="log-numbers">{l.minutes} min{l.km !== undefined && <small>{formatKm(l.km)} km</small>}</span>
              <Icon name="edit" />
            </button>
          </li>
        ))}
      </ul>
      {sheet && <LogSheet log={sheet.log} onClose={() => setSheet(null)} />}
    </>
  )
}
