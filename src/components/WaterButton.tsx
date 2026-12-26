import { useEffect, useState } from 'react'
import { WATER_SIZES } from '../data/schema'
import { weekSummary } from '../lib/dagelijks'
import { formatWater } from '../lib/format'
import { useStore } from '../store'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { t } from '../lib/taal'

/** Zo lang blijft de knop om een tik te herstellen staan. */
const UNDO_MS = 8000
const RING = 2 * Math.PI * 17

/** Klein knopje onderin: één tik is één glas, de ring loopt vol. */
export function WaterButton() {
  const { now, days, settings, addWater } = useStore()
  const water = days.find((d) => d.date === now)?.water ?? 0
  const share = Math.min(1, water / settings.waterGoal)
  const [taps, setTaps] = useState<number[]>([])
  useEffect(() => {
    if (!taps.length) return
    const timer = setTimeout(() => setTaps([]), UNDO_MS)
    return () => clearTimeout(timer)
  }, [taps])
  const add = async () => {
    const ml = settings.glass
    if (await addWater(ml)) setTaps((x) => [...x, ml])
  }
  const last = taps.at(-1)
  const undo = async () => {
    if (last === undefined) return
    setTaps((x) => x.slice(0, -1))
    await addWater(-last)
  }
  return (
    <>
    {last !== undefined && water > 0 && <button className="water-undo" onClick={undo} aria-label={t(`Haal ${last} ml water eraf`, `Remove ${last} ml of water`)}>{t('Herstel', 'Undo')} −{last} ml</button>}
    <button className="water-button" onClick={add} aria-label={t(`${settings.glass} ml water erbij`, `Add ${settings.glass} ml of water`)}>
      <span className="water-ring">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="17" />
          <circle className="full" cx="20" cy="20" r="17" strokeDasharray={`${share * RING} ${RING}`} />
        </svg>
        <Icon name={share === 1 ? 'check' : 'drop'} />
      </span>
      <span key={water}>{formatWater(water)}</span>
    </button>
    </>
  )
}

/** Stand van vandaag in de dagkaart, met aanpassen en andere hoeveelheden. */
export function WaterMeter() {
  const { now, days, settings } = useStore()
  const [open, setOpen] = useState(false)
  const water = days.find((d) => d.date === now)?.water ?? 0
  return (
    <>
      <button className="meter water-state" onClick={() => setOpen(true)} aria-label={t(`Water: ${formatWater(water)} van ${formatWater(settings.waterGoal)}. Aanpassen`, `Water: ${formatWater(water)} of ${formatWater(settings.waterGoal)}. Change`)}>
        <span><strong>{formatWater(water)}</strong> {t('van', 'of')} {formatWater(settings.waterGoal)} water</span>
        <Icon name="plus" />
        <progress max={settings.waterGoal} value={Math.min(water, settings.waterGoal)} aria-hidden="true" />
      </button>
      {open && <WaterSheet water={water} onClose={() => setOpen(false)} />}
    </>
  )
}

function WaterSheet({ water, onClose }: { water: number; onClose: () => void }) {
  const { now, days, settings, addWater } = useStore()
  const { averageWater } = weekSummary(days, now)
  return (
    <Sheet title="Water" onClose={onClose}>
      <p className="water-total" aria-live="polite"><strong>{formatWater(water)}</strong> {t('vandaag', 'today')}</p>
      <p>{water >= settings.waterGoal ? t('Je hebt genoeg gedronken voor vandaag. Drink verder alleen bij dorst.', 'You have had enough for today. From now on, only drink when thirsty.') : t('Drink verspreid over de dag, en wat extra bij warm weer of een lange loop.', 'Drink throughout the day, and a bit more in warm weather or on a long run.')}</p>
      <div className="amounts">
        {WATER_SIZES.map((s) => (
          <button key={s.ml} onClick={() => addWater(s.ml)}><span>{s.label}<br /><strong>+{s.ml} ml</strong></span></button>
        ))}
      </div>
      <button disabled={water === 0} onClick={() => addWater(-settings.glass)}>{t(`Haal ${settings.glass} ml eraf`, `Remove ${settings.glass} ml`)}</button>
      {averageWater !== null && <p className="muted">{t(`Deze week gemiddeld ${formatWater(averageWater)} per ingevulde dag.`, `This week an average of ${formatWater(averageWater)} per logged day.`)}</p>}
      <p className="muted">{t(`Je doel is ${formatWater(settings.waterGoal)}. Doel en glasgrootte pas je aan bij Instellingen.`, `Your goal is ${formatWater(settings.waterGoal)}. Change your goal and glass size in Settings.`)}</p>
    </Sheet>
  )
}
