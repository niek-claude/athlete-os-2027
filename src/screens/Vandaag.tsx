import { useState } from 'react'
import { Choice } from '../components/Choice'
import { DecisionCard } from '../components/DecisionCard'
import { Icon } from '../components/Icon'
import { InstallHint } from '../components/InstallHint'
import { LogSheet } from '../components/LogSheet'
import { Panorama } from '../components/Panorama'
import { SafetyNote } from '../components/SafetySheet'
import { WaterBar } from '../components/WaterBar'
import { STEP_GOAL } from '../data/schema'
import { foodTips } from '../data/voeding'
import { DISCLAIMER, advise } from '../lib/advies'
import { weekSummary } from '../lib/dagelijks'
import { addDays, daysBetween, formatDay, relativeDay } from '../lib/dates'
import { capitalize, formatKm, parseSteps } from '../lib/format'
import { nextRace, nextSession, openDecision, sessionsOn, weekOf } from '../lib/plan'
import type { DayCheck, DayLog, Session } from '../lib/types'
import { useStore } from '../store'

export function Vandaag() {
  const { now, plan, logs, checks, settings } = useStore()
  const [logging, setLogging] = useState<{ session?: Session } | null>(null)
  const next = nextSession(plan, logs, now)
  const race = nextRace(plan.races, now)
  const decision = openDecision(settings, plan.races, now)
  const planned = sessionsOn(plan, now)
  const check = checks.find((c) => c.date === now)
  const advice = advise(check, checks, planned.length > 0, planned.some((s) => s.kind === 'kracht'))
  const week = plan.weeks[weekOf(now) - 1]
  const adjustment = week?.adjustment
  const pause = next?.date === now && advice && advice.level !== 'gaan' ? advice : null

  return (
    <>
      <InstallHint />
      <section className="hero">
        <Panorama />
        {next ? (
          <article className="bib">
            <p className="bib-when">{next.date <= addDays(now, 1) ? `${capitalize(relativeDay(next.date, now))}, ` : ''}{next.date <= addDays(now, 1) ? formatDay(next.date) : capitalize(formatDay(next.date))}</p>
            <p className="bib-number">
              {next.km ? <>{formatKm(next.km)}<small>km</small></> : next.minutes ? <>{next.minutes}<small>min</small></> : 'Kracht'}
            </p>
            <h2>{next.title}</h2>
            <p>{next.detail}</p>
            {pause && <p className="bib-advice"><strong>{pause.title}.</strong> {pause.text}</p>}
            <button className="primary" onClick={() => setLogging({ session: next })}><Icon name="check" /> Log deze training</button>
            <p className="bib-foot">Week {next.week} van 52</p>
          </article>
        ) : (
          <article className="bib"><h2>Je jaar zit erop</h2><p>Alle weken van 2027 zijn voorbij. Goed gedaan.</p></article>
        )}
      </section>
      <button className="wide" onClick={() => setLogging({})}><Icon name="plus" /> Andere training loggen</button>

      {adjustment && (
        <section className="card adjusted">
          <h2>{adjustment.reason === 'te-veel' ? 'Even wat lichter' : 'Je schema past zich aan'}</h2>
          <p>{adjustment.text}</p>
          {week!.longKm < week!.originalKm && <p><strong>Lange loop deze week: {formatKm(week!.longKm)} km</strong> in plaats van {formatKm(week!.originalKm)} km.</p>}
        </section>
      )}
      {decision && <DecisionCard decision={decision} />}
      <CheckCard key={`check-${now}`} check={check} />
      {race && (
        <a className="card countdown" href="#wedstrijden">
          <strong>{daysBetween(now, race.date)}</strong>
          <span>{daysBetween(now, race.date) === 1 ? 'dag' : 'dagen'} tot <b>{race.name}</b><br /><small className="muted">{formatDay(race.date)}, {formatKm(race.runKm)} km</small></span>
        </a>
      )}
      <DailyCard key={now} />
      <SafetyNote />
      <WaterBar />
      {logging && <LogSheet session={logging.session} onClose={() => setLogging(null)} />}
    </>
  )
}

function CheckCard({ check }: { check?: DayCheck }) {
  const { now, plan, checks, saveCheck } = useStore()
  const planned = sessionsOn(plan, now)
  const advice = advise(check, checks, planned.length > 0, planned.some((s) => s.kind === 'kracht'))
  const complete = Boolean(check?.sleep && check.legs && check.pain && check.sick)
  // Al ingevuld bij het openen: toon alleen het advies.
  const [editing, setEditing] = useState(!complete)
  const set = (change: Partial<DayCheck>) => saveCheck({ ...check, date: now, ...change })
  return (
    <section className="card">
      <div className="card-head">
        <h2>{editing ? 'Hoe gaat het vandaag?' : 'Je dagcheck'}</h2>
        {complete && <button className="quiet" onClick={() => setEditing(!editing)}>{editing ? 'Klaar' : 'Wijzig'}</button>}
      </div>
      {editing && <div className="checks">
        <Choice label="Slaap" options={[{ id: 'goed', label: 'Goed' }, { id: 'slecht', label: 'Slecht' }]} value={check?.sleep} onChange={(sleep) => set({ sleep })} />
        <Choice label="Benen" options={[{ id: 'fris', label: 'Fris' }, { id: 'zwaar', label: 'Zwaar' }]} value={check?.legs} onChange={(legs) => set({ legs })} />
        <Choice label="Pijn" options={[{ id: 'nee', label: 'Nee' }, { id: 'ja', label: 'Ja' }]} value={check?.pain} onChange={(pain) => set({ pain })} />
        <Choice label="Ziek" options={[{ id: 'nee', label: 'Nee' }, { id: 'ziek', label: 'Ziek' }, { id: 'koorts', label: 'Koorts' }]} value={check?.sick} onChange={(sick) => set({ sick })} />
      </div>}
      <div aria-live="polite">
        {advice && (
          <div className={`advice ${advice.level}`}>
            <h3>{advice.title}</h3>
            <p>{advice.text}</p>
            {advice.extra && <p><strong>{advice.extra}</strong></p>}
            <small>{DISCLAIMER}</small>
          </div>
        )}
      </div>
    </section>
  )
}

function DailyCard() {
  const { now, plan, days, saveDay, toast } = useStore()
  const day = days.find((d) => d.date === now)
  const [steps, setSteps] = useState(day?.steps?.toString() ?? '')
  const [food, setFood] = useState(day?.food ?? '')
  const { averageSteps, commutes } = weekSummary(days, now)
  const tips = foodTips(sessionsOn(plan, now), sessionsOn(plan, addDays(now, 1)))
  const earlier = days.filter((d) => d.food && d.date < now).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const set = (change: Partial<DayLog>) => saveDay(change)

  const saveSteps = () => {
    const n = steps.trim() ? parseSteps(steps) : undefined
    if (n === null) return toast('Vul je stappen in als getal.')
    if (n !== day?.steps) set({ steps: n })
  }
  /** De iPhone-opdracht kopieert je stappen uit Gezondheid. Een webapp mag die niet zelf lezen. */
  const pasteSteps = async () => {
    const text = await navigator.clipboard?.readText().catch(() => null)
    const n = text ? parseSteps(text) : null
    if (n === null) return toast('Geen stappen gevonden. Start eerst je opdracht en tik dan op plakken.')
    if (!(await set({ steps: n }))) return
    setSteps(String(n))
    toast(`${n.toLocaleString('nl-NL')} stappen opgeslagen.`)
  }
  return (
    <>
      <section className="card">
        <h2>Elke dag</h2>
        <div className="row">
          <label className="field">
            Stappen
            <input inputMode="numeric" autoComplete="off" placeholder={STEP_GOAL.toLocaleString('nl-NL')} value={steps} onChange={(e) => setSteps(e.target.value)} onBlur={saveSteps} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <label className="toggle boxed">
            <input type="checkbox" checked={day?.commute ?? false} onChange={(e) => set({ commute: e.target.checked })} />
            <span>Naar werk gefietst</span>
          </label>
        </div>
        <button onClick={pasteSteps}>Plak stappen uit Gezondheid</button>
        <progress max={STEP_GOAL} value={Math.min(day?.steps ?? 0, STEP_GOAL)} aria-label={`Stappen van ${STEP_GOAL}`} />
        <p className="muted">
          {(day?.steps ?? 0) >= STEP_GOAL ? 'Je 7.500 stappen zijn binnen. ' : `Doel: ${STEP_GOAL.toLocaleString('nl-NL')} stappen. `}
          Deze week {averageSteps === null ? '' : `gemiddeld ${averageSteps.toLocaleString('nl-NL')} stappen en `}{commutes}× gefietst.
        </p>
      </section>
      <section className="card">
        <h2>Voeding</h2>
        <h3>{tips.title}</h3>
        <ul>{tips.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        <label className="field">
          Wat werkte goed?
          <textarea rows={2} placeholder="Bijvoorbeeld: banaan vooraf ging prima" value={food} onChange={(e) => setFood(e.target.value)} onBlur={() => food.trim() !== (day?.food ?? '') && set({ food: food.trim() || undefined })} />
        </label>
        {earlier.length > 0 && (
          <details>
            <summary>Eerdere notities</summary>
            <ul>{earlier.map((d) => <li key={d.date}>{formatDay(d.date)}: {d.food}</li>)}</ul>
          </details>
        )}
      </section>
    </>
  )
}
