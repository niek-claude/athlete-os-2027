import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MAX_WATER } from './lib/backup'
import * as db from './lib/db'
import { hourNow, today } from './lib/dates'
import { buildPlan, type Plan } from './lib/plan'
import type { AppData, DayCheck, DayLog, ISODate, Settings, TrainingLog } from './lib/types'
import { setLang, t } from './lib/taal'

interface Store extends AppData {
  now: ISODate
  hour: number
  plan: Plan
  toast: (text: string) => void
  /** Alle acties geven true als het echt is opgeslagen. */
  saveLog: (l: TrainingLog) => Promise<boolean>
  deleteLog: (id: string) => Promise<boolean>
  saveCheck: (c: DayCheck) => Promise<boolean>
  /** Wijzigt alleen de genoemde velden van die dag. */
  saveDay: (change: Partial<DayLog>, date?: ISODate) => Promise<boolean>
  addWater: (ml: number) => Promise<boolean>
  saveSettings: (change: Partial<Settings>) => Promise<boolean>
  importData: (d: AppData) => Promise<boolean>
}

const Context = createContext<Store | null>(null)
export const useStore = () => useContext(Context)!

function upsert<T>(list: T[], item: T, same: (x: T) => boolean): T[] {
  return list.some(same) ? list.map((x) => (same(x) ? item : x)) : [...list, item]
}

/** Schuift mee na middernacht en als je de app weer opent. */
function useClock() {
  const [now, setNow] = useState(() => today())
  const [hour, setHour] = useState(() => hourNow())
  useEffect(() => {
    const update = () => {
      setNow(today())
      setHour(hourNow())
    }
    const timer = setInterval(update, 60_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return { now, hour }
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
  // Altijd de laatste stand, ook als je sneller tikt dan het scherm bijwerkt.
  const latestDays = useRef<DayLog[]>([])
  const latestSettings = useRef<Settings | null>(null)
  const { now, hour } = useClock()
  useTheme(data?.settings.theme ?? 'systeem')

  useEffect(() => {
    db.loadAll().then((d) => {
      latestDays.current = d.days
      latestSettings.current = d.settings
      setData(d)
    }, () => setError(true))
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
  // Vóór het schema en alle schermen, zodat die meteen in de juiste taal staan.
  const lang = settings?.lang ?? 'nl'
  setLang(lang)
  // Vraagt de browser om je gegevens niet zomaar op te ruimen.
  useEffect(() => void navigator.storage?.persist?.().catch(() => {}), [])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const plan = useMemo(() => (settings && logs ? buildPlan(settings, logs, now) : null), [settings, logs, now])

  if (error) return <p className="boot">{t('Je gegevens openen niet. Sluit de app en open hem opnieuw. Sta je in een privévenster? Gebruik dan een gewoon venster.', 'Your data will not open. Close the app and open it again. In a private window? Use a normal one instead.')}</p>
  if (!data || !plan) return <p className="boot">{t('Even laden…', 'Loading…')}</p>

  const save = async (write: Promise<void>, change: (d: AppData) => AppData) => {
    try {
      await write
      setData((d) => change(d!))
      return true
    } catch {
      toast(t('Opslaan is niet gelukt. Probeer het nog eens.', 'Saving failed. Please try again.'))
      return false
    }
  }
  const updateDay = async (date: ISODate, change: (day: DayLog) => Partial<DayLog>) => {
    const same = (x: DayLog) => x.date === date
    const before = latestDays.current.find(same) ?? { date }
    const day = { ...before, ...change(before) }
    const show = (value: DayLog) => {
      latestDays.current = upsert(latestDays.current, value, same)
      setData((d) => ({ ...d!, days: latestDays.current }))
    }
    // Toon het meteen; draai alleen terug als opslaan mislukt.
    show(day)
    const ok = await save(db.putDay(day), (d) => d)
    if (!ok) show(before)
    return ok
  }
  const store: Store = {
    ...data, now, hour, plan, toast,
    saveLog: (l) => save(db.putLog(l), (d) => ({ ...d, logs: upsert(d.logs, l, (x) => x.id === l.id) })),
    deleteLog: (id) => save(db.removeLog(id), (d) => ({ ...d, logs: d.logs.filter((x) => x.id !== id) })),
    saveCheck: (c) => save(db.putCheck(c), (d) => ({ ...d, checks: upsert(d.checks, c, (x) => x.date === c.date) })),
    saveDay: (change, date = now) => updateDay(date, () => change),
    addWater: (ml) => updateDay(now, (day) => ({ water: Math.min(MAX_WATER, Math.max(0, (day.water ?? 0) + ml)) })),
    saveSettings: (change) => {
      const before = latestSettings.current!
      const next = { ...before, ...change }
      latestSettings.current = next
      return save(db.putSettings(next), (d) => ({ ...d, settings: next })).then((ok) => {
        if (!ok && latestSettings.current === next) latestSettings.current = before
        return ok
      })
    },
    importData: (d) =>
      save(db.replaceAll(d), () => {
        latestDays.current = d.days
        latestSettings.current = d.settings
        return d
      }),
  }
  return (
    <Context.Provider value={store}>
      {children}
      <div className="toast" role="status" aria-live="polite">{message && <span>{message.text}</span>}</div>
    </Context.Provider>
  )
}
