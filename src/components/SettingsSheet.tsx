import { useRef, useState } from 'react'
import { createBackup, parseBackup } from '../lib/backup'
import { DAY_NAMES } from '../lib/dates'
import { daysAreSpread, daysAreValid } from '../lib/plan'
import type { AppData, Theme, TrainingDays } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Sheet } from './Sheet'

const THEMES: { id: Theme; label: string }[] = [{ id: 'systeem', label: 'Automatisch' }, { id: 'licht', label: 'Licht' }, { id: 'donker', label: 'Donker' }]

function DaySelect({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {DAY_NAMES.map((name, i) => <option key={name} value={i}>{name}</option>)}
      </select>
    </label>
  )
}

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { settings, logs, checks, days: dayLogs, now, saveSettings, importData, toast } = useStore()
  const [days, setDays] = useState<TrainingDays>(settings.days)
  const [pending, setPending] = useState<AppData | null>(null)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const valid = daysAreValid(days)
  const update = async (next: TrainingDays) => {
    setDays(next)
    if (daysAreValid(next) && (await saveSettings({ days: next }))) toast('Je schema is aangepast.')
  }

  const exportFile = async () => {
    const f = new File([createBackup({ logs, checks, days: dayLogs, settings })], `athlete-os-export-${now}.json`, { type: 'application/json' })
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ files: [f] })
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const readFile = async (f: File | undefined) => {
    setError('')
    setPending(null)
    if (!f) return
    try {
      setPending(parseBackup(await f.text()))
    } catch (e) {
      setError((e as Error).message)
    }
    file.current!.value = ''
  }
  const confirmImport = async () => {
    if (!(await importData(pending!))) return
    toast('Je gegevens staan terug.')
    onClose()
  }

  const { easy, long, strength } = days
  return (
    <Sheet title="Instellingen" onClose={onClose}>
      <h3>Loopdagen</h3>
      <div className="row">
        <DaySelect label="Rustig 1" value={easy[0]} onChange={(v) => update({ ...days, easy: [v, easy[1]] })} />
        <DaySelect label="Rustig 2" value={easy[1]} onChange={(v) => update({ ...days, easy: [easy[0], v] })} />
      </div>
      <DaySelect label="Lange loop" value={long} onChange={(v) => update({ ...days, long: v })} />
      <h3>Kracht met Mario</h3>
      <div className="row">
        <DaySelect label="Kracht 1" value={strength[0]} onChange={(v) => update({ ...days, strength: [v, strength[1]] })} />
        <DaySelect label="Kracht 2" value={strength[1]} onChange={(v) => update({ ...days, strength: [strength[0], v] })} />
      </div>
      {!valid && <p className="error" role="alert">Kies drie verschillende loopdagen en twee verschillende krachtdagen. Tot dan blijft je oude schema staan.</p>}
      {valid && !daysAreSpread(days) && <p className="note">Twee loopdagen vallen achter elkaar. Je pezen herstellen beter met een dag ertussen.</p>}
      {valid && strength.includes((long + 6) % 7) && <p className="note">Kracht valt op de dag voor je lange loop. Je start dan misschien met zware benen.</p>}
      <label className="toggle">
        <input type="checkbox" checked={settings.strengthCounts} onChange={(e) => saveSettings({ strengthCounts: e.target.checked })} />
        <span>Kracht telt mee voor de 150 trainingen</span>
      </label>

      <h3>Weergave</h3>
      <Choice label="Kleuren" options={THEMES} value={settings.theme} onChange={(theme) => saveSettings({ theme })} />

      <h3>Back-up</h3>
      <p>Je gegevens staan alleen op dit toestel. Bewaar af en toe een export.</p>
      <div className="row">
        <button onClick={exportFile}>Exporteren</button>
        <button onClick={() => file.current!.click()}>Importeren</button>
      </div>
      <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Back-upbestand" onChange={(e) => readFile(e.target.files?.[0])} />
      {error && <p className="error" role="alert">{error}</p>}
      {pending && (
        <div className="card" role="alert">
          <p>Dit bestand heeft {pending.logs.length} trainingen. Je hebt er nu {logs.length}. Importeren vervangt alles op dit toestel.</p>
          <div className="row">
            <button className="primary" onClick={confirmImport}>Vervangen</button>
            <button onClick={() => setPending(null)}>Annuleren</button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
