import { addDays, weekday } from '../lib/dates'
import { weakest, weekScore } from '../lib/score'
import { useStore } from '../store'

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
      <h2>Zo gaat het deze week</h2>
      {week.score === null ? (
        <p>Je score verschijnt als je wat meer hebt ingevuld.</p>
      ) : (
        <>
          <p className="score-number"><strong>{week.score}</strong> van 100</p>
          <progress max={100} value={week.score} aria-hidden="true" />
          <p>{week.done} van {week.counted} doelen gehaald{last.score !== null && `. Vorige week: ${last.score}`}.</p>
        </>
      )}
      {week.goals.length > 0 && (
        <dl>{week.goals.map((g) => <div key={g.id}><dt>{g.label}</dt><dd>{g.done} van {g.counted}</dd></div>)}</dl>
      )}
      {trainings > 0 && <p><strong>{trainings} {trainings === 1 ? 'training' : 'trainingen'}</strong> gedaan deze week.</p>}
      {focus && <p className="note">Hier win je het meest: {focus.label.toLowerCase()}.</p>}
      <small className="muted">Alleen wat je invult telt. Voeding is gehaald met eiwit bij elke maaltijd. Kcal, gewicht en gemiste trainingen tellen niet mee.</small>
    </section>
  )
}
