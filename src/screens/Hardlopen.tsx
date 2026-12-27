import { useState } from 'react'
import { Choice } from '../components/Choice'
import { SkipSheet } from '../components/OutcomeSheet'
import { Icon } from '../components/Icon'
import { LogSheet } from '../components/LogSheet'
import { LongRunTips } from '../components/LongRunCard'
import { TestSheet } from '../components/TestSheet'
import { MILESTONES, PLAN_START, WEEKS } from '../data/schema'
import { advise, disclaimer } from '../lib/advies'
import { addDays, dayNames, daysBetween, formatDate, formatDay, formatShort, weekday } from '../lib/dates'
import { capitalize, formatKm } from '../lib/format'
import { PAIN_SPOTS, SKIP_REASONS, currentPaces, logFor } from '../lib/bijstellen'
import { FEELINGS } from '../lib/logboek'
import { blocks, describe, isLightWeek, phaseOf, weekKm } from '../lib/looptraining'
import { isDone, weekOf, weekStart } from '../lib/plan'
import { GOALS, MARATHON_KM, milestoneFactor, formatHours, formatPace, formatRange, paceOf, predict, progress, type Paces } from '../lib/tempo'
import type { RunTest, Session, TrainingLog } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function Hardlopen() {
  const { now, plan, logs, checks, settings } = useStore()
  const current = Math.min(WEEKS, Math.max(0, weekOf(now)))
  const [offset, setOffset] = useState(0)
  const [logging, setLogging] = useState<{ session: Session; log?: TrainingLog } | null>(null)
  const [skipping, setSkipping] = useState<Session | null>(null)
  const [testing, setTesting] = useState<{ test?: RunTest } | null>(null)
  const number = Math.min(WEEKS, Math.max(0, current + offset))
  const week = plan.weeks[number - 1]
  const sessions = week?.sessions ?? plan.runUp
  const paces = currentPaces(settings, logs, plan)
  const phase = phaseOf(number)
  const next = sessions.find((s) => s.date >= now && !s.skipped && !isDone(s, logs))
  const strength = week?.strength.map((s) => dayNames()[weekday(s.date)]) ?? []
  const advice = advise(checks.find((c) => c.date === now), checks, sessions.some((s) => s.date === now))
  const start = week?.start ?? plan.runUp[0]?.date ?? now
  const end = week?.end ?? addDays(PLAN_START, -1)

  return (
    <>
      {!settings.tests.length && (
        <section className="card">
          <h2>{t('Vul je 0-meting in', 'Enter your baseline test')}</h2>
          <p>{t('Dan krijg je bij elke training een tempo en hartslag die bij jou passen.', 'Then every session gets a pace and heart rate that suit you.')}</p>
          <button className="primary" onClick={() => setTesting({})}>{t('0-meting invullen', 'Enter baseline test')}</button>
        </section>
      )}

      <section className="card run-week">
        <div className="month-nav">
          <button className="icon-button back" disabled={number === 0} aria-label={t('Vorige week', 'Previous week')} onClick={() => setOffset(number - 1 - current)}><Icon name="next" /></button>
          <div aria-live="polite">
            <h2>{number ? `Week ${number}` : t('Aanloop', 'Run-up')}</h2>
            <small className="muted">{formatShort(start)} {t('t/m', 'to')} {formatShort(end)}{number === current && t(', deze week', ', this week')}</small>
          </div>
          <button className="icon-button" disabled={number === WEEKS} aria-label={t('Volgende week', 'Next week')} onClick={() => setOffset(number + 1 - current)}><Icon name="next" /></button>
        </div>
        {number !== current && <button onClick={() => setOffset(0)}>{t('Terug naar deze week', 'Back to this week')}</button>}
        <p>{number > 0 && <strong>{phase.title}. </strong>}{phase.text}</p>
        {week && <p><strong>{week.races.length ? t('Wedstrijdweek.', 'Race week.') : isLightWeek(number) ? t('Lichtere week.', 'Lighter week.') : t('Opbouwweek.', 'Build week.')}</strong> {week.races.length ? t('Je traint minder, zodat je fris start.', 'You train less, so you start fresh.') : isLightWeek(number) ? t('Je lijf wordt sterker terwijl je herstelt.', 'Your body gets stronger while you recover.') : t('Een kleine stap verder dan vorige week.', 'A small step beyond last week.')}</p>}
        <p className="muted">{t(`${sessions.length} keer lopen, ongeveer ${weekKm({ sessions }, paces)} km.`, `${sessions.length} runs, about ${weekKm({ sessions }, paces)} km.`)}{strength.length > 0 && ` ${t(`Kracht op ${strength.join(' en ')}.`, `Strength on ${strength.join(' and ')}.`)}`}</p>
        {week?.adjustment && <p className="note">{week.adjustment.text}</p>}
        {number === current && advice && advice.level !== 'gaan' && <p className="note"><strong>{t('Vandaag', 'Today')}: {advice.title}.</strong> {advice.text}</p>}
        <div>
          {sessions.map((s) => <Training key={`${s.id}-${s.id === next?.id}`} session={s} paces={paces} open={s.id === next?.id} log={logFor(s, logs)} early={s.date > now} onLog={s.date <= now || s.week === weekOf(now) ? (log) => setLogging({ session: s, log }) : undefined} onSkip={() => setSkipping(s)} />)}
        </div>
        <LongRunTips sessions={sessions} />
      </section>

      <MarathonCard paces={paces} />
      <BlocksCard week={current} onWeek={(w) => { setOffset(w - current); scrollTo(0, 0) }} />
      {paces && <PaceCard paces={paces} />}
      {settings.tests.length > 0 && <TestsCard onOpen={(test) => setTesting({ test })} />}

      {logging && <LogSheet session={logging.log ? undefined : logging.session} log={logging.log} onClose={() => setLogging(null)} />}
      {skipping && <SkipSheet session={skipping} onClose={() => setSkipping(null)} />}
      {testing && <TestSheet test={testing.test} onClose={() => setTesting(null)} />}
    </>
  )
}

function Training({ session: s, paces, open, log, early, onLog, onSkip }: { early: boolean; session: Session; paces: Paces | null; open: boolean; log?: TrainingLog; onLog?: (log?: TrainingLog) => void; onSkip: () => void }) {
  const info = describe(s, paces)
  const skipped = s.skipped && SKIP_REASONS.find((x) => x.id === s.skipped)!.label.toLowerCase()
  return (
    <details className="training" open={open}>
      <summary>
        <span><small className="muted">{capitalize(formatDay(s.date))}</small><b>{s.title}</b>{log ? <span className="done"><Icon name="check" /> {t('gedaan', 'done')}</span> : skipped ? <small className="muted">{t('overgeslagen', 'skipped')}: {skipped}</small> : s.change && <small className="changed">{t('bijgesteld, was', 'adjusted, was')} {s.change.was}</small>}</span>
        <strong>{s.km ? `${formatKm(s.km)} km` : `${s.minutes} min`}</strong>
      </summary>
      <div>
        {!log && s.change && <p className="note">{s.change.why} {t(`Eerst stond hier: ${s.change.title}, ${s.change.was}.`, `This was: ${s.change.title}, ${s.change.was}.`)}</p>}
        {log && <p className="note">{updateText(log)}</p>}
        <p>{info.why}</p>
        <ol className="steps">
          {info.steps.map((x) => <li key={x.title}><b>{x.title}</b><span>{x.text}</span>{x.target && <span className="target">{x.target}</span>}</li>)}
        </ol>
        {info.tip && <p className="muted">{info.tip}</p>}
        {log ? <button onClick={() => onLog?.(log)}><Icon name="edit" /> {t('Update wijzigen', 'Edit update')}</button> : (
          <div className={onLog ? 'options' : 'stack'}>
            {onLog && <button className={early ? undefined : 'primary'} onClick={() => onLog()}>{early ? t('Al gedaan', 'Already done') : t('Hoe ging het?', 'How did it go?')}</button>}
            <button onClick={onSkip}>{skipped ? t('Reden wijzigen', 'Change reason') : t('Lukt niet', "Can't do it")}</button>
          </div>
        )}
      </div>
    </details>
  )
}

/** Je update in één regel. */
function updateText(l: TrainingLog): string {
  const spot = l.painAt && PAIN_SPOTS.find((x) => x.id === l.painAt)!.label.toLowerCase()
  return [
    `${l.minutes} min${l.km ? `, ${formatKm(l.km)} km` : ''}`,
    l.hr && t(`hartslag ${l.hr}`, `heart rate ${l.hr}`),
    `${t('voelde', 'felt')} ${FEELINGS.find((f) => f.id === l.feeling)!.label.toLowerCase()}`,
    l.blocksPlanned && t(`${l.blocks} van ${l.blocksPlanned} blokken`, `${l.blocks} of ${l.blocksPlanned} blocks`),
    l.short && t('korter dan gepland', 'shorter than planned'),
    l.pain && l.pain !== 'nee' && `${l.pain === 'ja' ? t('pijn', 'pain') : t('beetje pijn', 'a little pain')}${spot ? ` (${spot})` : ''}`,
  ].filter(Boolean).join(', ') + '.'
}

function MarathonCard({ paces }: { paces: Paces | null }) {
  const { now, plan, settings, saveSettings } = useStore()
  const race = plan.races.find((r) => r.id === 'eindhoven')
  if (!race || race.status === 'niet' || race.date < now) return null
  const weeks = Math.floor(daysBetween(now, race.date) / 7)
  const full = race.runKm > 40
  const last = settings.tests.at(-1)
  const goal = settings.goalMinutes * 60
  const longest = Math.max(...plan.weeks.filter((w) => w.end < race.date).map((w) => w.longKm))
  return (
    <section className="card">
      <h2>{t('Op weg naar Eindhoven', 'On the way to Eindhoven')}</h2>
      <p>{weeks > 0 ? <><strong>{t(`Nog ${weeks} ${weeks === 1 ? 'week' : 'weken'}`, `${weeks} ${weeks === 1 ? 'week' : 'weeks'} to go`)}</strong> {t(`tot ${formatDate(race.date)}.`, `until ${formatDate(race.date)}.`)}</> : <strong>{t('Deze week is het zover.', 'This is the week.')}</strong>} {t(`Je langste loop vooraf is ${formatKm(longest)} km.`, `Your longest run before it is ${formatKm(longest)} km.`)}</p>
      {full ? (
        <>
          <Choice label={t('Je doel', 'Your goal')} options={GOALS} value={settings.goalMinutes} onChange={(goalMinutes) => saveSettings({ goalMinutes })} />
          {paces && (
            <p>{t('Je meting wijst nu op ongeveer', 'Your test now points to about')} <strong>{formatHours(paces.estimate)}</strong>. {goal === 0 ? t('Dat is een schatting, geen doel.', 'That is an estimate, not a target.')
              : paces.goalFar ? t(`Voor ${formatHours(goal)} moet je ongeveer ${Math.round((paces.estimate - goal) / MARATHON_KM)} seconden per km sneller worden. Ambitieus, maar je hebt nog tijd. Tot dan train je op je tempo van nu.`, `For ${formatHours(goal)} you need to get about ${Math.round((paces.estimate - goal) / MARATHON_KM)} seconds per km faster. Ambitious, but you still have time. Until then you train at your current pace.`)
              : t(`Je doel van ${formatHours(goal)} is binnen bereik als je de lange lopen goed doorkomt.`, `Your goal of ${formatHours(goal)} is within reach if the long runs go well.`)}</p>
          )}
        </>
      ) : <p>{t(`Je loopt daar nu ${formatKm(race.runKm)} km${last ? `, geschat in ${formatHours(predict(last, race.runKm))}` : ''}.`, `You will run ${formatKm(race.runKm)} km there${last ? `, estimated at ${formatHours(predict(last, race.runKm))}` : ''}.`)}</p>}
    </section>
  )
}

/** De lijn van 0-meting naar marathon: elk blok met zijn doel en de punten waarop je meet. */
function BlocksCard({ week, onWeek }: { week: number; onWeek: (week: number) => void }) {
  const { plan, settings } = useStore()
  const first = settings.tests[0]
  return (
    <section className="card">
      <h2>{t('Van 0-meting naar marathon', 'From baseline to marathon')}</h2>
      {first && <p>{t(`Je start: ${formatKm(first.km)} km op ${formatPace(paceOf(first))} per km.`, `Your start: ${formatKm(first.km)} km at ${formatPace(paceOf(first))} per km.`)}</p>}
      <ol className="blocks">
        {blocks().filter((b) => b.until > 0 && b.until <= 40).map((b) => {
          const weeks = plan.weeks.slice(b.from - 1, b.until).filter((w) => !w.races.length)
          const goals = first ? MILESTONES.filter((m) => m.week >= b.from && m.week <= b.until).flatMap((m) => {
            const f = milestoneFactor(first, settings.goalMinutes, m.share)
            const race = m.race && plan.races.find((r) => r.id === m.race && r.status !== 'niet' && r.runKm === r.km)
            if (!f || (m.race && !race)) return []
            return [race ? t(`Richtpunt halve: ${formatHours(predict(first, race.runKm) * f)}`, `Target for the half: ${formatHours(predict(first, race.runKm) * f)}`) : t(`Richtpunt hertest: ${formatPace(paceOf(first) * f)} per km`, `Target for the retest: ${formatPace(paceOf(first) * f)} per km`)]
          }) : []
          const active = week >= b.from && week <= b.until
          return (
            <li key={b.until} className={active ? 'active' : b.until < week ? 'past' : undefined}>
              <button onClick={() => onWeek(active ? week : b.from)} aria-current={active ? 'step' : undefined}>
                <small className="muted">{formatShort(weekStart(b.from))} {t('t/m', 'to')} {formatShort(addDays(weekStart(b.until), 6))}{active && t(', nu', ', now')}</small>
                <b>{b.title}</b>
                <span>{b.key}</span>
                <span>{t(`Lange loop tot ${formatKm(Math.max(...weeks.map((w) => w.longKm)))} km`, `Long run up to ${formatKm(Math.max(...weeks.map((w) => w.longKm)))} km`)}</span>
                {goals.map((x) => <span className="target" key={x}>{x}</span>)}
              </button>
            </li>
          )
        })}
      </ol>
      {first && settings.goalMinutes > 0 && milestoneFactor(first, settings.goalMinutes, 1) && <p className="muted">{t('Hertests loop je met dezelfde hartslag als je 0-meting. Haal je een richtpunt niet, dan passen we je doel aan en niet je rust.', 'You run retests at the same heart rate as your baseline. If you miss a target, we adjust the goal, not your rest.')}</p>}
    </section>
  )
}

function PaceCard({ paces: p }: { paces: Paces }) {
  const rows = [
    { name: t('Rustig', 'Easy'), feel: t('heel gesprek voeren', 'full conversation'), pace: p.easy, hr: p.easyHr && t(`tot ${p.easyHr}`, `up to ${p.easyHr}`) },
    { name: t('Marathon', 'Marathon'), feel: t('hele zinnen zeggen', 'full sentences'), pace: p.marathon },
    { name: 'Tempo', feel: t('een paar woorden', 'a few words'), pace: p.tempo, hr: p.tempoHr && `${p.tempoHr[0]}–${p.tempoHr[1]}` },
  ]
  return (
    <section className="card">
      <h2>{t('Jouw tempo\u2019s', 'Your paces')}</h2>
      <table className="paces">
        <thead><tr><th>{t('Soort', 'Type')}</th><th>{t('Min per km', 'Min per km')}</th><th>{t('Hartslag', 'Heart rate')}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.name}><td><b>{r.name}</b><small className="muted">{r.feel}</small></td><td>{formatRange(r.pace)}</td><td>{r.hr ?? ''}</td></tr>)}</tbody>
      </table>
      <p>{t('Gaat je hartslag bij rustig lopen te hoog, loop dan langzamer of wandel even. Hoe het voelt, gaat voor het getal.', 'If your heart rate gets too high on an easy run, slow down or walk for a bit. How it feels comes before the number.')}</p>
      <small className="muted">{disclaimer()}</small>
    </section>
  )
}

function TestsCard({ onOpen }: { onOpen: (test?: RunTest) => void }) {
  const { now, plan, settings } = useStore()
  const first = settings.tests[0]!
  const retest = plan.weeks.flatMap((w) => w.sessions).find((s) => s.work?.type === 'test' && s.date >= now)
  return (
    <section className="card">
      <h2>{t('Metingen', 'Tests')}</h2>
      <ul className="tests">
        {[...settings.tests].reverse().map((x) => {
          const gain = progress(x, first)
          return (
            <li key={x.id}>
              <button onClick={() => onOpen(x)}>
                <span><b>{x.id === first.id ? t('0-meting', 'Baseline') : t('Hertest', 'Retest')}</b><small className="muted">{formatDate(x.date)}, {formatKm(x.km)} km{x.hr ? t(`, hartslag ${x.hr}`, `, heart rate ${x.hr}`) : ''}</small>
                  {gain !== null && <small>{gain === 0 ? t('Even snel bij dezelfde hartslag', 'Same pace at the same heart rate') : t(`${Math.abs(gain)} sec per km ${gain > 0 ? 'sneller' : 'langzamer'} bij dezelfde hartslag`, `${Math.abs(gain)} sec per km ${gain > 0 ? 'faster' : 'slower'} at the same heart rate`)}</small>}</span>
                <strong>{formatPace(paceOf(x))}</strong>
              </button>
            </li>
          )
        })}
      </ul>
      {retest && <p>{t(`Je volgende hertest staat op ${formatDay(retest.date)}.`, `Your next retest is on ${formatDay(retest.date)}.`)}</p>}
      <button onClick={() => onOpen()}><Icon name="plus" /> {t('Hertest invullen', 'Enter a retest')}</button>
    </section>
  )
}
