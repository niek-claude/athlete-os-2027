import { useState, type FormEvent } from 'react'
import { MAX_KCAL } from '../lib/backup'
import { MEALS, PROTEIN_MEALS, lastKcal } from '../lib/dagelijks'
import { formatDay } from '../lib/dates'
import type { ISODate, MealId } from '../lib/types'
import { useStore } from '../store'
import { Toggle } from './SettingFields'
import { Sheet } from './Sheet'
import { num, t } from '../lib/taal'

export function FoodSheet({ date, onClose }: { date: ISODate; onClose: () => void }) {
  const { days, settings, saveDay, toast } = useStore()
  const saved = days.find((d) => d.date === date)
  const [values, setValues] = useState(() => Object.fromEntries(MEALS.map((m) => [m.id, saved?.kcal?.[m.id]?.toString() ?? ''])) as Record<MealId, string>)
  const [protein, setProtein] = useState<MealId[]>(saved?.protein ?? [])
  const [error, setError] = useState('')

  const numbers = MEALS.map((m) => [m.id, values[m.id].trim().replace(/[.,](?=\d{3}$)/, '')] as const).filter(([, v]) => v)
  const valid = numbers.every(([, v]) => /^\d+$/.test(v) && Number(v) <= MAX_KCAL)
  const total = valid ? numbers.reduce((sum, [, v]) => sum + Number(v), 0) : null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return setError(t('Vul hele getallen in, bijvoorbeeld 450.', 'Enter whole numbers, for example 450.'))
    if (!(await saveDay({
      kcal: Object.fromEntries(numbers.map(([id, v]) => [id, Number(v)])),
      // Niets aangetikt en eerder ook niet: laat het leeg, dan telt het niet als gemist.
      ...((protein.length > 0 || saved?.protein) && { protein }),
    }, date))) return
    toast(t('Voeding opgeslagen.', 'Food saved.'))
    onClose()
  }
  return (
    <Sheet title={t('Voeding', 'Food')} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="muted">{t(`${formatDay(date)}. Een schatting per maaltijd is genoeg.`, `${formatDay(date)}. An estimate per meal is enough.`)}</p>
        {MEALS.map((m) => {
          const last = lastKcal(days, m.id, date)
          return (
            <div className="meal-block" key={m.id}>
              <div className="row meal">
              <label className="field">
                {m.label} (kcal)
                <input inputMode="numeric" autoComplete="off" value={values[m.id]} onChange={(e) => setValues({ ...values, [m.id]: e.target.value })} />
              </label>
              {last !== undefined && !values[m.id] && <button type="button" onClick={() => setValues({ ...values, [m.id]: String(last) })}>{t(`Zelfde: ${last}`, `Same: ${last}`)}</button>}
              </div>
              {settings.track.protein && PROTEIN_MEALS.includes(m) && <Toggle label={t('Met eiwit', 'With protein')} checked={protein.includes(m.id)} onChange={(on) => setProtein(on ? [...protein, m.id] : protein.filter((x) => x !== m.id))} />}
            </div>
          )
        })}
        {total !== null && <p className="lead">{t(`Samen ${num(total)} kcal`, `Total ${num(total)} kcal`)}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">{t('Opslaan', 'Save')}</button>
        <p className="muted">{t(`Je loopt, fietst en doet kracht. Voel je je slap of herstel je slecht, kies dan bij Instellingen een hogere richtlijn dan ${num(settings.kcalGoal)} kcal, of vraag een diëtist.`, `You run, cycle and do strength. If you feel weak or recover badly, choose a higher guideline than ${num(settings.kcalGoal)} kcal in Settings, or ask a dietitian.`)}</p>
      </form>
    </Sheet>
  )
}
