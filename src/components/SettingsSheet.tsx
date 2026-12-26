import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LIMITS, MAX_SUPPLEMENTS } from '../data/schema'
import { createBackup, parseBackup } from '../lib/backup'
import { TRACKS } from '../lib/dagelijks'
import { DAY_NAMES } from '../lib/dates'
import { newId } from '../lib/logboek'
import { daysAreSpread, daysAreValid } from '../lib/plan'
import type { AppData, Theme, TrainingDays } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Icon } from './Icon'
import { DayChips, NumberField, Toggle } from './SettingFields'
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

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className="section">
    <summary><h3>{title}</h3></summary>
    <div>{children}</div>
  </details>
)

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { settings, logs, checks, days: dayLogs, now, saveSettings, importData, toast } = useStore()
  const [days, setDays] = useState<TrainingDays>(settings.days)
  const [pending, setPending] = useState<AppData | null>(null)
  const [newSupplement, setNewSupplement] = useState('')
  const [partner, setPartner] = useState(settings.strengthWith)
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
  const { track, supplements } = settings
  const addSupplement = async (e: FormEvent) => {
    e.preventDefault()
    const label = newSupplement.trim().slice(0, 24)
    if (label && (await saveSettings({ supplements: [...supplements, { id: newId(), label }] }))) setNewSupplement('')
  }
  return (
    <Sheet title="Instellingen" onClose={onClose}>
      <Section title="Doelen per dag">
        <div className="row">
          <NumberField label="Stappen" unit="per dag" value={settings.stepGoal} {...LIMITS.stepGoal} onSave={(stepGoal) => saveSettings({ stepGoal })} />
          <NumberField label="Voeding" unit="kcal" value={settings.kcalGoal} {...LIMITS.kcalGoal} onSave={(kcalGoal) => saveSettings({ kcalGoal })} />
        </div>
        <div className="row">
          <NumberField label="Water" unit="ml" value={settings.waterGoal} {...LIMITS.waterGoal} onSave={(waterGoal) => saveSettings({ waterGoal })} />
          <NumberField label="Glas" unit="ml" value={settings.glass} {...LIMITS.glass} onSave={(glass) => saveSettings({ glass })} />
        </div>
      </Section>

      <Section title="Wat je bijhoudt">
        <Toggle label="Voeding (kcal en eiwit)" checked={track.kcal || track.protein} onChange={(on) => saveSettings({ track: { ...track, kcal: on, protein: on } })} />
        {TRACKS.filter((t) => t.id !== 'kcal' && t.id !== 'protein').map((t) => <Toggle key={t.id} label={t.label} checked={track[t.id]} onChange={(on) => saveSettings({ track: { ...track, [t.id]: on } })} />)}
        <p className="muted">Uitzetten verbergt het onderdeel. Wat je al invulde blijft bewaard.</p>
      </Section>

      <Section title="Supplementen">
        <ul className="supplements">
          {supplements.map((x) => (
            <li key={x.id}>{x.label}<button className="icon-button" aria-label={`${x.label} verwijderen`} onClick={() => saveSettings({ supplements: supplements.filter((y) => y.id !== x.id) })}><Icon name="close" /></button></li>
          ))}
        </ul>
        {supplements.length < MAX_SUPPLEMENTS && (
          <form className="row" onSubmit={addSupplement}>
            <label className="field">Nieuw<input maxLength={24} autoComplete="off" value={newSupplement} onChange={(e) => setNewSupplement(e.target.value)} /></label>
            <button className="end">Toevoegen</button>
          </form>
        )}
      </Section>

      <Section title="Loopdagen">
        <div className="row">
          <DaySelect label="Rustig 1" value={easy[0]} onChange={(v) => update({ ...days, easy: [v, easy[1]] })} />
          <DaySelect label="Rustig 2" value={easy[1]} onChange={(v) => update({ ...days, easy: [easy[0], v] })} />
        </div>
        <DaySelect label="Lange loop" value={long} onChange={(v) => update({ ...days, long: v })} />
        {!valid && <p className="error" role="alert">Kies drie verschillende loopdagen. Tot dan blijft je oude schema staan.</p>}
        {valid && !daysAreSpread(days) && <p className="note">Twee loopdagen vallen achter elkaar. Je pezen herstellen beter met een dag ertussen.</p>}
      </Section>

      <Section title="Kracht en fiets">
        <DayChips label="Krachtdagen" value={strength} onChange={(v) => update({ ...days, strength: v })} />
        {strength.includes((long + 6) % 7) && <p className="note">Kracht valt op de dag voor je lange loop. Je start dan misschien met zware benen.</p>}
        {strength.length > 3 && <p className="note">Dat is veel kracht naast drie keer lopen. Plan ook rust.</p>}
        <label className="field">Kracht met<input maxLength={24} autoComplete="off" placeholder="Mag leeg" value={partner} onChange={(e) => setPartner(e.target.value)} onBlur={() => partner.trim() !== settings.strengthWith && saveSettings({ strengthWith: partner.trim() })} /></label>
        <DayChips label="Fietsen naar werk" value={settings.bikeDays} onChange={(bikeDays) => saveSettings({ bikeDays })} />
      </Section>

      <Section title="Trainingsschema">
        <Toggle label="Past zich aan wat ik echt loop" checked={settings.dynamic} onChange={(dynamic) => saveSettings({ dynamic })} />
        <Choice label="Opbouw na een aanpassing" options={[{ id: 'voorzichtig', label: 'Voorzichtig' }, { id: 'normaal', label: 'Normaal' }]} value={settings.build} onChange={(build) => saveSettings({ build })} />
        <p className="muted">Voorzichtig: hooguit 10% per week erbij, en eerder gas terug als je te veel doet. Normaal: hooguit 15%.</p>
      </Section>

      <Section title="Tips en trends">
        <Toggle label="Geef mij tips op Home" checked={settings.tips} onChange={(tips) => saveSettings({ tips })} />
        <Choice label="Iets is een trend na" options={[2, 3, 4, 5].map((n) => ({ id: n, label: `${n} dagen` }))} value={settings.trendMin} onChange={(trendMin) => saveSettings({ trendMin })} />
      </Section>

      <Section title="Weergave">
        <Choice label="Kleuren" options={THEMES} value={settings.theme} onChange={(theme) => saveSettings({ theme })} />
      </Section>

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
