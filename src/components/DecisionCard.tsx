import { DECISIONS } from '../data/schema'
import { formatDate, relativeDay } from '../lib/dates'
import { formatKm } from '../lib/format'
import type { Answer, Decision } from '../lib/types'
import { useStore } from '../store'

export function DecisionCard({ decision: d }: { decision: Decision }) {
  const { now, settings, plan, saveSettings, toast } = useStore()
  const { answer, provisional, plannedKm } = plan.outcomes[d.id]
  const isOpen = now >= d.date
  const choose = async (a: Answer) => {
    if (await saveSettings({ answers: { ...settings.answers, [d.id]: a } })) toast(a === 'ja' ? `Mooi. ${d.yes}.` : `Goed dat je luistert. ${d.no}, je schema bouwt rustig op.`)
  }
  return (
    <article className="card decision">
      <p className="muted">Keuzemoment {formatDate(d.date)}{!isOpen && `, ${relativeDay(d.date, now)}`}</p>
      <h3>{d.question}</h3>
      {isOpen && plannedKm < d.askKm && <p>Je schema stond deze week op {formatKm(plannedKm)} km. Kies alleen ja als je die {d.askKm} km echt hebt gelopen.</p>}
      <div className="answers">
        {(['ja', 'nee'] as const).map((a) => {
          const body = <><strong>{a === 'ja' ? 'Ja' : 'Nee'}</strong><span>{a === 'ja' ? d.yes : d.no}</span></>
          return isOpen
            ? <button key={a} aria-pressed={!provisional && answer === a} onClick={() => choose(a)}>{body}</button>
            : <div key={a}>{body}</div>
        })}
      </div>
      {!isOpen && <p className="muted">Tot dan rekent je schema met {answer}.</p>}
    </article>
  )
}

export const DecisionList = () => <>{DECISIONS.map((d) => <DecisionCard key={d.id} decision={d} />)}</>
