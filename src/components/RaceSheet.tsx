import { useState, type FormEvent } from 'react'
import { PLAN_START } from '../data/schema'
import { isISODate } from '../lib/dates'
import { parseNumber } from '../lib/format'
import { PLAN_END } from '../lib/plan'
import type { ActiveRace, RaceStatus } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Sheet } from './Sheet'

export const STATUSES: { id: RaceStatus; label: string }[] = [
  { id: 'open', label: 'Nog inschrijven' },
  { id: 'ingeschreven', label: 'Ingeschreven' },
  { id: 'niet', label: 'Doe niet mee' },
]
const text = (n: number) => String(n).replace('.', ',')

export function RaceSheet({ race, onClose }: { race: ActiveRace; onClose: () => void }) {
  const { settings, saveSettings, toast } = useStore()
  const [status, setStatus] = useState(race.status)
  const [date, setDate] = useState(race.date)
  const [km, setKm] = useState(text(race.km))
  const [price, setPrice] = useState(text(race.price))
  const [error, setError] = useState('')

  const store = async (raceEdits: typeof settings.raceEdits, message: string) => {
    if (!(await saveSettings({ raceEdits }))) return
    toast(message)
    onClose()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const k = parseNumber(km)
    const p = parseNumber(price)
    if (!isISODate(date) || date < PLAN_START || date > PLAN_END) return setError('Kies een datum tussen 4 januari 2027 en 2 januari 2028.')
    if (k === null || k < 0.1 || k > 100) return setError('Vul de afstand in als getal, bijvoorbeeld 21,1.')
    if (p === null || p > 10_000) return setError('Vul het startgeld in als getal, bijvoorbeeld 27,50.')
    store({ ...settings.raceEdits, [race.id]: { status, date, km: k, price: p } }, 'Wedstrijd opgeslagen.')
  }
  const reset = () => {
    const { [race.id]: _, ...rest } = settings.raceEdits
    store(rest, 'Oude gegevens staan terug.')
  }

  return (
    <Sheet title={race.name} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Choice label="Inschrijving" options={STATUSES} value={status} onChange={setStatus} />
        <label className="field">Datum<input type="date" value={date} min={PLAN_START} max={PLAN_END} onChange={(e) => setDate(e.target.value)} /></label>
        <div className="row">
          <label className="field">Afstand in km<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>
          <label className="field">Startgeld in €<input inputMode="decimal" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        </div>
        <p className="muted">Je schema past zich aan de nieuwe datum en afstand aan.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">Opslaan</button>
        {settings.raceEdits[race.id] && <button type="button" onClick={reset}>Terug naar de beginwaarden</button>}
      </form>
    </Sheet>
  )
}
