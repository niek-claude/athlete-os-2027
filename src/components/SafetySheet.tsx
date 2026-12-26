import { COMPLAINTS } from '../data/themas'
import { DISCLAIMER, SAFETY } from '../lib/advies'
import { useStore } from '../store'
import { Check } from './Check'
import { Sheet } from './Sheet'
import { ThemeAdvice } from './ThemeAdvice'

/** Meld een klacht en krijg meteen tips. Meldingen tellen mee voor trends. */
export function SafetySheet({ onClose }: { onClose: () => void }) {
  const { now, days, saveDay } = useStore()
  const chosen = days.find((d) => d.date === now)?.complaints ?? []
  const toggle = (id: string, on: boolean) => saveDay({ complaints: on ? [...chosen, id] : chosen.filter((x) => x !== id) })
  return (
    <Sheet title="Klachten?" onClose={onClose}>
      <p>Tik aan waar je vandaag last van hebt.</p>
      <div className="complaints">
        {COMPLAINTS.map((t) => <Check key={t.id} label={t.label} checked={chosen.includes(t.id)} onChange={(on) => toggle(t.id, on)} />)}
      </div>
      <div className="themes" aria-live="polite">
        {COMPLAINTS.filter((t) => chosen.includes(t.id)).map((t) => <ThemeAdvice key={t.id} theme={t} />)}
      </div>
      <h3>Ziek</h3>
      <p>Ziek of koorts? Niet trainen. Bel bij koorts je huisarts. {SAFETY}</p>
      <p className="muted">{DISCLAIMER}</p>
    </Sheet>
  )
}

export function WelcomeSheet() {
  const { saveSettings } = useStore()
  return (
    <Sheet title="Eerst dit">
      <p className="lead">Overleg met je arts voordat je begint.</p>
      <p>{SAFETY}</p>
      <p className="muted">Het advies in deze app is een vuistregel, geen medisch oordeel. Je gegevens blijven op dit toestel.</p>
      <button className="primary" onClick={() => saveSettings({ welcomed: true })}>Begrepen</button>
    </Sheet>
  )
}
