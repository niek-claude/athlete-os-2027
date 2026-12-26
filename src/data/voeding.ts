import type { Session } from '../lib/types'

/** Vanaf deze afstand duurt een loop lang genoeg om onderweg te eten. */
export const EAT_ON_ROUTE_KM = 12

/** Praktische tips per soort dag. Bewust zonder calorieën, gewicht of scores. */
export function foodTips(today: Session[], tomorrow: Session[]): { title: string; tips: string[] } {
  const long = today.find((s) => s.kind === 'lang' || s.kind === 'wedstrijd')
  if (long) {
    const far = (long.km ?? 0) >= EAT_ON_ROUTE_KM
    return {
      title: long.kind === 'wedstrijd' ? 'Wedstrijddag' : 'Dag van je lange loop',
      tips: [
        'Eet 2 tot 3 uur vooraf iets wat je kent, zoals brood of havermout.',
        far ? 'Neem water en eten mee, zoals een banaan of gel. Begin na een half uur met kleine beetjes.' : 'Onderweg eten is niet nodig. Drink als je dorst hebt.',
        long.kind === 'wedstrijd' ? 'Probeer vandaag niets nieuws uit.' : 'Eet daarna een gewone maaltijd met koolhydraten en eiwit.',
      ],
    }
  }
  const next = tomorrow.find((s) => s.kind === 'lang' || s.kind === 'wedstrijd')
  if (next && (next.km ?? 0) >= EAT_ON_ROUTE_KM) {
    return { title: `Morgen ${next.kind === 'wedstrijd' ? 'wedstrijd' : 'je lange loop'}`, tips: ['Eet vanavond wat extra pasta, rijst of aardappelen.', 'Leg je ontbijt en eten voor onderweg alvast klaar.'] }
  }
  if (today.some((s) => s.kind === 'kracht')) {
    return { title: 'Krachtdag', tips: ['Eet bij elke maaltijd iets met eiwit, zoals kwark, eieren, vis of bonen.', 'Ga niet met een lege maag naar Mario.'] }
  }
  if (today.length) return { title: 'Trainingsdag', tips: ['Een kleine snack een uur vooraf is genoeg.', 'Eet daarna gewoon je volgende maaltijd.'] }
  return { title: 'Rustdag', tips: ['Eet gevarieerd: groente, fruit, volkoren en iets met eiwit.', 'Eet genoeg. Herstellen kost ook energie.'] }
}
