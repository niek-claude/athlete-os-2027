/** iPadOS noemt zichzelf een Mac, maar heeft wel een aanraakscherm. */
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const isInstalled = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** Op iPhone hebben Safari en het icoon elk hun eigen opslag. Installeer dus voor je eerste log. */
export function InstallHint() {
  if (!isApple || isInstalled) return null
  return (
    <section className="card adjusted">
      <h2>Zet hem eerst op je beginscherm</h2>
      <ol className="steps">
        <li>Open deze pagina in Safari en tik op de deelknop.</li>
        <li>Kies <strong>Zet op beginscherm</strong>.</li>
        <li>Open de app via het icoon en log alleen daar.</li>
      </ol>
      <p>Wat je hier in Safari invult, zie je niet terug in de app.</p>
    </section>
  )
}
