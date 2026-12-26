import { weekStatus, type DayStatus } from '../lib/dagelijks'
import { dayNames } from '../lib/dates'
import type { TrackId } from '../lib/types'
import { useStore } from '../store'
import { Icon } from './Icon'
import { t } from '../lib/taal'

const ROWS: { key: Exclude<keyof DayStatus, 'date' | 'kcal'>; label: string; track: TrackId }[] = [
  { key: 'protein', get label() { return t('Voeding', 'Food') }, track: 'protein' },
  { key: 'steps', get label() { return t('Stappen', 'Steps') }, track: 'steps' },
  { key: 'bike', get label() { return t('Fietsen', 'Cycling') }, track: 'bike' },
  { key: 'water', get label() { return t('Water', 'Water') }, track: 'water' },
  { key: 'supplements', get label() { return t('Supplementen', 'Supplements') }, track: 'supplements' },
  { key: 'noSweets', get label() { return t('Niet snoepen', 'No sweets') }, track: 'sweets' },
]

export function WeekGrid() {
  const { days, now, settings } = useStore()
  const week = weekStatus(days, now, settings)
  return (
    <table className="week-grid">
      <caption>{t('Deze week', 'This week')}</caption>
      <thead>
        <tr><td />{dayNames().map((d, i) => <th key={d} scope="col" aria-label={d} className={week[i]!.date === now ? 'now' : undefined}>{d.slice(0, 2)}</th>)}</tr>
      </thead>
      <tbody>
        {ROWS.filter((r) => settings.track[r.track] || (r.key === 'protein' && settings.track.kcal)).map((r) => (
          <tr key={r.key}>
            <th scope="row">{r.label}</th>
            {week.map((d) => <td key={d.date}>{d[r.key] ? <b><Icon name="check" /><span className="sr">{t('gelukt', 'done')}</span></b> : d[r.key] === null ? null : <i />}{r.key === 'protein' && settings.track.kcal && d.kcal !== null && <small>{d.kcal}<span className="sr"> kcal</span></small>}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
