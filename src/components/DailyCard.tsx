import { useState } from 'react'
import { STEP_GOAL } from '../data/schema'
import { EAT_ON_ROUTE_KM } from '../data/voeding'
import { PROTEIN_MEALS, SUPPLEMENTS, WEIGHT, averageWeight, losesFast, totalKcal, weekSummary } from '../lib/dagelijks'
import { addDays } from '../lib/dates'
import { formatKm, formatWater, parseNumber, parseSteps } from '../lib/format'
import { sessionsOn } from '../lib/plan'
import type { ISODate, MealId, SupplementId } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'
import { FoodSheet } from './FoodSheet'
import { Icon } from './Icon'

const nl = (n: number) => n.toLocaleString('nl-NL')

export function DailyCard() {
  const { now, days } = useStore()
  const [which, setWhich] = useState<'gisteren' | 'vandaag'>('vandaag')
  const { averageSteps, rides } = weekSummary(days, now)
  const date = which === 'vandaag' ? now : addDays(now, -1)
  return (
    <section className="card">
      <h2>Elke dag</h2>
      <Choice label="Dag" options={[{ id: 'gisteren', label: 'Gisteren' }, { id: 'vandaag', label: 'Vandaag' }]} value={which} onChange={setWhich} />
      <DayFields key={date} date={date} />
      <p className="muted">Deze week {averageSteps === null ? '' : `gemiddeld ${nl(averageSteps)} stappen en `}{rides} {rides === 1 ? 'rit' : 'ritten'} op de fiets.</p>
    </section>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span><Icon name="check" />{label}</span>
    </label>
  )
}

function DayFields({ date }: { date: ISODate }) {
  const { now, plan, days, settings, saveDay, toast } = useStore()
  const day = days.find((d) => d.date === date)
  const [steps, setSteps] = useState(day?.steps?.toString() ?? '')
  const [weight, setWeight] = useState(day?.weight?.toString().replace('.', ',') ?? '')
  const average = averageWeight(days, date)
  const [eating, setEating] = useState(false)
  const kcal = totalKcal(day)
  const long = sessionsOn(plan, date).some((s) => (s.km ?? 0) >= EAT_ON_ROUTE_KM)

  const saveSteps = () => {
    const n = steps.trim() ? parseSteps(steps) : undefined
    if (n === null) return toast('Vul je stappen in als getal.')
    if (n !== day?.steps) saveDay({ steps: n }, date)
  }
  /** De iPhone-opdracht kopieert je stappen uit Gezondheid. Een webapp mag die niet zelf lezen. */
  const pasteSteps = async () => {
    const text = await navigator.clipboard?.readText().catch(() => null)
    const n = text ? parseSteps(text) : null
    if (n === null) return toast('Geen stappen gevonden. Start eerst je opdracht en tik dan op plakken.')
    if (!(await saveDay({ steps: n }, date))) return
    setSteps(String(n))
    toast(`${nl(n)} stappen opgeslagen.`)
  }
  const saveWeight = () => {
    const kg = weight.trim() ? parseNumber(weight.replace(/\s*kg$/i, '')) : undefined
    if (kg === null || (kg !== undefined && (kg < WEIGHT.min || kg > WEIGHT.max))) return toast('Vul je gewicht in kg in, bijvoorbeeld 80,4.')
    if (kg !== day?.weight) saveDay({ weight: kg }, date)
  }
  const setSupplement = (id: SupplementId, on: boolean) => {
    const rest = (day?.supplements ?? []).filter((x) => x !== id)
    saveDay({ supplements: on ? [...rest, id] : rest }, date)
  }
  const setProtein = (meal: MealId, on: boolean) => {
    const rest = (day?.protein ?? []).filter((m) => m !== meal)
    saveDay({ protein: on ? [...rest, meal] : rest }, date)
  }

  return (
    <div className="daily">
      <div>
        <div className="row">
          <label className="field">
            Gewicht (kg)
            <input inputMode="decimal" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={saveWeight} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          {average !== null && <p className="aside"><strong>{formatKm(average)} kg</strong><br /><span className="muted">gemiddeld, 7 dagen</span></p>}
        </div>
        {date === now && losesFast(days, now) && <p className="note">Je gemiddelde zakt snel. Eet wat meer, zeker rond je lopen.</p>}
      </div>
      <fieldset className="checks-row">
        <legend>Supplementen</legend>
        {SUPPLEMENTS.map((x) => <Check key={x.id} label={x.label} checked={day?.supplements?.includes(x.id) ?? false} onChange={(v) => setSupplement(x.id, v)} />)}
      </fieldset>
      <div>
        <h3>Eten</h3>
        <button className="meter" onClick={() => setEating(true)}>
          <span><strong>{nl(kcal ?? 0)}</strong> van {nl(settings.kcalGoal)} kcal</span>
          <Icon name="plus" />
          <progress max={settings.kcalGoal} value={Math.min(kcal ?? 0, settings.kcalGoal)} aria-hidden="true" />
        </button>
        {long && <p className="note">Lange loop op deze dag. Eet gerust meer dan {nl(settings.kcalGoal)} kcal, je lijf heeft het nodig.</p>}
      </div>
      <fieldset className="checks-row">
        <legend>Eiwit bij</legend>
        {PROTEIN_MEALS.map((m) => <Check key={m.id} label={m.label} checked={day?.protein?.includes(m.id) ?? false} onChange={(v) => setProtein(m.id, v)} />)}
      </fieldset>
      <fieldset className="checks-row">
        <legend>Fietsen naar werk</legend>
        <Check label="Heen" checked={day?.bikeTo ?? false} onChange={(bikeTo) => saveDay({ bikeTo }, date)} />
        <Check label="Terug" checked={day?.bikeBack ?? false} onChange={(bikeBack) => saveDay({ bikeBack }, date)} />
      </fieldset>
      <fieldset className="checks-row">
        <legend>Snoepen</legend>
        <Check label="Niet gesnoept" checked={day?.noSweets ?? false} onChange={(noSweets) => saveDay({ noSweets }, date)} />
      </fieldset>
      <div>
        <div className="row">
          <label className="field">
            Stappen
            <input inputMode="numeric" autoComplete="off" placeholder={nl(STEP_GOAL)} value={steps} onChange={(e) => setSteps(e.target.value)} onBlur={saveSteps} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <button className="paste" onClick={pasteSteps}>Plak uit Gezondheid</button>
        </div>
        <progress max={STEP_GOAL} value={Math.min(day?.steps ?? 0, STEP_GOAL)} aria-label={`Stappen van ${STEP_GOAL}`} />
        {(day?.steps ?? 0) >= STEP_GOAL && <p className="muted">Je {nl(STEP_GOAL)} stappen zijn binnen.</p>}
      </div>
      {date !== now && <p className="muted">Water: {formatWater(day?.water ?? 0)} van {formatWater(settings.waterGoal)}.</p>}
      {eating && <FoodSheet date={date} onClose={() => setEating(false)} />}
    </div>
  )
}
