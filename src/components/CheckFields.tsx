import { t } from '../lib/taal'
import type { DayCheck, ISODate } from '../lib/types'
import { useStore } from '../store'
import { Choice } from './Choice'

/** Slaap, benen, pijn en ziekte van één dag. */
export function CheckFields({ date }: { date: ISODate }) {
  const { checks, saveCheck } = useStore()
  const check = checks.find((c) => c.date === date)
  const set = (change: Partial<DayCheck>) => saveCheck({ ...check, date, ...change })
  return (
    <div className="checks">
      <Choice label={t('Slaap', 'Sleep')} options={[{ id: 'goed', label: t('Goed', 'Good') }, { id: 'slecht', label: t('Slecht', 'Bad') }]} value={check?.sleep} onChange={(sleep) => set({ sleep })} />
      <Choice label={t('Benen', 'Legs')} options={[{ id: 'fris', label: t('Fris', 'Fresh') }, { id: 'zwaar', label: t('Zwaar', 'Heavy') }]} value={check?.legs} onChange={(legs) => set({ legs })} />
      <Choice label={t('Pijn', 'Pain')} options={[{ id: 'nee', label: t('Nee', 'No') }, { id: 'ja', label: t('Ja', 'Yes') }]} value={check?.pain} onChange={(pain) => set({ pain })} />
      <Choice label={t('Ziek', 'Ill')} options={[{ id: 'nee', label: t('Nee', 'No') }, { id: 'ziek', label: t('Ziek', 'Ill') }, { id: 'koorts', label: t('Koorts', 'Fever') }]} value={check?.sick} onChange={(sick) => set({ sick })} />
    </div>
  )
}
