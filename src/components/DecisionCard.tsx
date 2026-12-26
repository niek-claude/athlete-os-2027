import { DECISIONS } from '../data/schema'
import { formatDate, relativeDay } from '../lib/dates'
import { formatKm } from '../lib/format'
import type { Answer, Decision } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function DecisionCard({ decision: d }: { decision: Decision }) {
  const { now, settings, plan, saveSettings, toast } = useStore()
  const { answer, provisional, plannedKm } = plan.outcomes[d.id]
  const isOpen = now >= d.date
  const choose = async (a: Answer) => {
    if (await saveSettings({ answers: { ...settings.answers, [d.id]: a } })) toast(a === 'ja' ? t(`Mooi. ${d.yes}.`, `Nice. ${d.yes}.`) : t(`Goed dat je luistert. ${d.no}, je schema bouwt rustig op.`, `Good that you listen. ${d.no}, your plan builds up gently.`))
  }
  return (
    <article className="card decision">
      <p className="muted">{t('Keuzemoment', 'Decision')} {formatDate(d.date)}{!isOpen && `, ${relativeDay(d.date, now)}`}</p>
      <h3>{d.question}</h3>
      {isOpen && plannedKm < d.askKm && <p>{t(`Je schema stond deze week op ${formatKm(plannedKm)} km. Kies alleen ja als je die ${d.askKm} km echt hebt gelopen.`, `Your plan was at ${formatKm(plannedKm)} km this week. Only choose yes if you really ran those ${d.askKm} km.`)}</p>}
      <div className="answers">
        {(['ja', 'nee'] as const).map((a) => {
          const body = <><strong>{a === 'ja' ? t('Ja', 'Yes') : t('Nee', 'No')}</strong><span>{a === 'ja' ? d.yes : d.no}</span></>
          return isOpen
            ? <button key={a} aria-pressed={!provisional && answer === a} onClick={() => choose(a)}>{body}</button>
            : <div key={a}>{body}</div>
        })}
      </div>
      {!isOpen && <p className="muted">{t(`Tot dan rekent je schema met ${answer}.`, `Until then your plan assumes ${answer === 'ja' ? 'yes' : 'no'}.`)}</p>}
    </article>
  )
}

export const DecisionList = () => <>{DECISIONS.map((d) => <DecisionCard key={d.id} decision={d} />)}</>
