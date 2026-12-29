import { BUYERS, CASH, CASH_NOW, CENTRES, CENTRE_IDS, CROPS, FARM_CAN, LOW_PRICE, ROUTE, SUPPLY, WEEK_START, type CentreId, type Crop, type Farmer, type Role } from '@/data/story'
import { plan, type Plan, type Sheet, type Slots } from '@/lib/planner'
import { day as fday, kg as fkg, low, sum } from '@/lib/format'
import type { Data, FarmLine, Load, Order } from './types'

export const weekOf = (d: number) => { let w = 0; WEEK_START.forEach((s, i) => { if (d >= s) w = i }); return w }
export const orderIds = (d: Data) => Object.keys(d.orders)
const crops = Object.keys(CROPS) as Crop[]

/** Only saved states are remembered. A copy that is still being changed is always worked out again. */
export const saved = new WeakSet<Data>()
type Hold = { order: string; centre: CentreId; week: number; crop: Crop; kg: number }
const STATIC: Hold[] = [
  { order: '1055', centre: 's', week: 1, crop: 'Potatoes', kg: 140 },
  { order: '1052', centre: 'e', week: 1, crop: 'Carrots', kg: 90 },
  { order: '1053', centre: 's', week: 1, crop: 'Green chillies', kg: 25 },
  { order: '1051', centre: 'n', week: 1, crop: 'Onions', kg: 200 },
]
const holdCache = new WeakMap<Data, Hold[]>()
export function holds(d: Data): Hold[] {
  const hit = saved.has(d) ? holdCache.get(d) : undefined
  if (hit) return hit
  const out: Hold[] = [...STATIC]
  for (const o of Object.values(d.orders)) {
    if (!isBegun(o)) continue
    const p = plan(sheet(d, o, out.filter((h) => h.order !== o.id)), o.plan)
    p.holds.forEach((h) => { if (!STATIC.some((s) => s.order === o.id && s.centre === h.centre && s.crop === h.crop && h.slot === 0)) out.push({ order: o.id, centre: h.centre, week: weekOf(o.asked) + h.slot, crop: h.crop, kg: h.kg }) })
  }
  if (saved.has(d)) holdCache.set(d, out)
  return out
}
export const isBegun = (o: Order) => o.plan.sent === 'centre' || (o.plan.sent === 'buyer' && o.plan.go)
export const supply = (c: CentreId, crop: Crop, w: number) => SUPPLY[c][crop]?.[w] ?? 0
export const heldBy = (d: Data, c: CentreId, crop: Crop, w: number, not?: string) => holds(d).filter((h) => h.centre === c && h.crop === crop && h.week === w && h.order !== not)
export const freeAt = (d: Data, c: CentreId, crop: Crop, w: number, not?: string) => Math.max(0, supply(c, crop, w) - sum(heldBy(d, c, crop, w, not).map((h) => h.kg)))

const sheetCache = new WeakMap<Data, Map<string, Sheet>>()
export function sheet(d: Data, o: Order, given?: Hold[]): Sheet {
  if (!given && !saved.has(d)) return sheet(d, o, holds(d))
  if (!given) { const m = sheetCache.get(d) ?? new Map<string, Sheet>(); sheetCache.set(d, m); const hit = m.get(o.id); if (hit) return hit; const s = sheet(d, o, holds(d)); m.set(o.id, s); return s }
  const w = weekOf(o.asked)
  const slot = (k: number): Slots => Object.fromEntries(CENTRE_IDS.map((c) => [c, o.lines.map((l) => {
    const all = SUPPLY[c][l.crop]?.[w + k] ?? 0
    return Math.max(0, all - sum(given.filter((h) => h.order !== o.id && h.centre === c && h.crop === l.crop && h.week === w + k).map((h) => h.kg)))
  })])) as Slots
  const free = slot(0)
  // Once farms have answered for a running order, what they promised is what the centre has.
  if (o.id === '1042') { free.n[0] = promised(o, 'Tomatoes'); free.g[0] = 60; free.p[0] = 40; free.e[0] = 0; free.s[0] = 0 }
  const l1 = slot(1), l2 = slot(2)
  if (o.id === '1042') { l1.n[0] = 100; l1.g[0] = 120; l1.p[0] = 80; l2.n[0] = 80; l2.g[0] = 90; l2.p[0] = 60 }
  const next = (k: number) => WEEK_START[Math.min(w + k, 4)]
  const d1 = o.asked === 15 ? 22 : next(1) + 4, d2 = o.asked === 15 ? 29 : next(2) + 4
  return {
    id: o.id, buyer: o.buyer, items: o.lines.map((l) => ({ crop: l.crop, kg: l.kg, price: l.price, farm: l.farm })), suggested: o.centre, kind: o.kind,
    days: [o.asked, d1, d2], ranges: [[next(1), next(1) + 6], [next(2), next(2) + 6]], deliver: o.deliver, free, l1, l2,
    sub: o.id === '1056' ? { name: 'cabbage', crop: 'Cabbage', price: 18, farm: 12, centre: 's' } : null,
    transportPaid: o.transportPaid, before: ', before 9 am',
  }
}
const planCache = new WeakMap<Data, Map<string, Plan>>()
export function planOf(d: Data, id: string): Plan {
  if (!saved.has(d)) return plan(sheet(d, d.orders[id]), d.orders[id].plan)
  const m = planCache.get(d) ?? new Map<string, Plan>(); planCache.set(d, m)
  const hit = m.get(id); if (hit) return hit
  const p = plan(sheet(d, d.orders[id]), d.orders[id].plan); m.set(id, p); return p
}

/* ---------- one order ---------- */
export const collectDay = (o: Order) => o.pick ?? o.deliver - 1
export const buyerOf = (o: Order) => BUYERS[o.buyer].name
export const linesFor = (o: Order, crop?: Crop) => o.farms.filter((f) => (!crop || f.crop === crop) && !(f.backup && !f.called))
export const promised = (o: Order, crop: Crop) => sum(linesFor(o, crop).filter((f) => f.ans === 'yes').map((f) => f.kg))
export const loadsOf = (d: Data, id: string) => d.loads.filter((l) => l.order === id)
export const loadFor = (d: Data, id: string, f: FarmLine) => {
  const same = d.orders[id].farms.filter((x) => x.farm === f.farm && x.crop === f.crop), i = same.indexOf(f)
  return d.loads.filter((l) => l.order === id && l.farm === f.farm && l.crop === f.crop)[i]
}
export const good = (l: Load) => l.weighed - l.bad

/** What Mhasrul's own farms have to give for this order. */
export function needHere(d: Data, o: Order): { crop: Crop; kg: number }[] {
  if (o.id === '1042' && isBegun(o)) { const job = planOf(d, o.id).jobs.find((j) => j.centre === 'n'); return job ? job.collect : o.lines.map((l) => ({ crop: l.crop, kg: l.kg })) }
  if (isBegun(o)) return planOf(d, o.id).jobs.find((j) => j.centre === 'n')?.collect ?? []
  return o.centre === 'n' && o.started ? o.lines.map((l) => ({ crop: l.crop, kg: l.kg })) : []
}
export const jobHere = (d: Data, o: Order) => (isBegun(o) ? planOf(d, o.id).jobs.find((j) => j.centre === 'n') : undefined)
export function shorts(d: Data, o: Order) {
  if (!o.accepted) return []
  return needHere(d, o).map(({ crop, kg }) => {
    const got = sum(linesFor(o, crop).filter((f) => f.ans !== 'no').map((f) => { const l = loadFor(d, o.id, f); return l ? good(l) : f.kg }))
    return { crop, kg: Math.max(0, kg - got) }
  }).filter((x) => x.kg > 0)
}
export const waiting = (o: Order) => linesFor(o).filter((f) => f.told && !f.ans && f.kg > 0)
export const farmsSaidYes = (d: Data, o: Order) => !!o.accepted && !waiting(o).length && !shorts(d, o).length && linesFor(o).some((f) => f.ans === 'yes')
export const shareReady = (d: Data, o: Order) => o.id in d.splits && !d.splits[o.id].ok

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'new' | 'done'
export interface Status { label: string; tone: Tone; step: number; group: 'need' | 'wait' | 'track' | 'done' }
/** One list of status words for every role. */
export function statusOf(d: Data, id: string, role: Role = 'coop'): Status {
  const o = d.orders[id], p = o.plan
  const open = o.rejects.filter((r) => !r.decision)
  if (o.buyerPaid) return { label: 'Paid', tone: 'done', step: 7, group: 'done' }
  if (o.received) {
    const r = sum(open.map((x) => x.kg))
    if (r && role !== 'buyer') return { label: `${fkg(r)} rejected`, tone: 'bad', step: 6, group: 'need' }
    if (r) return { label: `${fkg(r)} rejected`, tone: 'warn', step: 6, group: 'done' }
    return { label: 'Delivered', tone: 'ok', step: 6, group: 'done' }
  }
  if (o.left != null && o.deliver === d.day) return { label: 'On its way', tone: 'info', step: 5, group: 'track' }
  if (o.collected != null) return { label: 'Collected', tone: 'ok', step: 5, group: 'track' }
  const begun = isBegun(o)
  if (!begun && p.sent === 'buyer') {
    if (!p.ans) return { label: role === 'buyer' ? 'Waiting for your reply' : 'Waiting for the buyer', tone: role === 'buyer' ? 'warn' : 'info', step: 1, group: role === 'buyer' ? 'need' : 'wait' }
    if (role === 'buyer') return { label: 'Asking farms', tone: 'info', step: 1, group: 'wait' }
    return { label: planOf(d, id).agreed ? 'Buyer agreed' : 'Buyer answered', tone: planOf(d, id).agreed ? 'ok' : 'warn', step: 1, group: 'need' }
  }
  if (!o.started && !begun) return { label: role === 'buyer' ? 'Requested' : 'New request', tone: 'new', step: 1, group: 'need' }
  if (o.kind === 'fix' && !begun && o.centre !== 'n') {
    if (role === 'buyer') return { label: 'Asking farms', tone: 'info', step: 2, group: 'wait' }
    const m = planOf(d, id), n = sum(m.short.map((i) => m.miss(o.plan.c, i)))
    return m.base.every((x) => !x) ? { label: 'Not ready in time', tone: 'bad', step: 2, group: 'need' } : { label: `${fkg(n)} short`, tone: 'bad', step: 2, group: 'need' }
  }
  if (!runsHere(d, o)) {
    const at = begun ? (o.started?.day ?? o.placed) : o.placed
    const sure = d.day >= Math.min(o.asked - 6, at + 3) && id !== '1053' || (id === '1053' && d.day >= 15)
    return sure ? { label: 'Confirmed', tone: 'ok', step: d.day >= o.deliver - 3 ? 4 : 3, group: 'track' } : { label: 'Asking farms', tone: 'info', step: 2, group: 'wait' }
  }
  if (!o.accepted) return role === 'centre' ? { label: 'New request', tone: 'new', step: 2, group: 'need' } : { label: 'Asking farms', tone: 'info', step: 2, group: 'wait' }
  if (shareReady(d, o)) return { label: 'Asking farms', tone: role === 'centre' ? 'warn' : 'info', step: 2, group: role === 'centre' ? 'need' : 'wait' }
  const s = shorts(d, o)
  if (s.length && role !== 'buyer') return { label: `${fkg(sum(s.map((x) => x.kg)))} short`, tone: 'bad', step: 2, group: 'need' }
  if (s.length && o.confirmedAt) return { label: `Finding ${fkg(sum(s.map((x) => x.kg)))} more`, tone: 'warn', step: 3, group: 'wait' }
  if (s.length || waiting(o).length) return { label: 'Asking farms', tone: 'info', step: 2, group: 'wait' }
  return { label: 'Confirmed', tone: 'ok', step: o.check2 ? 4 : 3, group: 'track' }
}
export const runsHere = (d: Data, o: Order) => (isBegun(o) ? planOf(d, o.id).jobs.some((j) => j.centre === 'n') : o.centre === 'n')

/** Steps every role shares. Each role sees only its own part. */
/** Two days after delivery, and never on a weekend. */
export const payFarmsDay = (o: Order) => { const n = o.deliver + 2, t = new Date(2027, 0, n).getDay(); return t === 0 ? n + 1 : t === 6 ? n + 2 : n }
export const termsOf = (o: Order) => o.terms ?? 14
export const payDay = (o: Order) => o.deliver + termsOf(o)
export const confirmBy = (o: Order) => Math.max(o.deliver - 6, o.placed + 1)
export interface Step { key: string; name: string; when: string }
export function stepsOf(d: Data, id: string, role: Role): { steps: Step[]; at: number } {
  const o = d.orders[id], st = statusOf(d, id, role), begun = isBegun(o) || !!o.started
  const done = (n: number) => (n === d.day ? 'Today' : fday(n))
  const all: Record<string, Step> = {
    ordered: { key: 'ordered', name: 'Ordered', when: done(o.placed) },
    centre: { key: 'centre', name: 'Centre chosen', when: begun ? done(o.started?.day ?? o.placed) : o.plan.sent === 'buyer' ? 'Waiting for the buyer' : 'Choose now' },
    yes: { key: 'yes', name: role === 'buyer' ? 'Confirmed' : 'Farms say yes', when: st.step >= 3 ? (o.confirmedAt ? done(o.confirmedAt.day) : role === 'buyer' ? 'Yes' : 'All said yes') : `By ${fday(confirmBy(o))}` },
    check: { key: 'check', name: 'Two-day check', when: fday(o.deliver - 3) },
    collected: { key: 'collected', name: 'Collected', when: o.collected ? done(o.collected) : fday(collectDay(o)) },
    delivered: { key: 'delivered', name: 'Delivered', when: o.received ? done(o.received.day) : o.left != null && o.deliver === d.day ? 'About 8:25 am' : fday(o.deliver) },
    signed: { key: 'signed', name: 'Contract signed', when: o.signed ? done(o.received?.day ?? o.deliver) : 'After the check' },
    farms: { key: 'farms', name: 'Farms paid', when: o.farmsPaid ? done(o.farmsPaid) : fday(payFarmsDay(o)) },
    paid: { key: 'paid', name: role === 'buyer' ? 'Paid' : 'Buyer contract paid', when: o.buyerPaid ? done(o.buyerPaid) : `By ${fday(payDay(o))}` },
  }
  const now = (): string => {
    if (o.buyerPaid) return 'end'
    if (o.received) return role === 'buyer' ? (o.signed ? 'paid' : 'signed') : role === 'centre' ? 'end' : o.farmsPaid ? 'paid' : 'farms'
    if (o.collected != null) return 'delivered'
    if (st.step >= 4) return 'collected'
    if (st.step >= 3) return role === 'buyer' ? 'collected' : 'check'
    return begun ? 'yes' : role === 'buyer' ? 'yes' : 'centre'
  }
  const keys = role === 'coop' ? ['ordered', 'centre', 'yes', 'check', 'collected', 'delivered', 'farms', 'paid'] : role === 'buyer' ? ['ordered', 'yes', 'collected', 'delivered', 'signed', 'paid'] : ['yes', 'check', 'collected', 'delivered']
  const steps = keys.map((k) => all[k]), i = keys.indexOf(now())
  return { steps, at: i < 0 ? steps.length : i }
}

/* ---------- money ---------- */
export function orderMoney(d: Data, id: string) {
  const o = d.orders[id], p = planOf(d, id)
  const rejected = sum(Object.entries(o.arrival).filter(([, a]) => a?.state === 'bad').map(([c, a]) => a!.kg * (o.lines.find((l) => l.crop === c)?.price ?? 0)))
  const doneKind = o.kind === 'done'
  const buyer = (doneKind ? p.full : p.pay + p.extraAgreed) - rejected
  const farm = doneKind ? sum(o.lines.map((l) => l.kg * l.farm)) : p.farm
  const trans = o.transportPaid ?? p.transportTotal
  return { buyer, farm, transport: trans, keep: buyer - farm - trans, rejected }
}
/** The first delivery: what the van brings on the main day. */
export function onVan(d: Data, id: string): { crop: Crop; kg: number; price: number; checks: string[]; tol: number }[] {
  const o = d.orders[id], p = planOf(d, id)
  const main = p.parts.filter((x) => !x.later)
  if (id === '1042' && !isBegun(o) && o.farms.length) { const l = o.lines[0]; return [{ crop: l.crop, kg: Math.min(l.kg, sum(linesFor(o).filter((f) => f.ans === 'yes').map((f) => { const x = loadFor(d, id, f); return x ? good(x) : f.kg }))), price: l.price, checks: l.checks, tol: l.tol }] }
  return o.lines.map((l, i) => {
    const planned = sum(main.flatMap((x) => x.items.filter((y) => y.index === i).map((y) => y.kg)))
    const s = shorts(d, o).find((x) => x.crop === l.crop)
    return { crop: l.crop, kg: Math.max(0, planned - (s?.kg ?? 0)), price: l.price, checks: l.checks, tol: l.tol }
  }).filter((x) => x.kg > 0)
}
export const laterParts = (d: Data, id: string) => planOf(d, id).parts.filter((p) => p.later)
export interface Invoice { id: string; order: string; day: number; due: number; lines: { crop: string; kg: number; price: number }[]; extra: number; rejected: { crop: string; kg: number; why: string }[]; total: number; paid: number | null; signed: string }
/** What A.Mart owes for all of December, on one bill. */
export const BILL = 'INV-DEC'
export function invoicesOf(d: Data, buyer = 'amart'): Invoice[] {
  const out: Invoice[] = []
  if (buyer === 'amart') { const pays = d.cash.amartLate ? 27 : 20; out.push({ id: BILL, order: '', day: 6, due: 20, lines: [{ crop: 'All December orders', kg: 7500, price: 28 }], extra: 0, rejected: [], total: 210000, paid: d.day >= pays ? pays : null, signed: BUYERS.amart.name }) }
  for (const o of Object.values(d.orders)) {
    if (o.buyer !== buyer) continue
    if (o.received && o.signed) {
      const rejected = Object.entries(o.arrival).filter(([, a]) => a?.state === 'bad').map(([crop, a]) => ({ crop, kg: a!.kg, why: a!.why }))
      const lines = onVan(d, o.id).map((l) => ({ crop: l.crop as string, kg: l.kg - (rejected.find((r) => r.crop === l.crop)?.kg ?? 0), price: l.price })).filter((l) => l.kg > 0)
      const extra = planOf(d, o.id).extraAgreed
      out.push({ id: `INV-${o.id}-1`, order: o.id, day: o.received.day, due: payDay(o), lines, extra, rejected, total: sum(lines.map((l) => l.kg * l.price)) + extra, paid: o.buyerPaid, signed: o.signed })
    }
    laterParts(d, o.id).forEach((p, i) => {
      if (!isBegun(o) || d.day < p.day) return
      const lines = p.items.map((x) => ({ crop: x.crop, kg: x.kg, price: o.lines[x.index].price }))
      out.push({ id: `INV-${o.id}-${i + 2}`, order: o.id, day: p.day, due: p.day + termsOf(o), lines, extra: 0, rejected: [], total: sum(lines.map((l) => l.kg * l.price)), paid: null, signed: o.signed })
    })
  }
  if (buyer === 'amart') d.lows.forEach((l) => { if (d.day >= l.deliver) { const lines = l.lots.map((x) => ({ crop: `${x.crop}, second quality`, kg: x.kg, price: x.price })); out.push({ id: `INV-${l.id}`, order: l.id, day: l.deliver, due: l.deliver + 14, lines, extra: 0, rejected: [], total: sum(lines.map((x) => x.kg * x.price)), paid: d.day >= l.deliver + 14 ? l.deliver + 13 : null, signed: BUYERS.amart.name }) } })
  return out.sort((a, b) => b.day - a.day || b.id.localeCompare(a.id))
}

/** Cash by day. Used by the Overview, Money and the check on every new order. */
export function ledger(d: Data, not?: string) {
  const late = d.cash.amartLate, fresh = d.cash.fresh
  const rows = CASH.map((r) => {
    if (r.id === 'amart20' && late) return { ...r, day: 27, what: `${BUYERS.amart.name} pays, 7 days late` }
    if (r.id === 'fresh-late') {
      if (fresh === 'week') return { ...r, day: 20, what: 'FreshMart Grocers pays, on the new day' }
      if (fresh === 'dispute') return { ...r, day: 99, what: 'FreshMart Grocers disagrees with the amount' }
    }
    return r
  })
  d.loans.filter((l) => l.back).forEach((l) => { const back = late && l.back === 20 ? 27 : l.back!; rows.push({ id: l.id, day: l.start, what: `New loan from ${l.lender}`, in: l.amount }, { id: l.id + 'b', day: back, what: `Pay back ${l.lender}, with interest`, loan: l.amount + (l.cost ?? 0) }) })
  for (const o of Object.values(d.orders)) {
    if (o.id === not || !isBegun(o) || o.kind !== 'choose') continue
    const m = orderMoney(d, o.id)
    rows.push({ id: `f${o.id}`, day: payFarmsDay(o), what: `Farms and transport for order ${o.id}`, out: m.farm + m.transport })
    rows.push({ id: `b${o.id}`, day: payDay(o), what: `${buyerOf(o)} pays for order ${o.id}`, in: m.buyer })
  }
  rows.sort((a, b) => a.day - b.day)
  const days = [...new Set(rows.filter((r) => r.day < 90).map((r) => r.day))]
  let left = CASH_NOW
  const out = days.map((day) => {
    const l = rows.filter((r) => r.day === day), inn = sum(l.map((r) => r.in ?? 0)), pay = sum(l.map((r) => r.out ?? 0)), loan = sum(l.map((r) => r.loan ?? 0))
    left += inn - pay - loan
    return { day, inn, pay, loan, left, rows: l }
  })
  return { days: out, low: out.filter((x) => x.left < 0), at: (day: number) => [...out].reverse().find((x) => x.day <= day)?.left ?? CASH_NOW }
}

/* ---------- farms and trips ---------- */
export const farmUsed = (d: Data, farm: Farmer, crop: Crop, w: number, not: string) =>
  sum(Object.values(d.orders).filter((o) => o.id !== not && weekOf(o.asked) === w && o.collected == null).flatMap((o) => linesFor(o, crop).filter((f) => f.farm === farm && f.ans !== 'no').map((f) => f.kg)))
export function farmsFor(d: Data, o: Order, crop: Crop) {
  return (FARM_CAN[crop] ?? []).filter(([, f]) => f.from <= o.deliver - 1 && f.to >= o.deliver - 3).map(([farm, f]) => ({ farm, ...f, can: Math.max(0, f.can - (o.id === '1054' ? 0 : farmUsed(d, farm, crop, weekOf(o.asked), o.id))) }))
}
export interface Stop { farm: Farmer; items: { order: string; line: FarmLine; load?: Load }[]; at: number; away?: boolean; later?: boolean }
export interface Trip { key: string; van: 1 | 2; who: 'Arun' | 'Nisha'; day: number; stops: Stop[]; end: number; kg: number; approved: boolean; receive: { from: CentreId; crop: Crop; kg: number }[] }
const AT14: Partial<Record<Farmer, number>> = { Suresh: 420, Lakshmi: 460, Kiran: 500, Deepa: 540, Anita: 575, Mohan: 590, Joseph: 620, Harish: 450, Salma: 495, George: 540 }
const VAN2: Farmer[] = ['Harish', 'Salma', 'George']
export const moveLast = (d: Data) => d.tiles['suresh-late']
export function collectTrips(d: Data, day: number): Trip[] {
  const by = new Map<Farmer, Stop>()
  const receive: Trip['receive'] = []
  let split = false
  for (const o of Object.values(d.orders)) {
    if (collectDay(o) !== day || !o.accepted) continue
    if (shareReady(d, o)) continue
    split ||= ['1045', '1047', '1048', '1049'].includes(o.id)
    const job = jobHere(d, o)
    job?.receive.forEach((r) => receive.push(r))
    linesFor(o).filter((f) => f.ans === 'yes' && f.kg > 0).forEach((f) => {
      const l = loadFor(d, o.id, f)
      if (l && l.day !== day) return
      const s = by.get(f.farm) ?? { farm: f.farm, items: [], at: 0 }
      s.items.push({ order: o.id, line: f, load: l }); by.set(f.farm, s)
    })
  }
  const stops = [...by.values()].sort((a, b) => ROUTE.indexOf(a.farm) - ROUTE.indexOf(b.farm))
  const make = (van: 1 | 2, list: Stop[], base: number): Trip => {
    const late = moveLast(d) && day === 14 && van === 1
    let l = list
    if (day === 14) l.forEach((s) => { s.at = AT14[s.farm] ?? 600 })
    else l.forEach((s, i) => { s.at = 420 + i * 30 })
    if (late) { const s = l.find((x) => x.farm === 'Suresh'); if (s) { s.at = 570; l = [...l].sort((a, b) => a.at - b.at); let t = 0; l.forEach((x) => { if (x.at < t + 15) x.at = t + 15; t = x.at }) } }
    else l = [...l].sort((a, b) => a.at - b.at)
    const last = l.at(-1)?.at ?? base
    const extra = day === 14 ? (van === 1 ? Math.max(0, last - 540) : 0) : 0
    const end = day === 14 ? (van === 1 ? 600 + extra : 615) : last + 45
    const tr = d.trouble[day]
    if (tr && van === 1) {
      const add = tr.kind === 'late' ? tr.min ?? 30 : tr.kind === 'van' ? (tr.fix === 'v2' ? 225 : tr.fix === 'oz' ? 90 : 0) : 0
      l.forEach((s) => { if (!s.items.every((x) => x.load)) s.at += add })
      const key = `c${day}-${van}`
      if (tr.kind === 'away') { const s = l.find((x) => x.farm === 'Suresh'); if (s) { s.away = tr.fix !== 'back'; if (tr.fix === 'back') { s.at = 580; s.later = true } } l = tr.fix === 'skip' ? l.filter((x) => x.farm !== 'Suresh') : [...l].sort((a, b) => (tr.fix ? a.at - b.at : 0)) }
      return { key, van, who: 'Arun', day, stops: l, end: end + add + (tr.kind === 'away' && tr.fix === 'back' ? 40 : 0), kg: sum(l.flatMap((s) => s.items.map((x) => x.line.kg))), approved: !!d.trips[key], receive }
    }
    const key = `c${day}-${van}`
    return { key, van, who: van === 1 ? 'Arun' : 'Nisha', day, stops: l, end, kg: sum(l.flatMap((s) => s.items.map((x) => x.line.kg))), approved: !!d.trips[key], receive: van === 1 ? receive : [] }
  }
  if (!stops.length) return []
  const two = split && day === 14
  const a = two ? stops.filter((s) => !VAN2.includes(s.farm)) : stops, b = two ? stops.filter((s) => VAN2.includes(s.farm)) : []
  return [make(1, a, 420), ...(b.length ? [make(2, b, 450)] : [])]
}
export interface Drop { order: string; at: number; items: { crop: Crop; kg: number; of: number }[] }
export interface Delivery { key: string; van: 1 | 2; who: 'Arun' | 'Nisha'; day: number; drops: Drop[]; kg: number; approved: boolean }
export function deliveryTrips(d: Data, day: number): Delivery[] {
  const list = Object.values(d.orders).filter((o) => o.deliver === day && o.kind !== 'done' && runsHere(d, o) && !!o.accepted && !shareReady(d, o) && !jobHere(d, o)?.bringTo)
  const early = d.ideas.early === 'yes'
  const drops = list.map((o) => ({ order: o.id, at: 0, items: onVan(d, o.id).map((x) => ({ crop: x.crop, kg: x.kg, of: o.lines.find((l) => l.crop === x.crop)!.kg })) }))
  Object.values(d.orders).forEach((o) => { if (isBegun(o)) laterParts(d, o.id).filter((p) => p.day === day).forEach((p) => drops.push({ order: o.id, at: 0, items: p.items.map((x) => ({ crop: x.crop as Crop, kg: x.kg, of: x.kg })) })) })
  if (!drops.length) return []
  const T: Record<string, number> = { '1042': 450, '1045': 600, '1047': early ? 540 : 480, '1048': 525, '1049': 525 }
  const tr = d.trouble[day]
  drops.forEach((x, i) => { x.at = (T[x.order] ?? (d.orders[x.order].buyer === 'amart' ? 505 : 495 + i * 40)) + (tr?.kind === 'del' && i === 0 ? 45 : 0) })
  drops.sort((a, b) => a.at - b.at)
  const van = day === 16 ? 2 : 1, key = `d${day}-${van}`
  return [{ key, van, who: van === 1 ? 'Arun' : 'Nisha', day, drops, kg: sum(drops.flatMap((x) => x.items.map((y) => y.kg))), approved: !!d.trips[key] }]
}
/** When the van reaches the buyer, any delay included. */
export const etaOf = (d: Data, o: Order) => (deliveryTrips(d, o.deliver).flatMap((t) => t.drops).find((x) => x.order === o.id)?.at ?? 505) + (o.lateBy ?? 0)
export const lotsListed = (d: Data) => d.lots.filter((l) => l.status === 'listed')
export const lowPrice = (c: Crop) => LOW_PRICE[c] ?? Math.round(CROPS[c].price * 0.55)
export const farmLow = (c: Crop) => Math.round(CROPS[c].farm / 2)
export const itemsText = (o: Order) => (o.lines.length > 2 ? `${o.lines.length} items` : o.lines.map((l, i) => (i ? low(l.crop) : l.crop)).join(' and '))
export const orderKg = (o: Order) => sum(o.lines.map((l) => l.kg))
export const allCrops = crops
export const centreName = (c: CentreId) => CENTRES[c].name
export const lowName = low
