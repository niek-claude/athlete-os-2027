import { createBackup } from './backup'
import { addDays, daysBetween } from './dates'
import type { AppData, ISODate } from './types'

/** Zo vaak vraagt de app om een back-up, en zo lang wacht hij na "Later". */
export const BACKUP_DAYS = 30
export const BACKUP_LATER_DAYS = 3

/** Tijd voor een back-up? Telt vanaf je eerste invoer of je laatste back-up. */
export function backupDue({ logs, checks, days, settings }: AppData, now: ISODate): boolean {
  if (settings.backupDue) return now >= settings.backupDue
  const first = [...logs, ...checks, ...days].map((x) => x.date).sort()[0]
  return first !== undefined && daysBetween(first, now) >= BACKUP_DAYS
}
export const nextBackup = (now: ISODate) => addDays(now, BACKUP_DAYS)

/** Bewaart alles als bestand. Geeft false als je het deelscherm sluit. */
export async function exportFile(data: AppData, now: ISODate): Promise<boolean> {
  const f = new File([createBackup(data)], `athlete-os-export-${now}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [f] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(f)
  const a = document.createElement('a')
  a.href = url
  a.download = f.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return true
}
