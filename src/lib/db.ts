import { readSettings } from './backup'
import { normalizeDay } from './dagelijks'
import type { AppData, DayCheck, DayLog, Settings, TrainingLog } from './types'

const NAME = 'athlete-os-2027'
const STORES = ['logs', 'checks', 'days', 'settings'] as const
let opened: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('logs', { keyPath: 'id' })
      req.result.createObjectStore('checks', { keyPath: 'date' })
      req.result.createObjectStore('days', { keyPath: 'date' })
      req.result.createObjectStore('settings')
    }
    req.onsuccess = () => {
      // iOS sluit de verbinding soms op de achtergrond: open dan opnieuw.
      req.result.onclose = () => { opened = null }
      req.result.onversionchange = () => { req.result.close(); opened = null }
      resolve(req.result)
    }
    req.onerror = () => { opened = null; reject(req.error) }
  })
  return opened
}

/** Klaar als de transactie echt op schijf staat, niet al bij het verzoek. */
async function write(run: (store: (name: (typeof STORES)[number]) => IDBObjectStore) => void): Promise<void> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    tx.onerror = () => reject(tx.error)
    run((name) => tx.objectStore(name))
  })
}

export async function loadAll(): Promise<AppData> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, 'readonly')
    const logs = tx.objectStore('logs').getAll() as IDBRequest<TrainingLog[]>
    const checks = tx.objectStore('checks').getAll() as IDBRequest<DayCheck[]>
    const days = tx.objectStore('days').getAll() as IDBRequest<DayLog[]>
    const settings = tx.objectStore('settings').get('app')
    tx.oncomplete = () => resolve({ logs: logs.result, checks: checks.result, days: days.result.map(normalizeDay), settings: readSettings(settings.result) })
    tx.onabort = () => reject(tx.error)
  })
}

export const putLog = (log: TrainingLog) => write((s) => s('logs').put(log))
export const removeLog = (id: string) => write((s) => s('logs').delete(id))
export const putCheck = (check: DayCheck) => write((s) => s('checks').put(check))
export const putDay = (day: DayLog) => write((s) => s('days').put(day))
export const putSettings = (settings: Settings) => write((s) => s('settings').put(settings, 'app'))

/** Vervangt alles in één transactie: het lukt helemaal of er verandert niets. */
export const replaceAll = (data: AppData) =>
  write((s) => {
    STORES.forEach((name) => s(name).clear())
    data.logs.forEach((l) => s('logs').put(l))
    data.checks.forEach((c) => s('checks').put(c))
    data.days.forEach((d) => s('days').put(d))
    s('settings').put(data.settings, 'app')
  })
