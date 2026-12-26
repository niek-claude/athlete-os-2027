import { useState } from 'react'
import { WATER_GLASS, WATER_GOALS, WATER_SIZES } from '../data/schema'
import { weekSummary } from '../lib/dagelijks'
import { formatWater } from '../lib/format'
import { useStore } from '../store'
import { Choice } from './Choice'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

export function WaterBar() {
  const { now, days, settings, addWater } = useStore()
  const [open, setOpen] = useState(false)
  const water = days.find((d) => d.date === now)?.water ?? 0
  return (
    <>
      <section className="water" aria-label="Water">
        <button className="water-state" onClick={() => setOpen(true)} aria-label={`Water: ${formatWater(water)} van ${formatWater(settings.waterGoal)}. Aanpassen`}>
          <span><strong>{formatWater(water)}</strong> van {formatWater(settings.waterGoal)} water</span>
          <progress max={settings.waterGoal} value={Math.min(water, settings.waterGoal)} aria-hidden="true" />
        </button>
        <button className="primary" onClick={() => addWater(WATER_GLASS)} aria-label={`${WATER_GLASS} ml water erbij`}><Icon name="drop" /> +{WATER_GLASS}</button>
      </section>
      {open && <WaterSheet water={water} onClose={() => setOpen(false)} />}
    </>
  )
}

function WaterSheet({ water, onClose }: { water: number; onClose: () => void }) {
  const { now, days, settings, addWater, saveSettings } = useStore()
  const { averageWater } = weekSummary(days, now)
  return (
    <Sheet title="Water" onClose={onClose}>
      <p className="water-total" aria-live="polite"><strong>{formatWater(water)}</strong> vandaag</p>
      <p>{water >= settings.waterGoal ? 'Je hebt genoeg gedronken voor vandaag. Drink verder alleen bij dorst.' : 'Drink verspreid over de dag, en wat extra bij warm weer of een lange loop.'}</p>
      <div className="amounts">
        {WATER_SIZES.map((s) => (
          <button key={s.ml} onClick={() => addWater(s.ml)}><span>{s.label}<br /><strong>+{s.ml} ml</strong></span></button>
        ))}
      </div>
      <button disabled={water === 0} onClick={() => addWater(-WATER_GLASS)}>Haal {WATER_GLASS} ml eraf</button>
      {averageWater !== null && <p className="muted">Deze week gemiddeld {formatWater(averageWater)} per ingevulde dag.</p>}
      <Choice label="Doel per dag" options={WATER_GOALS.map((ml) => ({ id: ml, label: formatWater(ml) }))} value={settings.waterGoal} onChange={(waterGoal) => saveSettings({ waterGoal })} />
    </Sheet>
  )
}
