import type { Lang } from './taal'

export type ISODate = string // JJJJ-MM-DD, altijd een kalenderdatum in Amsterdam

export type RaceStatus = 'open' | 'ingeschreven' | 'niet'

export interface Race {
  id: string
  name: string
  date: ISODate
  km: number
  price: number
  kind: 'weg' | 'trail'
  goal?: boolean
  flag?: string
  note?: string
  dateNote?: string
  priceNote?: string
}

export interface RaceEdit {
  date?: ISODate
  km?: number
  price?: number
  status?: RaceStatus
}

/** Wedstrijd met jouw wijzigingen en keuzes erin verwerkt. */
export interface ActiveRace extends Race {
  status: RaceStatus
  /** Afstand die je gaat lopen, na de keuzemomenten. */
  runKm: number
  shortenedBy?: DecisionId
}

export type DecisionId = 'feb' | 'apr' | 'aug'
export type Answer = 'ja' | 'nee'
export type Answers = Partial<Record<DecisionId, Answer>>

export interface Decision {
  id: DecisionId
  date: ISODate
  question: string
  askKm: number
  yes: string
  no: string
  raceIds: string[]
  noKm: number
  restartKm: number
}

/** 0 = maandag ... 6 = zondag */
export interface TrainingDays {
  easy: [number, number]
  long: number
  /** Krachtdagen. Mogen op een loopdag vallen; leeg is geen kracht. */
  strength: number[]
}

export type SessionKind = 'rustig' | 'rennen-wandelen' | 'heuvels' | 'rugzak' | 'herstel' | 'lang' | 'wedstrijd' | 'kracht' | 'doel'

export type WorkoutType = 'versnellingen' | 'tempo' | 'interval' | 'marathon' | 'test'
export interface Workout {
  type: WorkoutType
  reps: number
  /** Minuten per blok en minuten rust ertussen. */
  work: number
  rest: number
}

/** 0-meting of hertest. */
export interface RunTest {
  id: string
  date: ISODate
  km: number
  seconds: number
  /** Gemiddelde hartslag. */
  hr?: number
  /** Hoe zwaar, van 1 tot en met 10. */
  effort?: number
}

export interface Session {
  id: string
  week: number
  date: ISODate
  kind: SessionKind
  title: string
  detail: string
  minutes?: number
  km?: number
  race?: ActiveRace
  work?: Workout
  /** Laatste km van een lange loop op marathontempo. */
  finishKm?: number
  skipped?: SkipReason
  /** Bijgesteld na je laatste update: waarom, en hoe het eerst was. */
  change?: { why: string; was: string; title: string; kind: SessionKind }
}

/** Waarom een week afwijkt van het oorspronkelijke schema. */
export interface Adjustment {
  reason: 'te-veel' | 'te-weinig'
  text: string
}

export interface PlanWeek {
  week: number
  start: ISODate
  end: ISODate
  longKm: number
  /** Lange loop zonder aanpassing aan je logs. */
  originalKm: number
  adjustment?: Adjustment
  /** De wedstrijd is veel langer dan je langste loop van de weken ervoor. */
  bigJump?: boolean
  races: ActiveRace[]
  /** De drie looptrainingen. */
  sessions: Session[]
  strength: Session[]
}

export type Sport = 'hardlopen' | 'trail' | 'ruck' | 'krav-maga' | 'wandelen' | 'fietsen' | 'kracht'
export type Feeling = 'makkelijk' | 'goed' | 'oke' | 'zwaar'

export interface TrainingLog {
  id: string
  date: ISODate
  sport: Sport
  minutes: number
  km?: number
  feeling: Feeling
  note?: string
  sessionId?: string
  /** Gemiddelde hartslag. */
  hr?: number
  /** Korter gelopen dan gepland. */
  short?: true
  pain?: 'nee' | 'beetje' | 'ja'
  painAt?: PainSpot
  /** Gelukte blokken, en hoeveel er gepland waren. */
  blocks?: number
  blocksPlanned?: number
  /** Eten en drinken tijdens een lange loop. */
  fuel?: 'goed' | 'slecht' | 'niets'
}
export type PainSpot = 'kuit' | 'scheen' | 'knie' | 'voet' | 'heup' | 'anders'

/** Een training die je niet deed. */
export type SkipReason = 'tijd' | 'moe' | 'ziek' | 'pijn'
export interface Skip {
  date: ISODate
  reason: SkipReason
}

export interface DayCheck {
  date: ISODate
  sleep?: 'goed' | 'slecht'
  legs?: 'fris' | 'zwaar'
  pain?: 'nee' | 'ja'
  sick?: 'nee' | 'ziek' | 'koorts'
}

export interface Supplement {
  id: string
  label: string
}
/** Onderdelen die je bij Instellingen aan of uit zet. */
export type TrackId = 'weight' | 'supplements' | 'kcal' | 'bike' | 'sweets' | 'steps' | 'water'
/** Waar je een week op let. */
export type FocusId = Exclude<TrackId, 'weight' | 'kcal'> | 'slaap' | 'doorgaan'
export type BuildPace = 'voorzichtig' | 'normaal'
export type MealId = 'ontbijt' | 'lunch' | 'avondeten' | 'tussendoor'

/** Dagelijkse gewoontes, los van de trainingen. */
export type BackupPlan = 'wandelen' | 'kort' | 'rust'
export interface TrainingPlan {
  /** Tijd als UU:MM. */
  time: string
  /** Wat je doet als het niet lukt. */
  backup: BackupPlan
}

export interface DayLog {
  date: ISODate
  steps?: number
  /** Water in ml. */
  water?: number
  bikeTo?: boolean
  bikeBack?: boolean
  /** Kcal van de hele dag. Eerdere versies bewaarden ze per maaltijd. */
  kcal?: Partial<Record<MealId | 'totaal', number>>
  /** Uit een eerdere versie: maaltijden met eiwit. */
  protein?: MealId[]
  /** true = niet gesnoept, false = wel, leeg = niet ingevuld. */
  noSweets?: boolean
  /** Zelf gemelde klachten: id's uit data/themas.ts. */
  complaints?: string[]
  /** Gewicht in kg. */
  weight?: number
  supplements?: string[]
  food?: string
  /** Je afspraak voor de training van morgen. */
  tomorrow?: TrainingPlan
  /** Vragen op Vandaag die je beantwoordde of oversloeg. */
  answered?: string[]
  /** Vrije tekst uit het dagboek. */
  note?: string
}

export type Theme = 'systeem' | 'licht' | 'donker'

export interface Settings {
  days: TrainingDays
  raceEdits: Record<string, RaceEdit>
  answers: Answers
  theme: Theme
  lang: Lang
  welcomed: boolean
  /** Installatie-uitleg weggeklikt. */
  hintHidden: boolean
  /** Waterdoel in ml per dag. */
  waterGoal: number
  /** Weken die je zelf lichter maakte. */
  lighterWeeks: number[]
  /** Je keuze bij de laatste weekterugblik. `week` is de maandag van die week. */
  review?: { week: ISODate; focus: FocusId }
  /** Vanaf deze dag vraagt de app weer om een back-up. */
  backupDue?: ISODate
  /** Gehaalde badges met hun datum. */
  badges: Record<string, ISODate>
  /** Trends die je wegtikte, met de datum waarop ze terug mogen komen. */
  snoozed: Record<string, ISODate>
  /** Stappendoel per dag. */
  stepGoal: number
  /** Eén tik op de waterknop, in ml. */
  glass: number
  track: Record<TrackId, boolean>
  supplements: Supplement[]
  /** Dagen waarop je naar werk fietst. */
  bikeDays: number[]
  /** Met wie je kracht doet; leeg mag. */
  strengthWith: string
  /** Past het schema zich aan je logs aan? */
  dynamic: boolean
  build: BuildPace
  /** Laat de app zelf met tips en trends komen? */
  tips: boolean
  /** Aantal dagen in twee weken voordat iets een trend is. */
  trendMin: number
  /** Richtlijn in kcal per dag. */
  kcalGoal: number
  /** 0-meting en hertests, oudste eerst. */
  tests: RunTest[]
  /** Doeltijd voor de marathon in minuten; 0 = uitlopen. */
  goalMinutes: number
  /** Overgeslagen trainingen, per training. */
  skips: Record<string, Skip>
}

export interface AppData {
  logs: TrainingLog[]
  checks: DayCheck[]
  days: DayLog[]
  settings: Settings
}
