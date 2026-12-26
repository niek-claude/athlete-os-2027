import { useState, type FormEvent } from 'react'
import { MEALS, WEIGHT } from '../lib/dagelijks'
import { addDays } from '../lib/dates'
import { parseNumber, parseSteps } from '../lib/format'
import type { DayCheck, DayLog, MealId, Session } from '../lib/types'
import type { QuestionId } from '../lib/vragen'
import { useStore } from '../store'
import { Check } from './Check'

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
        <h2>Je bent bij</h2>
        <p>Later vandaag heb ik misschien nog een vraag. Een antwoord wijzigen kan bij <a href="#vandaag">Vandaag</a>.</p>
      </section>
    )
  }
  const save = (change: Partial<DayLog> = {}) => saveDay({ ...change, answered: [...(day?.answered ?? []), id] })
  const setCheck = (change: Partial<DayCheck>) => saveCheck({ ...check, date: now, ...change })
  const saveYesterday = (change: Partial<DayLog>) => saveDay(change, addDays(now, -1))
  const protein = (meal: MealId) => ({
    title: `Zat er eiwit in je ${MEALS.find((m) => m.id === meal)!.label.toLowerCase()}?`,
    options: [
      { label: 'Ja', run: () => save({ protein: [...(day?.protein ?? []), meal] }) },
      { label: 'Nee', run: () => save({ protein: day?.protein ?? [] }) },
    ],
  })
  const weight = (text: string) => {
    const kg = parseNumber(text.replace(/\s*kg$/i, ''))
    return kg !== null && kg >= WEIGHT.min && kg <= WEIGHT.max ? kg : null
  }

  const view: Record<QuestionId, { title: string; options?: Option[]; body?: React.JSX.Element }> = {
    slaap: { title: 'Hoe heb je geslapen?', options: [{ label: 'Goed', run: () => setCheck({ sleep: 'goed' }) }, { label: 'Slecht', run: () => setCheck({ sleep: 'slecht' }) }] },
    benen: { title: 'Hoe voelen je benen?', options: [{ label: 'Fris', run: () => setCheck({ legs: 'fris' }) }, { label: 'Zwaar', run: () => setCheck({ legs: 'zwaar' }) }] },
    pijn: { title: 'Heb je ergens pijn?', options: [{ label: 'Nee', run: () => setCheck({ pain: 'nee' }) }, { label: 'Ja', run: () => setCheck({ pain: 'ja' }) }] },
    ziek: { title: 'Ben je ziek?', options: [{ label: 'Nee', run: () => setCheck({ sick: 'nee' }) }, { label: 'Ziek', run: () => setCheck({ sick: 'ziek' }) }, { label: 'Koorts', run: () => setCheck({ sick: 'koorts' }) }] },
    gewicht: { title: 'Wat weeg je vandaag?', body: <NumberAnswer label="Gewicht (kg)" mode="decimal" parse={weight} hint="Vul je gewicht in kg in, bijvoorbeeld 80,4." onSave={(n) => save({ weight: n })} /> },
    supplementen: { title: 'Welke supplementen nam je?', body: <Supplements initial={day?.supplements ?? []} items={settings.supplements} onSave={(supplements) => save({ supplements })} /> },
    'stappen-gisteren': { title: 'Hoeveel stappen zette je gisteren?', body: <NumberAnswer label="Stappen gisteren" mode="numeric" parse={parseSteps} hint="Vul je stappen in als getal." onSave={(n) => saveYesterday({ steps: n })} /> },
    'snoep-gisteren': { title: 'Heb je gisteren gesnoept?', options: [{ label: 'Nee', run: () => saveYesterday({ noSweets: true }) }, { label: 'Ja', run: () => saveYesterday({ noSweets: false }) }] },
    'eiwit-ontbijt': protein('ontbijt'),
    'eiwit-lunch': protein('lunch'),
    'eiwit-avondeten': protein('avondeten'),
    'fiets-heen': { title: 'Ben je op de fiets naar je werk gegaan?', options: [{ label: 'Ja', run: () => save({ bikeTo: true }) }, { label: 'Nee', run: () => save() }] },
    'fiets-terug': { title: 'Ben je ook terug gefietst?', options: [{ label: 'Ja', run: () => save({ bikeBack: true }) }, { label: 'Nee', run: () => save() }] },
    training: { title: `Heb je je training gedaan? ${session?.title ?? ''}`, options: [{ label: 'Ja, log hem', run: onLog }, { label: 'Vandaag niet', run: () => save() }] },
    stappen: { title: 'Hoeveel stappen zette je vandaag?', body: <NumberAnswer label="Stappen vandaag" mode="numeric" parse={parseSteps} hint="Vul je stappen in als getal." paste onSave={(n) => save({ steps: n })} /> },
    snoep: { title: 'Heb je vandaag gesnoept?', options: [{ label: 'Nee', run: () => save({ noSweets: true }) }, { label: 'Ja', run: () => save({ noSweets: false }) }] },
    dagboek: { title: 'Hoe was je dag?', body: <TextAnswer onSave={(note) => save({ note })} /> },
  }
  const { title, options, body } = view[id]
  return (
    <section className="card question" key={id}>
      <p className="muted">{questions.length === 1 ? 'Laatste vraag voor nu' : `Nog ${questions.length} vragen`}</p>
      <h2 aria-live="polite">{title}</h2>
      {options && <div className="options">{options.map((o) => <button key={o.label} onClick={o.run}>{o.label}</button>)}</div>}
      {body}
      <button className="quiet" onClick={() => save()}>Sla over</button>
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
    if (n === null) toast('Geen stappen gevonden. Start eerst je opdracht en tik dan op plakken.')
    else onSave(n)
  }
  return (
    <>
      <form className="row" onSubmit={submit}>
        <label className="field">{label}<input inputMode={mode} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button className="primary end">Opslaan</button>
      </form>
      {paste && <button onClick={pasteNumber}>Plak uit Gezondheid</button>}
    </>
  )
}

function Supplements({ initial, items, onSave }: { initial: string[]; items: { id: string; label: string }[]; onSave: (ids: string[]) => unknown }) {
  const [ids, setIds] = useState(initial)
  return (
    <>
      <div className="checks-row wrap">
        {items.map((x) => <Check key={x.id} label={x.label} checked={ids.includes(x.id)} onChange={(on) => setIds(on ? [...ids, x.id] : ids.filter((i) => i !== x.id))} />)}
      </div>
      <div className="options">
        <button onClick={() => onSave([...new Set([...ids, ...items.map((x) => x.id)])])}>Allemaal</button>
        <button className="primary" onClick={() => onSave(ids)}>Klaar</button>
      </div>
    </>
  )
}

function TextAnswer({ onSave }: { onSave: (t: string) => unknown }) {
  const [text, setText] = useState('')
  return (
    <>
      <label className="field"><span className="sr">Dagboek</span><textarea rows={3} placeholder="Wat ging goed, wat kan beter?" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button className="primary" disabled={!text.trim()} onClick={() => onSave(text.trim())}>Opslaan</button>
    </>
  )
}
