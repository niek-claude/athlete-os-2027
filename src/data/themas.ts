import { t } from '../lib/taal'
export interface Theme {
  id: string
  label: string
  /** Woorden die het thema herkennen, Nederlands en Engels door elkaar. */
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
  { id: 'pezen', get label() { return t('Kuiten en pezen', 'Calves and tendons') }, words: /\b(kuit(en)?|achilles\w*|sche(en|nen)\w*|pe(es|zen)\w*|enkels?|calf|calves|shins?|tendons?|ankles?)\b/i, get advice() { return t('Pezen hebben meer tijd nodig dan je conditie. Neem gas terug voordat het pijn wordt. Blijft het een week, ga dan naar je fysio.', 'Tendons need more time than your fitness. Ease off before it turns into pain. If it lasts a week, see your physio.') }, lighter: true },
  { id: 'pijn', get label() { return t('Pijn', 'Pain') }, words: /\b(pijn\w*|\w+pijn|blessure\w*|knie(ën)?|heup(en)?|pain(s|ful)?|\w+ache|hurts?|injur(y|ed|ies)|knees?|hips?)\b/i, get advice() { return t('Loop niet met pijn. Houdt het een week aan, ga dan naar je fysio of huisarts.', "Don't run with pain. If it lasts a week, see your physio or doctor.") }, lighter: true },
  { id: 'moe', get label() { return t('Moe of zware benen', 'Tired or heavy legs') }, words: /\b(moe|vermoeid\w*|uitgeput|futloos|slap|kapot|zware benen|benen (zijn |waren |voelen )?zwaar|tired|exhausted|fatigued?|worn out|drained|heavy legs|legs (are |were |feel |felt )?heavy)\b/i, get advice() { return t('Je herstelt misschien te weinig. Slaap en eet genoeg, en maak je week lichter.', 'You may not be recovering enough. Sleep and eat enough, and make your week lighter.') }, lighter: true },
  { id: 'slaap', get label() { return t('Slecht geslapen', 'Slept badly') }, words: /\b(slecht (geslapen|slapen)|slaap slecht|wakker gelegen|weinig (geslapen|slaap)|slept (badly|poorly|little)|(bad|poor|little) (night'?s? )?sleep|(could not|couldn't) sleep|awake (all|half the) night)\b/i, get advice() { return t('Probeer een paar avonden eerder naar bed te gaan. Train na een slechte nacht korter en rustig.', 'Try going to bed earlier for a few nights. After a bad night, train shorter and easy.') } },
  { id: 'stress', get label() { return t('Druk of stress', 'Busy or stressed') }, words: /\b(stress\w*|gestrest|drukke?|drukte|stress\w*|busy|hectic)\b/i, get advice() { return t('Drukte telt ook als belasting. Kies voor korte, rustige trainingen of andere dagen bij Instellingen.', 'Being busy is a load too. Choose short, easy sessions or pick other days in Settings.') } },
  { id: 'buik', get label() { return t('Buik en maag', 'Stomach and gut') }, words: /\b(buik\w*|maag\w*|darm\w*|misselijk\w*|diarree|opgeblazen|stomach\w*|gut|bowels?|nause\w*|diarrh?o?ea|bloated)\b/i, get advice() { return t('Schrijf op wat je vooraf at, dan zie je wat niet werkt. Blijft het terugkomen, bel dan je huisarts.', 'Write down what you ate beforehand, so you can see what does not work. If it keeps coming back, call your doctor.') } },
  { id: 'zin', get label() { return t('Weinig zin', 'Low motivation') }, words: /\b(geen zin|weinig zin|motivatie|tegenzin|no motivation|unmotivated|not motivated|(did not|didn't|don't) feel like)\b/i, get advice() { return t('Maak het kleiner: 20 minuten is genoeg. Of spreek met iemand af.', 'Make it smaller: 20 minutes is enough. Or meet up with someone.') } },
  {
    id: 'voeding', get label() { return t('Voeding lukt niet', 'Struggling with food') },
    words: /\b(slecht gegeten|te weinig gegeten|maaltijd overgeslagen|ontbijt overgeslagen|lunch overgeslagen|(voeding|eten) lukte?|ate (badly|poorly|too little)|skipped (breakfast|lunch|dinner|a meal))\b/i,
    get advice() { return t('Maak het simpel. Begin met één vaste maaltijd die altijd lukt.', 'Keep it simple. Start with one fixed meal that always works.') },
    get tips() { return [t('Kies één vast ontbijt, zoals kwark met banaan en noten.', 'Pick one fixed breakfast, such as quark with banana and nuts.'), t('Kook dubbel: rijst of aardappelen met kip, ei of bonen, en neem de rest mee als lunch.', 'Cook double: rice or potatoes with chicken, eggs or beans, and take the rest for lunch.'), t('Leg iets met eiwit klaar voor drukke dagen, zoals gekookte eieren of kwark.', 'Keep something with protein ready for busy days, such as boiled eggs or quark.')] },
  },
  {
    id: 'snoep', get label() { return t('Te veel gesnoept', 'Too many sweets') },
    words: /\b(gesnoept|snoep\w*|chocola\w*|koek\w*|chips|ijsje|sweets|candy|chocolate|cookies?|biscuits?|crisps|ice cream)\b/i,
    get advice() { return t('Snoeptrek komt vaak doordat je eerder op de dag te weinig at of slecht sliep. Eén dag maakt niets uit.', 'Cravings often come from eating too little earlier in the day or sleeping badly. One day does not matter.') },
    get tips() { return [t('Eet bij ontbijt en lunch meer eiwit, dan heb je in de middag minder trek.', 'Eat more protein at breakfast and lunch, so you are less hungry in the afternoon.'), t('Eet rond 15 uur iets dat vult, zoals fruit met noten.', 'Eat something filling around 3 pm, such as fruit with nuts.'), t('Haal snoep niet in huis, dan hoef je er thuis niet over na te denken.', "Don't buy sweets, so you don't have to think about them at home.")] },
  },
  {
    id: 'alcohol', get label() { return t('Alcohol gedronken', 'Drank alcohol') },
    words: /\b(alcohol|bier(en|tjes?)?|wijn(tjes?)?|borrel\w*|kater|beers?|wine|hungover|hangover)\b/i,
    get advice() { return t('Alcohol maakt je slaap lichter en je herstel trager. Train de dag erna rustig.', 'Alcohol makes your sleep lighter and slows recovery. Train easy the day after.') },
    get tips() { return [t('Drink een glas water naast elk glas alcohol.', 'Have a glass of water with every alcoholic drink.'), t('Kies vooraf hoeveel je drinkt, of kies alcoholvrij. Let bij bier op gluten.', 'Decide beforehand how much you will drink, or go alcohol-free. Watch out for gluten in beer.'), t('Houd de avond voor je lange loop vrij van alcohol.', 'Skip alcohol the night before your long run.'), t('Lukt minderen niet? Bespreek het met je huisarts.', 'Finding it hard to cut down? Talk to your doctor.')] },
  },
  {
    id: 'stappen', get label() { return t('Stappen niet gehaald', 'Missed my steps') },
    words: /\b(te weinig stappen|weinig gelopen vandaag|hele dag gezeten|veel gezeten|too few steps|sat all day|sitting all day)\b/i,
    get advice() { return t('Veel korte stukjes zijn makkelijker dan één lange wandeling.', 'Many short walks are easier than one long one.') },
    get tips() { return [t('Wandel 10 minuten na de lunch en na het avondeten. Dat is samen ongeveer 2.000 stappen.', 'Walk 10 minutes after lunch and after dinner. Together that is about 2,000 steps.'), t('Bel wandelend.', 'Walk while you are on the phone.'), t('Zet je fiets een stukje verder van je werk.', 'Park your bike a little further from work.')] },
  },
  {
    id: 'water', get label() { return t('Te weinig gedronken', 'Drank too little') },
    words: /\b(te weinig (gedronken|water)|vergeten te drinken|(drank|drunk) too little|too little water|forgot to drink)\b/i,
    get advice() { return t('Koppel drinken aan iets wat je toch al doet.', 'Link drinking to something you already do.') },
    get tips() { return [t('Drink een glas bij het opstaan en bij elke maaltijd. Dan heb je al 1 liter.', 'Drink a glass when you get up and with every meal. That is already 1 litre.'), t('Zet een volle fles op je werkplek.', 'Put a full bottle on your desk.'), t('Zet vier herinneringen op je telefoon.', 'Set four reminders on your phone.')] },
  },
  { id: 'lekker', get label() { return t('Dit gaat goed', 'This is going well') }, words: /\b(lekker (gelopen|getraind)|ging (heel |erg )?goed|voelde (heel |erg )?goed|voel me (goed|sterk|fit)|soepel|genoten|(great|good) run|went (really |very )?well|felt (really |very )?(good|great|strong)|feel(ing)? (good|great|strong|fit)|enjoyed)\b/i, get advice() { return t('Houd vast wat je nu doet. Extra kilometers zijn niet nodig.', 'Keep doing what you do now. Extra kilometres are not needed.') } },
]

/** Alles wat je zelf als klacht kunt melden. */
export const COMPLAINTS = THEMES.filter((t) => t.id !== 'lekker')
