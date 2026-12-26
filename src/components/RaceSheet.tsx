import { useState, type FormEvent } from 'react'
import { PLAN_START } from '../data/schema'
import { isISODate } from '../lib/dates'
import { inputNumber, parseNumber } from '../lib/format'
import { PLAN_END } from '../lib/plan'
import type { ActiveRace, RaceStatus } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Sheet } from './Sheet'
import { t } from '../lib/taal'

export const STATUSES: { id: RaceStatus; label: string }[] = [
  { id: 'open', get label() { return t('Nog inschrijven', 'To register') } },
  { id: 'ingeschreven', get label() { return t('Ingeschreven', 'Registered') } },
  { id: 'niet', get label() { return t('Doe niet mee', 'Not taking part') } },
]

export function RaceSheet({ race, onClose }: { race: ActiveRace; onClose: () => void }) {
  const { settings, saveSettings, toast } = useStore()
  const [status, setStatus] = useState(race.status)
  const [date, setDate] = useState(race.date)
  const [km, setKm] = useState(inputNumber(race.km))
  const [price, setPrice] = useState(inputNumber(race.price))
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
    if (!isISODate(date) || date < PLAN_START || date > PLAN_END) return setError(t('Kies een datum tussen 4 januari 2027 en 2 januari 2028.', 'Choose a date between 4 January 2027 and 2 January 2028.'))
    if (k === null || k < 0.1 || k > 100) return setError(t('Vul de afstand in als getal, bijvoorbeeld 21,1.', 'Enter the distance as a number, for example 21.1.'))
    if (p === null || p > 10_000) return setError(t('Vul het startgeld in als getal, bijvoorbeeld 27,50.', 'Enter the fee as a number, for example 27.50.'))
    store({ ...settings.raceEdits, [race.id]: { status, date, km: k, price: p } }, t('Wedstrijd opgeslagen.', 'Race saved.'))
  }
  const reset = () => {
    const { [race.id]: _, ...rest } = settings.raceEdits
    store(rest, t('Oude gegevens staan terug.', 'Original details restored.'))
  }

  return (
    <Sheet title={race.name} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Choice label={t('Inschrijving', 'Registration')} options={STATUSES} value={status} onChange={setStatus} />
        <label className="field">{t('Datum', 'Date')}<input type="date" value={date} min={PLAN_START} max={PLAN_END} onChange={(e) => setDate(e.target.value)} /></label>
        <div className="row">
          <label className="field">{t('Afstand in km', 'Distance in km')}<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>
          <label className="field">{t('Startgeld in €', 'Entry fee in €')}<input inputMode="decimal" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        </div>
        <p className="muted">{t('Je schema past zich aan de nieuwe datum en afstand aan.', 'Your plan adjusts to the new date and distance.')}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">{t('Opslaan', 'Save')}</button>
        {settings.raceEdits[race.id] && <button type="button" onClick={reset}>{t('Terug naar de beginwaarden', 'Restore original values')}</button>}
      </form>
    </Sheet>
  )
}
