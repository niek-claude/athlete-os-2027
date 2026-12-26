import { formatShort, addDays } from '../lib/dates'
import { BACKUP_LATER_DAYS, backupDue, exportFile, nextBackup } from '../lib/export'
import { t } from '../lib/taal'
import { focusLabel, reviewWeek, weekReview } from '../lib/terugblik'
import type { FocusId } from '../lib/types'
import { useStore } from '../store'

/** Zondagavond: wat ging goed, wat viel op, en één ding voor volgende week. */
export function ReviewCard() {
  const { now, hour, logs, checks, days, settings, saveSettings, toast } = useStore()
  const data = { logs, checks, days, settings }
  const week = reviewWeek(data, now, hour)
  if (!week) return null
  const { good, noticed, options } = weekReview(data, week, now)
  const choose = async (focus: FocusId) => {
    if (await saveSettings({ review: { week, focus } })) toast(focus === 'doorgaan' ? t('Fijne week.', 'Have a good week.') : t('Afgesproken. Je ziet het bij je weekscore.', 'Agreed. You will see it with your weekly score.'))
  }
  return (
    <section className="card review">
      <div>
        <h2>{t('Je week in het kort', 'Your week in short')}</h2>
        <p className="muted">{formatShort(week)} {t('t/m', 'to')} {formatShort(addDays(week, 6))}</p>
      </div>
      {good.length > 0 && <div><h3>{t('Dit ging goed', 'This went well')}</h3><ul>{good.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      {noticed.length > 0 && <div><h3>{t('Dit viel op', 'This stood out')}</h3><ul>{noticed.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <h3>{t('Waar let je de komende week op?', 'What will you focus on this coming week?')}</h3>
      <div className="stack">{options.map((id) => <button key={id} onClick={() => choose(id)}>{focusLabel(id)}</button>)}</div>
    </section>
  )
}

/** Eens per maand, want alles staat alleen op dit toestel. */
export function BackupCard() {
  const { now, logs, checks, days, settings, saveSettings, toast } = useStore()
  const data = { logs, checks, days, settings }
  if (!settings.welcomed || !backupDue(data, now)) return null
  const save = async () => {
    if ((await exportFile(data, now)) && (await saveSettings({ backupDue: nextBackup(now) }))) toast(t('Back-up gemaakt.', 'Backup made.'))
  }
  return (
    <section className="card">
      <h2>{t('Tijd voor een back-up', 'Time for a backup')}</h2>
      <p>{t('Alles staat alleen op deze telefoon. Bewaar het bestand op een plek van jezelf, zoals iCloud.', 'Everything is only on this phone. Save the file somewhere of your own, such as iCloud.')}</p>
      <div className="options">
        <button onClick={() => saveSettings({ backupDue: addDays(now, BACKUP_LATER_DAYS) })}>{t('Later', 'Later')}</button>
        <button className="primary" onClick={save}>{t('Bewaar nu', 'Save now')}</button>
      </div>
    </section>
  )
}
