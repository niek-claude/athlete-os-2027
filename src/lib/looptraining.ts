import { COOL_DOWN, LONG_KM, PHASES, WARM_UP } from '../data/schema'
import { formatKm } from './format'
import { formatRange, type Paces, type Range } from './tempo'
import type { PlanWeek, Session } from './types'
import { t } from './taal'

export interface Step {
  title: string
  text: string
  /** Tempo per km en hartslag, als er een meting is. */
  target?: string
}
export interface Workout {
  why: string
  steps: Step[]
  tip?: string
}

const perKm = (r: Range) => t(`${formatRange(r)} per km`, `${formatRange(r)} per km`)
const upTo = (hr: number) => t(`hartslag tot ${hr}`, `heart rate up to ${hr}`)

/** Zo loop je deze training: opbouw, tempo en waar het voor is. Kracht hoort hier niet bij. */
export function describe(s: Session, p: Paces | null): Workout {
  const easy = p ? [perKm(p.easy), p.easyHr && upTo(p.easyHr)].filter(Boolean).join(', ') : undefined
  const tempo = p ? [perKm(p.tempo), p.tempoHr && t(`hartslag ${p.tempoHr[0]}–${p.tempoHr[1]}`, `heart rate ${p.tempoHr[0]}–${p.tempoHr[1]}`)].filter(Boolean).join(', ') : undefined
  const marathon = p ? perKm(p.marathon) : undefined
  const warm: Step = { title: t(`${WARM_UP} min inlopen`, `${WARM_UP} min warm-up`), text: t('Heel rustig, op praattempo.', 'Very easy, at talking pace.'), target: easy }
  const cool = (min: number): Step => ({ title: t(`${min} min uitlopen`, `${min} min cool-down`), text: t('Heel rustig, of wandelen.', 'Very easy, or walking.') })
  const min = s.minutes ?? 0

  if (s.work) {
    const w = s.work
    const rest = t(`${w.rest} min wandelen of dribbelen ertussen.`, `${w.rest} min of walking or jogging in between.`)
    const blocks = `${w.reps} × ${w.work} min`
    switch (w.type) {
      case 'versnellingen': return {
        why: t('Je pas wordt soepeler, zonder dat het zwaar is.', 'Your stride gets smoother without it being hard.'),
        steps: [
          { title: t(`${min - 8} min rustig`, `${min - 8} min easy`), text: t('Op praattempo.', 'At talking pace.'), target: easy },
          { title: t(`${w.reps} × 20 seconden vlot`, `${w.reps} × 20 seconds fast`), text: t('Versnel rustig, niet sprinten. Wandel daarna een minuut.', 'Pick up speed gradually, no sprinting. Then walk for a minute.') },
        ],
      }
      case 'tempo': return {
        why: t('Je leert een stevig tempo langer vol te houden.', 'You learn to hold a brisk pace for longer.'),
        steps: [warm, { title: t(`${blocks} stevig`, `${blocks} brisk`), text: `${t('Je kunt nog een paar woorden zeggen.', 'You can still say a few words.')} ${rest}`, target: tempo }, cool(COOL_DOWN.normal)],
        tip: t('Loop het laatste blok even snel als het eerste. Lukt dat niet, dan ging je te hard.', 'Run the last block as fast as the first. If you cannot, you went too fast.'),
      }
      case 'heuvels': return {
        why: t('Sterkere benen en een betere conditie, met minder klap dan snel lopen op vlak.', 'Stronger legs and better fitness, with less impact than fast running on the flat.'),
        steps: [warm, { title: t(`${blocks} omhoog`, `${blocks} uphill`), text: t('Stevig, met korte passen. Een brug, dijk of viaduct is goed. Wandel rustig terug.', 'Strong, with short steps. A bridge, dyke or overpass is fine. Walk back down slowly.') }, cool(COOL_DOWN.normal)],
        tip: t('Let op hoe het voelt, niet op je tempo. Voel je een kuit of achillespees, maak er dan een rustige loop van.', 'Go by feel, not by pace. If you feel a calf or Achilles tendon, turn it into an easy run.'),
      }
      case 'marathon': return {
        why: t('Je went aan het tempo dat je in Eindhoven loopt.', 'You get used to the pace you will run in Eindhoven.'),
        steps: [warm, { title: t(`${blocks} op marathontempo`, `${blocks} at marathon pace`), text: `${t('Dit moet beheerst voelen.', 'This should feel controlled.')} ${rest}`, target: marathon }, cool(COOL_DOWN.normal)],
      }
      case 'test': return {
        why: t('Je ziet of je vooruitgaat. Je tempo\u2019s hieronder passen zich aan.', 'You see whether you are improving. Your paces below adjust.'),
        steps: [warm, { title: t(`${w.work} min meten`, `${w.work} min test`), text: t('Druk op de rondeknop van je horloge. Loop vlak en gelijkmatig, met dezelfde hartslag als bij je 0-meting.', 'Press the lap button on your watch. Run flat and evenly, at the same heart rate as your baseline test.'), target: p?.tempoHr && t(`rond hartslag ${p.tempoHr[0] + 4}`, `around heart rate ${p.tempoHr[0] + 4}`) }, cool(COOL_DOWN.test)],
        tip: t('Vul de afstand en de hartslag van deze ronde daarna onderaan in bij Metingen.', 'Afterwards, enter the distance and heart rate of this lap under Tests below.'),
      }
    }
  }
  switch (s.kind) {
    case 'rennen-wandelen': return {
      why: t('Je pezen wennen weer aan lopen. Dat duurt langer dan je conditie terugkrijgen.', 'Your tendons get used to running again. That takes longer than regaining fitness.'),
      steps: [{ title: `${min} min`, text: t('Steeds 4 minuten rennen en 1 minuut wandelen.', 'Repeat 4 minutes of running and 1 minute of walking.'), target: easy }],
      tip: t('Voelt dit te makkelijk? Dat is de bedoeling.', 'Does this feel too easy? That is the point.'),
    }
    case 'herstel': return {
      why: t('Je lijf herstelt nog.', 'Your body is still recovering.'),
      steps: [{ title: t(`${min} min wandelen`, `${min} min walking`), text: t('Rennen hoeft nu niet.', 'No need to run now.') }],
    }
    case 'lang': {
      const km = s.km!
      const calm = km - (s.finishKm ?? 0)
      return {
        why: t('De belangrijkste training voor je marathon: je leert lang doorgaan.', 'The key session for your marathon: you learn to keep going.'),
        steps: [
          { title: t(`${formatKm(calm)} km rustig`, `${formatKm(calm)} km easy`), text: t('Begin langzamer dan je denkt. Wandelen mag altijd.', 'Start slower than you think. Walking is always fine.'), target: easy },
          ...(s.finishKm ? [{ title: t(`${s.finishKm} km op marathontempo`, `${s.finishKm} km at marathon pace`), text: t('Voelt het zwaar? Blijf dan rustig lopen.', 'Does it feel hard? Then keep it easy.'), target: marathon }] : []),
        ],
      }
    }
    case 'wedstrijd': return {
      why: s.detail,
      steps: s.race?.id === 'damloop' && s.km! > 15 ? [
        { title: t('4 km rustig', '4 km easy'), text: t('Laat je niet meeslepen door de drukte.', 'Do not get carried away by the crowd.'), target: easy },
        { title: t(`${formatKm(s.km! - 4)} km op marathontempo`, `${formatKm(s.km! - 4)} km at marathon pace`), text: t('Je generale repetitie. Oefen ook met eten en drinken.', 'Your dress rehearsal. Practise food and drink too.'), target: marathon },
      ] : [{ title: `${formatKm(s.km!)} km`, text: s.race?.id === 'eindhoven' ? t('Loop de eerste 10 km iets langzamer dan je wilt.', 'Run the first 10 km a little slower than you want to.') : t('Begin rustig. Heb je halverwege nog energie, dan mag het iets vlotter.', 'Start easy. If you still have energy halfway, you can go a bit faster.'), target: s.race?.id === 'eindhoven' && s.km! > 40 ? marathon : s.race?.kind === 'trail' ? undefined : easy }],
    }
    default: return {
      why: t('Hier bouw je de basis voor je marathon mee op.', 'This builds the base for your marathon.'),
      steps: [{ title: t(`${min} min rustig`, `${min} min easy`), text: t('Je kunt een heel gesprek voeren. Liever te langzaam dan te snel.', 'You can hold a full conversation. Rather too slow than too fast.'), target: easy }],
    }
  }
}

export const phaseOf = (week: number) => PHASES.find((x) => week <= x.until)!

/** Ongeveer hoeveel km je deze week loopt. Wandelen telt niet mee. */
export function weekKm(w: Pick<PlanWeek, 'sessions'>, p: Paces | null): number {
  const pace = p ? (p.easy[0] + p.easy[1]) / 2 : 420
  return Math.round(w.sessions.reduce((sum, s) => sum + (s.km ?? (s.kind === 'herstel' ? 0 : ((s.minutes ?? 0) * 60) / pace)), 0))
}

/** Blok met zijn eerste week. */
export const blocks = () => PHASES.map((p, i) => ({ ...p, title: p.title, text: p.text, key: p.key, from: i ? PHASES[i - 1]!.until + 1 : 0 }))

/** Is deze week bedoeld om te bouwen of om te herstellen? */
export const isLightWeek = (week: number) => week > 1 && LONG_KM[week - 1]! < LONG_KM[week - 2]!
