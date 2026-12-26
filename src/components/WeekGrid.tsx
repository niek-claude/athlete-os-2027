import { weekStatus, type DayStatus } from '../lib/dagelijks'
import { DAY_NAMES } from '../lib/dates'
import { useStore } from '../store'
import { Icon } from './Icon'

const ROWS: { key: Exclude<keyof DayStatus, 'date' | 'kcal'>; label: string }[] = [
  { key: 'protein', label: 'Eiwit' },
  { key: 'steps', label: 'Stappen' },
  { key: 'bike', label: 'Fietsen' },
  { key: 'water', label: 'Water' },
  { key: 'supplements', label: 'Supplementen' },
  { key: 'noSweets', label: 'Niet snoepen' },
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
        {ROWS.map((r) => (
          <tr key={r.key}>
            <th scope="row">{r.label}</th>
            {week.map((d) => <td key={d.date}>{d[r.key] ? <b><Icon name="check" /><span className="sr">gelukt</span></b> : <i />}</td>)}
          </tr>
        ))}
        <tr><th scope="row">Kcal</th>{week.map((d) => <td key={d.date} className="kcal">{d.kcal ?? ''}</td>)}</tr>
      </tbody>
    </table>
  )
}
