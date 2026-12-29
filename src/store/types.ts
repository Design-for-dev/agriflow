import type { BuyerId, CentreId, Crop, Farmer, Role } from '@/data/story'
import type { PlanState } from '@/lib/planner'

export interface Line { crop: Crop; kg: number; price: number; farm: number; checks: string[]; size: string; tol: number; photos?: string[] }
export interface FarmLine {
  farm: Farmer; crop: Crop; kg: number
  ans: '' | 'yes' | 'no'
  /** Marked in the system only. Not told until someone calls. */
  backup?: boolean
  told: boolean
  /** Added after a call because something was short */
  called?: boolean
  asked?: number; answeredAt?: number
  /** Shown instead of a kilo amount, for example "ready 20 to 24 Jan, too late" */
  note?: string
}
export interface Msg { from: 'coop' | 'buyer' | CentreId | 'arun' | 'system'; text: string; day: number; at: number }
export interface Load {
  id: string; order: string | null; farm: Farmer; crop: Crop; day: number; at: number; by: 'Arun' | 'Nisha'
  weighed: number; bad: number; why: string
  answers: Record<string, 'y' | 'n'>
  /** The farmer's answer about the weight */
  ok: '' | 'yes' | 'wrong'
  keep: '' | 'keep' | 'sell'
  /** The centre's check of the photos */
  check: '' | 'ok' | 'hand' | 'retake' | 'retaken'
  retake?: string
  /** What happens to the part that did not pass */
  lot: '' | 'asked' | 'listed' | 'declined' | 'back'
  note?: string
  spread?: boolean
}
export interface Arrival { state: '' | 'ok' | 'bad'; kg: number; why: string; photo: boolean }
export interface Reject {
  crop: Crop; kg: number; why: string; at: number; day: number
  /** What the delivery person recorded */
  staff?: { agrees: boolean; kg: number; cause: string; at: number }
  suggest?: 'lower' | 'loss'
  decision?: 'lower' | 'loss' | 'dispute'
  reminder?: string
}
export interface Order {
  id: string; buyer: BuyerId; centre: CentreId; kind: 'choose' | 'fix' | 'asked' | 'done'
  lines: Line[]
  /** The day first asked for. Supply is always looked up for this day. */
  asked: number
  deliver: number
  /** Collection day, when it is not the day before delivery */
  pick?: number
  placed: number; placedAt: number
  place: number; note: string
  plan: PlanState
  /** Start collection was tapped, or the order began before the story starts */
  started: { day: number; at: number } | null
  /** The centre accepted and asked its farms */
  accepted: { day: number; at: number } | null
  farms: FarmLine[]
  toldCoop?: boolean
  confirmedAt?: { day: number; at: number }
  check2: boolean
  collected: number | null
  left: number | null
  arrived: number | null
  lateBy?: number
  arrival: Partial<Record<string, Arrival>>
  received: { day: number; at: number } | null
  signed: string
  rejects: Reject[]
  farmsPaid: number | null
  buyerPaid: number | null
  transportPaid?: number
  /** Days after delivery the buyer has to pay. 14 unless they chose more */
  terms?: number
  /** Everyone on the order: the buyer, Meera, the centre and the van */
  all: Msg[]
  /** Only Meera and the buyer */
  toBuyer: Msg[]
  toCentre: Partial<Record<CentreId, Msg[]>>
  /** The buyer and Meera moved this order a day */
  early?: '' | 'asked' | 'yes' | 'no'
}
export interface Lot {
  id: string; crop: Crop; kg: number; left: number; price: number
  flaw: string; why: string; centre: CentreId
  order?: string; farm?: Farmer; load?: string
  status: 'asked' | 'listed' | 'declined'
  day: number
}
export interface LowOrder { id: string; lots: { lot: string; crop: Crop; kg: number; price: number }[]; placed: number; at: number; deliver: number }
export interface Rule { on: string[]; own: string[]; size: string; tol: number; photos: string[] }
export interface Place { name: string; address: string; pin: string; phone: string }
export interface Cart { qty: Partial<Record<Crop, number>>; low: Record<string, number>; deliver: number; place: number; note: string; terms: number; over: Partial<Record<Crop, Rule>> }

export type ChatVars = Record<string, string | number>
export type ChatItem =
  | { t: 'day'; d: number }
  | { t: 'bot'; n: string; v: ChatVars; d: number; at: number; done?: boolean; free?: [string, string, string]; who?: string }
  | { t: 'me'; n: string; j: number; v: ChatVars; d: number; at: number; voice?: boolean }
  | { t: 'ask'; q: string; d: number; at: number; voice?: boolean; free?: [string, string, string] }
export interface Farmchat { items: ChatItem[]; /** Waiting to be shown, one after the other */ queue: ChatItem[]; kg: number; upto: number; opened?: boolean; plans: Record<string, { a: number; e: number; kg: number }>; flags: string[]; beans: boolean }

export interface Question { id: string; farmer: Farmer; about: string; status: '' | 'keep' | 'change' | 'meera'; reason: string; meera?: string; day: number; /** Good kilos before the change */ was?: number }
export interface Reply { text: string; day: number; at: number; voice?: boolean; note: string }
export interface Person { name: string; role: string; where: string; invited?: boolean }
export interface Loan { id: string; lender: string; amount: number; left: number; rate: number; against: string; start: number; due: string; monthly: number; /** A loan against one contract: when it is paid back, and the interest */ back?: number; cost?: number }
export interface Planting { farm: string; crop: string; from: number; to: number; kg: number; planted: string }

export type SurveyHow = 'In the app' | 'By phone' | 'On a visit'

export interface Data {
  v: number
  day: number; clock: number
  /** When this run of the demo started. Two tabs with different runs do not mix. */
  run: string
  orders: Record<string, Order>
  loads: Load[]
  lots: Lot[]
  lows: LowOrder[]
  cart: Cart
  rules: Partial<Record<Crop, Rule>>
  places: Place[]
  trips: Record<string, true>
  /** What goes wrong on a trip, by day */
  trouble: Record<number, { kind: '' | 'late' | 'away' | 'van' | 'del'; min?: number; fix?: string }>
  ideas: { early: '' | 'asked' | 'yes' | 'no'; monday: '' | 'asked' | 'yes' }
  tiles: Record<string, boolean>
  chat: Farmchat
  lang: 0 | 1 | 2
  voice: boolean
  replies: Record<string, Reply[]>
  questions: Question[]
  splits: Record<string, { q: number[]; ok: boolean }>
  cash: { amartLate: boolean; fresh: '' | 'asked' | 'today' | 'week' | 'dispute'; lateFarm: boolean }
  loans: Loan[]
  people: Person[]
  planting: Planting[]
  crops: Record<string, string>
  /** Farms that have answered this month’s survey */
  survey: Record<string, { day: number; how: SurveyHow }>
  /** The longest time each buyer may take to pay, in days */
  credit: Record<BuyerId, number>
  invoiceQ: Record<string, { about: string; text: string; day: number; answer?: string }>
  wants: string[]
  farmsAdded: { name: string; village: string; crops: string[]; phone: 'app' | 'basic' }[]
  signedIn: Partial<Record<Role, boolean>>
  seen: Partial<Record<Role, boolean>>
  /** How many messages of a conversation someone has opened, by role, order and conversation */
  read?: Record<string, number>
  /** What the demo filled in while moving to another day */
  filled: { who: string; text: string }[]
  /** Which story the demo bar is guiding */
  guide: '' | 'a' | 'b'
  call: string
}
