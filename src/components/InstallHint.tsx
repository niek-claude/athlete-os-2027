import { useStore } from '../store'

/** iPadOS noemt zichzelf een Mac, maar heeft wel een aanraakscherm. */
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const browser = /CriOS/.test(navigator.userAgent) ? 'Chrome' : 'je browser'
const isInstalled = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** Op iPhone hebben de browser en het icoon elk hun eigen opslag. Installeer dus voor je eerste log. */
export function InstallHint() {
  const { settings, saveSettings } = useStore()
  if (!isApple || isInstalled || settings.hintHidden) return null
  return (
    <section className="card adjusted">
      <h2>Zet hem eerst op je beginscherm</h2>
      <ol className="steps">
        <li>Tik op de deelknop van {browser}.</li>
        <li>Kies <strong>Zet op beginscherm</strong>. Zie je dat niet? Scrol dan omlaag.</li>
        <li>Open de app via het icoon en log alleen daar.</li>
      </ol>
      <p>Wat je hier in {browser} invult, zie je niet terug in de app.</p>
      <button onClick={() => saveSettings({ hintHidden: true })}>Verberg deze melding</button>
    </section>
  )
}
