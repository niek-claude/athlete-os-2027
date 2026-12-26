import { useState, type FormEvent } from 'react'
import { dayNames, daysBetween, isISODate, weekday } from '../lib/dates'
import { inputNumber, parseNumber } from '../lib/format'
import { FEELINGS, SPORTS, hasDistance, newId, sortLogs, sportFor } from '../lib/logboek'
import { linkSession } from '../lib/plan'
import type { Feeling, ISODate, Session, Sport, TrainingLog } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Sheet } from './Sheet'
import { t } from '../lib/taal'

export function LogSheet({ log, session, date: day, onClose }: { log?: TrainingLog; session?: Session; date?: ISODate; onClose: () => void }) {
  const { now, logs, saveLog, deleteLog, toast } = useStore()
  // Kracht duurt meestal even lang: neem de vorige keer over.
  const lastStrength = sortLogs(logs).find((l) => l.sport === 'kracht')?.minutes
  const [sport, setSport] = useState<Sport>(log?.sport ?? (session ? sportFor(session) : 'hardlopen'))
  const [date, setDate] = useState(log?.date ?? day ?? now)
  const [minutes, setMinutes] = useState(inputNumber(log?.minutes ?? session?.minutes ?? (session?.kind === 'kracht' ? lastStrength : undefined)))
  const [km, setKm] = useState(inputNumber(log?.km ?? session?.km))
  const [feeling, setFeeling] = useState<Feeling>(log?.feeling ?? 'goed')
  const [note, setNote] = useState(log?.note ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const min = parseNumber(minutes)
    const distance = km.trim() && hasDistance(sport) ? parseNumber(km) : undefined
    if (!isISODate(date) || date > now) return setError(t('Kies vandaag of een eerdere datum.', 'Choose today or an earlier date.'))
    if (min === null || min < 1 || min > 1440) return setError(t('Vul in hoeveel minuten je bezig was.', 'Enter how many minutes you trained.'))
    if (distance === null || (distance ?? 0) > 300) return setError(t('Vul de afstand in als getal, bijvoorbeeld 5,2.', 'Enter the distance as a number, for example 5.2.'))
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
    toast(log ? t('Gewijzigd.', 'Changed.') : t('Training opgeslagen.', 'Session saved.'))
    onClose()
  }

  const remove = async () => {
    if (!confirming) return setConfirming(true)
    if (await deleteLog(log!.id)) {
      toast(t('Training verwijderd.', 'Session deleted.'))
      onClose()
    }
  }

  return (
    <Sheet title={log ? t('Training wijzigen', 'Edit session') : session ? session.title : t('Training loggen', 'Log a session')} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Choice label={t('Soort', 'Type')} options={SPORTS} value={sport} onChange={setSport} />
        <label className="field">
          {t('Datum', 'Date')}
          <input type="date" value={date} max={now} onChange={(e) => setDate(e.target.value)} />
          {isISODate(date) && daysBetween(date, now) > 0 && <small>{dayNames()[weekday(date)]}</small>}
        </label>
        <div className="row">
          <label className="field">{t('Minuten', 'Minutes')}<input inputMode="numeric" autoComplete="off" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></label>
          {hasDistance(sport) && <label className="field">{t('Km (mag leeg)', 'Km (optional)')}<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>}
        </div>
        <Choice label={t('Hoe voelde het?', 'How did it feel?')} options={FEELINGS} value={feeling} onChange={setFeeling} />
        <label className="field">{t('Notitie (mag leeg)', 'Note (optional)')}<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{t('Opslaan', 'Save')}</button>
        {log && <button type="button" className="danger" onClick={remove}>{confirming ? t('Tik nog eens om te verwijderen', 'Tap again to delete') : t('Verwijderen', 'Delete')}</button>}
      </form>
    </Sheet>
  )
}
