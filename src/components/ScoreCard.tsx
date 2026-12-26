import { addDays, weekday } from '../lib/dates'
import { weakest, weekScore } from '../lib/score'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function ScoreCard() {
  const { now, days, checks, logs, settings } = useStore()
  const monday = addDays(now, -weekday(now))
  const week = weekScore(days, checks, now, settings)
  // De zondag van vorige week is voorbij, dus telt daar alles mee.
  const last = weekScore(days.filter((d) => d.date < monday), checks, addDays(monday, -1), settings)
  const trainings = logs.filter((l) => l.date >= monday && l.date <= now).length
  const focus = weakest(week)
  return (
    <section className="card score">
      <h2>{t('Zo gaat het deze week', 'How this week is going')}</h2>
      {week.score === null ? (
        <p>{t('Je score verschijnt als je wat meer hebt ingevuld.', 'Your score appears once you have filled in a bit more.')}</p>
      ) : (
        <>
          <p className="score-number"><strong>{week.score}</strong> {t('van 100', 'out of 100')}</p>
          <progress max={100} value={week.score} aria-hidden="true" />
          <p>{t(`${week.done} van ${week.counted} doelen gehaald.`, `${week.done} of ${week.counted} goals met.`)}{last.score !== null && ` ${t('Vorige week', 'Last week')}: ${last.score}.`}</p>
        </>
      )}
      {week.goals.length > 0 && (
        <dl>{week.goals.map((g) => <div key={g.id}><dt>{g.label}</dt><dd>{g.done} {t('van', 'of')} {g.counted}</dd></div>)}</dl>
      )}
      {trainings > 0 && <p><strong>{trainings} {trainings === 1 ? t('training', 'session') : t('trainingen', 'sessions')}</strong> {t('gedaan deze week', 'done this week')}.</p>}
      {focus && <p className="note">{t(`Hier win je het meest: ${focus.label.toLowerCase()}.`, `Most to gain here: ${focus.label.toLowerCase()}.`)}</p>}
      <small className="muted">{t('Alleen wat je invult telt. Voeding is gehaald met eiwit bij elke maaltijd. Kcal, gewicht en gemiste trainingen tellen niet mee.', 'Only what you fill in counts. Food is met with protein at every meal. Kcal, weight and missed sessions do not count.')}</small>
    </section>
  )
}
