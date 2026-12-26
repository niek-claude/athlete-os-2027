import { useState, type FormEvent } from 'react'
import { DAY_NAMES, daysBetween, isISODate, weekday } from '../lib/dates'
import { parseNumber } from '../lib/format'
import { FEELINGS, SPORTS, hasDistance, newId, sortLogs, sportFor } from '../lib/logboek'
import { linkSession } from '../lib/plan'
import type { Feeling, Session, Sport, TrainingLog } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Sheet } from './Sheet'

const text = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','))

export function LogSheet({ log, session, onClose }: { log?: TrainingLog; session?: Session; onClose: () => void }) {
  const { now, logs, saveLog, deleteLog, toast } = useStore()
  // Kracht duurt meestal even lang: neem de vorige keer over.
  const lastStrength = sortLogs(logs).find((l) => l.sport === 'kracht')?.minutes
  const [sport, setSport] = useState<Sport>(log?.sport ?? (session ? sportFor(session) : 'hardlopen'))
  const [date, setDate] = useState(log?.date ?? now)
  const [minutes, setMinutes] = useState(text(log?.minutes ?? session?.minutes ?? (session?.kind === 'kracht' ? lastStrength : undefined)))
  const [km, setKm] = useState(text(log?.km ?? session?.km))
  const [feeling, setFeeling] = useState<Feeling>(log?.feeling ?? 'goed')
  const [note, setNote] = useState(log?.note ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const min = parseNumber(minutes)
    const distance = km.trim() && hasDistance(sport) ? parseNumber(km) : undefined
    if (!isISODate(date) || date > now) return setError('Kies vandaag of een eerdere datum.')
    if (min === null || min < 1 || min > 1440) return setError('Vul in hoeveel minuten je bezig was.')
    if (distance === null || (distance ?? 0) > 300) return setError('Vul de afstand in als getal, bijvoorbeeld 5,2.')
    // Verandert de datum of soort, dan bepaalt de datum opnieuw bij welke training dit hoort.
    const keep = log && log.date === date && log.sport === sport
    const sessionId = log ? (keep ? log.sessionId : undefined) : linkSession(session, date)
    setBusy(true)
    const ok = await saveLog({
      id: log?.id ?? newId(), date, sport, minutes: Math.round(min) || 1, feeling,
      ...(distance !== undefined && { km: distance }),
      ...(note.trim() && { note: note.trim() }),
      ...(sessionId && { sessionId }),
    })
    setBusy(false)
    if (!ok) return
    toast(log ? 'Gewijzigd.' : 'Training opgeslagen.')
    onClose()
  }

  const remove = async () => {
    if (!confirming) return setConfirming(true)
    if (await deleteLog(log!.id)) {
      toast('Training verwijderd.')
      onClose()
    }
  }

  return (
    <Sheet title={log ? 'Training wijzigen' : session ? session.title : 'Training loggen'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Choice label="Soort" options={SPORTS} value={sport} onChange={setSport} />
        <label className="field">
          Datum
          <input type="date" value={date} max={now} onChange={(e) => setDate(e.target.value)} />
          {isISODate(date) && daysBetween(date, now) > 0 && <small>{DAY_NAMES[weekday(date)]}</small>}
        </label>
        <div className="row">
          <label className="field">Minuten<input inputMode="numeric" autoComplete="off" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></label>
          {hasDistance(sport) && <label className="field">Km (mag leeg)<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>}
        </div>
        <Choice label="Hoe voelde het?" options={FEELINGS} value={feeling} onChange={setFeeling} />
        <label className="field">Notitie (mag leeg)<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>Opslaan</button>
        {log && <button type="button" className="danger" onClick={remove}>{confirming ? 'Tik nog eens om te verwijderen' : 'Verwijderen'}</button>}
      </form>
    </Sheet>
  )
}
