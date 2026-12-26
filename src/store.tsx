import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as db from './lib/db'
import { today } from './lib/dates'
import { buildPlan, type Plan } from './lib/plan'
import type { AppData, DayCheck, DayLog, ISODate, Settings, TrainingLog } from './lib/types'

interface Store extends AppData {
  now: ISODate
  plan: Plan
  toast: (text: string) => void
  /** Alle acties geven true als het echt is opgeslagen. */
  saveLog: (l: TrainingLog) => Promise<boolean>
  deleteLog: (id: string) => Promise<boolean>
  saveCheck: (c: DayCheck) => Promise<boolean>
  saveDay: (d: DayLog) => Promise<boolean>
  saveSettings: (change: Partial<Settings>) => Promise<boolean>
  importData: (d: AppData) => Promise<boolean>
}

const Context = createContext<Store | null>(null)
export const useStore = () => useContext(Context)!

function upsert<T>(list: T[], item: T, same: (x: T) => boolean): T[] {
  return list.some(same) ? list.map((x) => (same(x) ? item : x)) : [...list, item]
}

/** Schuift mee na middernacht en als je de app weer opent. */
function useToday(): ISODate {
  const [now, setNow] = useState(() => today())
  useEffect(() => {
    const update = () => setNow(today())
    const timer = setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return now
}

const prefersDark = matchMedia('(prefers-color-scheme: dark)')
function useTheme(theme: Settings['theme']) {
  useEffect(() => {
    const apply = () => {
      const dark = theme === 'donker' || (theme === 'systeem' && prefersDark.matches)
      document.documentElement.dataset.theme = dark ? 'donker' : 'licht'
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1a0d20' : '#f8ece6')
    }
    apply()
    prefersDark.addEventListener('change', apply)
    return () => prefersDark.removeEventListener('change', apply)
  }, [theme])
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState(false)
  const [message, setMessage] = useState<{ text: string } | null>(null)
  const now = useToday()
  useTheme(data?.settings.theme ?? 'systeem')

  useEffect(() => {
    db.loadAll().then(setData, () => setError(true))
    // Vraag de browser om de gegevens niet zelf op te ruimen.
    navigator.storage?.persist?.().catch(() => {})
  }, [])
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 3500)
    return () => clearTimeout(t)
  }, [message])

  const toast = useCallback((text: string) => setMessage({ text }), [])
  const settings = data?.settings
  const logs = data?.logs
  const plan = useMemo(() => (settings && logs ? buildPlan(settings, logs, now) : null), [settings, logs, now])

  if (error) return <p className="boot">Je gegevens openen niet. Sluit de app en open hem opnieuw. Sta je in een privévenster? Gebruik dan een gewoon venster.</p>
  if (!data || !plan) return <p className="boot">Even laden…</p>

  const save = async (write: Promise<void>, change: (d: AppData) => AppData) => {
    try {
      await write
      setData((d) => change(d!))
      return true
    } catch {
      toast('Opslaan is niet gelukt. Probeer het nog eens.')
      return false
    }
  }
  const store: Store = {
    ...data, now, plan, toast,
    saveLog: (l) => save(db.putLog(l), (d) => ({ ...d, logs: upsert(d.logs, l, (x) => x.id === l.id) })),
    deleteLog: (id) => save(db.removeLog(id), (d) => ({ ...d, logs: d.logs.filter((x) => x.id !== id) })),
    saveCheck: (c) => save(db.putCheck(c), (d) => ({ ...d, checks: upsert(d.checks, c, (x) => x.date === c.date) })),
    saveDay: (day) => save(db.putDay(day), (d) => ({ ...d, days: upsert(d.days, day, (x) => x.date === day.date) })),
    saveSettings: (change) => {
      const next = { ...data.settings, ...change }
      return save(db.putSettings(next), (d) => ({ ...d, settings: next }))
    },
    importData: (d) => save(db.replaceAll(d), () => d),
  }
  return (
    <Context.Provider value={store}>
      {children}
      <div className="toast" role="status" aria-live="polite">{message && <span>{message.text}</span>}</div>
    </Context.Provider>
  )
}
