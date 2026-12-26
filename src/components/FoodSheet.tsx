import { useState, type FormEvent } from 'react'
import { KCAL_GOALS } from '../data/schema'
import { MAX_KCAL } from '../lib/backup'
import { MEALS, lastKcal } from '../lib/dagelijks'
import { formatDay } from '../lib/dates'
import type { ISODate, MealId } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Sheet } from './Sheet'

export function FoodSheet({ date, onClose }: { date: ISODate; onClose: () => void }) {
  const { days, settings, saveDay, saveSettings, toast } = useStore()
  const saved = days.find((d) => d.date === date)?.kcal
  const [values, setValues] = useState(() => Object.fromEntries(MEALS.map((m) => [m.id, saved?.[m.id]?.toString() ?? ''])) as Record<MealId, string>)
  const [error, setError] = useState('')

  const numbers = MEALS.map((m) => [m.id, values[m.id].trim().replace(/\.(?=\d{3}$)/, '')] as const).filter(([, v]) => v)
  const valid = numbers.every(([, v]) => /^\d+$/.test(v) && Number(v) <= MAX_KCAL)
  const total = valid ? numbers.reduce((sum, [, v]) => sum + Number(v), 0) : null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return setError('Vul hele getallen in, bijvoorbeeld 450.')
    if (!(await saveDay({ kcal: Object.fromEntries(numbers.map(([id, v]) => [id, Number(v)])) }, date))) return
    toast('Eten opgeslagen.')
    onClose()
  }
  return (
    <Sheet title="Eten" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="muted">{formatDay(date)}. Een schatting per maaltijd is genoeg.</p>
        {MEALS.map((m) => {
          const last = lastKcal(days, m.id, date)
          return (
            <div className="row meal" key={m.id}>
              <label className="field">
                {m.label} (kcal)
                <input inputMode="numeric" autoComplete="off" value={values[m.id]} onChange={(e) => setValues({ ...values, [m.id]: e.target.value })} />
              </label>
              {last !== undefined && !values[m.id] && <button type="button" onClick={() => setValues({ ...values, [m.id]: String(last) })}>Zelfde: {last}</button>}
            </div>
          )
        })}
        {total !== null && <p className="lead">Samen {total.toLocaleString('nl-NL')} kcal</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">Opslaan</button>
        <Choice label="Richtlijn per dag" options={KCAL_GOALS.map((k) => ({ id: k, label: k.toLocaleString('nl-NL') }))} value={settings.kcalGoal} onChange={(kcalGoal) => saveSettings({ kcalGoal })} />
        <p className="muted">Je loopt, fietst en doet kracht. Voel je je slap of herstel je slecht, kies dan een hogere richtlijn of vraag een diëtist.</p>
      </form>
    </Sheet>
  )
}
