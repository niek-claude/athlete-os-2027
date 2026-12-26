import { formatDay } from '../lib/dates'
import { capitalize, formatKm } from '../lib/format'
import { FEELINGS, sportLabel } from '../lib/logboek'
import { t } from '../lib/taal'
import type { TrainingLog } from '../lib/types'
import { Icon } from './Icon'

/** Trainingen onder elkaar. Tik erop om te wijzigen. */
export function LogList({ logs, onEdit }: { logs: TrainingLog[]; onEdit: (l: TrainingLog) => void }) {
  return (
    <ul className="logs">
      {logs.map((l) => (
        <li key={l.id}>
          <button onClick={() => onEdit(l)} aria-label={t(`${sportLabel(l.sport)} van ${formatDay(l.date)} wijzigen`, `Edit ${sportLabel(l.sport)} on ${formatDay(l.date)}`)}>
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
  )
}
