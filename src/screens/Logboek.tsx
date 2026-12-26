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
import { t } from '../lib/taal'

export function Logboek() {
  const { logs, settings } = useStore()
  const [sheet, setSheet] = useState<{ log?: TrainingLog } | null>(null)
  return (
    <>
      <Diary />
      <TrendCards />
      <WeekGrid />
      {settings.track.weight && <WeightChart />}
      <button className="primary wide" onClick={() => setSheet({})}><Icon name="plus" /> {t('Training loggen', 'Log a session')}</button>
      <h2>{t('Trainingen', 'Sessions')}</h2>
      {logs.length === 0 && <p className="empty">{t('Nog geen trainingen. Je eerste komt hier te staan.', 'No sessions yet. Your first one will show up here.')}</p>}
      <ul className="logs">
        {sortLogs(logs).map((l) => (
          <li key={l.id}>
            <button onClick={() => setSheet({ log: l })} aria-label={t(`${sportLabel(l.sport)} van ${formatDay(l.date)} wijzigen`, `Edit ${sportLabel(l.sport)} on ${formatDay(l.date)}`)}>
              <span>
                <strong>{sportLabel(l.sport)}</strong>
                <small className="muted">{capitalize(formatDay(l.date))}, {t('voelde', 'felt')} {FEELINGS.find((f) => f.id === l.feeling)!.label.toLowerCase()}</small>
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
