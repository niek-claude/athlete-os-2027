import { useState } from 'react'
import { GROUPS, STREAK_DAYS, listBadges, nextBadge, weekStreak, type Badge } from '../lib/badges'
import { formatDate } from '../lib/dates'
import { formatKm } from '../lib/format'
import { t } from '../lib/taal'
import { useStore } from '../store'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

export const Medal = ({ badge }: { badge: Badge }) => <span className={`medal ${badge.group} ${badge.earned ? 'earned' : ''}`}><Icon name={badge.icon} /></span>

/** Weekreeks en badges in het kort, met de hele verzameling in een paneel. */
export function RewardsCard() {
  const { now, logs, days, checks, settings, plan } = useStore()
  const [open, setOpen] = useState(false)
  const badges = listBadges({ logs, days, checks, settings }, plan, now)
  const earned = badges.filter((b) => b.earned).sort((a, b) => b.earned!.localeCompare(a.earned!))
  const next = nextBadge(badges)
  const streak = weekStreak({ logs, days, checks }, now)
  const todo = STREAK_DAYS - streak.days
  return (
    <section className="card rewards">
      <h2>{streak.weeks > 0 ? t(`${streak.weeks} ${streak.weeks === 1 ? 'week' : 'weken'} op rij`, `${streak.weeks} ${streak.weeks === 1 ? 'week' : 'weeks'} in a row`) : t('Reeks en badges', 'Streak and badges')}</h2>
      <p>
        {todo <= 0 ? t('Deze week telt mee. Mooi gedaan.', 'This week counts. Well done.')
          : streak.possible ? t(`Vul deze week nog ${todo} ${todo === 1 ? 'dag' : 'dagen'} iets in, dan telt hij mee.`, `Fill in something on ${todo} more ${todo === 1 ? 'day' : 'days'} and this week counts.`)
          : t('Maandag begint een nieuwe week.', 'A new week starts on Monday.')}
      </p>
      {earned.length > 0 && <div className="medals" aria-hidden="true">{earned.slice(0, 5).map((b) => <Medal key={b.id} badge={b} />)}</div>}
      {next && (
        <div className="next-badge">
          <p><strong>{t('Volgende', 'Up next')}: {next.label}</strong><br /><span className="muted">{next.value} {t('van', 'of')} {next.goal}</span></p>
          <progress max={next.goal} value={next.value} aria-hidden="true" />
        </div>
      )}
      <button onClick={() => setOpen(true)}>{t(`Bekijk je badges (${earned.length} van ${badges.length})`, `View your badges (${earned.length} of ${badges.length})`)}</button>
      {open && (
        <Sheet title="Badges" onClose={() => setOpen(false)}>
          <p className="muted">{t('Wat je hebt, houd je. Afvallen, weinig eten of extra ver lopen levert niets op.', 'What you earn, you keep. Losing weight, eating little or running extra far earns nothing.')}</p>
          {GROUPS.map((g) => (
            <section key={g.id} className="badge-group">
              <h3>{g.label}</h3>
              <ul>
                {badges.filter((b) => b.group === g.id).map((b) => (
                  <li key={b.id}>
                    <Medal badge={b} />
                    <div>
                      <strong>{b.label}</strong>
                      <p className="muted">{b.earned ? t(`Gehaald op ${formatDate(b.earned)}`, `Earned on ${formatDate(b.earned)}`) : b.how}</p>
                      {!b.earned && b.goal > 1 && <small>{formatKm(b.value)} {t('van', 'of')} {b.goal}{b.id.startsWith('km-') && ' km'}</small>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Sheet>
      )}
    </section>
  )
}
