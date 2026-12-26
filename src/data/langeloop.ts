import { t } from '../lib/taal'

/** Vanaf deze afstand krijg je extra uitleg bij je lange loop. */
export const LONG_TIPS_KM = 20

export const longRunTips = (partner: string): { title: string; text: string }[] => [
  { title: t('Tempo', 'Pace'), text: t('Loop zo rustig dat je kunt praten. Begin de eerste 5 km nog langzamer. Je tijd telt niet.', 'Run easy enough to talk. Start the first 5 km even slower. Your time does not count.') },
  { title: t('Wandelpauzes', 'Walking breaks'), text: t('Wandel elke 20 tot 25 minuten 1 minuut, vanaf het begin. Zo krijgen je pezen steeds even lucht.', 'Walk for 1 minute every 20 to 25 minutes, right from the start. It gives your tendons regular relief.') },
  { title: t('Eten en drinken', 'Food and drink'), text: t('Neem na een half uur je eerste hapje en daarna 30 tot 60 gram koolhydraten per uur, glutenvrij. Dat is 1 tot 2 gels of bananen. Drink op dorst.', 'Have your first bite after half an hour, then 30 to 60 grams of carbs per hour, gluten-free. That is 1 to 2 gels or bananas. Drink to thirst.') },
  { title: t('Herstel', 'Recovery'), text: t(`Eet binnen een uur of twee een volle maaltijd. Neem de dag erna rust voor je benen${partner ? ` en vertel ${partner} hoe ver je liep` : ''}.`, `Eat a full meal within an hour or two. Give your legs a rest the day after${partner ? ` and tell ${partner} how far you ran` : ''}.`) },
  { title: t('Stoppen mag', 'Stopping is fine'), text: t('Verandert je pas door pijn of vermoeidheid, wandel dan naar huis. Inhalen hoeft niet.', 'If pain or fatigue changes your stride, walk home. No need to catch up.') },
]
