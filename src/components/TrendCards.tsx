import { addDays, formatShort } from '../lib/dates'
import { weekOf } from '../lib/plan'
import { findTrends } from '../lib/trends'
import { useStore } from '../store'
import { ThemeAdvice } from './ThemeAdvice'
import { t } from '../lib/taal'

const SNOOZE_DAYS = 7

/** Op Vandaag één trend tegelijk, tot je hem wegtikt. In het logboek staan ze allemaal. */
export function TrendCards({ single = false }: { single?: boolean }) {
  const { now, settings, plan, days, logs, checks, saveSettings, toast } = useStore()
  const week = weekOf(now)
  const lighter = settings.lighterWeeks.includes(week)
  const canLighten = week >= 1 && week <= 52 && plan.weeks[week - 1]?.adjustment?.reason !== 'te-veel'
  const found = findTrends({ days, logs, checks }, now, settings)
  const trends = single
    ? found.filter((t) => t.theme.id !== 'lekker' && !((settings.snoozed[t.theme.id] ?? '') > now)).slice(0, 1)
    : found
  if (!trends.length || (single && !settings.tips)) return null

  const setLighter = async (on: boolean) => {
    const rest = settings.lighterWeeks.filter((w) => w !== week)
    if (await saveSettings({ lighterWeeks: on ? [...rest, week] : rest })) toast(on ? t('Deze week is lichter gemaakt.', 'This week has been made lighter.') : t('Je gewone week staat terug.', 'Your normal week is back.'))
  }
  const snooze = () => saveSettings({ snoozed: { ...settings.snoozed, [trends[0]!.theme.id]: addDays(now, SNOOZE_DAYS) } })
  const offer = trends.some((t) => t.theme.lighter)
  return (
    <section className="card adjusted">
      <h2>{t('Wat opvalt', 'What stands out')}</h2>
      {trends.map(({ theme, dates }) => <ThemeAdvice key={theme.id} theme={theme} when={t(`${dates.length} dagen in twee weken: ${dates.map(formatShort).join(', ')}`, `${dates.length} days in two weeks: ${dates.map(formatShort).join(', ')}`)} />)}
      {offer && lighter && <button onClick={() => setLighter(false)}>{t('Zet mijn gewone week terug', 'Restore my normal week')}</button>}
      {offer && !lighter && canLighten && <button className="primary" onClick={() => setLighter(true)}>{t('Maak deze week lichter', 'Make this week lighter')}</button>}
      {single && <button onClick={snooze}>{t('Begrepen', 'Got it')}</button>}
    </section>
  )
}
