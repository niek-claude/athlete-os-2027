import { useEffect, useState } from 'react'
import { Celebrate } from './components/Celebrate'
import { Icon, type IconName } from './components/Icon'
import { SafetySheet, WelcomeSheet } from './components/SafetySheet'
import { SettingsSheet } from './components/SettingsSheet'
import { formatDay } from './lib/dates'
import { capitalize } from './lib/format'
import { Analyse } from './screens/Analyse'
import { Hardlopen } from './screens/Hardlopen'
import { Logboek } from './screens/Logboek'
import { Plan } from './screens/Plan'
import { Vandaag } from './screens/Vandaag'
import { Wedstrijden } from './screens/Wedstrijden'
import { useStore } from './store'
import { t } from './lib/taal'

const TABS: { id: string; label: string; icon: IconName; screen: () => React.JSX.Element; under?: string }[] = [
  { id: 'vandaag', get label() { return t('Vandaag', 'Today') }, icon: 'sun', screen: Vandaag },
  { id: 'hardlopen', get label() { return t('Hardlopen', 'Running') }, icon: 'timer', screen: Hardlopen },
  { id: 'analyse', get label() { return t('Analyse', 'Analysis') }, icon: 'chart', screen: Analyse },
  { id: 'plan', label: 'Plan', icon: 'mountain', screen: Plan },
  { id: 'wedstrijden', get label() { return t('Wedstrijden', 'Races') }, icon: 'flag', screen: Wedstrijden, under: 'plan' },
  { id: 'logboek', get label() { return t('Logboek', 'Log') }, icon: 'grid', screen: Logboek },
]
const current = () => TABS.find((t) => t.id === location.hash.slice(1)) ?? TABS[0]!

export function App() {
  const { settings, now } = useStore()
  const [tab, setTab] = useState(current)
  const [sheet, setSheet] = useState<'safety' | 'settings' | null>(null)

  useEffect(() => {
    const onHash = () => {
      setTab(current())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  const Screen = tab.screen
  return (
    <>
      <header className="top">
        <div>
          <h1>{tab.label}</h1>
          {tab.id === 'vandaag' && <time dateTime={now}>{capitalize(formatDay(now))}</time>}
        </div>
        <button className="quiet" onClick={() => setSheet('safety')}><Icon name="alert" /> {t('Klachten?', 'Issues?')}</button>
        <button className="icon-button" aria-label={t('Instellingen', 'Settings')} onClick={() => setSheet('settings')}><Icon name="gear" /></button>
      </header>
      <main><Screen /></main>
      <Celebrate />
      <nav className="tabs" aria-label={t('Hoofdmenu', 'Main menu')}>
        {TABS.filter((t) => !t.under).map((t) => (
          <a key={t.id} href={`#${t.id}`} aria-current={t.id === (tab.under ?? tab.id) ? 'page' : undefined}>
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </a>
        ))}
      </nav>
      {sheet === 'safety' && <SafetySheet onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <SettingsSheet onClose={() => setSheet(null)} />}
      {!settings.welcomed && <WelcomeSheet />}
    </>
  )
}
