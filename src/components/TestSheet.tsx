import { useState, type FormEvent } from 'react'
import { isISODate } from '../lib/dates'
import { formatKm, inputNumber, parseNumber } from '../lib/format'
import { isRun, newId } from '../lib/logboek'
import { linkSession, sessionsOn } from '../lib/plan'
import { TEST_LIMITS, sortTests } from '../lib/tempo'
import type { RunTest } from '../lib/types'
import { useStore } from '../store'
import { Sheet } from './Sheet'
import { t } from '../lib/taal'

const within = (n: number | null, [min, max]: readonly [number, number]) => n !== null && n >= min && n <= max

/** 0-meting of hertest invullen. */
export function TestSheet({ test, onClose }: { test?: RunTest; onClose: () => void }) {
  const { now, plan, logs, settings, saveSettings, saveLog, toast } = useStore()
  const [date, setDate] = useState(test?.date ?? now)
  const [km, setKm] = useState(inputNumber(test?.km))
  const [min, setMin] = useState(inputNumber(test && Math.floor(test.seconds / 60)))
  const [sec, setSec] = useState(inputNumber(test && test.seconds % 60))
  const [hr, setHr] = useState(inputNumber(test?.hr))
  const [effort, setEffort] = useState(inputNumber(test?.effort))
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const first = !test && settings.tests.length === 0
  const others = settings.tests.filter((x) => x.id !== test?.id)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const distance = parseNumber(km)
    const m = parseNumber(min)
    const s = sec.trim() ? parseNumber(sec) : 0
    const beat = hr.trim() ? parseNumber(hr) : undefined
    if (!isISODate(date) || date > now) return setError(t('Kies vandaag of een eerdere datum.', 'Choose today or an earlier date.'))
    if (!within(distance, TEST_LIMITS.km)) return setError(t(`Vul een afstand in van ${TEST_LIMITS.km[0]} tot ${formatKm(TEST_LIMITS.km[1])} km.`, `Enter a distance from ${TEST_LIMITS.km[0]} to ${formatKm(TEST_LIMITS.km[1])} km.`))
    if (m === null || s === null || s > 59) return setError(t('Vul de tijd in als minuten en seconden.', 'Enter the time as minutes and seconds.'))
    const seconds = Math.round(m * 60 + s)
    if (!within(seconds, TEST_LIMITS.seconds) || !within(seconds / distance!, TEST_LIMITS.perKm)) return setError(t('Deze tijd past niet bij de afstand. Kijk je ze nog even na?', 'This time does not fit the distance. Can you check them?'))
    if (beat !== undefined && !within(beat, TEST_LIMITS.hr)) return setError(t('Vul je gemiddelde hartslag in, of laat het leeg.', 'Enter your average heart rate, or leave it empty.'))
    const rpe = effort ? Number(effort) : undefined
    const entry: RunTest = { id: test?.id ?? newId(), date, km: distance!, seconds, ...(beat !== undefined && { hr: Math.round(beat!) }), ...(rpe && { effort: rpe }) }
    if (!(await saveSettings({ tests: sortTests([...others, entry]) }))) return
    // Een nieuwe meting is ook een loop: zet hem in het logboek als die dag nog leeg is.
    const log = !test && !logs.some((l) => l.date === date && isRun(l))
    if (log) {
      const sessionId = linkSession(sessionsOn(plan, date).find((x) => x.kind !== 'kracht'), date)
      const ok = await saveLog({ id: newId(), date, sport: 'hardlopen', minutes: Math.round(seconds / 60), km: distance!, feeling: (rpe ?? 5) >= 8 ? 'zwaar' : (rpe ?? 5) >= 6 ? 'oke' : 'goed', ...(sessionId && { sessionId }) })
      if (!ok) return
    }
    toast(log ? t('Opgeslagen, ook in je logboek.', 'Saved, also in your log.') : t('Opgeslagen.', 'Saved.'))
    onClose()
  }
  const remove = async () => {
    if (!confirming) return setConfirming(true)
    if (await saveSettings({ tests: others })) {
      toast(t('Meting verwijderd. Je loop blijft in je logboek.', 'Test deleted. Your run stays in your log.'))
      onClose()
    }
  }

  return (
    <Sheet title={test ? t('Meting wijzigen', 'Edit test') : first ? t('Je 0-meting', 'Your baseline test') : t('Hertest invullen', 'Enter a retest')} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>{t('Neem de cijfers over van je horloge. Gebruik steeds dezelfde bron.', 'Copy the numbers from your watch. Always use the same source.')}</p>
        <label className="field">{t('Datum', 'Date')}<input type="date" value={date} max={now} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">{t('Afstand in km', 'Distance in km')}<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>
        <div className="row">
          <label className="field">{t('Minuten', 'Minutes')}<input inputMode="numeric" autoComplete="off" value={min} onChange={(e) => setMin(e.target.value)} /></label>
          <label className="field">{t('Seconden', 'Seconds')}<input inputMode="numeric" autoComplete="off" value={sec} onChange={(e) => setSec(e.target.value)} /></label>
        </div>
        <div className="row">
          <label className="field">{t('Hartslag (mag leeg)', 'Heart rate (optional)')}<input inputMode="numeric" autoComplete="off" value={hr} onChange={(e) => setHr(e.target.value)} /></label>
          <label className="field">{t('Hoe zwaar?', 'How hard?')}
            <select value={effort} onChange={(e) => setEffort(e.target.value)}>
              <option value="">{t('Leeg', 'Empty')}</option>
              {Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{t(`${i + 1} van 10`, `${i + 1} of 10`)}</option>)}
            </select>
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">{t('Opslaan', 'Save')}</button>
        {test && <button type="button" className="danger" onClick={remove}>{confirming ? t('Tik nog eens om te verwijderen', 'Tap again to delete') : t('Verwijderen', 'Delete')}</button>}
      </form>
    </Sheet>
  )
}
