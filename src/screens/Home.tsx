import { useState } from 'react'
import { DecisionCard } from '../components/DecisionCard'
import { InstallHint } from '../components/InstallHint'
import { LogSheet } from '../components/LogSheet'
import { QuestionCard } from '../components/QuestionCard'
import { ScoreCard } from '../components/ScoreCard'
import { TrendCards } from '../components/TrendCards'
import { WaterBar } from '../components/WaterBar'
import { foodTips } from '../data/voeding'
import { advise, disclaimer } from '../lib/advies'
import { addDays } from '../lib/dates'
import { formatKm } from '../lib/format'
import { isDone, openDecision, sessionsOn } from '../lib/plan'
import { tipForNow } from '../lib/tipvannu'
import { findTrends } from '../lib/trends'
import { openQuestions } from '../lib/vragen'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function Home() {
  const { now, hour, plan, logs, checks, days, settings } = useStore()
  const [logging, setLogging] = useState(false)
  const day = days.find((d) => d.date === now)
  const check = checks.find((c) => c.date === now)
  const today = sessionsOn(plan, now)
  const open = today.find((s) => !isDone(s, logs))
  const advice = advise(check, checks, today.length > 0, today.some((s) => s.kind === 'kracht'))
  const decision = openDecision(settings, plan.races, now)
  const questions = openQuestions({ now, hour, day, yesterday: days.find((d) => d.date === addDays(now, -1)), check, settings, trainingOpen: Boolean(open) })
  const sweetTrend = findTrends({ days, logs, checks }, now, settings).some((t) => t.theme.id === 'snoep')
  const tip = tipForNow(day, check, hour, settings, sweetTrend) ?? foodTips(open ? today : [], sessionsOn(plan, addDays(now, 1))).tips[0]
  const amount = open?.km ? `, ${formatKm(open.km)} km` : open?.minutes ? `, ${open.minutes} min` : ''
  return (
    <>
      <InstallHint />
      <QuestionCard questions={questions} session={open} onLog={() => setLogging(true)} />
      <a className="card today" href="#vandaag">
        <span className="muted">{t('Training vandaag', "Today's session")}</span>
        <strong>{open ? `${open.title}${amount}` : today.length ? t('Gedaan', 'Done') : t('Rust', 'Rest')}</strong>
      </a>
      {advice && (
        <section className={`advice ${advice.level}`}>
          <h2>{advice.title}</h2>
          <p>{advice.text}</p>
          {advice.extra && <p><strong>{advice.extra}</strong></p>}
          <small>{disclaimer()}</small>
        </section>
      )}
      {settings.tips && tip && <p className="tip"><strong>{t('Tip voor nu.', 'Tip for now.')}</strong> {tip}</p>}
      <TrendCards single />
      {decision && <DecisionCard decision={decision} />}
      <ScoreCard />
      {settings.track.water && <WaterBar />}
      {logging && <LogSheet session={open} onClose={() => setLogging(false)} />}
    </>
  )
}
