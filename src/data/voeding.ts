import type { Session } from '../lib/types'

/** Vanaf deze afstand duurt een loop lang genoeg om onderweg te eten. */
export const EAT_ON_ROUTE_KM = 12

/** Praktische tips per soort dag. Altijd glutenvrij, en bewust zonder calorieën, gewicht of scores. */
export function foodTips(today: Session[], tomorrow: Session[]): { title: string; tips: string[] } {
  const long = today.find((s) => s.kind === 'lang' || s.kind === 'wedstrijd')
  if (long) {
    const far = (long.km ?? 0) >= EAT_ON_ROUTE_KM
    return {
      title: long.kind === 'wedstrijd' ? 'Wedstrijddag' : 'Dag van je lange loop',
      tips: [
        'Eet 2 tot 3 uur vooraf iets wat je kent, zoals rijstwafels met banaan of glutenvrij brood.',
        far ? 'Neem water en eten mee, zoals een banaan of glutenvrije gel. Begin na een half uur met kleine beetjes.' : 'Onderweg eten is niet nodig. Drink als je dorst hebt.',
        long.kind === 'wedstrijd' ? 'Neem je eigen glutenvrije eten mee. Reken niet op de verzorgingsposten en probeer niets nieuws uit.' : 'Eet daarna een maaltijd met koolhydraten en eiwit, zoals rijst of aardappelen met kip, vis of ei.',
      ],
    }
  }
  const next = tomorrow.find((s) => s.kind === 'lang' || s.kind === 'wedstrijd')
  if (next && (next.km ?? 0) >= EAT_ON_ROUTE_KM) {
    return { title: `Morgen ${next.kind === 'wedstrijd' ? 'wedstrijd' : 'je lange loop'}`, tips: ['Eet vanavond wat extra rijst, aardappelen of glutenvrije pasta.', 'Leg je ontbijt en eten voor onderweg alvast klaar.'] }
  }
  if (today.some((s) => s.kind === 'kracht')) {
    return { title: 'Krachtdag', tips: ['Eet bij elke maaltijd iets met eiwit, zoals kwark, eieren, vis of bonen.', 'Ga niet met een lege maag naar Mario.'] }
  }
  if (today.length) return { title: 'Trainingsdag', tips: ['Een kleine snack een uur vooraf is genoeg, zoals een banaan of rijstwafel.', 'Eet daarna gewoon je volgende maaltijd.'] }
  return { title: 'Rustdag', tips: ['Eet gevarieerd: groente, fruit, zilvervliesrijst of quinoa, en iets met eiwit.', 'Eet genoeg. Herstellen kost ook energie.'] }
}
