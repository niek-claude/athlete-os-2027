export interface Theme {
  id: string
  label: string
  /** Woorden die het thema herkennen. */
  words: RegExp
  advice: string
  tips?: string[]
  /** Bied aan om deze week lichter te maken. */
  lighter?: boolean
}

/** Een thema is een trend als het in de laatste twee weken op zoveel dagen terugkomt. Aan te passen bij Instellingen. */
export const TREND_DAYS = 14
export const TREND_DEFAULT = 3

export const THEMES: Theme[] = [
  { id: 'pezen', label: 'Kuiten en pezen', words: /\b(kuit(en)?|achilles\w*|sche(en|nen)\w*|pe(es|zen)\w*|enkels?)\b/i, advice: 'Pezen hebben meer tijd nodig dan je conditie. Neem gas terug voordat het pijn wordt. Blijft het een week, ga dan naar je fysio.', lighter: true },
  { id: 'pijn', label: 'Pijn', words: /\b(pijn\w*|\w+pijn|blessure\w*|knie(ën)?|heup(en)?)\b/i, advice: 'Loop niet met pijn. Houdt het een week aan, ga dan naar je fysio of huisarts.', lighter: true },
  { id: 'moe', label: 'Moe of zware benen', words: /\b(moe|vermoeid\w*|uitgeput|futloos|slap|kapot|zware benen|benen (zijn |waren |voelen )?zwaar)\b/i, advice: 'Je herstelt misschien te weinig. Slaap en eet genoeg, en maak je week lichter.', lighter: true },
  { id: 'slaap', label: 'Slecht geslapen', words: /\b(slecht (geslapen|slapen)|slaap slecht|wakker gelegen|weinig (geslapen|slaap))\b/i, advice: 'Probeer een paar avonden eerder naar bed te gaan. Train na een slechte nacht korter en rustig.' },
  { id: 'stress', label: 'Druk of stress', words: /\b(stress\w*|gestrest|drukke?|drukte)\b/i, advice: 'Drukte telt ook als belasting. Kies voor korte, rustige trainingen of andere dagen bij Instellingen.' },
  { id: 'buik', label: 'Buik en maag', words: /\b(buik\w*|maag\w*|darm\w*|misselijk\w*|diarree|opgeblazen)\b/i, advice: 'Schrijf op wat je vooraf at, dan zie je wat niet werkt. Blijft het terugkomen, bel dan je huisarts.' },
  { id: 'zin', label: 'Weinig zin', words: /\b(geen zin|weinig zin|motivatie|tegenzin)\b/i, advice: 'Maak het kleiner: 20 minuten is genoeg. Of spreek met iemand af.' },
  {
    id: 'voeding', label: 'Voeding lukt niet',
    words: /\b(slecht gegeten|te weinig gegeten|maaltijd overgeslagen|ontbijt overgeslagen|lunch overgeslagen|(voeding|eten) lukte?)\b/i,
    advice: 'Maak het simpel. Begin met één vaste maaltijd die altijd lukt.',
    tips: ['Kies één vast ontbijt, zoals kwark met banaan en noten.', 'Kook dubbel: rijst of aardappelen met kip, ei of bonen, en neem de rest mee als lunch.', 'Leg iets met eiwit klaar voor drukke dagen, zoals gekookte eieren of kwark.'],
  },
  {
    id: 'snoep', label: 'Te veel gesnoept',
    words: /\b(gesnoept|snoep\w*|chocola\w*|koek\w*|chips|ijsje)\b/i,
    advice: 'Snoeptrek komt vaak doordat je eerder op de dag te weinig at of slecht sliep. Eén dag maakt niets uit.',
    tips: ['Eet bij ontbijt en lunch meer eiwit, dan heb je in de middag minder trek.', 'Eet rond 15 uur iets dat vult, zoals fruit met noten.', 'Haal snoep niet in huis, dan hoef je er thuis niet over na te denken.'],
  },
  {
    id: 'stappen', label: 'Stappen niet gehaald',
    words: /\b(te weinig stappen|weinig gelopen vandaag|hele dag gezeten|veel gezeten)\b/i,
    advice: 'Veel korte stukjes zijn makkelijker dan één lange wandeling.',
    tips: ['Wandel 10 minuten na de lunch en na het avondeten. Dat is samen ongeveer 2.000 stappen.', 'Bel wandelend.', 'Zet je fiets een stukje verder van je werk.'],
  },
  {
    id: 'water', label: 'Te weinig gedronken',
    words: /\b(te weinig (gedronken|water)|vergeten te drinken)\b/i,
    advice: 'Koppel drinken aan iets wat je toch al doet.',
    tips: ['Drink een glas bij het opstaan en bij elke maaltijd. Dan heb je al 1 liter.', 'Zet een volle fles op je werkplek.', 'Zet vier herinneringen op je telefoon.'],
  },
  { id: 'lekker', label: 'Dit gaat goed', words: /\b(lekker (gelopen|getraind)|ging (heel |erg )?goed|voelde (heel |erg )?goed|voel me (goed|sterk|fit)|soepel|genoten)\b/i, advice: 'Houd vast wat je nu doet. Extra kilometers zijn niet nodig.' },
]

/** Alles wat je zelf als klacht kunt melden. */
export const COMPLAINTS = THEMES.filter((t) => t.id !== 'lekker')
