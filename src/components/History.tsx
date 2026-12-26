import { useState } from 'react'
import { filledDates } from '../lib/badges'
import { addDays, dayNames, dayOfMonth, formatDay, monthName } from '../lib/dates'
import { capitalize, formatKm } from '../lib/format'
import { firstMonth, monthCells, monthOf, monthSummary, nextMonth, previousMonth } from '../lib/geschiedenis'
import { t } from '../lib/taal'
import type { ISODate, TrainingLog } from '../lib/types'
import { useStore } from '../store'
import { CheckFields } from './CheckFields'
import { DayFields } from './DailyCard'
import { DiaryEntry } from './Diary'
import { Icon } from './Icon'
import { LogList } from './LogList'
import { LogSheet } from './LogSheet'
import { Sheet } from './Sheet'

/** Maandkalender van alles wat je invulde. Tik op een dag om hem te bekijken of aan te vullen. */
export function History() {
  const { now, logs, days, checks } = useStore()
  const data = { logs, days, checks }
  const [month, setMonth] = useState(() => monthOf(now))
  const [date, setDate] = useState<ISODate | null>(null)
  const [logging, setLogging] = useState<{ log?: TrainingLog } | null>(null)
  const filled = filledDates(data, now)
  const { days: count, trainings, km } = monthSummary(data, month, now)
  return (
    <section className="history">
      <h2>{t('Geschiedenis', 'History')}</h2>
      <div className="month-nav">
        <button className="icon-button back" disabled={month <= firstMonth(data, now)} aria-label={t('Vorige maand', 'Previous month')} onClick={() => setMonth(previousMonth(month))}><Icon name="next" /></button>
        <strong aria-live="polite">{capitalize(monthName(`${month}-01`))} {month.slice(0, 4)}</strong>
        <button className="icon-button" disabled={month >= monthOf(now)} aria-label={t('Volgende maand', 'Next month')} onClick={() => setMonth(nextMonth(month))}><Icon name="next" /></button>
      </div>
      <div className="calendar">
        {dayNames().map((d) => <span key={d} className="muted" aria-hidden="true">{d.slice(0, 2)}</span>)}
        {monthCells(month).map((d, i) => {
          if (!d) return <span key={i} />
          const trained = logs.some((l) => l.date === d)
          const status = trained ? t('getraind', 'trained') : filled.has(d) ? t('ingevuld', 'filled in') : t('leeg', 'empty')
          return (
            <button key={d} disabled={d > now} className={`${filled.has(d) ? 'filled' : ''} ${trained ? 'trained' : ''}`} aria-current={d === now ? 'date' : undefined} aria-label={`${formatDay(d)}, ${status}`} onClick={() => setDate(d)}>{dayOfMonth(d)}</button>
          )
        })}
      </div>
      <p className="muted calendar-key"><span><i className="filled" />{t('ingevuld', 'filled in')}</span><span><i className="trained" />{t('getraind', 'trained')}</span></p>
      <p>{count === 0 ? t('Nog niets ingevuld deze maand.', 'Nothing filled in this month yet.') : `${count} ${count === 1 ? t('dag ingevuld', 'day filled in') : t('dagen ingevuld', 'days filled in')}, ${trainings} ${trainings === 1 ? t('training', 'session') : t('trainingen', 'sessions')}${km ? t(`, ${formatKm(km)} km gelopen`, `, ${formatKm(km)} km of running`) : ''}.`} {t('Tik op een dag om hem te bekijken of aan te vullen.', 'Tap a day to view or complete it.')}</p>
      {date && !logging && <DaySheet key={date} date={date} onDate={setDate} onLog={(log) => setLogging({ log })} onClose={() => setDate(null)} />}
      {date && logging && <LogSheet log={logging.log} date={date} onClose={() => setLogging(null)} />}
    </section>
  )
}

function DaySheet({ date, onDate, onLog, onClose }: { date: ISODate; onDate: (d: ISODate) => void; onLog: (l?: TrainingLog) => void; onClose: () => void }) {
  const { now, logs } = useStore()
  const trained = logs.filter((l) => l.date === date)
  /** Bewaart eerst het veld waar je nog in staat. */
  const go = (run: () => void) => () => {
    (document.activeElement as HTMLElement | null)?.blur()
    run()
  }
  return (
    <Sheet title={capitalize(formatDay(date))} onClose={onClose}>
      <div className="options">
        <button onClick={go(() => onDate(addDays(date, -1)))}>{t('Dag eerder', 'Day before')}</button>
        <button disabled={date >= now} onClick={go(() => onDate(addDays(date, 1)))}>{t('Dag later', 'Day after')}</button>
      </div>
      <h3>{t('Training', 'Training')}</h3>
      {trained.length > 0 && <LogList logs={trained} onEdit={(l) => go(() => onLog(l))()} />}
      <button onClick={go(() => onLog())}><Icon name="plus" /> {t('Training loggen', 'Log a session')}</button>
      <h3>{t('Je lijf', 'Your body')}</h3>
      <CheckFields date={date} />
      <DayFields date={date} />
      <h3>{t('Dagboek', 'Diary')}</h3>
      <DiaryEntry date={date} />
    </Sheet>
  )
}
