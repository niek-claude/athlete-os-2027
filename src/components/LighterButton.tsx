import { weekOf } from '../lib/plan'
import { useStore } from '../store'
import { t } from '../lib/taal'

/** Maakt deze week lichter, of zet de gewone week terug. */
export function LighterButton() {
  const { now, settings, plan, saveSettings, toast } = useStore()
  const week = weekOf(now)
  const lighter = settings.lighterWeeks.includes(week)
  const canLighten = week >= 1 && week <= 52 && plan.weeks[week - 1]?.adjustment?.reason !== 'te-veel'
  const setLighter = async (on: boolean) => {
    const rest = settings.lighterWeeks.filter((w) => w !== week)
    if (await saveSettings({ lighterWeeks: on ? [...rest, week] : rest })) toast(on ? t('Deze week is lichter gemaakt.', 'This week has been made lighter.') : t('Je gewone week staat terug.', 'Your normal week is back.'))
  }
  if (lighter) return <button onClick={() => setLighter(false)}>{t('Zet mijn gewone week terug', 'Restore my normal week')}</button>
  return canLighten ? <button className="primary" onClick={() => setLighter(true)}>{t('Maak deze week lichter', 'Make this week lighter')}</button> : null
}
