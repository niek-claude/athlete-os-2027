import { useState } from 'react'
import { Diary } from '../components/Diary'
import { History } from '../components/History'
import { Icon } from '../components/Icon'
import { LogList } from '../components/LogList'
import { LogSheet } from '../components/LogSheet'
import { WeightChart } from '../components/WeightChart'
import { TrendCards } from '../components/TrendCards'
import { WeekGrid } from '../components/WeekGrid'
import { sortLogs } from '../lib/logboek'
import type { TrainingLog } from '../lib/types'
import { useStore } from '../store'
import { t } from '../lib/taal'

export function Logboek() {
  const { logs, settings } = useStore()
  const [sheet, setSheet] = useState<{ log?: TrainingLog } | null>(null)
  return (
    <>
      <Diary />
      <TrendCards />
      <History />
      <WeekGrid />
      {settings.track.weight && <WeightChart />}
      <button className="primary wide" onClick={() => setSheet({})}><Icon name="plus" /> {t('Training loggen', 'Log a session')}</button>
      <h2>{t('Trainingen', 'Sessions')}</h2>
      {logs.length === 0 && <p className="empty">{t('Nog geen trainingen. Je eerste komt hier te staan.', 'No sessions yet. Your first one will show up here.')}</p>}
      <LogList logs={sortLogs(logs)} onEdit={(log) => setSheet({ log })} />
      {sheet && <LogSheet log={sheet.log} onClose={() => setSheet(null)} />}
    </>
  )
}
