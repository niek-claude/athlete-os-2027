import { addDays, formatShort } from '../lib/dates'
import { findTrends } from '../lib/trends'
import { useStore } from '../store'
import { LighterButton } from './LighterButton'
import { ThemeAdvice } from './ThemeAdvice'
import { t } from '../lib/taal'

const SNOOZE_DAYS = 7

/** Op Vandaag één trend tegelijk, tot je hem wegtikt. Het hele beeld staat bij Analyse. */
export function TrendCard() {
  const { now, settings, days, logs, checks, saveSettings } = useStore()
  const trend = settings.tips && findTrends({ days, logs, checks }, now, settings).find((x) => x.theme.id !== 'lekker' && !((settings.snoozed[x.theme.id] ?? '') > now))
  if (!trend) return null
  const { theme, dates } = trend
  return (
    <section className="card adjusted">
      <h2>{t('Wat opvalt', 'What stands out')}</h2>
      <ThemeAdvice theme={theme} when={t(`${dates.length} dagen in twee weken: ${dates.map(formatShort).join(', ')}`, `${dates.length} days in two weeks: ${dates.map(formatShort).join(', ')}`)} />
      {theme.lighter && <LighterButton />}
      <button onClick={() => saveSettings({ snoozed: { ...settings.snoozed, [theme.id]: addDays(now, SNOOZE_DAYS) } })}>{t('Begrepen', 'Got it')}</button>
    </section>
  )
}
