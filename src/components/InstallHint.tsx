import { useStore } from '../store'
import { t } from '../lib/taal'

/** iPadOS noemt zichzelf een Mac, maar heeft wel een aanraakscherm. */
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const browserName = () => /CriOS/.test(navigator.userAgent) ? 'Chrome' : t('je browser', 'your browser')
const isInstalled = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
/** Op een iPhone, maar niet geopend via het icoon. */
export const inBrowser = isApple && !isInstalled

/** Op iPhone hebben de browser en het icoon elk hun eigen opslag. Installeer dus voor je eerste log. */
export function InstallHint() {
  const { settings, saveSettings } = useStore()
  const browser = browserName()
  if (!inBrowser || settings.hintHidden) return null
  return (
    <section className="card adjusted">
      <h2>{t('Zet hem eerst op je beginscherm', 'First add it to your home screen')}</h2>
      <ol className="steps">
        <li>{t(`Tik op de deelknop van ${browser}.`, `Tap the share button in ${browser}.`)}</li>
        <li>{t(<>Kies <strong>Zet op beginscherm</strong>. Zie je dat niet? Scrol dan omlaag.</>, <>Choose <strong>Add to Home Screen</strong>. Can't see it? Scroll down.</>)}</li>
        <li>{t('Open de app via het icoon en log alleen daar.', 'Open the app from its icon and only log there.')}</li>
      </ol>
      <p>{t(`Wat je hier in ${browser} invult, zie je niet terug in de app.`, `What you enter here in ${browser} will not show up in the app.`)}</p>
      <button onClick={() => saveSettings({ hintHidden: true })}>{t('Verberg deze melding', 'Hide this message')}</button>
    </section>
  )
}
