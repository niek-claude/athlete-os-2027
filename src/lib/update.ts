/** Houdt de app bij: zoekt naar een nieuwe versie bij het starten en als je hem terughaalt uit de achtergrond. */
const FRESH = 5000
let registration: ServiceWorkerRegistration | undefined
let opened = Date.now()
let ready = false

/** Herladen mag alleen als je niets kwijtraakt: geen open paneel en geen veld waarin je typt. */
const idle = () => !document.querySelector('dialog[open]') && !document.activeElement?.matches('input, textarea, select')
const apply = () => {
  if (ready && idle() && Date.now() - opened < FRESH) location.reload()
}

export function startUpdates() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  // Bij de allereerste keer is er nog geen oude versie om te vervangen.
  let known = Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    ready = known
    known = true
    apply()
  })
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then((r) => (registration = r), () => {})
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    opened = Date.now()
    apply()
    registration?.update().catch(() => {})
  })
}

/** Zoekt nu. 'nieuw' herlaadt de app zodra de versie klaar is. */
export async function checkNow(): Promise<'nieuw' | 'actueel' | 'mislukt'> {
  if (ready) {
    location.reload()
    return 'nieuw'
  }
  if (!registration) return 'mislukt'
  try {
    const r = await registration.update()
    if (!r.installing && !r.waiting) return 'actueel'
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload())
    return 'nieuw'
  } catch {
    return 'mislukt'
  }
}
