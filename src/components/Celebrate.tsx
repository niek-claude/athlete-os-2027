import { useEffect, useRef, useState } from 'react'
import { listBadges, type Badge } from '../lib/badges'
import { PROTEIN_MEALS } from '../lib/dagelijks'
import { t } from '../lib/taal'
import { useStore } from '../store'
import { Medal } from './Badges'
import { Icon } from './Icon'

interface Party {
  text: string
  title?: string
  badge?: Badge
}
const SHOW_MS = 3500

/** Klein vieren: een korte animatie en een zinnetje, bovenin beeld. */
export function Celebrate() {
  const { now, logs, days, checks, settings, plan, saveSettings } = useStore()
  const [queue, setQueue] = useState<Party[]>([])
  const saving = useRef(false)

  // Nieuwe badges: eerst bewaren, dan vieren. Zo zie je elk feestje één keer.
  useEffect(() => {
    if (saving.current || !settings.welcomed) return
    const fresh = listBadges({ logs, days, checks, settings }, plan, now).filter((b) => !b.earned && b.value >= b.goal)
    if (!fresh.length) return
    saving.current = true
    saveSettings({ badges: { ...settings.badges, ...Object.fromEntries(fresh.map((b) => [b.id, now])) } }).then((ok) => {
      saving.current = false
      if (!ok) return
      const badge = { ...fresh[0]!, earned: now }
      const text = fresh.length === 1 ? badge.label : t(`${badge.label} en nog ${fresh.length - 1}`, `${badge.label} and ${fresh.length - 1} more`)
      setQueue((q) => [...q, { title: fresh.length === 1 ? t('Nieuwe badge', 'New badge') : t('Nieuwe badges', 'New badges'), text, badge }])
    })
  }, [logs, days, checks, settings, plan, now, saveSettings])

  const day = days.find((d) => d.date === now)
  const done = {
    water: settings.track.water && (day?.water ?? 0) >= settings.waterGoal,
    steps: settings.track.steps && (day?.steps ?? 0) >= settings.stepGoal,
    protein: settings.track.protein && PROTEIN_MEALS.every((m) => day?.protein?.includes(m.id)),
    logs: logs.length,
    now,
  }
  const before = useRef(done)
  useEffect(() => {
    const old = before.current
    before.current = done
    if (old.now !== now) return
    const text = done.logs === old.logs + 1 ? t('Training binnen. Goed bezig.', 'Session done. Nice work.')
      : done.water && !old.water ? t('Je water voor vandaag is binnen.', 'You reached your water for today.')
      : done.steps && !old.steps ? t('Je stappen voor vandaag zijn binnen.', 'You reached your steps for today.')
      : done.protein && !old.protein ? t('Eiwit bij elke maaltijd. Mooi.', 'Protein at every meal. Nice.')
      : null
    if (text) setQueue((q) => [...q, { text }])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done.water, done.steps, done.protein, done.logs, now])

  const party = queue[0]
  useEffect(() => {
    if (!party) return
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS)
    return () => clearTimeout(timer)
  }, [party])

  return (
    <div className="party" role="status" aria-live="polite">
      {party && (
        <div key={party.text}>
          {party.badge ? <Medal badge={party.badge} /> : <span className="medal gewoonte earned"><Icon name="check" /></span>}
          <p>{party.title && <small>{party.title}</small>}<strong>{party.text}</strong></p>
        </div>
      )}
    </div>
  )
}
