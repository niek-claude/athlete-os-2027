import { useState, type FormEvent } from 'react'
import { dayNames, daysBetween, isISODate, weekday } from '../lib/dates'
import { inputNumber, parseNumber } from '../lib/format'
import { FEELINGS, SPORTS, hasDistance, newId, sortLogs, sportFor } from '../lib/logboek'
import { linkSession } from '../lib/plan'
import type { Feeling, ISODate, Session, Sport, TrainingLog } from '../lib/types'
import { useStore } from '../store'
import { FUEL_KM, PAIN_SPOTS, compare, type Outcome } from '../lib/bijstellen'
import { TEST_LIMITS } from '../lib/tempo'
import { Choice } from './Choice'
import { OutcomeSheet } from './OutcomeSheet'
import { Sheet } from './Sheet'
import { t } from '../lib/taal'

export function LogSheet({ log, session, date: day, onClose }: { log?: TrainingLog; session?: Session; date?: ISODate; onClose: () => void }) {
  const { now, logs, plan, settings, saveLog, deleteLog, toast } = useStore()
  // Kracht duurt meestal even lang: neem de vorige keer over.
  const lastStrength = sortLogs(logs).find((l) => l.sport === 'kracht')?.minutes
  const [sport, setSport] = useState<Sport>(log?.sport ?? (session ? sportFor(session) : 'hardlopen'))
  const [date, setDate] = useState(log?.date ?? day ?? (session && session.date < now ? session.date : now))
  const [minutes, setMinutes] = useState(inputNumber(log?.minutes ?? session?.minutes ?? (session?.kind === 'kracht' ? lastStrength : undefined)))
  const [km, setKm] = useState(inputNumber(log?.km ?? session?.km))
  const [feeling, setFeeling] = useState<Feeling>(log?.feeling ?? 'goed')
  const [note, setNote] = useState(log?.note ?? '')
  const [hr, setHr] = useState(inputNumber(log?.hr))
  const [short, setShort] = useState<'heel' | 'korter'>(log?.short ? 'korter' : 'heel')
  const [pain, setPain] = useState(log?.pain)
  const [painAt, setPainAt] = useState(log?.painAt)
  const planned = session ?? (log?.sessionId ? [...plan.runUp, ...plan.weeks.flatMap((w) => w.sessions)].find((s) => s.id === log.sessionId) : undefined)
  // Een meting en versnellingen hebben geen blokken om te tellen.
  const reps = log?.blocksPlanned ?? (planned?.work && planned.work.reps > 1 && planned.work.work > 0 ? planned.work.reps : undefined)
  const [blocks, setBlocks] = useState(log?.blocks ?? reps)
  const [fuel, setFuel] = useState(log?.fuel)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const running = sport === 'hardlopen' || sport === 'trail'
  const onFeet = running || sport === 'wandelen' || sport === 'ruck'
  const far = running && (parseNumber(km) ?? planned?.km ?? 0) >= FUEL_KM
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
    const beat = running && hr.trim() ? parseNumber(hr) : undefined
    if (beat === null || (beat !== undefined && (beat < TEST_LIMITS.hr[0] || beat > TEST_LIMITS.hr[1]))) return setError(t('Vul je gemiddelde hartslag in, of laat het leeg.', 'Enter your average heart rate, or leave it empty.'))
    // Verandert de datum of soort, dan bepaalt de datum opnieuw bij welke training dit hoort.
    const keep = log && log.date === date && log.sport === sport
    const sessionId = log ? (keep ? log.sessionId : undefined) : linkSession(session, date)
    const entry: TrainingLog = {
      id: log?.id ?? newId(), date, sport, minutes: Math.round(min) || 1, feeling,
      ...(distance !== undefined && { km: distance }),
      ...(note.trim() && { note: note.trim() }),
      ...(sessionId && { sessionId }),
      ...(beat !== undefined && { hr: Math.round(beat) }),
      ...(running && planned && short === 'korter' && { short: true as const }),
      ...(onFeet && pain && { pain }),
      ...(onFeet && pain && pain !== 'nee' && painAt && { painAt }),
      ...(running && reps && blocks !== undefined && { blocks, blocksPlanned: reps }),
      ...(far && fuel && { fuel }),
    }
    const result = onFeet ? compare({ logs, settings }, { logs: [...logs.filter((l) => l.id !== entry.id), entry], settings }, now, entry, planned) : null
    setBusy(true)
    const ok = await saveLog(entry)
    setBusy(false)
    if (!ok) return
    if (result && (result.changes.length || result.notes.length)) return setOutcome(result)
    toast(`${log ? t('Gewijzigd.', 'Changed.') : t('Training opgeslagen.', 'Session saved.')}${running ? ` ${t('Je schema blijft gelijk.', 'Your plan stays the same.')}` : ''}`)
    onClose()
  }

  const remove = async () => {
    if (!confirming) return setConfirming(true)
    if (await deleteLog(log!.id)) {
      toast(t('Training verwijderd.', 'Session deleted.'))
      onClose()
    }
  }

  if (outcome) return <OutcomeSheet outcome={outcome} onClose={onClose} />
  return (
    <Sheet title={log ? t('Training wijzigen', 'Edit session') : session ? t(`Hoe ging het? ${session.title}`, `How did it go? ${session.title}`) : t('Training loggen', 'Log a session')} onClose={onClose}>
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
        {running && planned && <Choice label={t('Heb je alles gedaan?', 'Did you do all of it?')} options={[{ id: 'heel', label: t('Ja, helemaal', 'Yes, all') }, { id: 'korter', label: t('Korter', 'Shorter') }]} value={short} onChange={(v) => {
          setShort(v)
          // Bij korter klopt de geplande afstand niet meer: laat zelf invullen.
          if (v === 'korter' && km === inputNumber(planned.km)) setKm('')
          if (v === 'korter' && minutes === inputNumber(planned.minutes)) setMinutes('')
        }} />}
        {running && reps && <Choice label={t('Hoeveel blokken lukten?', 'How many blocks did you manage?')} options={Array.from({ length: reps + 1 }, (_, i) => ({ id: i, label: String(i) }))} value={blocks} onChange={setBlocks} />}
        {running && <label className="field">{t('Gemiddelde hartslag (mag leeg)', 'Average heart rate (optional)')}<input inputMode="numeric" autoComplete="off" value={hr} onChange={(e) => setHr(e.target.value)} /></label>}
        <Choice label={t('Hoe voelde het?', 'How did it feel?')} options={FEELINGS} value={feeling} onChange={setFeeling} />
        {onFeet && <Choice label={t('Had je pijn?', 'Did you have pain?')} options={[{ id: 'nee', label: t('Nee', 'No') }, { id: 'beetje', label: t('Een beetje', 'A little') }, { id: 'ja', label: t('Ja', 'Yes') }]} value={pain} onChange={setPain} />}
        {onFeet && pain && pain !== 'nee' && <Choice label={t('Waar?', 'Where?')} options={PAIN_SPOTS} value={painAt} onChange={setPainAt} />}
        {far && <Choice label={t('Eten en drinken onderweg', 'Food and drink on the way')} options={[{ id: 'goed', label: t('Ging goed', 'Went well') }, { id: 'slecht', label: t('Viel verkeerd', 'Upset my stomach') }, { id: 'niets', label: t('Niets genomen', 'Had nothing') }]} value={fuel} onChange={setFuel} />}
        <label className="field">{t('Notitie (mag leeg)', 'Note (optional)')}<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{t('Opslaan', 'Save')}</button>
        {log && <button type="button" className="danger" onClick={remove}>{confirming ? t('Tik nog eens om te verwijderen', 'Tap again to delete') : t('Verwijderen', 'Delete')}</button>}
      </form>
    </Sheet>
  )
}
