import { PLAN_START } from '../data/schema'
import { type Theme } from '../data/themas'
import { PAIN_SPOTS, currentPaces } from './bijstellen'
import { averageWeight, losesFast, totalKcal } from './dagelijks'
import { addDays, daysBetween, weekday } from './dates'
import { formatKm, formatWater } from './format'
import { isRun } from './logboek'
import { isDone, type Plan } from './plan'
import { formatRange } from './tempo'
import { findTrends } from './trends'
import { locale, t } from './taal'
import type { AppData, DayCheck, DayLog, ISODate, Session, TrainingLog } from './types'

/**
 * Kijkt als coach naar je laatste weken. Alles is rekenwerk op je eigen toestel:
 * tellen, vergelijken en verbanden zoeken. Een leeg veld telt nooit als fout.
 */
export interface Insight {
  id: string
  title: string
  /** Waar het op gebaseerd is. */
  text: string
  /** Wat je eraan doet. */
  action?: string
  /** Hoger gaat voor. Je lijf staat altijd bovenaan. */
  weight: number
  /** Bied aan om de week lichter te maken. */
  lighter?: boolean
}
export interface Metric {
  id: string
  label: string
  now: string
  before: string | null
  verdict: 'beter' | 'minder' | 'gelijk' | null
}
export interface Analysis {
  /** Aantal dagen met invoer in de laatste vier weken. */
  filled: number
  headline: string
  summary: string
  better: Insight[]
  good: Insight[]
  metrics: Metric[]
  /** Lengte van de vergeleken periodes in dagen. */
  span: number
  links: string[]
  missing: string[]
  /** Gelopen km per week, oudste eerst. */
  weeks: { start: ISODate; km: number }[]
}

/** Vanaf zoveel dagen met invoer zegt de analyse iets. */
export const ANALYSIS_MIN = 3
const WINDOW = 28
/** Zoveel dagen per groep zijn nodig voor een verband, en zo groot moet het verschil zijn. */
const LINK_MIN = 3
const LINK_GAP = 0.35
/** Zoveel onder je richtlijn is te weinig voor wat je traint. */
const LOW_KCAL = 0.8

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const number = (n: number) => Math.round(n).toLocaleString(locale())
const days_ = (n: number) => t(`${n} ${n === 1 ? 'dag' : 'dagen'}`, `${n} ${n === 1 ? 'day' : 'days'}`)
const of = (a: number, b: number) => t(`${a} van ${b}`, `${a} of ${b}`)
const ill = (c?: DayCheck) => c?.sick === 'ziek' || c?.sick === 'koorts'

export function analyse(data: AppData, plan: Plan, now: ISODate): Analysis {
  const { settings } = data
  const { track } = settings
  const from = addDays(now, 1 - WINDOW)
  const recent = <T extends { date: ISODate }>(list: T[]) => list.filter((x) => x.date >= from && x.date <= now).sort((a, b) => a.date.localeCompare(b.date))
  const checks = recent(data.checks)
  // Vandaag is nog niet af.
  const days = recent(data.days).filter((d) => d.date < now)
  const logs = recent(data.logs)
  const runs = logs.filter(isRun)
  const checkOn = new Map(checks.map((c) => [c.date, c]))
  const dayOn = new Map(recent(data.days).map((d) => [d.date, d]))
  const unwell = (date: ISODate) => checkOn.get(date)?.pain === 'ja' || ill(checkOn.get(date))
  const filled = new Set([...checks, ...recent(data.days), ...logs].map((x) => x.date)).size

  const better: Insight[] = []
  const good: Insight[] = []
  const covered = new Set<string>()

  // Lijf
  const painDates = new Set([...checks.filter((c) => c.pain === 'ja').map((c) => c.date), ...logs.filter((l) => l.pain && l.pain !== 'nee').map((l) => l.date)].filter((d) => d > addDays(now, -14)))
  const painKnown = new Set([...checks.filter((c) => c.pain).map((c) => c.date), ...logs.filter((l) => l.pain).map((l) => l.date)].filter((d) => d > addDays(now, -14))).size
  if (painDates.size) {
    const spots = logs.filter((l) => painDates.has(l.date) && l.painAt).map((l) => l.painAt!)
    const spot = spots.sort((a, b) => spots.filter((x) => x === b).length - spots.filter((x) => x === a).length)[0]
    better.push({
      id: 'pijn', weight: painDates.size >= 2 ? 100 : 75, lighter: painDates.size >= 2, title: t('Pijn eerst oplossen', 'Sort out the pain first'),
      text: t(`Je had op ${days_(painDates.size)} pijn in de laatste twee weken${spot ? `, vooral bij je ${PAIN_SPOTS.find((x) => x.id === spot)!.label.toLowerCase()}` : ''}.`, `You had pain on ${days_(painDates.size)} in the last two weeks${spot ? `, mostly around your ${PAIN_SPOTS.find((x) => x.id === spot)!.label.toLowerCase()}` : ''}.`),
      action: t('Loop alleen zonder pijn. Duurt het een week, ga dan naar je fysio of huisarts.', 'Only run without pain. If it lasts a week, see your physio or doctor.'),
    })
    covered.add('pijn').add('pezen')
  } else if (painKnown >= 4) good.push({ id: 'pijnvrij', weight: 80, title: t('Je bent pijnvrij', 'You are pain-free'), text: t(`Geen pijn op ${days_(painKnown)} die je invulde. Je lijf kan de opbouw aan.`, `No pain on the ${days_(painKnown)} you filled in. Your body is handling the build-up.`) })

  if (track.weight && losesFast(data.days, now)) better.push({
    id: 'gewicht', weight: 90, title: t('Je valt snel af', 'You are losing weight fast'), text: t('Je gemiddelde zakte meer dan 1% in een week.', 'Your average dropped more than 1% in a week.'),
    action: t('Eet wat meer, vooral rond je trainingen. Te weinig eten kost je herstel.', 'Eat a bit more, especially around your sessions. Eating too little costs recovery.'),
  })

  rate(checks.filter((c) => c.sleep), (c) => c.sleep === 'goed', 0.8, 0.65, (ok, n, share) => {
    covered.add('slaap')
    if (share) good.push({ id: 'slaap', weight: 60, title: t('Je slaapt goed', 'You sleep well'), text: t(`${of(ok, n)} nachten goed. Daar word je sterker van.`, `${of(ok, n)} nights were good. That is when you get stronger.`) })
    else better.push({ id: 'slaap', weight: 68, title: t('Meer slaap', 'More sleep'), text: t(`Maar ${of(ok, n)} nachten waren goed.`, `Only ${of(ok, n)} nights were good.`), action: t('Ga drie avonden deze week een half uur eerder naar bed.', 'Go to bed half an hour earlier on three nights this week.') })
  })
  rate(checks.filter((c) => c.legs), (c) => c.legs === 'fris', 0.75, 0.5, (ok, n, share) => {
    covered.add('moe')
    if (share) good.push({ id: 'benen', weight: 50, title: t('Je herstelt goed', 'You recover well'), text: t(`Frisse benen op ${of(ok, n)} dagen.`, `Fresh legs on ${of(ok, n)} days.`) })
    else better.push({ id: 'benen', weight: 70, lighter: true, title: t('Je benen zijn vaak zwaar', 'Your legs are often heavy'), text: t(`Op ${of(n - ok, n)} dagen voelden ze zwaar.`, `They felt heavy on ${of(n - ok, n)} days.`), action: t('Loop je rustige loopjes echt langzaam en vraag je trainer om je benen te sparen.', 'Run your easy runs really slowly and ask your trainer to spare your legs.') })
  })

  // Lopen
  const sessions = [...plan.runUp, ...plan.weeks.flatMap((w) => w.sessions)]
  const sessionOf = (l: TrainingLog) => sessions.find((s) => (l.sessionId ? s.id === l.sessionId : s.date === l.date))
  const planned = sessions.filter((s) => s.date >= from && s.date < now && !unwell(s.date) && s.skipped !== 'ziek' && s.skipped !== 'pijn')
  const done = planned.filter((s) => isDone(s, data.logs)).length
  if (planned.length >= 3) {
    if (done / planned.length >= 0.8) good.push({ id: 'regelmaat', weight: 75, title: t('Je loopt regelmatig', 'You run consistently'), text: t(`${of(done, planned.length)} geplande lopen gedaan. Regelmaat is het belangrijkste voor je marathon.`, `${of(done, planned.length)} planned runs done. Consistency matters most for your marathon.`) })
    else if (done / planned.length < 0.67) better.push({ id: 'regelmaat', weight: 62, title: t('Meer regelmaat', 'More consistency'), text: t(`Je deed ${of(done, planned.length)} geplande lopen.`, `You did ${of(done, planned.length)} planned runs.`), action: t('Inhalen hoeft niet. Lukt een dag niet, doe dan de korte versie: 20 minuten rustig telt ook.', 'No need to catch up. If a day does not work, do the short version: 20 easy minutes count too.') })
  }
  const paces = currentPaces(settings, data.logs, plan)
  const tested = new Set(settings.tests.map((x) => x.date))
  const easyRuns = runs.filter((l) => l.km && l.km >= 2 && l.blocks === undefined && !tested.has(l.date) && !isHard(sessionOf(l)))
  if (paces && easyRuns.length >= 2) {
    const tooFast = easyRuns.filter((l) => (l.hr && paces.easyHr ? l.hr > paces.easyHr + 3 : (l.minutes * 60) / l.km! < paces.easy[0] - 10))
    if (tooFast.length * 2 >= easyRuns.length) better.push({
      id: 'te-snel', weight: 80, title: t('Je rustige lopen gaan te snel', 'Your easy runs are too fast'),
      text: t(`${of(tooFast.length, easyRuns.length)} rustige lopen gingen te hard. Dan word je moe zonder er sneller van te worden.`, `${of(tooFast.length, easyRuns.length)} easy runs were too hard. That tires you without making you faster.`),
      action: t(`Blijf op ${formatRange(paces.easy)} per km${paces.easyHr ? `, met een hartslag tot ${paces.easyHr}` : ''}. Wandel even als dat niet lukt.`, `Stay at ${formatRange(paces.easy)} per km${paces.easyHr ? `, with a heart rate up to ${paces.easyHr}` : ''}. Walk for a bit if you cannot.`),
    })
    else if (!tooFast.length && easyRuns.length >= 3) good.push({ id: 'rustig', weight: 65, title: t('Je houdt rustig echt rustig', 'You keep easy runs easy'), text: t(`Al je ${easyRuns.length} rustige lopen waren op het juiste tempo.`, `All ${easyRuns.length} of your easy runs were at the right pace.`) })
  }
  const lately = runs.slice(-5)
  const heavy = lately.filter((l) => l.feeling === 'zwaar').length
  if (lately.length >= 3 && heavy * 2 >= lately.length) better.push({ id: 'zwaar', weight: 72, lighter: true, title: t('Veel lopen voelen zwaar', 'Many runs feel hard'), text: t(`${of(heavy, lately.length)} laatste lopen waren zwaar.`, `${of(heavy, lately.length)} of your last runs were hard.`), action: t('Neem een lichtere week. Daarna ga je juist vooruit.', 'Take a lighter week. That is how you move forward.') })
  const weeksOn = Math.min(4, Math.floor(daysBetween(PLAN_START, now) / 7))
  if (weeksOn >= 2 && settings.days.strength.length) {
    const since = addDays(addDays(now, -weekday(now)), -7 * weeksOn)
    const count = data.logs.filter((l) => l.sport === 'kracht' && l.date >= since && l.date < addDays(since, 7 * weeksOn)).length
    const target = settings.days.strength.length * weeksOn
    if (count >= target * 0.75) good.push({ id: 'kracht', weight: 55, title: t('Je kracht zit erin', 'Your strength work is in'), text: t(`${of(count, target)} keer in ${weeksOn} weken. Dat beschermt je pezen.`, `${of(count, target)} sessions in ${weeksOn} weeks. That protects your tendons.`) })
    else if (count < target / 2) better.push({ id: 'kracht', weight: 50, title: t('Kracht schiet erbij in', 'Strength is slipping'), text: t(`${of(count, target)} keer in ${weeksOn} weken.`, `${of(count, target)} sessions in ${weeksOn} weeks.`), action: t('Houd minstens één vaste dag per week aan. Dat is genoeg om je pezen sterk te houden.', 'Keep at least one fixed day a week. That is enough to keep your tendons strong.') })
  }

  // Elke dag
  const normal = days.filter((d) => !unwell(d.date))
  const habit = (id: string, theme: string, on: boolean, list: DayLog[], ok: (d: DayLog) => boolean, up: [string, string], down: [string, string], value: (d: DayLog) => number | undefined, show: (n: number) => string, goal: string) => {
    if (!on) return
    rate(list, ok, 0.75, 0.55, (hit, n, share) => {
      covered.add(theme)
      const average = show(mean(list.map((d) => value(d) ?? 0)))
      const detail = goal && t(` Gemiddeld ${average}, je doel is ${goal}.`, ` On average ${average}, your goal is ${goal}.`)
      if (share) good.push({ id, weight: 40, title: up[0], text: `${up[1]} ${t(`${of(hit, n)} dagen gelukt.`, `Done on ${of(hit, n)} days.`)}${detail}`.trim() })
      else better.push({ id, weight: 30 + 15 * (1 - hit / n), title: down[0], text: `${t(`${of(hit, n)} dagen gelukt.`, `Done on ${of(hit, n)} days.`)}${detail}`, action: down[1] })
    })
  }
  habit('stappen', 'stappen', track.steps, normal.filter((d) => d.steps !== undefined), (d) => d.steps! >= settings.stepGoal,
    [t('Je beweegt genoeg', 'You move enough'), t('Mooie basis naast je trainingen.', 'A good base next to your training.')],
    [t('Meer stappen', 'More steps'), t('Wandel na de lunch of het avondeten een vast rondje van 15 minuten.', 'Take a fixed 15-minute walk after lunch or dinner.')], (d) => d.steps, number, number(settings.stepGoal))
  habit('water', 'water', track.water, days.filter((d) => d.water !== undefined), (d) => d.water! >= settings.waterGoal * 0.9,
    [t('Je drinkt goed', 'You drink well'), ''],
    [t('Meer drinken', 'Drink more'), t('Zet twee volle flessen klaar in de ochtend. Zijn ze om 15 uur leeg, dan zit je goed.', 'Put out two full bottles in the morning. If they are empty by 3 pm, you are on track.')], (d) => d.water, (n) => formatWater(Math.round(n / 50) * 50), formatWater(settings.waterGoal))
  habit('snoep', 'snoep', track.sweets, days.filter((d) => d.noSweets !== undefined), (d) => d.noSweets === true,
    [t('Je snoept weinig', 'You eat few sweets'), ''],
    [t('Minder snoepen', 'Fewer sweets'), t('Eet rond 15 uur iets dat vult, zoals fruit met noten. Dan heb je later minder trek.', 'Eat something filling around 3 pm, such as fruit with nuts. Then you crave less later.')], () => 0, String, '')
  habit('supplementen', 'supplementen', track.supplements && settings.supplements.length > 0, days.filter((d) => d.supplements !== undefined), (d) => settings.supplements.every((x) => d.supplements!.includes(x.id)),
    [t('Supplementen zijn een gewoonte', 'Supplements are a habit'), ''],
    [t('Supplementen vergeten', 'Supplements forgotten'), t('Leg ze naast je ontbijt, dan gaan ze vanzelf mee.', 'Put them next to your breakfast, so they come along by themselves.')], () => 0, String, '')
  const kcal = days.flatMap((d) => { const k = totalKcal(d); return k === null ? [] : [k] })
  if (track.kcal && kcal.length >= 4) {
    covered.add('voeding')
    if (mean(kcal) < settings.kcalGoal * LOW_KCAL) better.push({ id: 'voeding', weight: 64, title: t('Je eet weinig voor wat je doet', 'You eat little for what you do'), text: t(`Op de ${days_(kcal.length)} die je invulde zat je gemiddeld ruim onder je richtlijn.`, `On the ${days_(kcal.length)} you filled in, you were well below your guideline on average.`), action: t('Eet op loopdagen extra koolhydraten, zoals rijst of aardappelen.', 'Eat extra carbs on running days, such as rice or potatoes.') })
  }
  for (const { theme, dates } of findTrends(data, now, settings)) {
    if (covered.has(theme.id)) continue
    if (theme.id === 'lekker') good.push({ id: theme.id, weight: 58, title: theme.label, text: t(`Dat kwam op ${days_(dates.length)} terug in twee weken.`, `This came back on ${days_(dates.length)} in two weeks.`) })
    else better.push(fromTheme(theme, dates.length))
  }
  better.sort((a, b) => b.weight - a.weight)
  good.sort((a, b) => b.weight - a.weight)

  const early = filled < 7
  const body = (better[0]?.weight ?? 0) >= 90
  return {
    filled,
    headline: filled < ANALYSIS_MIN ? t('Nog even verzamelen', 'Still collecting')
      : body ? t('Je lijf gaat nu voor', 'Your body comes first now')
      : !better.length ? t('Je bent goed bezig', 'You are doing well')
      : good.length >= better.length ? t('Goede basis, één ding aanpakken', 'Good base, one thing to work on')
      : t('Kies één ding en bouw daarop', 'Pick one thing and build on it'),
    summary: filled < ANALYSIS_MIN ? t(`Na ${ANALYSIS_MIN} ingevulde dagen kan ik iets zeggen. Je hebt er nu ${filled}.`, `After ${ANALYSIS_MIN} days of input I can say something. You have ${filled} now.`)
      : early ? t(`Een eerste indruk, op basis van ${days_(filled)}. Hoe meer je invult, hoe beter het klopt.`, `A first impression, based on ${days_(filled)}. The more you fill in, the better it gets.`)
      : t(`Op basis van ${days_(filled)} in de laatste vier weken.`, `Based on ${days_(filled)} in the last four weeks.`),
    better: filled < ANALYSIS_MIN ? [] : better,
    good: filled < ANALYSIS_MIN ? [] : good,
    ...compareSpans(data, now, easyRuns),
    links: findLinks(checks, dayOn, logs),
    missing: gaps(data, runs, checks, paces !== null),
    weeks: kmPerWeek(data.logs, now),
  }
}

/** Een aandeel is pas iets waard vanaf vier keer. Tussen goed en zwak blijft het stil. */
function rate<T>(list: T[], ok: (x: T) => boolean, strong: number, weak: number, say: (hit: number, n: number, good: boolean) => void) {
  if (list.length < 4) return
  const hit = list.filter(ok).length
  if (hit / list.length >= strong) say(hit, list.length, true)
  else if (hit / list.length < weak) say(hit, list.length, false)
}

const isHard = (s?: Session) => s?.kind === 'wedstrijd' || Boolean(s?.finishKm) || Boolean(s?.work && s.work.type !== 'versnellingen')
const fromTheme = (theme: Theme, n: number): Insight => ({ id: theme.id, weight: theme.lighter ? 74 : 45, lighter: theme.lighter, title: theme.label, text: t(`Op ${days_(n)} in de laatste twee weken.`, `On ${days_(n)} in the last two weeks.`), action: theme.advice })

/** Vergelijkt de laatste periode met die ervoor: eerst per week, later per twee weken. */
function compareSpans(data: AppData, now: ISODate, easyRuns: TrainingLog[]): Pick<Analysis, 'metrics' | 'span'> {
  const { settings: { track } } = data
  const all = [...data.days, ...data.checks, ...data.logs].map((x) => x.date).sort()
  const span = all.length && daysBetween(all[0]!, now) >= 24 ? 14 : 7
  const part = <T extends { date: ISODate }>(list: T[], back: 0 | 1) => list.filter((x) => x.date > addDays(now, -span * (back + 1)) && x.date <= addDays(now, -span * back))
  const days = data.days.filter((d) => d.date < now)
  const metrics: Metric[] = []
  const add = <T extends { date: ISODate }>(on: boolean, id: string, label: string, list: T[], value: (x: T) => number | null | undefined, show: (n: number) => string, up: boolean | null, margin = 0.05, min = 3) => {
    if (!on) return
    const [a, b] = ([0, 1] as const).map((i) => part(list, i).flatMap((x) => { const v = value(x); return v === null || v === undefined ? [] : [v] }))
    if (a!.length < min) return
    const current = mean(a!)
    const before = b!.length >= min ? mean(b!) : null
    const change = before === null ? 0 : (current - before) / (before || 1)
    metrics.push({ id, label, now: show(current), before: before === null ? null : show(before), verdict: before === null || up === null ? null : Math.abs(change) < margin ? 'gelijk' : change > 0 === up ? 'beter' : 'minder' })
  }
  const percent = (n: number) => `${Math.round(n * 100)}%`
  add(easyRuns.length > 0, 'tempo', t('Meters per 100 hartslagen', 'Metres per 100 heartbeats'), easyRuns.filter((l) => l.hr), (l) => (l.km! * 1000) / (l.minutes * l.hr!) * 100, (n) => `${Math.round(n)} m`, true, 0.02, 2)
  const km = ([0, 1] as const).map((i) => part(data.logs.filter(isRun), i).reduce((n, l) => n + (l.km ?? 0), 0) / (span / 7))
  if (km[0]! > 0) metrics.push({ id: 'km', label: t('Gelopen per week', 'Run per week'), now: `${formatKm(km[0]!)} km`, before: km[1]! > 0 ? `${formatKm(km[1]!)} km` : null, verdict: null })
  add(true, 'slaap', t('Goed geslapen', 'Slept well'), data.checks, (c) => (c.sleep ? Number(c.sleep === 'goed') : null), percent, true, 0.1)
  add(true, 'benen', t('Frisse benen', 'Fresh legs'), data.checks, (c) => (c.legs ? Number(c.legs === 'fris') : null), percent, true, 0.1)
  add(track.steps, 'stappen', t('Stappen per dag', 'Steps per day'), days, (d) => d.steps, number, true)
  add(track.water, 'water', t('Water per dag', 'Water per day'), days, (d) => d.water, (n) => formatWater(Math.round(n / 50) * 50), true)
  add(track.sweets, 'snoep', t('Dagen zonder snoep', 'Days without sweets'), days, (d) => (d.noSweets === undefined ? null : Number(d.noSweets)), percent, true, 0.1)
  add(track.kcal, 'kcal', t('Kcal per dag', 'Kcal per day'), days, totalKcal, number, null)
  if (track.weight) {
    const [a, b] = [averageWeight(data.days, now), averageWeight(data.days, addDays(now, -span))]
    if (a) metrics.push({ id: 'gewicht', label: t('Gewicht, gemiddeld', 'Weight, average'), now: `${formatKm(a)} kg`, before: b ? `${formatKm(b)} kg` : null, verdict: null })
  }
  return { metrics, span }
}

/** Zoekt wat vaak samen voorkomt. Pas vanaf genoeg dagen in beide groepen, en alleen bij een duidelijk verschil. */
function findLinks(checks: DayCheck[], dayOn: Map<ISODate, DayLog>, logs: TrainingLog[]): string[] {
  const found: { gap: number; text: string }[] = []
  const link = <T>(list: T[], cause: (x: T) => boolean | null, effect: (x: T) => boolean | null, say: (withCause: string, without: string) => string) => {
    const pairs = list.flatMap((x) => { const [c, e] = [cause(x), effect(x)]; return c === null || e === null ? [] : [[c, e] as const] })
    const [yes, no] = [pairs.filter(([c]) => c), pairs.filter(([c]) => !c)]
    if (yes.length < LINK_MIN || no.length < LINK_MIN) return
    const [a, b] = [yes, no].map((g) => g.filter(([, e]) => e).length)
    const gap = a! / yes.length - b! / no.length
    if (gap >= LINK_GAP) found.push({ gap, text: say(of(a!, yes.length), of(b!, no.length)) })
  }
  const before = (c: DayCheck) => dayOn.get(addDays(c.date, -1))
  const badSleep = (c: DayCheck) => (c.sleep ? c.sleep === 'slecht' : null)
  const heavyLegs = (c: DayCheck) => (c.legs ? c.legs === 'zwaar' : null)
  link(checks, badSleep, heavyLegs, (a, b) => t(`Na een slechte nacht waren je benen ${a} keer zwaar. Na een goede nacht ${b} keer.`, `After a bad night your legs were heavy ${a} times. After a good night ${b} times.`))
  link(checks, (c) => before(c) ? Boolean(before(c)!.complaints?.includes('alcohol')) : null, badSleep, (a, b) => t(`Na alcohol sliep je ${a} keer slecht. Zonder alcohol ${b} keer.`, `After alcohol you slept badly ${a} times. Without alcohol ${b} times.`))
  link(checks, badSleep, (c) => { const s = dayOn.get(c.date)?.noSweets; return s === undefined ? null : !s }, (a, b) => t(`Na een slechte nacht snoepte je ${a} keer. Na een goede nacht ${b} keer.`, `After a bad night you had sweets ${a} times. After a good night ${b} times.`))
  link(checks, (c) => logs.some((l) => l.sport === 'kracht' && l.date === addDays(c.date, -1)), heavyLegs, (a, b) => t(`De dag na kracht waren je benen ${a} keer zwaar. Op andere dagen ${b} keer.`, `The day after strength your legs were heavy ${a} times. On other days ${b} times.`))
  const sleepOn = new Map(checks.map((c) => [c.date, c.sleep]))
  link(logs.filter(isRun), (l) => (sleepOn.get(l.date) ? sleepOn.get(l.date) === 'slecht' : null), (l) => l.feeling === 'zwaar', (a, b) => t(`Na een slechte nacht voelde je loop ${a} keer zwaar. Na een goede nacht ${b} keer.`, `After a bad night your run felt hard ${a} times. After a good night ${b} times.`))
  return found.sort((a, b) => b.gap - a.gap).slice(0, 3).map((x) => x.text)
}

/** Wat je nog kunt invullen om meer uit de analyse te halen. */
function gaps(data: AppData, runs: TrainingLog[], checks: DayCheck[], tested: boolean): string[] {
  const out: string[] = []
  if (!tested) out.push(t('Je 0-meting, bij Hardlopen. Dan zie ik of je rustig genoeg loopt.', 'Your baseline test, under Running. Then I can see whether you run easy enough.'))
  else if (runs.length >= 2 && runs.filter((l) => l.hr).length * 2 < runs.length) out.push(t('Je gemiddelde hartslag bij elke loop. Dan zie ik of je conditie groeit.', 'Your average heart rate for every run. Then I can see whether your fitness grows.'))
  if (runs.length >= 2 && runs.filter((l) => l.pain).length * 2 < runs.length) out.push(t('Of je pijn had na elke loop. Dan zie ik op tijd of het te veel wordt.', 'Whether you had pain after every run. Then I can see in time if it gets too much.'))
  if (data.days.length >= 4 && checks.filter((c) => c.sleep).length * 2 < data.days.length) out.push(t('Hoe je sliep. Dat zegt veel over je herstel.', 'How you slept. That says a lot about your recovery.'))
  return out.slice(0, 2)
}

function kmPerWeek(logs: TrainingLog[], now: ISODate): Analysis['weeks'] {
  const monday = addDays(now, -weekday(now))
  const list = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(monday, -7 * (7 - i))
    return { start, km: logs.filter((l) => isRun(l) && l.date >= start && l.date <= addDays(start, 6)).reduce((n, l) => n + (l.km ?? 0), 0) }
  })
  const first = list.findIndex((w) => w.km > 0)
  return first < 0 ? [] : list.slice(first)
}
