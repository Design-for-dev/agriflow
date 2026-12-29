import { BUYERS, CENTRES, CENTRE_IDS, CENTRE_SHORT, CROPS, transport, type BuyerId, type CentreId, type Crop } from '@/data/story'
import { and, cap, day, inr, kg, low, range, sum } from './format'

/** o = another centre, l = part later, b = a substitute, x = send less */
export type Mode = 'o' | 'l' | 'b' | 'x'
export type BuyerAnswer = '' | 'yes' | 'no' | 'nopay' | 'less' | 'swap' | 'day'
export interface Pick { m: Mode; a: Record<string, number> }
export interface PlanState {
  c: CentreId
  /** Meera chose the main centre herself. Until then `c` is only the suggestion. */
  main?: boolean
  /** The most the main centre gives, per item, when Meera spreads a crop over centres */
  cap?: Record<number, number>
  picks: Record<number, Pick>
  /** How much of the extra cost the buyer is asked to pay, per item */
  ask: Record<number, number | null>
  sent: '' | 'buyer' | 'centre'
  ans: BuyerAnswer
  /** The co-op accepted the buyer's other idea */
  accepted?: boolean
  altDay?: number
  swap?: Crop
  draft: string | null
  go: boolean
}
export const newPlan = (c: CentreId): PlanState => ({ c, picks: {}, ask: {}, sent: '', ans: '', draft: null, go: false })

export interface Item { crop: Crop; kg: number; price: number; farm: number }
export type Slots = Record<CentreId, number[]>
export interface Sheet {
  id: string; buyer: BuyerId; items: Item[]; suggested: CentreId; kind: 'choose' | 'fix' | 'asked' | 'done'
  /** The day asked for, and the two later harvests */
  days: [number, number, number]; ranges: [[number, number], [number, number]]
  /** The agreed delivery day. Can move if the buyer asks. */
  deliver: number
  free: Slots; l1: Slots; l2: Slots
  sub: { name: string; crop: Crop; price: number; farm: number; centre: CentreId } | null
  transportPaid?: number
  before: string
}
export interface Part { day: number; from: CentreId; via?: CentreId; later?: boolean; items: { crop: string; kg: number; index: number }[]; cost: number }
export interface Job { centre: CentreId; lead: boolean; steps: { by: number; what: string; detail: string }[]; collect: { crop: Crop; kg: number }[]; receive: { from: CentreId; crop: Crop; kg: number }[]; bringTo?: CentreId; later: { day: number; crop: Crop; kg: number }[]; pickup: number }

export function plan(O: Sheet, s: PlanState) {
  const B = BUYERS[O.buyer].name
  const IT = O.items
  const K = [...CENTRE_IDS].sort((a, b) => BUYERS[O.buyer].dist[a].km - BUYERS[O.buyer].dist[b].km)
  const near = K[0]
  const cost = (k: CentreId) => transport(O.buyer, k)
  const slotDay: Record<string, number> = { l1: O.days[1], l2: O.days[2] }
  const slotRange: Record<string, string> = { l1: range(...O.ranges[0]), l2: range(...O.ranges[1]) }
  const cname = (k: CentreId) => CENTRES[k].name + ' centre'

  const own = (c: CentreId, i: number) => Math.min(O.free[c][i], c === s.c ? s.cap?.[i] ?? Infinity : Infinity)
  const miss = (c: CentreId, i: number) => Math.max(0, IT[i].kg - own(c, i))
  const has = (c: CentreId, i: number, m: Mode, k: string): number =>
    m === 'o' ? O.free[k as CentreId][i] : m === 'b' ? miss(c, i) : (k === 'l1' ? O.l1 : O.l2)[c][i]
  const sources = (c: CentreId, i: number, m: Mode): string[] =>
    (m === 'o' ? K.filter((k) => k !== c) : m === 'l' ? ['l1', 'l2'] : m === 'b' ? ['sub'] : []).filter((k) => has(c, i, m, k) > 0)
  const fill = (c: CentreId, i: number, m: Mode) => {
    let r = miss(c, i)
    const a: Record<string, number> = {}
    sources(c, i, m).forEach((k) => { a[k] = Math.min(r, has(c, i, m, k)); r -= a[k] })
    return a
  }
  const best = (c: CentreId, i: number): Mode => {
    const need = miss(c, i)
    if (sum(Object.values(fill(c, i, 'o'))) >= need) return 'o'
    return sum(Object.values(fill(c, i, 'l'))) >= need ? 'l' : 'o'
  }
  const pickOf = (i: number): Pick => s.picks[i] ?? { m: best(s.c, i), a: fill(s.c, i, best(s.c, i)) }
  const short = IT.map((_, i) => i).filter((i) => miss(s.c, i) > 0)
  const base = IT.map((x, i) => Math.min(x.kg, own(s.c, i)))
  const subCost = O.sub ? (O.sub.centre === s.c && sum(base) > 0 ? 0 : cost(O.sub.centre)) : 0

  // Extra trips, shared between the items that use them
  const extra = short.filter((i) => ['l', 'o', 'b'].includes(pickOf(i).m) && sum(Object.values(pickOf(i).a)) > 0)
  const trips = (i: number) => Object.keys(pickOf(i).a).filter((k) => pickOf(i).a[k] > 0)
  const tripCost = (i: number, k: string) => { const m = pickOf(i).m; return m === 'l' ? cost(s.c) : m === 'o' ? cost(k as CentreId) : subCost }
  const allCost = (i: number) => !extra.includes(i) ? 0 : Math.round(trips(i).reduce((x, k) => x + tripCost(i, k) / extra.filter((j) => pickOf(j).m === pickOf(i).m && pickOf(j).a[k] > 0).length, 0))
  const noTrip = sum(base) ? 0 : cost(s.c)
  const share = (i: number) => Math.max(0, allCost(i) - Math.round(noTrip / (extra.length || 1)))
  const askOf = (i: number) => (s.ask[i] == null || !extra.includes(i) ? 0 : Math.min(s.ask[i]!, share(i)))
  const asked = sum(extra.map(askOf))

  const agreed = s.sent === 'buyer' && (s.ans === 'yes' || s.ans === 'less' || !!s.accepted)
  const begun = s.sent === 'centre' || (agreed && s.go)

  // Delivery plan
  const parts: Part[] = []
  const P = short.map((i) => [i, pickOf(i)] as const)
  const add = (p: Part) => { if (p.items.length) parts.push(p) }
  add({ day: O.deliver, from: s.c, items: base.map((q, i) => ({ crop: IT[i].crop, kg: q, index: i })).filter((x) => x.kg), cost: cost(s.c) })
  K.forEach((k) => add({ day: O.deliver, from: k, via: sum(base) ? s.c : undefined, items: P.filter(([, p]) => p.m === 'o' && p.a[k] > 0).map(([i, p]) => ({ crop: IT[i].crop, kg: p.a[k], index: i })), cost: cost(k) }))
  P.filter(([, p]) => p.m === 'b').forEach(([i, p]) => add({ day: O.deliver, from: O.sub!.centre, items: [{ crop: O.sub!.name, kg: sum(Object.values(p.a)), index: i }], cost: subCost }))
  ;(['l1', 'l2'] as const).forEach((k) => add({ day: slotDay[k], from: s.c, later: slotDay[k] !== O.deliver, items: P.filter(([, p]) => p.m === 'l' && p.a[k] > 0).map(([i, p]) => ({ crop: IT[i].crop, kg: p.a[k], index: i })), cost: cost(s.c) }))
  if (O.transportPaid && parts[0]) parts[0].cost = O.transportPaid
  const transportTotal = sum(parts.map((p) => p.cost))
  const gone = P.filter(([i, p]) => miss(s.c, i) > sum(Object.values(p.a))).map(([i, p]) => ({ crop: IT[i].crop, kg: miss(s.c, i) - sum(Object.values(p.a)), index: i }))

  // Money
  const full = sum(IT.map((x) => x.kg * x.price))
  let pay = 0, farm = 0
  IT.forEach((x, i) => {
    const p = miss(s.c, i) ? pickOf(i) : { m: 'x' as Mode, a: {} }
    const n = sum(Object.values(p.a))
    pay += base[i] * x.price + n * (p.m === 'b' ? O.sub!.price : x.price)
    farm += base[i] * x.farm + n * (p.m === 'b' ? O.sub!.farm : x.farm)
  })
  const extraAgreed = s.ans === 'yes' ? asked : 0
  const keep = pay + extraAgreed - farm - transportTotal
  const plain = sum(IT.map((x) => x.kg * (x.price - x.farm))) - cost(s.c)

  // What changes for the buyer
  const changed = P.filter(([i, p]) => ((p.m === 'l' || p.m === 'b') && sum(Object.values(p.a)) > 0) || miss(s.c, i) > sum(Object.values(p.a)))
  const change = changed.length > 0 || asked > 0
  const line = changed.map(([i, p]) => {
    const a = p.a, now = base[i] + (p.m === 'o' ? sum(Object.values(a)) : 0), l: string[] = [], n = low(IT[i].crop)
    if (now) l.push(`${kg(now)} on ${day(O.deliver)}`)
    if (p.m === 'l') (['l1', 'l2'] as const).forEach((k) => { if (a[k] > 0) l.push(`${kg(a[k])} on ${day(slotDay[k])}`) })
    if (p.m === 'b') l.push(`${kg(sum(Object.values(a)))} of ${O.sub!.name} instead`)
    const g = miss(s.c, i) - sum(Object.values(a))
    return !l.length ? `We can’t supply the ${kg(IT[i].kg)} of ${n}.` : `You asked for ${kg(IT[i].kg)} of ${n}. We can send ${and(l)}${g ? `, but not the other ${kg(g)}` : ''}.`
  }).join(' ')
  const lateCost = sum(extra.filter((i) => pickOf(i).m === 'l').map(share))
  const askWords = and([...new Set(extra.filter(askOf).map((i) => pickOf(i).m === 'l' ? 'delivering part of it later' : 'bringing part of it from another centre'))])
  const message = s.draft ?? (!changed.length
    ? `We can supply all of your order ${O.id} on ${day(O.deliver)}. But ${askWords} costs us more. Can you pay ${inr(asked)} extra for it? The rest of your price stays as agreed.`
    : `We can supply your order ${O.id}, with ${changed.length > 1 ? 'some changes' : 'one change'}. ${line}${asked ? ` ${cap(askWords)} costs us more. Can you pay ${inr(asked)} extra for it? The rest of your price stays as agreed.` : lateCost ? ' We will pay for the extra delivery. Your price stays as agreed.' : ' The price per kg stays as agreed.'} Is this OK? You can also suggest another day.`)

  // Jobs for the centres. Told only after Start collection.
  const jobs = (): Job[] => {
    const pickup = O.deliver - 1
    const own = base.map((q, i) => ({ crop: IT[i].crop, kg: q })).filter((x) => x.kg)
    const part: Partial<Record<CentreId, { crop: Crop; kg: number }[]>> = {}
    P.forEach(([i, p]) => {
      if (p.m === 'o') for (const k of K) if (p.a[k] > 0) (part[k] ??= []).push({ crop: IT[i].crop, kg: p.a[k] })
      if (p.m === 'b' && sum(Object.values(p.a)) > 0) {
        const q = { crop: O.sub!.crop, kg: sum(Object.values(p.a)) }
        if (O.sub!.centre === s.c) own.push(q); else (part[O.sub!.centre] ??= []).push(q)
      }
    })
    const lead = own.length ? s.c : K.find((k) => part[k]) ?? s.c
    if (part[lead]) { own.push(...part[lead]!); delete part[lead] }
    const helpers = K.filter((k) => part[k])
    const list = (l: { crop: string; kg: number }[]) => and(l.map((x) => `${kg(x.kg)} ${low(x.crop)}`))
    const later = (['l1', 'l2'] as const).flatMap((k) => P.filter(([, p]) => p.m === 'l' && p.a[k] > 0).map(([i, p]) => ({ day: slotDay[k], crop: IT[i].crop, kg: p.a[k] })))
    const out: Job[] = []
    if (own.length || helpers.length) {
      const steps: Job['steps'] = []
      if (own.length) steps.push({ by: pickup, what: 'Collect from farms', detail: list(own) })
      helpers.forEach((k) => steps.push({ by: pickup, what: `Receive from ${cname(k)}`, detail: list(part[k]!) }))
      steps.push({ by: O.deliver, what: `Deliver to ${B}`, detail: `Everything in one delivery${O.before}` })
      if (lead === s.c) later.forEach((x) => steps.push({ by: x.day, what: `Deliver to ${B}`, detail: list([x]) }))
      out.push({ centre: lead, lead: true, steps, collect: own, receive: helpers.flatMap((k) => part[k]!.map((x) => ({ from: k, ...x }))), later: lead === s.c ? later : [], pickup })
    }
    helpers.forEach((k) => out.push({ centre: k, lead: false, bringTo: lead, collect: part[k]!, receive: [], later: [], pickup, steps: [{ by: pickup, what: 'Collect from farms', detail: list(part[k]!) }, { by: pickup, what: `Bring it to ${cname(lead)}`, detail: 'It joins the rest of the order there' }] }))
    return out
  }
  const JB = jobs()

  // Stock set aside for this order once it has started
  const holds: { centre: CentreId; slot: 0 | 1 | 2; crop: Crop; kg: number; index: number }[] = []
  base.forEach((q, i) => { if (q) holds.push({ centre: s.c, slot: 0, crop: IT[i].crop, kg: q, index: i }) })
  P.forEach(([i, p]) => Object.keys(p.a).forEach((k) => {
    if (!p.a[k]) return
    if (p.m === 'o') holds.push({ centre: k as CentreId, slot: 0, crop: IT[i].crop, kg: p.a[k], index: i })
    if (p.m === 'l') holds.push({ centre: s.c, slot: k === 'l1' ? 1 : 2, crop: IT[i].crop, kg: p.a[k], index: i })
    if (p.m === 'b') holds.push({ centre: O.sub!.centre, slot: 0, crop: O.sub!.crop, kg: p.a[k], index: i })
  }))

  const words = (i: number, p: Pick) => {
    const l = sources(s.c, i, p.m).filter((k) => p.a[k] > 0).map((k) => p.m === 'o' ? `${kg(p.a[k])} from ${cname(k as CentreId)}` : p.m === 'b' ? `${kg(p.a[k])} of ${O.sub!.name} instead` : `${kg(p.a[k])} on ${day(slotDay[k])}`)
    const r = miss(s.c, i) - sum(Object.values(p.a))
    if (r) l.push(`${kg(r)} not supplied`)
    return and(l)
  }
  const usual = (k: CentreId, i: number) => {
    const f = O.free[k][i], q = Math.min(f, IT[i].kg), rate = CROPS[IT[i].crop].short + CENTRE_SHORT[k], n = Math.round((q * rate) / 100)
    return { rate, kg: n, none: !f, covered: f - IT[i].kg >= n }
  }
  const cover = (k: CentreId) => IT.filter((_, i) => !miss(k, i)).length

  return {
    B, K, near, cost, miss, has, sources, fill, best, pickOf, short, base, share, askOf, asked, trips, allCost,
    parts, transportTotal, gone, full, pay, farm, extraAgreed, keep, plain, changed: changed.map(([i]) => i), change, message, lateCost,
    jobs: JB, holds, words, usual, cover, agreed, begun, slotDay, slotRange, cname, subCost,
    kgTotal: sum(IT.map((x) => x.kg)), kgPlanned: sum(parts.flatMap((p) => p.items.map((x) => x.kg))),
  }
}
export type Plan = ReturnType<typeof plan>
