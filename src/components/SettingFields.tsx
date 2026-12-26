import { useState } from 'react'
import { dayNames } from '../lib/dates'
import { useStore } from '../store'
import { Check } from './Check'
import { t } from '../lib/taal'

/** Getal met grenzen. Slaat op zodra je het veld verlaat. */
export function NumberField({ label, unit, value, min, max, onSave }: { label: string; unit: string; value: number; min: number; max: number; onSave: (v: number) => Promise<boolean> }) {
  const { toast } = useStore()
  const [text, setText] = useState(String(value))
  const save = async () => {
    const n = /^\d{1,3}[.,]\d{3}$/.test(text.trim()) ? Number(text.replace(/[.,]/, '')) : Number(text.trim())
    if (!Number.isInteger(n) || n < min || n > max) {
      toast(t(`Kies een getal van ${min} tot ${max}.`, `Choose a number from ${min} to ${max}.`))
      return setText(String(value))
    }
    setText(String(n))
    if (n !== value && (await onSave(n))) toast(t('Opgeslagen.', 'Saved.'))
  }
  return (
    <label className="field">
      {label} ({unit})
      <input inputMode="numeric" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </label>
  )
}

export function DayChips({ label, value, onChange }: { label: string; value: number[]; onChange: (v: number[]) => void }) {
  return (
    <fieldset className="day-chips">
      <legend>{label}</legend>
      <div>
        {dayNames().map((name, i) => (
          <Check key={name} label={name.slice(0, 2)} checked={value.includes(i)} onChange={(on) => onChange(on ? [...value, i].sort() : value.filter((d) => d !== i))} />
        ))}
      </div>
    </fieldset>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}
