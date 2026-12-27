import { EASY_ONLY_WEEKS } from '../data/schema'
import { RULES } from './belasting'
import { addDays, daysBetween } from './dates'
import { formatKm } from './format'
import { isRun } from './logboek'
import { allSessions, buildPlan, easyMinutes, easyRun, isDone, recoveryWalk, weekOf, type Plan } from './plan'
import { formatRange, pacesFrom, type Paces, type Range } from './tempo'
import type { AppData, ISODate, PainSpot, Session, Settings, Skip, SkipReason, TrainingLog } from './types'
import { t } from './taal'

/** Zo reageert het schema meteen op je laatste training. Vuistregels, geen medisch oordeel. */
const DAYS = 7
/** Deel van de eerstvolgende training, en van een lange loop. */
const CALM = { moe: [0.75, 0.85], pijn: [0.75, 0.8], ziek: [0.6, 0.6] } as const
const EASY_ROW = 3
const EXTRA = 5
/** Vanaf zoveel km vraagt de app naar eten en drinken. */
export const FUEL_KM = 12

export const PAIN_SPOTS: { id: PainSpot; label: string }[] = [
  { id: 'kuit', get label() { return t('Kuit of achilles', 'Calf or Achilles') } },
  { id: 'scheen', get label() { return t('Scheen', 'Shin') } },
  { id: 'knie', get label() { return t('Knie', 'Knee') } },
  { id: 'voet', get label() { return t('Voet', 'Foot') } },
  { id: 'heup', get label() { return t('Heup of rug', 'Hip or back') } },
  { id: 'anders', get label() { return t('Ergens anders', 'Somewhere else') } },
]
export const SKIP_REASONS: { id: SkipReason; label: string }[] = [
  { id: 'tijd', get label() { return t('Geen tijd', 'No time') } },
  { id: 'moe', get label() { return t('Te moe', 'Too tired') } },
  { id: 'ziek', get label() { return t('Ziek', 'Ill') } },
  { id: 'pijn', get label() { return t('Pijn', 'Pain') } },
]

interface Update { date: ISODate; order: string; pain?: 'nee' | 'beetje' | 'ja'; hard?: boolean; skip?: SkipReason }

const halfDown = (n: number) => Math.floor(n * 2 + 1e-9) / 2
export const amount = (s: Pick<Session, 'km' | 'minutes'>) => (s.km ? `${formatKm(s.km)} km` : `${s.minutes} min`)

/** Hoort deze log bij deze training? */
export const logFor = (s: Session, logs: TrainingLog[]) => logs.find((l) => l.sessionId === s.id) ?? logs.find((l) => isDone(s, [l]))

/** Past de komende dagen aan op je laatste updates. Alles wordt steeds opnieuw berekend, dus een gewijzigde update werkt meteen door. */
export function adapt(plan: Plan, logs: TrainingLog[], skips: Record<string, Skip>, now: ISODate, dynamic: boolean): Plan {
  const all = [...plan.runUp, ...plan.weeks.flatMap((w) => w.sessions)]
  const open: Session[] = []
  for (const s of all) {
    const skip = skips[s.id]
    if (!skip && s.date < now) continue
    if (isDone(s, logs)) continue
    if (skip) s.skipped = skip.reason
    else if (s.date <= addDays(now, DAYS)) open.push(s)
  }
  if (!dynamic) return plan

  const updates: Update[] = [
    ...logs.filter((l) => isRun(l) || l.pain).map((l) => ({ date: l.date, order: l.id, pain: l.pain, hard: isRun(l) && l.feeling === 'zwaar' })),
    ...Object.values(skips).map((x) => ({ date: x.date, order: '', skip: x.reason, ...(x.reason === 'pijn' && { pain: 'ja' as const }) })),
  ].filter((u) => u.date <= now && daysBetween(u.date, now) <= DAYS).sort((a, b) => a.date.localeCompare(b.date) || a.order.localeCompare(b.order))
  const last = updates.at(-1)
  if (!last) return plan

  const until = (u: Update) => open.filter((s) => s.date <= addDays(u.date, DAYS))
  const pains = updates.filter((u) => u.pain)
  const pain = pains.at(-1)
  const recent = pains.findLast((u) => u.pain === 'ja')
  const ill = updates.findLast((u) => u.skip === 'ziek')

  if (pain?.pain === 'ja') {
    const why = t('Je had pijn.', 'You had pain.')
    until(pain).forEach((s, i) => (i === 0 ? walk(s, why) : calm(s, CALM.pijn, why)))
    for (const w of plan.weeks) for (const s of w.strength) {
      if (s.date >= now && s.date <= addDays(pain.date, DAYS)) s.detail = t('Vertel vooraf waar je pijn hebt, dan kun je die plek ontzien.', 'Say beforehand where it hurts, so you can spare that spot.')
    }
  } else if (pain?.pain === 'beetje') {
    until(pain).forEach((s, i) => calm(s, i === 0 || s.km ? CALM.pijn : [1, 1], t('Je voelde een beetje pijn.', 'You felt a little pain.')))
  } else if (recent) {
    // Pijn is weg: nog een paar dagen rustig, daarna weer gewoon.
    until(recent).forEach((s) => calm(s, CALM.pijn, t('De pijn is weg. Je bouwt rustig weer op.', 'The pain is gone. You build up gently.')))
  }
  if (ill) until(ill).forEach((s, i) => calm(s, i === 0 ? CALM.ziek : [1, 1], t('Je was ziek.', 'You were ill.')))
  if (last.hard || last.skip === 'moe') {
    const why = last.hard ? t('Je laatste loop was zwaar.', 'Your last run was hard.') : t('Je was te moe om te lopen.', 'You were too tired to run.')
    const next = open[0]
    if (next && !next.change && !lightened(plan, next)) calm(next, CALM.moe, why)
  }
  const runs = logs.filter((l) => isRun(l) && l.date <= now).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).slice(-EASY_ROW)
  const fresh = runs.length === EASY_ROW && runs.every((l) => l.feeling === 'makkelijk' && (l.pain ?? 'nee') === 'nee' && daysBetween(l.date, now) <= 14)
  if (fresh && !recent && !ill && !last.skip && weekOf(now) > EASY_ONLY_WEEKS) {
    for (const s of open) {
      if (s.kind !== 'rustig' || s.change || lightened(plan, s)) continue
      mark(s, t('Je laatste drie lopen gingen makkelijk.', 'Your last three runs felt easy.'))
      s.minutes! += EXTRA
    }
  }
  for (const w of plan.weeks) {
    const long = w.sessions.find((s) => s.kind === 'lang' || s.change?.kind === 'lang')
    if (!long?.change || w.races.length) continue
    w.longKm = long.km ?? 0
    w.adjustment ??= { reason: 'te-veel', text: long.change.why }
  }
  return plan
}

const lightened = (plan: Plan, s: Session) => plan.weeks[s.week - 1]?.adjustment?.reason === 'te-veel'

function mark(s: Session, why: string) {
  s.change ??= { why, was: amount(s), title: s.title, kind: s.kind }
}

function calm(s: Session, [short, long]: readonly [number, number], why: string) {
  if (s.kind === 'herstel') return
  if (s.kind === 'wedstrijd') {
    if (why) s.change ??= { why: t('Start alleen als je je goed voelt en niets pijn doet.', 'Only start if you feel good and nothing hurts.'), was: amount(s), title: s.title, kind: s.kind }
    return
  }
  const km = s.km && Math.min(s.km, Math.max(RULES.minKm, halfDown(s.km * long)))
  const full = s.work ? Math.min(s.minutes!, easyMinutes(Math.max(1, s.week))) : s.minutes
  const minutes = full && Math.min(full, Math.max(RULES.minMinutes, Math.floor((full * short) / 5) * 5))
  const fast = Boolean(s.work || s.finishKm || s.kind === 'heuvels')
  if (km === s.km && minutes === s.minutes && !fast) return
  mark(s, why)
  if (s.kind !== 'lang' && fast) Object.assign(s, easyRun())
  if (s.finishKm) s.detail = t('Helemaal rustig, zonder marathontempo.', 'All easy, without marathon pace.')
  Object.assign(s, { km, minutes, work: undefined, finishKm: undefined })
}

function walk(s: Session, why: string) {
  if (s.kind === 'herstel') return
  if (s.kind === 'wedstrijd') return calm(s, [1, 1], why)
  mark(s, why)
  Object.assign(s, recoveryWalk(RULES.minMinutes))
}

/** Tempo's uit je meting, bijgeschaafd met hoe je laatste trainingen gingen. */
export function currentPaces(settings: Pick<Settings, 'tests' | 'goalMinutes'>, logs: TrainingLog[], plan: Plan): Paces | null {
  const p = pacesFrom(settings.tests, settings.goalMinutes)
  if (!p) return null
  const since = settings.tests.at(-1)!.date
  const sessions = new Map([...plan.runUp, ...plan.weeks.flatMap((w) => w.sessions)].map((s) => [s.id, s]))
  let easy = 0
  let fast = 0
  const runs = logs.filter((l) => isRun(l) && l.date > since && l.sessionId && sessions.has(l.sessionId)).sort((a, b) => a.date.localeCompare(b.date))
  const isFast = (l: TrainingLog) => l.blocks !== undefined
  for (const l of runs.filter((x) => !isFast(x) && sessions.get(x.sessionId!)!.kind !== 'wedstrijd').slice(-4)) {
    if (l.feeling === 'zwaar' || (p.easyHr && l.hr && l.hr > p.easyHr + 3)) easy += 10
    else if (l.feeling === 'makkelijk') easy -= 5
  }
  for (const l of runs.filter(isFast).slice(-4)) {
    if (l.feeling === 'zwaar' || l.blocks! < (l.blocksPlanned ?? l.blocks!)) fast += 10
    else if (l.feeling === 'makkelijk') fast -= 5
  }
  const shift = ([a, b]: Range, by: number): Range => [a + by, b + by]
  const clamp = (n: number) => Math.min(30, Math.max(-15, n))
  return { ...p, easy: shift(p.easy, clamp(easy)), tempo: shift(p.tempo, clamp(fast)), interval: shift(p.interval, clamp(fast)) }
}

export interface Change { date: ISODate; title: string; from: string; to: string }
export interface Outcome { why: string[]; changes: Change[]; notes: string[] }

type State = Pick<AppData, 'logs' | 'settings'>

/** Wat een update aan de komende drie weken verandert. */
export function compare(before: State, after: State, now: ISODate, log?: TrainingLog, session?: Session): Outcome {
  const [a, b] = [before, after].map((x) => buildPlan(x.settings, x.logs, now)) as [Plan, Plan]
  const list = (p: Plan) => [...p.runUp, ...p.weeks.flatMap(allSessions)].filter((s) => s.kind !== 'kracht' && s.date >= now && s.date <= addDays(now, 21))
  const old = new Map(list(a).map((s) => [s.id, s]))
  const why = new Set<string>()
  const changes: Change[] = []
  for (const s of list(b)) {
    const was = old.get(s.id)
    if (!was || s.skipped || isDone(s, after.logs)) continue
    const from = `${was.title}, ${amount(was)}`
    const to = `${s.title}, ${amount(s)}`
    if (from === to) continue
    changes.push({ date: s.date, title: s.title, from, to })
    const reason = s.change?.why ?? b.weeks[s.week - 1]?.adjustment?.text
    if (reason) why.add(reason)
  }
  if (changes.length && !why.size) why.add(t('Je schema volgt wat je echt liep.', 'Your plan follows what you really ran.'))
  const [pa, pb] = [currentPaces(before.settings, before.logs, a), currentPaces(after.settings, after.logs, b)]
  const notes = log ? advice(log, session, pb, now) : []
  if (pa && pb) {
    if (pa.easy[0] !== pb.easy[0]) notes.push(t(`Je rustige tempo wordt ${formatRange(pb.easy)} per km.`, `Your easy pace becomes ${formatRange(pb.easy)} per km.`))
    if (pa.tempo[0] !== pb.tempo[0]) notes.push(t(`Je tempo voor blokken wordt ${formatRange(pb.tempo)} per km.`, `Your pace for blocks becomes ${formatRange(pb.tempo)} per km.`))
  }
  return { why: [...why], changes, notes }
}

function advice(l: TrainingLog, s: Session | undefined, p: Paces | null, now: ISODate): string[] {
  const out: string[] = []
  if (l.pain === 'ja') out.push(t('Loop niet door pijn heen. Houdt het een week aan, ga dan naar je fysio of huisarts.', "Don't run through pain. If it lasts a week, see your physio or doctor."))
  if (l.pain === 'beetje') out.push(t('Wordt het tijdens je volgende loop erger, wandel dan naar huis.', 'If it gets worse on your next run, walk home.'))
  const calmRun = isRun(l) && l.blocks === undefined && s?.kind !== 'wedstrijd'
  if (calmRun && p?.easyHr && l.hr && l.hr > p.easyHr + 3) out.push(t(`Je hartslag was gemiddeld ${l.hr}. Voor een rustige loop is tot ${p.easyHr} genoeg.`, `Your heart rate averaged ${l.hr}. For an easy run, up to ${p.easyHr} is enough.`))
  if (l.fuel === 'slecht') out.push(t('Probeer de volgende keer kleinere hapjes, of iets anders dat glutenvrij is.', 'Next time try smaller bites, or something else that is gluten-free.'))
  if (l.fuel === 'niets' && (l.km ?? 0) >= 15) out.push(t('Oefen bij je volgende lange loop met eten en drinken onderweg. Dat heb je bij de marathon nodig.', 'Practise eating and drinking on your next long run. You will need it for the marathon.'))
  if (l.feeling === 'makkelijk' && weekOf(now) <= EASY_ONLY_WEEKS) out.push(t('Mooi. We houden het nog even rustig, want je pezen hebben langer nodig dan je conditie.', 'Great. We keep it easy for now, because your tendons need longer than your fitness.'))
  if (s?.work?.type === 'test') out.push(t('Vul je hertest ook in bij Metingen, onderaan het tabblad Hardlopen.', 'Also enter your retest under Tests, at the bottom of the Running tab.'))
  return out
}
