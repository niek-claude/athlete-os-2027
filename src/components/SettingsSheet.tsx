import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LIMITS, MAX_SUPPLEMENTS } from '../data/schema'
import { createBackup, parseBackup } from '../lib/backup'
import { TRACKS, supplementLabel } from '../lib/dagelijks'
import { dayNames } from '../lib/dates'
import { newId } from '../lib/logboek'
import { daysAreSpread, daysAreValid } from '../lib/plan'
import type { AppData, Theme, TrainingDays } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Icon } from './Icon'
import { DayChips, NumberField, Toggle } from './SettingFields'
import { Sheet } from './Sheet'
import { LANGS, t } from '../lib/taal'

const THEMES: { id: Theme; label: string }[] = [{ id: 'systeem', get label() { return t('Automatisch', 'Automatic') } }, { id: 'licht', get label() { return t('Licht', 'Light') } }, { id: 'donker', get label() { return t('Donker', 'Dark') } }]

function DaySelect({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {dayNames().map((name, i) => <option key={name} value={i}>{name}</option>)}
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
    if (daysAreValid(next) && (await saveSettings({ days: next }))) toast(t('Je schema is aangepast.', 'Your plan has been adjusted.'))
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
    toast(t('Je gegevens staan terug.', 'Your data has been restored.'))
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
    <Sheet title={t('Instellingen', 'Settings')} onClose={onClose}>
      <Choice label="Taal / Language" options={LANGS} value={settings.lang} onChange={(lang) => saveSettings({ lang })} />
      <Section title={t('Doelen per dag', 'Daily goals')}>
        <div className="row">
          <NumberField label={t('Stappen', 'Steps')} unit={t('per dag', 'per day')} value={settings.stepGoal} {...LIMITS.stepGoal} onSave={(stepGoal) => saveSettings({ stepGoal })} />
          <NumberField label={t('Voeding', 'Food')} unit="kcal" value={settings.kcalGoal} {...LIMITS.kcalGoal} onSave={(kcalGoal) => saveSettings({ kcalGoal })} />
        </div>
        <div className="row">
          <NumberField label={t('Water', 'Water')} unit="ml" value={settings.waterGoal} {...LIMITS.waterGoal} onSave={(waterGoal) => saveSettings({ waterGoal })} />
          <NumberField label={t('Glas', 'Glass')} unit="ml" value={settings.glass} {...LIMITS.glass} onSave={(glass) => saveSettings({ glass })} />
        </div>
      </Section>

      <Section title={t('Wat je bijhoudt', 'What you track')}>
        <Toggle label={t('Voeding (kcal en eiwit)', 'Food (kcal and protein)')} checked={track.kcal || track.protein} onChange={(on) => saveSettings({ track: { ...track, kcal: on, protein: on } })} />
        {TRACKS.filter((t) => t.id !== 'kcal' && t.id !== 'protein').map((t) => <Toggle key={t.id} label={t.label} checked={track[t.id]} onChange={(on) => saveSettings({ track: { ...track, [t.id]: on } })} />)}
        <p className="muted">{t('Uitzetten verbergt het onderdeel. Wat je al invulde blijft bewaard.', 'Switching off hides the item. What you already filled in is kept.')}</p>
      </Section>

      <Section title={t('Supplementen', 'Supplements')}>
        <ul className="supplements">
          {supplements.map((x) => (
            <li key={x.id}>{supplementLabel(x)}<button className="icon-button" aria-label={t(`${supplementLabel(x)} verwijderen`, `Remove ${supplementLabel(x)}`)} onClick={() => saveSettings({ supplements: supplements.filter((y) => y.id !== x.id) })}><Icon name="close" /></button></li>
          ))}
        </ul>
        {supplements.length < MAX_SUPPLEMENTS && (
          <form className="row" onSubmit={addSupplement}>
            <label className="field">{t('Nieuw', 'New')}<input maxLength={24} autoComplete="off" value={newSupplement} onChange={(e) => setNewSupplement(e.target.value)} /></label>
            <button className="end">{t('Toevoegen', 'Add')}</button>
          </form>
        )}
      </Section>

      <Section title={t('Loopdagen', 'Running days')}>
        <div className="row">
          <DaySelect label={t('Rustig 1', 'Easy 1')} value={easy[0]} onChange={(v) => update({ ...days, easy: [v, easy[1]] })} />
          <DaySelect label={t('Rustig 2', 'Easy 2')} value={easy[1]} onChange={(v) => update({ ...days, easy: [easy[0], v] })} />
        </div>
        <DaySelect label={t('Lange loop', 'Long run')} value={long} onChange={(v) => update({ ...days, long: v })} />
        {!valid && <p className="error" role="alert">{t('Kies drie verschillende loopdagen. Tot dan blijft je oude schema staan.', 'Choose three different running days. Until then your old plan stays.')}</p>}
        {valid && !daysAreSpread(days) && <p className="note">{t('Twee loopdagen vallen achter elkaar. Je pezen herstellen beter met een dag ertussen.', 'Two running days are back to back. Your tendons recover better with a day in between.')}</p>}
      </Section>

      <Section title={t('Kracht en fiets', 'Strength and cycling')}>
        <DayChips label={t('Krachtdagen', 'Strength days')} value={strength} onChange={(v) => update({ ...days, strength: v })} />
        {strength.includes((long + 6) % 7) && <p className="note">{t('Kracht valt op de dag voor je lange loop. Je start dan misschien met zware benen.', 'Strength falls on the day before your long run. You may start with heavy legs.')}</p>}
        {strength.length > 3 && <p className="note">{t('Dat is veel kracht naast drie keer lopen. Plan ook rust.', 'That is a lot of strength on top of three runs. Plan some rest too.')}</p>}
        <label className="field">{t('Kracht met', 'Strength with')}<input maxLength={24} autoComplete="off" placeholder={t('Mag leeg', 'Optional')} value={partner} onChange={(e) => setPartner(e.target.value)} onBlur={() => partner.trim() !== settings.strengthWith && saveSettings({ strengthWith: partner.trim() })} /></label>
        <DayChips label={t('Fietsen naar werk', 'Cycling to work')} value={settings.bikeDays} onChange={(bikeDays) => saveSettings({ bikeDays })} />
      </Section>

      <Section title={t('Trainingsschema', 'Training plan')}>
        <Toggle label={t('Past zich aan wat ik echt loop', 'Adjusts to what I really run')} checked={settings.dynamic} onChange={(dynamic) => saveSettings({ dynamic })} />
        <Choice label={t('Opbouw na een aanpassing', 'Build-up after an adjustment')} options={[{ id: 'voorzichtig', label: t('Voorzichtig', 'Careful') }, { id: 'normaal', label: t('Normaal', 'Normal') }]} value={settings.build} onChange={(build) => saveSettings({ build })} />
        <p className="muted">{t('Voorzichtig: hooguit 10% per week erbij, en eerder gas terug als je te veel doet. Normaal: hooguit 15%.', 'Careful: at most 10% more per week, and easing off sooner if you do too much. Normal: at most 15%.')}</p>
      </Section>

      <Section title={t('Tips en trends', 'Tips and trends')}>
        <Toggle label={t('Geef mij tips op Vandaag', 'Give me tips on Today')} checked={settings.tips} onChange={(tips) => saveSettings({ tips })} />
        <Choice label={t('Iets is een trend na', 'Something is a trend after')} options={[2, 3, 4, 5].map((n) => ({ id: n, label: t(`${n} dagen`, `${n} days`) }))} value={settings.trendMin} onChange={(trendMin) => saveSettings({ trendMin })} />
      </Section>

      <Section title={t('Weergave', 'Appearance')}>
        <Choice label={t('Kleuren', 'Colours')} options={THEMES} value={settings.theme} onChange={(theme) => saveSettings({ theme })} />
      </Section>

      <h3>{t('Back-up', 'Backup')}</h3>
      <p>{t('Je gegevens staan alleen op dit toestel. Bewaar af en toe een export.', 'Your data is only on this device. Save an export now and then.')}</p>
      <div className="row">
        <button onClick={exportFile}>{t('Exporteren', 'Export')}</button>
        <button onClick={() => file.current!.click()}>{t('Importeren', 'Import')}</button>
      </div>
      <input ref={file} type="file" accept=".json,application/json" hidden aria-label={t('Back-upbestand', 'Backup file')} onChange={(e) => readFile(e.target.files?.[0])} />
      {error && <p className="error" role="alert">{error}</p>}
      {pending && (
        <div className="card" role="alert">
          <p>{t(`Dit bestand heeft ${pending.logs.length} trainingen. Je hebt er nu ${logs.length}. Importeren vervangt alles op dit toestel.`, `This file has ${pending.logs.length} sessions. You now have ${logs.length}. Importing replaces everything on this device.`)}</p>
          <div className="row">
            <button className="primary" onClick={confirmImport}>{t('Vervangen', 'Replace')}</button>
            <button onClick={() => setPending(null)}>{t('Annuleren', 'Cancel')}</button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
