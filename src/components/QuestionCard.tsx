import { useState, type FormEvent } from 'react'
import { MEALS, WEIGHT, supplementLabel } from '../lib/dagelijks'
import { addDays } from '../lib/dates'
import { parseNumber, parseSteps } from '../lib/format'
import type { DayCheck, DayLog, MealId, Session } from '../lib/types'
import type { QuestionId } from '../lib/vragen'
import { useStore } from '../store'
import { Check } from './Check'
import { t } from '../lib/taal'

interface Option {
  label: string
  run: () => unknown
}

/** Eén vraag tegelijk. Een antwoord is één tik en telt meteen mee op Vandaag. */
export function QuestionCard({ questions, session, onLog }: { questions: QuestionId[]; session?: Session; onLog: () => void }) {
  const { now, days, checks, settings, saveDay, saveCheck } = useStore()
  const id = questions[0]
  const day = days.find((d) => d.date === now)
  const check = checks.find((c) => c.date === now)
  if (!id) {
    return (
      <section className="card question">
        <h2>{t('Je bent bij', 'You are all caught up')}</h2>
        <p>{t(<>Later vandaag heb ik misschien nog een vraag. Een antwoord wijzigen kan bij <a href="#vandaag">Vandaag</a>.</>, <>I may have another question later today. You can change an answer under <a href="#vandaag">Today</a>.</>)}</p>
      </section>
    )
  }
  const save = (change: Partial<DayLog> = {}) => saveDay({ ...change, answered: [...(day?.answered ?? []), id] })
  const setCheck = (change: Partial<DayCheck>) => saveCheck({ ...check, date: now, ...change })
  const saveYesterday = (change: Partial<DayLog>) => saveDay(change, addDays(now, -1))
  const protein = (meal: MealId) => ({
    title: t(`Zat er eiwit in je ${MEALS.find((m) => m.id === meal)!.label.toLowerCase()}?`, `Did your ${MEALS.find((m) => m.id === meal)!.label.toLowerCase()} include protein?`),
    options: [
      { label: t('Ja', 'Yes'), run: () => save({ protein: [...(day?.protein ?? []), meal] }) },
      { label: t('Nee', 'No'), run: () => save({ protein: day?.protein ?? [] }) },
    ],
  })
  const weight = (text: string) => {
    const kg = parseNumber(text.replace(/\s*kg$/i, ''))
    return kg !== null && kg >= WEIGHT.min && kg <= WEIGHT.max ? kg : null
  }

  const view: Record<QuestionId, { title: string; options?: Option[]; body?: React.JSX.Element }> = {
    slaap: { title: t('Hoe heb je geslapen?', 'How did you sleep?'), options: [{ label: t('Goed', 'Well'), run: () => setCheck({ sleep: 'goed' }) }, { label: t('Slecht', 'Badly'), run: () => setCheck({ sleep: 'slecht' }) }] },
    benen: { title: t('Hoe voelen je benen?', 'How do your legs feel?'), options: [{ label: t('Fris', 'Fresh'), run: () => setCheck({ legs: 'fris' }) }, { label: t('Zwaar', 'Heavy'), run: () => setCheck({ legs: 'zwaar' }) }] },
    pijn: { title: t('Heb je ergens pijn?', 'Do you have pain anywhere?'), options: [{ label: t('Nee', 'No'), run: () => setCheck({ pain: 'nee' }) }, { label: t('Ja', 'Yes'), run: () => setCheck({ pain: 'ja' }) }] },
    ziek: { title: t('Ben je ziek?', 'Are you ill?'), options: [{ label: t('Nee', 'No'), run: () => setCheck({ sick: 'nee' }) }, { label: t('Ziek', 'Ill'), run: () => setCheck({ sick: 'ziek' }) }, { label: t('Koorts', 'Fever'), run: () => setCheck({ sick: 'koorts' }) }] },
    gewicht: { title: t('Wat weeg je vandaag?', 'What do you weigh today?'), body: <NumberAnswer label={t('Gewicht (kg)', 'Weight (kg)')} mode="decimal" parse={weight} hint={t('Vul je gewicht in kg in, bijvoorbeeld 80,4.', 'Enter your weight in kg, for example 80.4.')} onSave={(n) => save({ weight: n })} /> },
    supplementen: { title: t('Welke supplementen nam je?', 'Which supplements did you take?'), body: <Supplements initial={day?.supplements ?? []} items={settings.supplements} onSave={(supplements) => save({ supplements })} /> },
    'stappen-gisteren': { title: t('Hoeveel stappen zette je gisteren?', 'How many steps did you take yesterday?'), body: <NumberAnswer label={t('Stappen gisteren', 'Steps yesterday')} mode="numeric" parse={parseSteps} hint={t('Vul je stappen in als getal.', 'Enter your steps as a number.')} onSave={(n) => saveYesterday({ steps: n })} /> },
    'snoep-gisteren': { title: t('Heb je gisteren gesnoept?', 'Did you have sweets yesterday?'), options: [{ label: t('Nee', 'No'), run: () => saveYesterday({ noSweets: true }) }, { label: t('Ja', 'Yes'), run: () => saveYesterday({ noSweets: false }) }] },
    'eiwit-ontbijt': protein('ontbijt'),
    'eiwit-lunch': protein('lunch'),
    'eiwit-avondeten': protein('avondeten'),
    'fiets-heen': { title: t('Ben je op de fiets naar je werk gegaan?', 'Did you cycle to work?'), options: [{ label: t('Ja', 'Yes'), run: () => save({ bikeTo: true }) }, { label: t('Nee', 'No'), run: () => save() }] },
    'fiets-terug': { title: t('Ben je ook terug gefietst?', 'Did you cycle back too?'), options: [{ label: t('Ja', 'Yes'), run: () => save({ bikeBack: true }) }, { label: t('Nee', 'No'), run: () => save() }] },
    training: { title: t(`Heb je je training gedaan? ${session?.title ?? ''}`, `Did you do your session? ${session?.title ?? ''}`), options: [{ label: t('Ja, log hem', 'Yes, log it'), run: onLog }, { label: t('Vandaag niet', 'Not today'), run: () => save() }] },
    stappen: { title: t('Hoeveel stappen zette je vandaag?', 'How many steps did you take today?'), body: <NumberAnswer label={t('Stappen vandaag', 'Steps today')} mode="numeric" parse={parseSteps} hint={t('Vul je stappen in als getal.', 'Enter your steps as a number.')} paste onSave={(n) => save({ steps: n })} /> },
    snoep: { title: t('Heb je vandaag gesnoept?', 'Did you have sweets today?'), options: [{ label: t('Nee', 'No'), run: () => save({ noSweets: true }) }, { label: t('Ja', 'Yes'), run: () => save({ noSweets: false }) }] },
    dagboek: { title: t('Hoe was je dag?', 'How was your day?'), body: <TextAnswer onSave={(note) => save({ note })} /> },
  }
  const { title, options, body } = view[id]
  return (
    <section className="card question" key={id}>
      <p className="muted">{questions.length === 1 ? t('Laatste vraag voor nu', 'Last question for now') : t(`Nog ${questions.length} vragen`, `${questions.length} questions to go`)}</p>
      <h2 aria-live="polite">{title}</h2>
      {options && <div className="options">{options.map((o) => <button key={o.label} onClick={o.run}>{o.label}</button>)}</div>}
      {body}
      <button className="quiet" onClick={() => save()}>{t('Sla over', 'Skip')}</button>
    </section>
  )
}

function NumberAnswer({ label, mode, parse, hint, paste, onSave }: { paste?: boolean; label: string; mode: 'decimal' | 'numeric'; parse: (t: string) => number | null; hint: string; onSave: (n: number) => unknown }) {
  const { toast } = useStore()
  const [text, setText] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = parse(text)
    if (n === null) toast(hint)
    else onSave(n)
  }
  const pasteNumber = async () => {
    const copied = await navigator.clipboard?.readText().catch(() => null)
    const n = copied ? parse(copied) : null
    if (n === null) toast(t('Geen stappen gevonden. Start eerst je opdracht en tik dan op plakken.', 'No steps found. Run your shortcut first, then tap paste.'))
    else onSave(n)
  }
  return (
    <>
      <form className="row" onSubmit={submit}>
        <label className="field">{label}<input inputMode={mode} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button className="primary end">{t('Opslaan', 'Save')}</button>
      </form>
      {paste && <button onClick={pasteNumber}>{t('Plak uit Gezondheid', 'Paste from Health')}</button>}
    </>
  )
}

function Supplements({ initial, items, onSave }: { initial: string[]; items: { id: string; label: string }[]; onSave: (ids: string[]) => unknown }) {
  const [ids, setIds] = useState(initial)
  return (
    <>
      <div className="checks-row wrap">
        {items.map((x) => <Check key={x.id} label={supplementLabel(x)} checked={ids.includes(x.id)} onChange={(on) => setIds(on ? [...ids, x.id] : ids.filter((i) => i !== x.id))} />)}
      </div>
      <div className="options">
        <button onClick={() => onSave([...new Set([...ids, ...items.map((x) => x.id)])])}>{t('Allemaal', 'All')}</button>
        <button className="primary" onClick={() => onSave(ids)}>{t('Klaar', 'Done')}</button>
      </div>
    </>
  )
}

function TextAnswer({ onSave }: { onSave: (t: string) => unknown }) {
  const [text, setText] = useState('')
  return (
    <>
      <label className="field"><span className="sr">{t('Dagboek', 'Diary')}</span><textarea rows={3} placeholder={t('Wat ging goed, wat kan beter?', 'What went well, what could be better?')} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button className="primary" disabled={!text.trim()} onClick={() => onSave(text.trim())}>{t('Opslaan', 'Save')}</button>
    </>
  )
}
