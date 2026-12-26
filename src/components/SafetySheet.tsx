import { DISCLAIMER, SAFETY } from '../lib/advies'
import { useStore } from '../store'
import { Sheet } from './Sheet'

export const SafetyNote = () => (
  <aside className="safety">
    <p>{SAFETY}</p>
    <a className="button" href="tel:112">Bel 112</a>
  </aside>
)

export const SafetySheet = ({ onClose }: { onClose: () => void }) => (
  <Sheet title="Klachten?" onClose={onClose}>
    <SafetyNote />
    <p>Ziek of koorts? Niet trainen. Bel bij koorts je huisarts.</p>
    <p>Pijn? Niet lopen. Houdt het een week aan, ga dan naar je fysio of huisarts.</p>
    <p className="muted">{DISCLAIMER}</p>
  </Sheet>
)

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
