import type { Session } from '../lib/types'
import { t } from '../lib/taal'

/** Vanaf deze afstand duurt een loop lang genoeg om onderweg te eten. */
export const EAT_ON_ROUTE_KM = 12

/** Praktische tips per soort dag. Altijd glutenvrij, zonder gewicht of scores. */
export function foodTips(today: Session[], tomorrow: Session[]): { title: string; tips: string[] } {
  const long = today.find((s) => s.kind === 'lang' || s.kind === 'wedstrijd')
  if (long) {
    const far = (long.km ?? 0) >= EAT_ON_ROUTE_KM
    return {
      title: long.kind === 'wedstrijd' ? t('Wedstrijddag', 'Race day') : t('Dag van je lange loop', 'Long run day'),
      tips: [
        t('Eet 2 tot 3 uur vooraf iets wat je kent, zoals rijstwafels met banaan of glutenvrij brood.', 'Eat something familiar 2 to 3 hours before, such as rice cakes with banana or gluten-free bread.'),
        far ? t('Neem water en eten mee, zoals een banaan of glutenvrije gel. Begin na een half uur met kleine beetjes.', 'Bring water and food, such as a banana or a gluten-free gel. Start with small amounts after half an hour.') : t('Onderweg eten is niet nodig. Drink als je dorst hebt.', 'No need to eat on the way. Drink when you are thirsty.'),
        long.kind === 'wedstrijd' ? t('Neem je eigen glutenvrije eten mee. Reken niet op de verzorgingsposten en probeer niets nieuws uit.', "Bring your own gluten-free food. Don't rely on the aid stations and don't try anything new.") : t('Eet daarna een maaltijd met koolhydraten en eiwit, zoals rijst of aardappelen met kip, vis of ei.', 'Afterwards, eat a meal with carbs and protein, such as rice or potatoes with chicken, fish or eggs.'),
      ],
    }
  }
  const next = tomorrow.find((s) => s.kind === 'lang' || s.kind === 'wedstrijd')
  if (next && (next.km ?? 0) >= EAT_ON_ROUTE_KM) {
    return { title: t(`Morgen ${next.kind === 'wedstrijd' ? 'wedstrijd' : 'je lange loop'}`, `${next.kind === 'wedstrijd' ? 'Race' : 'Long run'} tomorrow`), tips: [t('Eet vanavond wat extra rijst, aardappelen of glutenvrije pasta.', 'Eat some extra rice, potatoes or gluten-free pasta tonight.'), t('Leg je ontbijt en eten voor onderweg alvast klaar.', 'Get your breakfast and food for the run ready.')] }
  }
  if (today.some((s) => s.kind === 'kracht')) {
    return { title: t('Krachtdag', 'Strength day'), tips: [t('Eet bij elke maaltijd iets met eiwit, zoals kwark, eieren, vis of bonen.', 'Eat something with protein at every meal, such as quark, eggs, fish or beans.'), t('Ga niet met een lege maag naar je krachttraining.', "Don't go to strength training on an empty stomach.")] }
  }
  if (today.length) return { title: t('Trainingsdag', 'Training day'), tips: [t('Een kleine snack een uur vooraf is genoeg, zoals een banaan of rijstwafel.', 'A small snack an hour before is enough, such as a banana or a rice cake.'), t('Eet daarna gewoon je volgende maaltijd.', 'Afterwards, simply eat your next meal.')] }
  return { title: t('Rustdag', 'Rest day'), tips: [t('Eet gevarieerd: groente, fruit, zilvervliesrijst of quinoa, en iets met eiwit.', 'Eat a variety: vegetables, fruit, brown rice or quinoa, and something with protein.'), t('Eet genoeg. Herstellen kost ook energie.', 'Eat enough. Recovery takes energy too.')] }
}
