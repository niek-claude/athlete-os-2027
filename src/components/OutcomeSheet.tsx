import { useState } from 'react'
import { SKIP_REASONS, compare, type Outcome } from '../lib/bijstellen'
import { formatDay } from '../lib/dates'
import { capitalize } from '../lib/format'
import type { Session, SkipReason } from '../lib/types'
import { useStore } from '../store'
import { Sheet } from './Sheet'
import { t } from '../lib/taal'

const SHOWN = 4

/** Laat na een update zien wat er aan je schema verandert. */
export function OutcomeSheet({ outcome: { why, changes, notes }, onClose }: { outcome: Outcome; onClose: () => void }) {
  return (
    <Sheet title={changes.length ? t('Je schema is bijgesteld', 'Your plan is adjusted') : t('Je schema blijft gelijk', 'Your plan stays the same')} onClose={onClose}>
      {why.map((x) => <p key={x}>{x}</p>)}
      {changes.length > 0 && (
        <ul className="changes">
          {changes.slice(0, SHOWN).map((c) => <li key={c.date}><small className="muted">{capitalize(formatDay(c.date))}</small><b>{c.to}</b><small className="muted">{t('was', 'was')} {c.from}</small></li>)}
        </ul>
      )}
      {changes.length > SHOWN && <p className="muted">{t(`En nog ${changes.length - SHOWN} in de weken erna.`, `And ${changes.length - SHOWN} more in the weeks after.`)}</p>}
      {notes.map((x) => <p className="note" key={x}>{x}</p>)}
      <button className="primary" onClick={onClose}>{t('Duidelijk', 'Got it')}</button>
    </Sheet>
  )
}

/** Training niet gedaan: de reden bepaalt wat er met je schema gebeurt. */
export function SkipSheet({ session, onClose }: { session: Session; onClose: () => void }) {
  const { now, logs, settings, saveSettings, toast } = useStore()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const choose = async (reason: SkipReason) => {
    // Zeg je het vooraf af, dan telt de reden vanaf vandaag.
    const skips = { ...settings.skips, [session.id]: { date: session.date < now ? session.date : now, reason } }
    const result = compare({ logs, settings }, { logs, settings: { ...settings, skips } }, now)
    if (reason === 'pijn') result.notes.push(t('Houdt de pijn een week aan, ga dan naar je fysio of huisarts.', 'If the pain lasts a week, see your physio or doctor.'))
    if (reason === 'ziek') result.notes.push(t('Loop pas weer als je helemaal beter bent. Heb je koorts, bel dan je huisarts.', 'Only run again once you are fully better. If you have a fever, call your doctor.'))
    if (!(await saveSettings({ skips }))) return
    if (result.changes.length || result.notes.length) return setOutcome(result)
    toast(t('Prima. Inhalen hoeft niet, je schema blijft gelijk.', 'Fine. No need to catch up, your plan stays the same.'))
    onClose()
  }
  if (outcome) return <OutcomeSheet outcome={outcome} onClose={onClose} />
  return (
    <Sheet title={t('Waarom lukt het niet?', "Why can't you do it?")} onClose={onClose}>
      <p>{session.title}, {formatDay(session.date)}. {t('Overslaan mag. Je haalt niets in.', 'Skipping is fine. Nothing to catch up.')}</p>
      <div className="amounts">{SKIP_REASONS.map((x) => <button key={x.id} onClick={() => choose(x.id)}>{x.label}</button>)}</div>
    </Sheet>
  )
}
