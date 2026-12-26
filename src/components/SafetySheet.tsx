import { COMPLAINTS } from '../data/themas'
import { disclaimer, safety } from '../lib/advies'
import { useStore } from '../store'
import { Check } from './Check'
import { inBrowser } from './InstallHint'
import { useRestore } from './Restore'
import { Sheet } from './Sheet'
import { ThemeAdvice } from './ThemeAdvice'
import { t } from '../lib/taal'

/** Meld een klacht en krijg meteen tips. Meldingen tellen mee voor trends. */
export function SafetySheet({ onClose }: { onClose: () => void }) {
  const { now, days, saveDay } = useStore()
  const chosen = days.find((d) => d.date === now)?.complaints ?? []
  const toggle = (id: string, on: boolean) => saveDay({ complaints: on ? [...chosen, id] : chosen.filter((x) => x !== id) })
  return (
    <Sheet title={t('Klachten?', 'Any issues?')} onClose={onClose}>
      <p>{t('Tik aan waar je vandaag last van hebt.', 'Tap what is bothering you today.')}</p>
      <div className="complaints">
        {COMPLAINTS.map((t) => <Check key={t.id} label={t.label} checked={chosen.includes(t.id)} onChange={(on) => toggle(t.id, on)} />)}
      </div>
      <div className="themes" aria-live="polite">
        {COMPLAINTS.filter((t) => chosen.includes(t.id)).map((t) => <ThemeAdvice key={t.id} theme={t} />)}
      </div>
      <h3>{t('Ziek', 'Ill')}</h3>
      <p>{t(`Ziek of koorts? Niet trainen. Bel bij koorts je huisarts. ${safety()}`, `Ill or feverish? Don't train. With a fever, call your doctor. ${safety()}`)}</p>
      <p className="muted">{disclaimer()}</p>
    </Sheet>
  )
}

export function WelcomeSheet() {
  const { saveSettings } = useStore()
  const restore = useRestore()
  return (
    <Sheet title={t('Eerst dit', 'First things first')}>
      {inBrowser && <p className="note"><strong>{t('Heb je de app al op je beginscherm?', 'Is the app already on your home screen?')}</strong> {t('Sluit dit dan en open hem via het icoon. Hier staan je gegevens niet.', 'Then close this and open it from its icon. Your data is not here.')}</p>}
      <p className="lead">{t('Overleg met je arts voordat je begint.', 'Talk to your doctor before you start.')}</p>
      <p>{safety()}</p>
      <p className="muted">{t('Het advies in deze app is een vuistregel, geen medisch oordeel. Je gegevens blijven op dit toestel.', 'The advice in this app is a rule of thumb, not medical advice. Your data stays on this device.')}</p>
      <button className="primary" onClick={() => saveSettings({ welcomed: true })}>{t('Begrepen', 'Got it')}</button>
      <button onClick={restore.open}>{t('Zet een back-up terug', 'Restore a backup')}</button>
      {restore.view}
    </Sheet>
  )
}
