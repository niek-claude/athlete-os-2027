import { useState } from 'react'
import { EAT_ON_ROUTE_KM } from '../data/voeding'
import { PROTEIN_MEALS, WEIGHT, averageWeight, losesFast, totalKcal, weekSummary } from '../lib/dagelijks'
import { addDays, weekday } from '../lib/dates'
import { formatKm, formatWater, parseNumber, parseSteps } from '../lib/format'
import { sessionsOn } from '../lib/plan'
import type { ISODate, MealId } from '../lib/types'
import { useStore } from '../store'
import { Check } from './Check'
import { Choice } from './Choice'
import { FoodSheet } from './FoodSheet'
import { Icon } from './Icon'

const nl = (n: number) => n.toLocaleString('nl-NL')

export function DailyCard() {
  const { now, days, settings: { track } } = useStore()
  const [which, setWhich] = useState<'gisteren' | 'vandaag'>('vandaag')
  const { averageSteps, rides } = weekSummary(days, now)
  const date = which === 'vandaag' ? now : addDays(now, -1)
  return (
    <section className="card">
      <h2>Elke dag</h2>
      <Choice label="Dag" options={[{ id: 'gisteren', label: 'Gisteren' }, { id: 'vandaag', label: 'Vandaag' }]} value={which} onChange={setWhich} />
      <DayFields key={date} date={date} />
      {(track.steps || track.bike) && (
        <p className="muted">Deze week {[track.steps && averageSteps !== null && `gemiddeld ${nl(averageSteps)} stappen`, track.bike && `${rides} ${rides === 1 ? 'rit' : 'ritten'} op de fiets`].filter(Boolean).join(' en ') || 'nog niets ingevuld'}.</p>
      )}
    </section>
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
  const { track } = settings
  const bike = track.bike && Boolean(settings.bikeDays.includes(weekday(date)) || day?.bikeTo || day?.bikeBack)
  const supplements = track.supplements && settings.supplements.length > 0
  const food = track.kcal || track.protein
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
  const setSupplement = (id: string, on: boolean) => {
    const rest = (day?.supplements ?? []).filter((x) => x !== id)
    saveDay({ supplements: on ? [...rest, id] : rest }, date)
  }
  const setProtein = (meal: MealId, on: boolean) => {
    const rest = (day?.protein ?? []).filter((m) => m !== meal)
    saveDay({ protein: on ? [...rest, meal] : rest }, date)
  }

  return (
    <div className="daily">
      {(track.weight || supplements || bike) && <h3 className="day-part">Ochtend</h3>}
      {track.weight && <div>
        <div className="row">
          <label className="field">
            Gewicht (kg)
            <input inputMode="decimal" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={saveWeight} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          {average !== null && <p className="aside"><strong>{formatKm(average)} kg</strong><br /><span className="muted">gemiddeld, 7 dagen</span></p>}
        </div>
        {date === now && losesFast(days, now) && <p className="note">Je gemiddelde zakt snel. Eet wat meer, zeker rond je lopen.</p>}
      </div>}
      {supplements && <fieldset className="checks-row wrap">
        <legend>Supplementen</legend>
        {settings.supplements.map((x) => <Check key={x.id} label={x.label} checked={day?.supplements?.includes(x.id) ?? false} onChange={(v) => setSupplement(x.id, v)} />)}
      </fieldset>}
      {bike && <fieldset className="checks-row">
        <legend>Fietsen</legend>
        <Check label="Heen op de fiets" checked={day?.bikeTo ?? false} onChange={(bikeTo) => saveDay({ bikeTo }, date)} />
      </fieldset>}
      {(food || bike || (track.water && date !== now)) && <h3 className="day-part">Overdag</h3>}
      {food && <div>
        <h4>Voeding</h4>
        {track.kcal && <button className="meter" onClick={() => setEating(true)}>
          <span><strong>{nl(kcal ?? 0)}</strong> van {nl(settings.kcalGoal)} kcal</span>
          <Icon name="plus" />
          <progress max={settings.kcalGoal} value={Math.min(kcal ?? 0, settings.kcalGoal)} aria-hidden="true" />
        </button>}
        {track.protein && <fieldset className="checks-row sub">
          <legend>Eiwit gegeten bij</legend>
          {PROTEIN_MEALS.map((m) => <Check key={m.id} label={m.label} checked={day?.protein?.includes(m.id) ?? false} onChange={(v) => setProtein(m.id, v)} />)}
        </fieldset>}
        {long && <p className="note">Lange loop op deze dag. Eet gerust meer dan {nl(settings.kcalGoal)} kcal, je lijf heeft het nodig.</p>}
      </div>}
      {track.water && date !== now && <p className="muted">Water: {formatWater(day?.water ?? 0)} van {formatWater(settings.waterGoal)}.</p>}
      {bike && <fieldset className="checks-row">
        <legend>Fietsen</legend>
        <Check label="Terug op de fiets" checked={day?.bikeBack ?? false} onChange={(bikeBack) => saveDay({ bikeBack }, date)} />
      </fieldset>}
      {(track.steps || track.sweets) && <h3 className="day-part">Avond</h3>}
      {track.steps && <div>
        <div className="row">
          <label className="field">
            Stappen
            <input inputMode="numeric" autoComplete="off" placeholder={nl(settings.stepGoal)} value={steps} onChange={(e) => setSteps(e.target.value)} onBlur={saveSteps} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <button className="paste" onClick={pasteSteps}>Plak uit Gezondheid</button>
        </div>
        <progress max={settings.stepGoal} value={Math.min(day?.steps ?? 0, settings.stepGoal)} aria-label={`Stappen van ${settings.stepGoal}`} />
        {(day?.steps ?? 0) >= settings.stepGoal && <p className="muted">Je {nl(settings.stepGoal)} stappen zijn binnen.</p>}
      </div>}
      {track.sweets && <fieldset className="checks-row">
        <legend>Snoepen</legend>
        <Check label="Niet gesnoept" checked={day?.noSweets === true} onChange={(on) => saveDay({ noSweets: on || undefined }, date)} />
        <Check label="Wel gesnoept" checked={day?.noSweets === false} onChange={(on) => saveDay({ noSweets: on ? false : undefined }, date)} />
      </fieldset>}
      {eating && <FoodSheet date={date} onClose={() => setEating(false)} />}
    </div>
  )
}
