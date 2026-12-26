import { useState } from 'react'
import { addDays, formatDay } from '../lib/dates'
import { capitalize } from '../lib/format'
import { buildReport } from '../lib/trends'
import type { ISODate } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'

export function Diary() {
  const { now, days, logs, checks, plan, settings, toast } = useStore()
  const [which, setWhich] = useState<'gisteren' | 'vandaag'>('vandaag')
  const date = which === 'vandaag' ? now : addDays(now, -1)
  const earlier = days.filter((d) => d.note && d.date < now).sort((a, b) => b.date.localeCompare(a.date))
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildReport({ days, logs, checks }, plan, now, settings))
      toast('Gekopieerd. Plak het in je gesprek met Claude.')
    } catch {
      toast('Kopiëren is niet gelukt. Probeer het nog eens.')
    }
  }
  return (
    <section className="card">
      <h2>Dagboek</h2>
      <Choice label="Dag" options={[{ id: 'gisteren', label: 'Gisteren' }, { id: 'vandaag', label: 'Vandaag' }]} value={which} onChange={setWhich} />
      <Entry key={date} date={date} />
      {earlier.length > 0 && (
        <details>
          <summary>Eerdere dagen ({earlier.length})</summary>
          <ul className="entries">{earlier.map((d) => <li key={d.date}><strong>{capitalize(formatDay(d.date))}</strong><p>{d.note}</p></li>)}</ul>
        </details>
      )}
      <button onClick={copy}>Kopieer overzicht voor Claude</button>
      <small className="muted">Vier weken dagboek, trainingen, gewicht en eten. Het blijft op je telefoon tot je het zelf ergens plakt.</small>
    </section>
  )
}

function Entry({ date }: { date: ISODate }) {
  const { days, saveDay, toast } = useStore()
  const saved = days.find((d) => d.date === date)?.note ?? ''
  const [text, setText] = useState(saved)
  const changed = text.trim() !== saved
  const save = async () => {
    if (changed && (await saveDay({ note: text.trim() || undefined }, date))) toast('Dagboek opgeslagen.')
  }
  return (
    <label className="field">
      Hoe was je dag?
      <textarea rows={4} placeholder="Hoe voelde je lijf, wat ging goed, wat kan beter? Ook ideeën voor de app." value={text} onChange={(e) => setText(e.target.value)} onBlur={save} />
      {changed && <button type="button" className="primary" onClick={save}>Opslaan</button>}
    </label>
  )
}
