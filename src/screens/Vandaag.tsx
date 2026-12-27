import { useState } from 'react'
import { CheckFields } from '../components/CheckFields'
import { DecisionCard } from '../components/DecisionCard'
import { LongRunTips } from '../components/LongRunCard'
import { InstallHint } from '../components/InstallHint'
import { QuestionCard } from '../components/QuestionCard'
import { RewardsCard } from '../components/Badges'
import { ScoreCard } from '../components/ScoreCard'
import { TrendCards } from '../components/TrendCards'
import { DailyCard } from '../components/DailyCard'
import { Icon } from '../components/Icon'
import { LogSheet } from '../components/LogSheet'
import { SkipSheet } from '../components/OutcomeSheet'
import { Panorama } from '../components/Panorama'
import { BackupCard, ReviewCard } from '../components/WeekCards'
import { WaterButton } from '../components/WaterButton'
import { PLAN_START } from '../data/schema'
import { foodTips } from '../data/voeding'
import { advise, disclaimer } from '../lib/advies'
import { addDays, dayNames, daysBetween, formatDate, formatDay, weekday } from '../lib/dates'
import { capitalize, formatKm } from '../lib/format'
import { nextRace, isDone, missingUpdate, nextSession, openDecision, sessionsOn, weekOf } from '../lib/plan'
import { tipForNow } from '../lib/tipvannu'
import { findTrends } from '../lib/trends'
import { BACKUPS, openQuestions } from '../lib/vragen'
import type { DayCheck, Session } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function Vandaag() {
  const { now, hour, plan, logs, checks, days, settings } = useStore()
  const [skipping, setSkipping] = useState<Session | null>(null)
  const [logging, setLogging] = useState<{ session?: Session } | null>(null)
  const next = nextSession(plan, logs, now)
  const skippedToday = sessionsOn(plan, now).some((s) => s.skipped)
  const race = nextRace(plan.races, now)
  const planned = sessionsOn(plan, now)
  const check = checks.find((c) => c.date === now)
  const advice = advise(check, checks, planned.length > 0, planned.some((s) => s.kind === 'kracht'))
  const week = plan.weeks[weekOf(now) - 1]
  const adjustment = week?.adjustment
  const weekLabel = now < PLAN_START ? t(`Aanloop naar week 1 op ${formatDate(PLAN_START)}`, `Run-up to week 1 on ${formatDate(PLAN_START)}`) : week ? t(`Week ${week.week} van 52`, `Week ${week.week} of 52`) : ''
  const day = days.find((d) => d.date === now)
  const open = planned.find((s) => !s.skipped && !isDone(s, logs))
  const missing = missingUpdate(plan, logs, now)
  const tomorrow = sessionsOn(plan, addDays(now, 1))
  const agreed = days.find((d) => d.date === addDays(now, -1))?.tomorrow
  const questions = openQuestions({ now, hour, day, yesterday: days.find((d) => d.date === addDays(now, -1)), check, settings, trainingOpen: Boolean(open), trainingTomorrow: tomorrow.length > 0 })
  const sweetTrend = findTrends({ days, logs, checks }, now, settings).some((x) => x.theme.id === 'snoep')
  const tip = settings.tips && tipForNow(day, check, hour, settings, sweetTrend)
  const decision = openDecision(settings, plan.races, now)
  // Zolang de vragen over je lijf openstaan, staat de dagcheck er niet dubbel bij.
  const asking = questions.some((q) => ['slaap', 'benen', 'pijn', 'ziek'].includes(q))
  const checked = Boolean(check?.sleep && check.legs && check.pain && check.sick)
  const pause = next?.date === now && advice && advice.level !== 'gaan' ? advice : null

  return (
    <>
      <InstallHint />
      <QuestionCard questions={questions} session={open} onLog={() => setLogging({ session: open })} onSkip={() => setSkipping(open!)} />
      {missing && (
        <section className="card">
          <h2>{t(`Hoe ging je loop van ${dayNames()[weekday(missing.date)]}?`, `How was your run on ${dayNames()[weekday(missing.date)]}?`)}</h2>
          <p>{t('Met je update stel ik je schema bij.', 'I use your update to adjust your plan.')}</p>
          <div className="options">
            <button onClick={() => setLogging({ session: missing })}>{t('Vertel het', 'Tell me')}</button>
            <button onClick={() => setSkipping(missing)}>{t('Niet gelopen', 'Did not run')}</button>
          </div>
        </section>
      )}
      <section className="hero">
        <Panorama />
        {next?.date === now ? (
          <article className="bib">
            <p className="bib-when">{t(`Vandaag, ${formatDay(now)}`, `Today, ${formatDay(now)}`)}</p>
            <p className="bib-number">{next.km ? <>{formatKm(next.km)}<small>km</small></> : next.minutes ? <>{next.minutes}<small>min</small></> : t('Kracht', 'Strength')}</p>
            <h2>{next.title}</h2>
            <p>{next.detail}</p>
            {next.change && <p className="bib-plan"><strong>{t('Bijgesteld.', 'Adjusted.')}</strong> {next.change.why} {t(`Was: ${next.change.was}.`, `Was: ${next.change.was}.`)}</p>}
            {next.kind !== 'kracht' && <a className="bib-link" href="#hardlopen">{t('Zo loop je deze training', 'How to run this session')}</a>}
            {agreed && !pause && <p className="bib-plan"><strong>{t(`Je plan: ${agreed.time} uur.`, `Your plan: ${agreed.time}.`)}</strong> {t('Lukt het niet?', 'Not working out?')} {BACKUPS.find((x) => x.id === agreed.backup)!.label}.</p>}
            {pause && <p className="bib-advice"><strong>{pause.title}.</strong> {pause.text}</p>}
            <button className="primary" onClick={() => setLogging({ session: next })}><Icon name="check" /> {next.kind === 'kracht' ? t('Log deze training', 'Log this session') : t('Vertel hoe het ging', 'Tell how it went')}</button>
            <p className="bib-foot">{weekLabel}</p>
          </article>
        ) : (
          <article className="bib">
            <p className="bib-when">{t(`Vandaag, ${formatDay(now)}`, `Today, ${formatDay(now)}`)}</p>
            <p className="bib-number">{planned.length && !skippedToday ? t('Klaar', 'Done') : t('Rust', 'Rest')}</p>
            <p>{skippedToday ? t('Vandaag loop je niet. Inhalen hoeft niet.', 'No run today. No need to catch up.') : planned.length ? t('Je training van vandaag zit erop.', "Today's session is done.") : t('Vandaag staat er geen training.', 'No session planned today.')}</p>
            {next && <p><strong>{capitalize(next.date === addDays(now, 1) ? t('morgen', 'tomorrow') : formatDay(next.date))}: {next.title}</strong>{next.km ? `, ${formatKm(next.km)} km` : next.minutes ? `, ${next.minutes} min` : ''}</p>}
            {!next && <p>{t('Alle weken van 2027 zijn voorbij. Goed gedaan.', 'All weeks of 2027 are done. Well done.')}</p>}
            <p className="bib-foot">{weekLabel}</p>
          </article>
        )}
      </section>
      <button className="wide" onClick={() => setLogging({})}><Icon name="plus" /> {t('Andere training loggen', 'Log another session')}</button>

      <ReviewCard />
      <BackupCard />
      <LongRunTips className="card" sessions={[...planned, ...tomorrow]} />
      {(advice || !asking) && <CheckCard key={`check-${now}-${checked}`} check={check} />}
      {tip && <p className="tip"><strong>{t('Tip voor nu.', 'Tip for now.')}</strong> {tip}</p>}
      {adjustment && (
        <section className="card adjusted">
          <h2>{adjustment.reason === 'te-veel' ? t('Even wat lichter', 'A bit lighter for now') : t('Je schema past zich aan', 'Your plan is adjusting')}</h2>
          <p>{adjustment.text}</p>
          {week!.longKm < week!.originalKm && <p><strong>{t('Lange loop deze week', 'Long run this week')}: {formatKm(week!.longKm)} km</strong> {t('in plaats van', 'instead of')} {formatKm(week!.originalKm)} km.</p>}
        </section>
      )}
      <TrendCards single />
      {decision && <DecisionCard decision={decision} />}
      <ScoreCard />
      <RewardsCard />
      <DailyCard key={`day-${now}`} />
      {race && (
        <a className="card countdown" href="#wedstrijden">
          <strong>{daysBetween(now, race.date)}</strong>
          <span>{daysBetween(now, race.date) === 1 ? t('dag', 'day') : t('dagen', 'days')} {t('tot', 'until')} <b>{race.name}</b><br /><small className="muted">{formatDay(race.date)}, {formatKm(race.runKm)} km</small></span>
        </a>
      )}
      <FoodCard key={`food-${now}`} />
      {settings.track.water && <WaterButton />}
      {skipping && <SkipSheet session={skipping} onClose={() => setSkipping(null)} />}
      {logging && <LogSheet session={logging.session} onClose={() => setLogging(null)} />}
    </>
  )
}

function CheckCard({ check }: { check?: DayCheck }) {
  const { now, plan, checks } = useStore()
  const planned = sessionsOn(plan, now)
  const advice = advise(check, checks, planned.length > 0, planned.some((s) => s.kind === 'kracht'))
  const complete = Boolean(check?.sleep && check.legs && check.pain && check.sick)
  // Al ingevuld bij het openen: toon alleen het advies.
  const [editing, setEditing] = useState(!complete)
  return (
    <section className="card">
      <div className="card-head">
        <h2>{editing ? t('Hoe gaat het vandaag?', 'How are you today?') : t('Je dagcheck', 'Your daily check')}</h2>
        {complete && <button className="quiet" onClick={() => setEditing(!editing)}>{editing ? t('Klaar', 'Done') : t('Wijzig', 'Edit')}</button>}
      </div>
      {editing && <CheckFields date={now} />}
      <div aria-live="polite">
        {advice && (
          <div className={`advice ${advice.level}`}>
            <h3>{advice.title}</h3>
            <p>{advice.text}</p>
            {advice.extra && <p><strong>{advice.extra}</strong></p>}
            <small>{disclaimer()}</small>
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
      <h2>{t('Voedingstips', 'Food tips')}</h2>
      <h3>{tips.title}</h3>
      <ul>{tips.tips.map((t) => <li key={t}>{t}</li>)}</ul>
      <label className="field">
        {t('Wat werkte goed?', 'What worked well?')}
        <textarea rows={2} placeholder={t('Bijvoorbeeld: banaan vooraf ging prima', 'For example: banana beforehand went fine')} value={food} onChange={(e) => setFood(e.target.value)} onBlur={() => food.trim() !== (day?.food ?? '') && saveDay({ food: food.trim() || undefined })} />
      </label>
      {earlier.length > 0 && (
        <details>
          <summary>{t('Eerdere notities', 'Earlier notes')}</summary>
          <ul>{earlier.map((d) => <li key={d.date}>{formatDay(d.date)}: {d.food}</li>)}</ul>
        </details>
      )}
    </section>
  )
}
