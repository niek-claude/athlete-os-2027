import { useRef, useState } from 'react'
import { parseBackup } from '../lib/backup'
import { nextBackup } from '../lib/export'
import { t } from '../lib/taal'
import type { AppData } from '../lib/types'
import { useStore } from '../store'

/** Zet een back-up terug. Vraagt eerst of het mag als er al iets op dit toestel staat. */
export function useRestore(onDone?: () => void) {
  const { now, logs, checks, days, importData, toast } = useStore()
  const [pending, setPending] = useState<AppData | null>(null)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const restore = async (data: AppData) => {
    if (!(await importData({ ...data, settings: { ...data.settings, backupDue: nextBackup(now) } }))) return
    toast(t('Je gegevens staan terug.', 'Your data has been restored.'))
    onDone?.()
  }
  const read = async (f: File | undefined) => {
    setError('')
    setPending(null)
    if (!f) return
    try {
      const data = parseBackup(await f.text())
      if (logs.length + checks.length + days.length) setPending(data)
      else await restore(data)
    } catch (e) {
      setError((e as Error).message)
    }
    if (file.current) file.current.value = ''
  }
  const view = (
    <>
      <input ref={file} type="file" accept=".json,application/json" hidden aria-label={t('Back-upbestand', 'Backup file')} onChange={(e) => read(e.target.files?.[0])} />
      {error && <p className="error" role="alert">{error}</p>}
      {pending && (
        <div className="card" role="alert">
          <p>{t(`Dit bestand heeft ${pending.logs.length} trainingen en ${pending.days.length} dagen. Hier staan er nu ${logs.length} en ${days.length}. Importeren vervangt alles op dit toestel.`, `This file has ${pending.logs.length} sessions and ${pending.days.length} days. Here you now have ${logs.length} and ${days.length}. Importing replaces everything on this device.`)}</p>
          <div className="row">
            <button className="primary" onClick={() => restore(pending)}>{t('Vervangen', 'Replace')}</button>
            <button onClick={() => setPending(null)}>{t('Annuleren', 'Cancel')}</button>
          </div>
        </div>
      )}
    </>
  )
  return { open: () => file.current!.click(), view }
}
