import { useState } from 'react'
import { addDays, formatDay } from '../lib/dates'
import { capitalize } from '../lib/format'
import { buildReport } from '../lib/trends'
import type { ISODate } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { t } from '../lib/taal'

export function Diary() {
  const { now, days, logs, checks, plan, settings, toast } = useStore()
  const [which, setWhich] = useState<'gisteren' | 'vandaag'>('vandaag')
  const date = which === 'vandaag' ? now : addDays(now, -1)
  const earlier = days.filter((d) => d.note && d.date < now).sort((a, b) => b.date.localeCompare(a.date))
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildReport({ days, logs, checks }, plan, now, settings))
      toast(t('Gekopieerd. Plak het in je gesprek met Claude.', 'Copied. Paste it in your chat with Claude.'))
    } catch {
      toast(t('Kopiëren is niet gelukt. Probeer het nog eens.', 'Copying failed. Please try again.'))
    }
  }
  return (
    <section className="card">
      <h2>{t('Dagboek', 'Diary')}</h2>
      <Choice label={t('Dag', 'Day')} options={[{ id: 'gisteren', label: t('Gisteren', 'Yesterday') }, { id: 'vandaag', label: t('Vandaag', 'Today') }]} value={which} onChange={setWhich} />
      <DiaryEntry key={date} date={date} />
      {earlier.length > 0 && (
        <details>
          <summary>{t(`Eerdere dagen (${earlier.length})`, `Earlier days (${earlier.length})`)}</summary>
          <ul className="entries">{earlier.map((d) => <li key={d.date}><strong>{capitalize(formatDay(d.date))}</strong><p>{d.note}</p></li>)}</ul>
        </details>
      )}
      <button onClick={copy}>{t('Kopieer overzicht voor Claude', 'Copy overview for Claude')}</button>
      <small className="muted">{t('Vier weken dagboek, trainingen, gewicht en eten. Het blijft op je telefoon tot je het zelf ergens plakt.', 'Four weeks of diary, sessions, weight and food. It stays on your phone until you paste it somewhere.')}</small>
    </section>
  )
}

/** Dagboektekst van één dag. */
export function DiaryEntry({ date }: { date: ISODate }) {
  const { days, saveDay, toast } = useStore()
  const saved = days.find((d) => d.date === date)?.note ?? ''
  const [text, setText] = useState(saved)
  const changed = text.trim() !== saved
  const save = async () => {
    if (changed && (await saveDay({ note: text.trim() || undefined }, date))) toast(t('Dagboek opgeslagen.', 'Diary saved.'))
  }
  return (
    <label className="field">
      {t('Hoe was je dag?', 'How was your day?')}
      <textarea rows={4} placeholder={t('Hoe voelde je lijf, wat ging goed, wat kan beter? Ook ideeën voor de app.', 'How did your body feel, what went well, what could be better? Ideas for the app too.')} value={text} onChange={(e) => setText(e.target.value)} onBlur={save} />
      {changed && <button type="button" className="primary" onClick={save}>{t('Opslaan', 'Save')}</button>}
    </label>
  )
}
