import { weekStatus, type DayStatus } from '../lib/dagelijks'
import { DAY_NAMES } from '../lib/dates'
import type { TrackId } from '../lib/types'
import { useStore } from '../store'
import { Icon } from './Icon'

const ROWS: { key: Exclude<keyof DayStatus, 'date' | 'kcal'>; label: string; track: TrackId }[] = [
  { key: 'protein', label: 'Eiwit', track: 'protein' },
  { key: 'steps', label: 'Stappen', track: 'steps' },
  { key: 'bike', label: 'Fietsen', track: 'bike' },
  { key: 'water', label: 'Water', track: 'water' },
  { key: 'supplements', label: 'Supplementen', track: 'supplements' },
  { key: 'noSweets', label: 'Niet snoepen', track: 'sweets' },
]

export function WeekGrid() {
  const { days, now, settings } = useStore()
  const week = weekStatus(days, now, settings)
  return (
    <table className="week-grid">
      <caption>Deze week</caption>
      <thead>
        <tr><td />{DAY_NAMES.map((d, i) => <th key={d} scope="col" aria-label={d} className={week[i]!.date === now ? 'now' : undefined}>{d.slice(0, 2)}</th>)}</tr>
      </thead>
      <tbody>
        {ROWS.filter((r) => settings.track[r.track]).map((r) => (
          <tr key={r.key}>
            <th scope="row">{r.label}</th>
            {week.map((d) => <td key={d.date}>{d[r.key] ? <b><Icon name="check" /><span className="sr">gelukt</span></b> : d[r.key] === null ? null : <i />}</td>)}
          </tr>
        ))}
        {settings.track.kcal && <tr><th scope="row">Kcal</th>{week.map((d) => <td key={d.date} className="kcal">{d.kcal ?? ''}</td>)}</tr>}
      </tbody>
    </table>
  )
}
