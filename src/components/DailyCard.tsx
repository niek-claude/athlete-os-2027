import { useEffect, useState } from 'react'
import { EAT_ON_ROUTE_KM } from '../data/voeding'
import { PROTEIN_MEALS, WEIGHT, averageWeight, losesFast, supplementLabel, totalKcal, weekSummary } from '../lib/dagelijks'
import { addDays, weekday } from '../lib/dates'
import { formatKm, formatWater, inputNumber, parseNumber, parseSteps } from '../lib/format'
import { sessionsOn } from '../lib/plan'
import type { ISODate, MealId } from '../lib/types'
import { useStore } from '../store'
import { Check } from './Check'
import { Choice } from './Choice'
import { FoodSheet } from './FoodSheet'
import { Icon } from './Icon'
import { WaterMeter } from './WaterButton'
import { num, t } from '../lib/taal'

export function DailyCard() {
  const { now, days, settings: { track } } = useStore()
  const [which, setWhich] = useState<'gisteren' | 'vandaag'>('vandaag')
  const { averageSteps, rides } = weekSummary(days, now)
  const date = which === 'vandaag' ? now : addDays(now, -1)
  return (
    <details className="card daily-card">
      <summary>
        <h2>{t('Elke dag', 'Every day')}</h2>
        <DaySummary />
      </summary>
      <Choice label={t('Dag', 'Day')} options={[{ id: 'gisteren', label: t('Gisteren', 'Yesterday') }, { id: 'vandaag', label: t('Vandaag', 'Today') }]} value={which} onChange={setWhich} />
      <DayFields key={date} date={date} />
      {(track.steps || track.bike) && (
        <p className="muted">{t('Deze week', 'This week:')} {[track.steps && averageSteps !== null && t(`gemiddeld ${num(averageSteps)} stappen`, `an average of ${num(averageSteps)} steps`), track.bike && t(`${rides} ${rides === 1 ? 'rit' : 'ritten'} op de fiets`, `${rides} bike ${rides === 1 ? 'ride' : 'rides'}`)].filter(Boolean).join(t(' en ', ' and ')) || t('nog niets ingevuld', 'nothing filled in yet')}.</p>
      )}
    </details>
  )
}

/** Je dag in het kort, zichtbaar als de kaart dicht is. */
function DaySummary() {
  const { now, days, settings } = useStore()
  const { track } = settings
  const day = days.find((d) => d.date === now)
  const of = (n: number, total: number) => `${n}/${total}`
  const rows: [boolean, string, string][] = [
    [track.weight, t('Gewicht', 'Weight'), day?.weight ? `${formatKm(day.weight)} kg` : '-'],
    [track.supplements && settings.supplements.length > 0, t('Supplementen', 'Supplements'), of(settings.supplements.filter((x) => day?.supplements?.includes(x.id)).length, settings.supplements.length)],
    [track.water, t('Water', 'Water'), formatWater(day?.water ?? 0)],
    [track.kcal, t('Voeding', 'Food'), `${num(totalKcal(day) ?? 0)} kcal`],
    [track.protein, t('Eiwit', 'Protein'), of(day?.protein?.length ?? 0, PROTEIN_MEALS.length)],
    [track.steps, t('Stappen', 'Steps'), day?.steps === undefined ? '-' : num(day.steps)],
    [track.sweets, t('Snoepen', 'Sweets'), day?.noSweets === undefined ? '-' : day.noSweets ? t('Nee', 'No') : t('Ja', 'Yes')],
  ]
  return <span className="day-summary">{rows.filter(([on]) => on).map(([, label, value]) => <span key={label}><span className="muted">{label}</span> <b>{value}</b></span>)}</span>
}

function DayFields({ date }: { date: ISODate }) {
  const { now, plan, days, settings, saveDay, toast } = useStore()
  const day = days.find((d) => d.date === date)
  const [steps, setSteps] = useState(day?.steps?.toString() ?? '')
  const [weight, setWeight] = useState(inputNumber(day?.weight))
  // Een antwoord op de vraag bovenaan komt ook hier binnen.
  useEffect(() => setSteps(day?.steps?.toString() ?? ''), [day?.steps])
  useEffect(() => setWeight(inputNumber(day?.weight)), [day?.weight])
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
    if (n === null) return toast(t('Vul je stappen in als getal.', 'Enter your steps as a number.'))
    if (n !== day?.steps) saveDay({ steps: n }, date)
  }
  /** De iPhone-opdracht kopieert je stappen uit Gezondheid. Een webapp mag die niet zelf lezen. */
  const pasteSteps = async () => {
    const text = await navigator.clipboard?.readText().catch(() => null)
    const n = text ? parseSteps(text) : null
    if (n === null) return toast(t('Geen stappen gevonden. Start eerst je opdracht en tik dan op plakken.', 'No steps found. Run your shortcut first, then tap paste.'))
    if (!(await saveDay({ steps: n }, date))) return
    setSteps(String(n))
    toast(t(`${num(n)} stappen opgeslagen.`, `${num(n)} steps saved.`))
  }
  const saveWeight = () => {
    const kg = weight.trim() ? parseNumber(weight.replace(/\s*kg$/i, '')) : undefined
    if (kg === null || (kg !== undefined && (kg < WEIGHT.min || kg > WEIGHT.max))) return toast(t('Vul je gewicht in kg in, bijvoorbeeld 80,4.', 'Enter your weight in kg, for example 80.4.'))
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
      {(track.weight || supplements || bike) && <h3 className="day-part">{t('Ochtend', 'Morning')}</h3>}
      {track.weight && <div>
        <div className="row">
          <label className="field">
            {t('Gewicht (kg)', 'Weight (kg)')}
            <input inputMode="decimal" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} onBlur={saveWeight} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          {average !== null && <p className="aside"><strong>{formatKm(average)} kg</strong><br /><span className="muted">{t('gemiddeld, 7 dagen', 'average, 7 days')}</span></p>}
        </div>
        {date === now && losesFast(days, now) && <p className="note">{t('Je gemiddelde zakt snel. Eet wat meer, zeker rond je lopen.', 'Your average is dropping fast. Eat a bit more, especially around your runs.')}</p>}
      </div>}
      {supplements && <fieldset className="checks-row wrap">
        <legend>{t('Supplementen', 'Supplements')}</legend>
        {settings.supplements.map((x) => <Check key={x.id} label={supplementLabel(x)} checked={day?.supplements?.includes(x.id) ?? false} onChange={(v) => setSupplement(x.id, v)} />)}
      </fieldset>}
      {bike && <fieldset className="checks-row">
        <legend>{t('Fietsen', 'Cycling')}</legend>
        <Check label={t('Heen op de fiets', 'Cycled to work')} checked={day?.bikeTo ?? false} onChange={(bikeTo) => saveDay({ bikeTo }, date)} />
      </fieldset>}
      {(food || bike || track.water) && <h3 className="day-part">{t('Overdag', 'Daytime')}</h3>}
      {food && <div>
        <h4>{t('Voeding', 'Food')}</h4>
        {track.kcal && <button className="meter" onClick={() => setEating(true)}>
          <span><strong>{num(kcal ?? 0)}</strong> {t('van', 'of')} {num(settings.kcalGoal)} kcal</span>
          <Icon name="plus" />
          <progress max={settings.kcalGoal} value={Math.min(kcal ?? 0, settings.kcalGoal)} aria-hidden="true" />
        </button>}
        {track.protein && <fieldset className="checks-row sub">
          <legend>{t('Eiwit gegeten bij', 'Protein eaten at')}</legend>
          {PROTEIN_MEALS.map((m) => <Check key={m.id} label={m.label} checked={day?.protein?.includes(m.id) ?? false} onChange={(v) => setProtein(m.id, v)} />)}
        </fieldset>}
        {long && <p className="note">{t(`Lange loop op deze dag. Eet gerust meer dan ${num(settings.kcalGoal)} kcal, je lijf heeft het nodig.`, `Long run on this day. Feel free to eat more than ${num(settings.kcalGoal)} kcal, your body needs it.`)}</p>}
      </div>}
      {track.water && date === now && <WaterMeter />}
      {track.water && date !== now && <p className="muted">{t(`Water: ${formatWater(day?.water ?? 0)} van ${formatWater(settings.waterGoal)}.`, `Water: ${formatWater(day?.water ?? 0)} of ${formatWater(settings.waterGoal)}.`)}</p>}
      {bike && <fieldset className="checks-row">
        <legend>{t('Fietsen', 'Cycling')}</legend>
        <Check label={t('Terug op de fiets', 'Cycled back')} checked={day?.bikeBack ?? false} onChange={(bikeBack) => saveDay({ bikeBack }, date)} />
      </fieldset>}
      {(track.steps || track.sweets) && <h3 className="day-part">{t('Avond', 'Evening')}</h3>}
      {track.steps && <div>
        <div className="row">
          <label className="field">
            {t('Stappen', 'Steps')}
            <input inputMode="numeric" autoComplete="off" placeholder={num(settings.stepGoal)} value={steps} onChange={(e) => setSteps(e.target.value)} onBlur={saveSteps} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <button className="paste" onClick={pasteSteps}>{t('Plak uit Gezondheid', 'Paste from Health')}</button>
        </div>
        <progress max={settings.stepGoal} value={Math.min(day?.steps ?? 0, settings.stepGoal)} aria-label={t(`Stappen van ${settings.stepGoal}`, `Steps out of ${settings.stepGoal}`)} />
        {(day?.steps ?? 0) >= settings.stepGoal && <p className="muted">{t(`Je ${num(settings.stepGoal)} stappen zijn binnen.`, `You reached your ${num(settings.stepGoal)} steps.`)}</p>}
      </div>}
      {track.sweets && <fieldset className="checks-row">
        <legend>{t('Snoepen', 'Sweets')}</legend>
        <Check label={t('Niet gesnoept', 'No sweets')} checked={day?.noSweets === true} onChange={(on) => saveDay({ noSweets: on || undefined }, date)} />
        <Check label={t('Wel gesnoept', 'Had sweets')} checked={day?.noSweets === false} onChange={(on) => saveDay({ noSweets: on ? false : undefined }, date)} />
      </fieldset>}
      {eating && <FoodSheet date={date} onClose={() => setEating(false)} />}
    </div>
  )
}
