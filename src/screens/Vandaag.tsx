import { useState } from 'react'
import { Choice } from '../components/Choice'
import { DailyCard } from '../components/DailyCard'
import { DecisionCard } from '../components/DecisionCard'
import { Icon } from '../components/Icon'
import { InstallHint } from '../components/InstallHint'
import { LogSheet } from '../components/LogSheet'
import { Panorama } from '../components/Panorama'
import { TrendCards } from '../components/TrendCards'
import { WaterBar } from '../components/WaterBar'
import { PLAN_START } from '../data/schema'
import { foodTips } from '../data/voeding'
import { DISCLAIMER, advise } from '../lib/advies'
import { addDays, daysBetween, formatDate, formatDay } from '../lib/dates'
import { capitalize, formatKm } from '../lib/format'
import { nextRace, nextSession, openDecision, sessionsOn, weekOf } from '../lib/plan'
import { tipForNow } from '../lib/tipvannu'
import { findTrends } from '../lib/trends'
import type { DayCheck, Session } from '../lib/types'
import { useStore } from '../store'

export function Vandaag() {
  const { now, hour, plan, logs, checks, days, settings } = useStore()
  const [logging, setLogging] = useState<{ session?: Session } | null>(null)
  const next = nextSession(plan, logs, now)
  const race = nextRace(plan.races, now)
  const decision = openDecision(settings, plan.races, now)
  const planned = sessionsOn(plan, now)
  const check = checks.find((c) => c.date === now)
  const advice = advise(check, checks, planned.length > 0, planned.some((s) => s.kind === 'kracht'))
  const week = plan.weeks[weekOf(now) - 1]
  const adjustment = week?.adjustment
  const sweetTrend = findTrends({ days, logs, checks }, now, settings).some((t) => t.theme.id === 'snoep')
  const tip = !settings.tips ? null : tipForNow(days.find((d) => d.date === now), check, hour, settings, sweetTrend)
  const weekLabel = now < PLAN_START ? `Aanloop naar week 1 op ${formatDate(PLAN_START)}` : week ? `Week ${week.week} van 52` : ''
  const pause = next?.date === now && advice && advice.level !== 'gaan' ? advice : null

  return (
    <>
      <InstallHint />
      <section className="hero">
        <Panorama />
        {next?.date === now ? (
          <article className="bib">
            <p className="bib-when">Vandaag, {formatDay(now)}</p>
            <p className="bib-number">{next.km ? <>{formatKm(next.km)}<small>km</small></> : next.minutes ? <>{next.minutes}<small>min</small></> : 'Kracht'}</p>
            <h2>{next.title}</h2>
            <p>{next.detail}</p>
            {pause && <p className="bib-advice"><strong>{pause.title}.</strong> {pause.text}</p>}
            <button className="primary" onClick={() => setLogging({ session: next })}><Icon name="check" /> Log deze training</button>
            <p className="bib-foot">{weekLabel}</p>
          </article>
        ) : (
          <article className="bib">
            <p className="bib-when">Vandaag, {formatDay(now)}</p>
            <p className="bib-number">{planned.length ? 'Klaar' : 'Rust'}</p>
            <p>{planned.length ? 'Je training van vandaag zit erop.' : 'Vandaag staat er geen training.'}</p>
            {next && <p><strong>{capitalize(next.date === addDays(now, 1) ? 'morgen' : formatDay(next.date))}: {next.title}</strong>{next.km ? `, ${formatKm(next.km)} km` : next.minutes ? `, ${next.minutes} min` : ''}</p>}
            {!next && <p>Alle weken van 2027 zijn voorbij. Goed gedaan.</p>}
            <p className="bib-foot">{weekLabel}</p>
          </article>
        )}
      </section>
      {tip && <p className="tip"><strong>Tip voor nu.</strong> {tip}</p>}
      <button className="wide" onClick={() => setLogging({})}><Icon name="plus" /> Andere training loggen</button>

      {adjustment && (
        <section className="card adjusted">
          <h2>{adjustment.reason === 'te-veel' ? 'Even wat lichter' : 'Je schema past zich aan'}</h2>
          <p>{adjustment.text}</p>
          {week!.longKm < week!.originalKm && <p><strong>Lange loop deze week: {formatKm(week!.longKm)} km</strong> in plaats van {formatKm(week!.originalKm)} km.</p>}
        </section>
      )}
      <TrendCards single />
      {decision && <DecisionCard decision={decision} />}
      <DailyCard key={`day-${now}`} />
      <CheckCard key={`check-${now}`} check={check} />
      {race && (
        <a className="card countdown" href="#wedstrijden">
          <strong>{daysBetween(now, race.date)}</strong>
          <span>{daysBetween(now, race.date) === 1 ? 'dag' : 'dagen'} tot <b>{race.name}</b><br /><small className="muted">{formatDay(race.date)}, {formatKm(race.runKm)} km</small></span>
        </a>
      )}
      <FoodCard key={`food-${now}`} />
      {settings.track.water && <WaterBar />}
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

function FoodCard() {
  const { now, plan, days, saveDay } = useStore()
  const day = days.find((d) => d.date === now)
  const [food, setFood] = useState(day?.food ?? '')
  const tips = foodTips(sessionsOn(plan, now), sessionsOn(plan, addDays(now, 1)))
  const earlier = days.filter((d) => d.food && d.date < now).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  return (
    <section className="card">
      <h2>Voedingstips</h2>
      <h3>{tips.title}</h3>
      <ul>{tips.tips.map((t) => <li key={t}>{t}</li>)}</ul>
      <label className="field">
        Wat werkte goed?
        <textarea rows={2} placeholder="Bijvoorbeeld: banaan vooraf ging prima" value={food} onChange={(e) => setFood(e.target.value)} onBlur={() => food.trim() !== (day?.food ?? '') && saveDay({ food: food.trim() || undefined })} />
      </label>
      {earlier.length > 0 && (
        <details>
          <summary>Eerdere notities</summary>
          <ul>{earlier.map((d) => <li key={d.date}>{formatDay(d.date)}: {d.food}</li>)}</ul>
        </details>
      )}
    </section>
  )
}
