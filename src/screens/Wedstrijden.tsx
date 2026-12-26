import { useState } from 'react'
import { Icon } from '../components/Icon'
import { RaceSheet, STATUSES } from '../components/RaceSheet'
import { DECISIONS } from '../data/schema'
import { capitalize, formatEuro, formatKm } from '../lib/format'
import { DAY_NAMES, dayOfMonth, formatDate, formatShort, relativeDay, weekday } from '../lib/dates'
import { nextRace, paidFee, totalFee } from '../lib/plan'
import type { ActiveRace } from '../lib/types'
import { useStore } from '../store'

export function Wedstrijden() {
  const { plan, now } = useStore()
  const [editing, setEditing] = useState<ActiveRace | null>(null)
  const jumps = new Set(plan.weeks.filter((w) => w.bigJump).flatMap((w) => w.races.map((r) => r.id)))
  const next = nextRace(plan.races, now)
  return (
    <>
      <dl className="totals">
        <div><dt>Totaal startgeld</dt><dd>{formatEuro(totalFee(plan.races))}</dd></div>
        <div><dt>Al ingeschreven</dt><dd>{formatEuro(paidFee(plan.races))}</dd></div>
      </dl>
      <ol className="races">
        {plan.races.map((r) => (
          <li key={r.id} className={`card race ${r.status} ${r.goal ? 'goal' : ''} ${r.date < now ? 'past' : ''}`}>
            <p className="race-date"><strong>{dayOfMonth(r.date)}</strong>{formatShort(r.date).split(' ')[1]}</p>
            <div>
              <h2>{r.name}</h2>
              <p>
                {r.goal && <b className="tag">Hoofddoel</b>}
                {formatKm(r.runKm)} km, {formatEuro(r.price)}{r.priceNote && ` (${r.priceNote})`}
              </p>
              <p className="muted">{capitalize([DAY_NAMES[weekday(r.date)], r.dateNote?.replace('zaterdag ', ''), r.note].filter(Boolean).join(', '))}</p>
              {r.shortenedBy && <p className="muted">Korter door je keuzemoment van {formatDate(DECISIONS.find((d) => d.id === r.shortenedBy)!.date)}.</p>}
              {r.date >= now && jumps.has(r.id) && <p className="note">Dit is een grote sprong vanaf je langste loop. Kies een kortere afstand of sla hem over.</p>}
              <p className="race-status">
                {r.status !== 'niet' && <strong className={r === next ? 'next' : ''}>{capitalize(relativeDay(r.date, now))}</strong>}
                {(r.date >= now || r.status !== 'open') && <span className={`status ${r.status}`}>{r.status === 'ingeschreven' && <Icon name="check" />}{STATUSES.find((s) => s.id === r.status)!.label}</span>}
              </p>
            </div>
            <button className="icon-button" aria-label={`${r.name} aanpassen`} onClick={() => setEditing(r)}><Icon name="edit" /></button>
          </li>
        ))}
      </ol>
      {editing && <RaceSheet race={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
