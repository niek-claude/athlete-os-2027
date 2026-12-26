import { LONG_TIPS_KM, longRunTips } from '../data/langeloop'
import { formatKm } from '../lib/format'
import { t } from '../lib/taal'
import type { Session } from '../lib/types'
import { useStore } from '../store'

/** Uitleg bij een loop van 20 km of meer. */
export function LongRunTips({ sessions, className }: { sessions: Session[]; className?: string }) {
  const { settings } = useStore()
  const run = sessions.find((s) => (s.km ?? 0) >= LONG_TIPS_KM)
  if (!run) return null
  return (
    <details className={`long-tips ${className ?? ''}`}>
      <summary>{t(`Tips voor je ${formatKm(run.km!)} km`, `Tips for your ${formatKm(run.km!)} km`)}</summary>
      <dl>{longRunTips(settings.strengthWith).map((x) => <div key={x.title}><dt>{x.title}</dt><dd>{x.text}</dd></div>)}</dl>
    </details>
  )
}
