import { useState } from 'react'
import { Diary } from '../components/Diary'
import { Icon } from '../components/Icon'
import { LogSheet } from '../components/LogSheet'
import { WeightChart } from '../components/WeightChart'
import { TrendCards } from '../components/TrendCards'
import { WeekGrid } from '../components/WeekGrid'
import { capitalize, formatKm } from '../lib/format'
import { formatDay } from '../lib/dates'
import { FEELINGS, sortLogs, sportLabel } from '../lib/logboek'
import type { TrainingLog } from '../lib/types'
import { useStore } from '../store'

export function Logboek() {
  const { logs, settings } = useStore()
  const [sheet, setSheet] = useState<{ log?: TrainingLog } | null>(null)
  return (
    <>
      <Diary />
      <TrendCards />
      <WeekGrid />
      {settings.track.weight && <WeightChart />}
      <button className="primary wide" onClick={() => setSheet({})}><Icon name="plus" /> Training loggen</button>
      <h2>Trainingen</h2>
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
