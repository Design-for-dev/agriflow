import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { BUYERS, CENTRES, CROPS, FARM_CAN, type BuyerId, type CentreId, type Crop, type Farmer, type Role } from '@/data/story'
import { baseRule, blankOrder, fresh, line } from '@/data/start'
import { newPlan, type BuyerAnswer, type PlanState } from '@/lib/planner'
import { and, cap, clock, day as fday, inr, kg as fkg, low, sum } from '@/lib/format'
import { SURVEY } from '@/data/farms'
import { farmNames } from './farms'
import type { Data, FarmLine, Load, Msg, Order, SurveyHow } from './types'
import { allItems, answer, askSuresh, bot, catchUp, flow, flush, loadVars, startChat, tellSuresh, tellWeight, tellWeightFor } from './chat'
import { buyerOf, collectDay, collectTrips, deliveryTrips, etaOf, farmsFor, good, isBegun, jobHere, linesFor, loadFor, needHere, onVan, payDay, payFarmsDay, planOf, runsHere, saved, shareReady, shorts, statusOf } from './derive'

export const useApp = create<Data>()(persist(() => fresh(), { name: 'agriflow-demo', version: 4, migrate: () => fresh() }))
export const now = () => useApp.getState()
saved.add(now())
useApp.subscribe((s) => { saved.add(s) })
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === 'agriflow-demo') void useApp.persist.rehydrate() })

/** Every change goes through here: copy, change, save. The story clock moves on a little each time. */
export function mut(fn: (d: Data) => void, minutes = 3) {
  const d = structuredClone(now())
  d.clock = Math.min(d.clock + minutes, 1190)
  fn(d)
  useApp.setState(d, true)
}
const msg = (d: Data, from: Msg['from'], text: string): Msg => ({ from, text, day: d.day, at: d.clock })
const toBuyer = (d: Data, o: Order, from: 'coop' | 'buyer', text: string) => { o.toBuyer.push(msg(d, from, text)) }
/** Everyone on the order reads this: the buyer, Meera, the centre and the van. Farms are never named here. */
const tell = (d: Data, o: Order, from: Msg['from'], text: string) => { o.all.push(msg(d, from, text)) }
const missing = (d: Data, o: Order) => { const s = shorts(d, o); return { kg: sum(s.map((x) => x.kg)), text: and(s.map((x) => `${fkg(x.kg)} of ${low(x.crop)}`)) } }
const toCentre = (d: Data, o: Order, c: CentreId, from: 'coop' | CentreId, text: string) => { (o.toCentre[c] ??= []).push(msg(d, from, text)) }
export const DAYS = [13, 14, 15, 18, 21, 22, 36]
const START: Record<number, number> = { 13: 555, 14: 415, 15: 440, 18: 540, 21: 415, 22: 490, 36: 600 }

export const restart = () => { useApp.setState(fresh(), true) }
export const enter = (role: Role) => mut((d) => {
  d.seen[role] = true
  if (role !== 'buyer' && !d.orders['1054'] && !d.seen.buyer) placeInto(d)
  if (role === 'farmer') { startChat(d); flush(d) }
}, 0)
/** Opening a link straight into a role starts that role the same way as choosing it. */
export function enterFromLink() {
  const m = location.hash.match(/^#\/(co-op|centre|staff|farmer|buyer)(\/|$)/)
  const r = m && ((m[1] === 'co-op' ? 'coop' : m[1]) as Role)
  if (r && (!now().seen[r] || r === 'farmer')) enter(r)
}
export const signIn = (role: Role) => mut((d) => { d.signedIn[role] = true }, 0)
export const signOut = (role: Role) => mut((d) => { d.signedIn[role] = false }, 0)
export const setGuide = (g: Data['guide']) => mut((d) => { d.guide = g }, 0)

/* ---------- buyer ---------- */
export const setCart = (fn: (c: Data['cart']) => void) => mut((d) => fn(d.cart), 0)
function placeInto(d: Data) {
  const c = d.cart, items = (Object.keys(CROPS) as Crop[]).filter((k) => c.qty[k])
  const low1 = Object.entries(c.low).filter(([, n]) => n > 0)
  let id = ''
  if (items.length) {
    const ids = Object.keys(d.orders).map(Number)
    id = d.orders['1054'] ? String(Math.max(1056, ...ids) + 1) : '1054'
    // Biggest first, the way it was agreed on the co-op's screen
    const order: Crop[] = ['Cauliflower', 'Potatoes', 'Carrots', 'Green chillies', 'Tomatoes', 'Onions', 'Cabbage', 'Beans', 'Okra']
    const o = blankOrder(id, 'amart', 'n', c.deliver, order.filter((k) => c.qty[k]).map((k) => line(k, c.qty[k]!, c.over[k] ?? d.rules[k] ?? baseRule(k))), d.day, d.day === 13 && id === '1054' ? 560 : d.clock, { kind: 'choose', started: null, accepted: null, place: c.place, note: c.note, terms: c.terms })
    o.centre = bestCentre(d, o); o.plan = newPlan(o.centre)
    if (c.note.trim()) o.all.push({ from: 'buyer', text: c.note.trim(), day: d.day, at: o.placedAt })
    d.orders[id] = o
    d.clock = Math.max(d.clock, o.placedAt)
  }
  if (low1.length) {
    const lid = 'L' + (201 + d.lows.length)
    d.lows.push({ id: lid, lots: low1.map(([k, n]) => { const l = d.lots.find((x) => x.id === k)!; l.left -= n; return { lot: k, crop: l.crop, kg: n, price: l.price } }), placed: d.day, at: d.clock, deliver: Math.max(15, d.day + 2) })
    if (!id) id = lid
  }
  d.cart = { qty: {}, low: {}, deliver: Math.max(c.deliver, d.day + 7), place: c.place, note: '', terms: 14, over: {} }
  return id
}
function bestCentre(d: Data, o: Order): CentreId {
  d.orders[o.id] = o
  const p = planOf({ ...d, orders: { ...d.orders } }, o.id)
  const c = [...p.K].sort((a, b) => p.cover(b) - p.cover(a) || p.K.indexOf(a) - p.K.indexOf(b))[0]
  delete d.orders[o.id]
  return c
}
export const placeOrder = () => { let id = ''; mut((d) => { id = placeInto(d) }); return id }
/** Anyone on the order can write to everyone else on it. */
export const everyoneSays = (id: string, from: Msg['from'], text: string) => mut((d) => tell(d, d.orders[id], from, text))
/** Reading takes no time, so the clock stands still. */
export const markRead = (key: string, n: number) => { const read = now().read ?? {}; if ((read[key] ?? 0) < n) useApp.setState({ read: { ...read, [key]: n } }) }
export const buyerSays = (id: string, text: string) => mut((d) => toBuyer(d, d.orders[id], 'buyer', text))
export const buyerAnswers = (id: string, ans: BuyerAnswer, more: { altDay?: number; swap?: Crop } = {}) => mut((d) => {
  const o = d.orders[id], p = planOf(d, id); o.plan.ans = ans; Object.assign(o.plan, more)
  const got = and(p.changed.map((i) => `${fkg(p.base[i])} of ${low(o.lines[i].crop)}`)), n = sum(p.short.map((i) => p.miss(o.plan.c, i)))
  const say: Record<string, string> = {
    yes: p.asked ? `Yes, that is fine. We will pay the ${inr(p.asked)} extra.` : 'Yes, that is fine. Please go ahead.',
    no: 'Sorry, that does not work for us. Is there another way?',
    nopay: p.changed.length ? 'The changes are fine, but we can’t pay extra. We agreed a price.' : 'We can’t pay extra. We agreed a price. Please deliver as ordered.',
    less: `Please send only the ${got}.`, swap: `Please send ${fkg(n)} of ${low(more.swap ?? 'Cabbage')} instead of what is missing.`, day: `Can you deliver everything on ${fday(more.altDay ?? o.deliver + 3)} instead?`,
  }
  toBuyer(d, o, 'buyer', say[ans])
  if (ans === 'less') p.short.forEach((i) => { o.plan.picks[i] = { m: 'x', a: {} } })
})
export const undoAnswer = (id: string) => mut((d) => { const o = d.orders[id]; if (o.plan.go) return; o.plan.ans = ''; o.toBuyer.pop() }, 0)
export const setRule = (crop: Crop, r: Data['rules'][Crop] | null) => mut((d) => { if (r) d.rules[crop] = r; else delete d.rules[crop] }, 0)
export const vanArrives = (id: string) => mut((d) => { const o = d.orders[id]; if (o.arrived == null) { o.arrived = etaOf(d, o); d.clock = Math.max(d.clock, o.arrived) } })
export const checkItem = (id: string, crop: string, a: Partial<Order['arrival'][string]>) => mut((d) => {
  const o = d.orders[id]; if (o.arrived == null) { o.arrived = 505; d.clock = Math.max(d.clock, 505) }
  o.arrival[crop] = { state: '', kg: 0, why: '', photo: false, ...o.arrival[crop], ...a }
}, 1)
export const confirmDelivery = (id: string) => mut((d) => receive(d, d.orders[id]))
function receive(d: Data, o: Order) {
  o.received = { day: d.day, at: d.clock }
  Object.entries(o.arrival).forEach(([crop, a]) => { if (a?.state === 'bad') o.rejects.push({ crop: crop as Crop, kg: a.kg, why: a.why, at: d.clock, day: d.day }) })
  const bad = o.rejects.filter((r) => r.day === d.day), got = sum(onVan(d, o.id).map((l) => l.kg)) - sum(bad.map((r) => r.kg))
  tell(d, o, 'buyer', bad.length ? `We accepted ${fkg(got)}. We rejected ${and(bad.map((r) => `${fkg(r.kg)} of ${low(r.crop)} (${low(r.why)})`))}.` : `We checked everything and accepted all ${fkg(got)}. Thank you.`)
}
export const signContract = (id: string, name: string) => mut((d) => { d.orders[id].signed = name })
export const askInvoice = (inv: string, about: string, text: string) => mut((d) => { d.invoiceQ[inv] = { about, text, day: d.day } })
export const answerInvoice = (inv: string, text: string) => mut((d) => { d.invoiceQ[inv].answer = text })

/* ---------- co-op manager ---------- */
export const setPlan = (id: string, fn: (p: PlanState, o: Order) => void) => mut((d) => {
  const o = d.orders[id], p = o.plan
  fn(p, o); p.sent = ''; p.ans = ''; p.accepted = false; p.go = false; p.draft = null
}, 0)
export const setDraft = (id: string, t: string) => mut((d) => { d.orders[id].plan.draft = t }, 0)
export const askBuyer = (id: string) => mut((d) => { const o = d.orders[id]; toBuyer(d, o, 'coop', planOf(d, id).message); o.plan.sent = 'buyer'; o.plan.ans = '' })
function begin(d: Data, o: Order) {
  if (o.plan.sent !== 'buyer') o.plan.sent = 'centre'
  o.plan.go = true
  const wasRunning = o.id === '1042'
  o.started = { day: d.day, at: d.clock }
  let p = planOf(d, o.id)
  // Nothing is ready on the day asked for, so the whole order moves to the first later harvest
  if (!p.parts.some((x) => !x.later) && p.parts[0]) { o.deliver = p.parts[0].day; p = planOf(d, o.id) }
  if (!wasRunning) { o.accepted = null; o.farms = [] }
  if (p.jobs.length) tell(d, o, 'coop', `${and(p.jobs.map((j) => CENTRES[j.centre].manager))} ${p.jobs.length > 1 ? 'are' : 'is'} getting this order ready for ${fday(o.deliver)}. We write here if anything changes.`)
  p.jobs.forEach((j) => {
    const what = j.steps.map((s) => `By ${fday(s.by)}: ${low(s.what)}${s.detail ? ` (${low(s.detail)})` : ''}`).join('. ')
    toCentre(d, o, j.centre, 'coop', `New job for order ${o.id}, ${buyerOf(o)}. ${wasRunning ? '' : 'Choose your farms and ask them. Call anyone who doesn’t reply. '}${what}.`)
  })
}
export const startCollection = (id: string) => mut((d) => begin(d, d.orders[id]))
export const payItself = (id: string) => mut((d) => { const o = d.orders[id]; o.plan.ask = {}; o.plan.ans = 'yes'; toBuyer(d, o, 'coop', 'That is fine. We will pay the extra transport, and your price stays as agreed.') })
/** Meera says yes to the buyer's other idea: another day, or another crop. */
export const acceptIdea = (id: string) => mut((d) => {
  const o = d.orders[id], p = planOf(d, id)
  if (o.plan.ans === 'day') {
    o.deliver = o.plan.altDay ?? o.deliver + 3
    p.short.forEach((i) => { o.plan.picks[i] = { m: 'o', a: p.fill(o.plan.c, i, 'o') } })
    toBuyer(d, o, 'coop', `Yes, we can deliver on ${fday(o.deliver)}.`)
  }
  if (o.plan.ans === 'swap') {
    const crop = o.plan.swap!, n = sum(p.short.map((i) => p.miss(o.plan.c, i)))
    p.short.forEach((i) => { o.lines[i].kg = p.base[i]; delete o.plan.picks[i] })
    const have = o.lines.find((l) => l.crop === crop)
    if (have) have.kg += n; else o.lines.push(line(crop, n, d.rules[crop] ?? baseRule(crop)))
    o.lines = o.lines.filter((l) => l.kg > 0)
    toBuyer(d, o, 'coop', `Yes, we can send ${fkg(n)} of ${low(crop)} instead, at ${inr(CROPS[crop].price)} a kg.`)
  }
  o.plan.accepted = true
})
export const coopSays = (id: string, to: 'buyer' | CentreId, text: string) => mut((d) => { const o = d.orders[id]; if (to === 'buyer') toBuyer(d, o, 'coop', text); else toCentre(d, o, to, 'coop', text) })
export const setCash = (fn: (c: Data['cash']) => void) => mut((d) => fn(d.cash), 0)
export const addLoan = (lender: string, amount: number, rate: number, against: string, back: number) => mut((d) => { const start = d.day; d.loans.unshift({ id: 'n' + (d.loans.length + 1), lender, amount, left: amount, rate, against, start, due: '', monthly: 0, back, cost: Math.round((amount * rate) / 100 * (back - start) / 365) }) })
export const invite = (name: string, role: string, where: string) => mut((d) => { d.people.push({ name, role, where, invited: true }) })
export const setTile = (k: string, v: boolean) => mut((d) => { d.tiles[k] = v }, 0)
export const payFarms = (id: string) => mut((d) => { d.orders[id].farmsPaid = d.day })
export const decideLot = (id: string, ok: boolean, price?: number, n?: number) => mut((d) => {
  const l = d.lots.find((x) => x.id === id)!
  l.status = ok ? 'listed' : 'declined'; if (price) l.price = price; if (n) { l.kg = n; l.left = n }
  const load = d.loads.find((x) => x.id === l.load); if (load) load.lot = ok ? 'listed' : 'declined'
  const o = l.order ? d.orders[l.order] : undefined, r = !l.load && o ? o.rejects.find((x) => x.crop === l.crop && !x.decision) : undefined
  if (r) r.decision = ok ? 'lower' : 'loss'
  if (load?.farm === 'Suresh' && ok) tellSuresh(d, 'free', {}, { who: 'Farah', free: [`The co-op agreed. You get ${inr(l.kg * Math.round(CROPS[l.crop].farm / 2))} more for the ${l.kg} kg.`, `सहकारी संस्थेने होकार दिला. ${l.kg} किलोचे आणखी ${inr(l.kg * Math.round(CROPS[l.crop].farm / 2))} मिळतील.`, `सहकारी संस्था ने हाँ कहा। ${l.kg} किलो के ${inr(l.kg * Math.round(CROPS[l.crop].farm / 2))} और मिलेंगे।`] })
})
export const undoLot = (id: string) => mut((d) => { const l = d.lots.find((x) => x.id === id)!; if (l.left < l.kg) return; l.status = 'asked'; const load = d.loads.find((x) => x.id === l.load); if (load) load.lot = 'asked'; else if (l.order) d.orders[l.order].rejects.forEach((r) => { if (r.crop === l.crop) r.decision = undefined }) }, 0)
/** Meera decides what happens to produce a buyer rejected. */
export const decideReject = (id: string, crop: Crop, what: 'lower' | 'loss', price: number, n: number) => mut((d) => {
  const o = d.orders[id], r = o.rejects.find((x) => x.crop === crop && !x.decision); if (!r) return
  r.decision = what
  tell(d, o, 'coop', `We checked the ${fkg(r.kg)} of ${low(crop)} that came back. You are not billed for it.`)
  const near = planOf(d, id).near
  if (what === 'lower') d.lots.push({ id: 'R' + id + crop[0], crop, kg: n, left: n, price, flaw: r.why, why: `It is firm and good to eat, with some ${low(r.why)}. It came back from another delivery and was checked again at ${CENTRES[near].name} centre.`, centre: near, order: id, status: 'listed', day: d.day })
})
export const undoReject = (id: string, crop: Crop) => mut((d) => { const r = d.orders[id].rejects.find((x) => x.crop === crop); if (r) r.decision = undefined; d.lots = d.lots.filter((l) => l.id !== 'R' + id + crop[0]) }, 0)
export const answerEarly = (ok: boolean) => mut((d) => { d.ideas.early = ok ? 'yes' : 'no'; if (ok) { d.orders['1047'].deliver = 15; toBuyer(d, d.orders['1047'], 'buyer', 'Friday is fine for us. Please send them with the other van.') } })
export const askEarly = () => mut((d) => { d.ideas.early = 'asked' })
export const forwardEarly = () => mut((d) => { toBuyer(d, d.orders['1047'], 'coop', 'Can we bring your potatoes on Fri 15 Jan, a day early? The price stays the same.'); d.tiles['early-asked'] = true })
export const answerQuestion = (id: string, text: string) => mut((d) => { if (id === 'george') (d.replies.george ??= []).push({ text, day: d.day, at: d.clock, note: 'Meera answered. George can hear this in Hindi' }) })
/** Meera settles a weight the centre could not. The farmer hears the result. */
export const settleQuestion = (id: string, status: 'keep' | 'change', reason: string, n?: number) => { decideQuestion(id, status, reason, n); mut((d) => { d.questions.find((x) => x.id === id)!.meera = reason }, 0) }

/* ---------- centre manager ---------- */
export const centreSays = (id: string, text: string) => mut((d) => toCentre(d, d.orders[id], 'n', 'n', text))
export interface Choice { farm: Farmer; crop: Crop; kg: number; backup?: boolean }
export const acceptJob = (id: string, list: Choice[]) => mut((d) => {
  const o = d.orders[id]
  o.accepted = { day: d.day, at: d.clock }
  o.farms = list.map((c): FarmLine => ({ farm: c.farm, crop: c.crop, kg: c.kg, ans: '', told: !c.backup, ...(c.backup ? { backup: true } : { asked: d.clock }) }))
  toCentre(d, o, 'n', 'n', `I accepted the job and asked ${o.farms.filter((f) => !f.backup).length} farms.`)
  tell(d, o, 'n', 'I have asked our farms. You hear from me when they have all said yes.')
  const s = o.farms.find((f) => f.farm === 'Suresh' && !f.backup); if (s) askSuresh(d, id, s.crop, s.kg)
})
/** A farm's answer, in the app or on a call. */
export const farmAnswers = (id: string, farm: Farmer, crop: Crop, ans: 'yes' | 'no', n?: number) => mut((d) => {
  const o = d.orders[id], f = o?.farms.find((x) => x.farm === farm && x.crop === crop); if (!f || (f.ans && f.ans === ans)) return
  const was = missing(d, o).kg
  f.ans = ans; f.told = true; if (n !== undefined) f.kg = n
  f.answeredAt = d.clock
  if (f.backup) f.called = ans === 'yes'
  if (farm === 'Suresh') { const q = [...d.chat.items, ...d.chat.queue].reverse().find((i) => i.t === 'bot' && i.n === 'g_ask' && i.v.order === id && !i.done); if (q && q.t === 'bot') { flush(d); q.done = true; d.chat.items.push({ t: 'me', n: 'g_ask', j: ans === 'yes' ? 0 : 2, v: q.v, d: d.day, at: d.clock }, bot(ans === 'yes' ? 'g_done' : 'g_no', { ...q.v, a: f.kg * CROPS[crop].farm, kg: f.kg }, d.day, d.clock + 1)) } }
  covers(d, o, was)
  sure(d, o)
}, 2)
/** Tells everyone when produce goes missing, and when it is found. */
function covers(d: Data, o: Order, was: number) {
  const m = missing(d, o)
  if (m.kg > was) tell(d, o, 'n', `One farm can’t give what was planned, so ${m.text} is missing. I am calling other farms now.`)
  else if (m.kg < was) tell(d, o, 'n', m.kg ? `Another farm gives ${fkg(was - m.kg)}. ${m.text.replace(/^./, (x) => x.toUpperCase())} is still missing.` : `Other farms cover the ${fkg(was)}. Your order is complete again.`)
}
function sure(d: Data, o: Order) {
  if (!o.confirmedAt && statusOf(d, o.id).step >= 3) {
    o.confirmedAt = { day: d.day, at: d.clock }
    tell(d, o, 'coop', `Our farms have said yes. The order is confirmed for ${fday(o.deliver)}.`)
  }
}
/** Calls a farm that was not asked before, to cover what is missing. */
export const addFarm = (id: string, farm: Farmer, crop: Crop, n: number, ans: 'yes' | 'no') => mut((d) => {
  const o = d.orders[id], f = o.farms.find((x) => x.farm === farm && x.crop === crop), was = missing(d, o).kg
  if (f) { f.ans = ans; f.told = true; f.backup = true; f.called = ans === 'yes'; if (ans === 'yes') f.kg = n } else o.farms.push({ farm, crop, kg: n, ans, told: true, backup: true, called: ans === 'yes' })
  covers(d, o, was)
  sure(d, o)
})
export const tellMeera = (id: string, text: string) => mut((d) => { const o = d.orders[id]; o.toldCoop = true; toCentre(d, o, 'n', 'n', text) })
export const approveTrip = (key: string) => mut((d) => {
  d.trips[key] = true
  if (key === 'c14-1' && d.chat.items.length) { catchUp(d, 1); flow(d) }
})
export const undoTrip = (key: string) => mut((d) => { delete d.trips[key] }, 0)
export const setTrouble = (day: number, t: Data['trouble'][number]) => mut((d) => {
  d.trouble[day] = t
  if (t.kind && t.kind !== 'del') Object.values(d.orders).filter((o) => o.accepted && collectDay(o) === day && o.collected == null && runsHere(d, o)).forEach((o) => tell(d, o, 'arun', `${t.kind === 'late' ? `I am ${t.min === 60 ? '1 hour' : `${t.min ?? 30} minutes`} late on the pickups.` : t.kind === 'van' ? 'The van broke down, so another van is coming.' : 'A farmer was not there, so I am sorting it out with Farah.'} Your delivery on ${fday(o.deliver)} does not change.`))
  if (day === 14 && d.day === 14) {
    if (t.kind === 'late') tellSuresh(d, 'vl', { m: t.min ?? 30 })
    if (t.kind === 'van' && t.fix) tellSuresh(d, 'vb', { t: t.fix === 'v2' ? '10:45' : '8:30' })
    if (t.kind === 'away' && t.fix === 'back') tellSuresh(d, 'miss', {})
    if (t.kind === 'away' && t.fix === 'skip') { const f = d.orders['1042'].farms.find((x) => x.farm === 'Suresh')!; f.ans = 'no'; f.note = 'Not at the farm' }
    if (!t.kind) { const f = d.orders['1042'].farms.find((x) => x.farm === 'Suresh')!; if (f.note === 'Not at the farm') { f.ans = 'yes'; f.note = undefined } }
  }
})
export const setSplit = (id: string, i: number, n: number) => mut((d) => { d.splits[id].q[i] = n }, 0)
export const approveSplit = (id: string) => mut((d) => shareOut(d, id))
function shareOut(d: Data, id: string) {
  const o = d.orders[id], s = d.splits[id]; s.ok = true
  let i = 0
  o.farms.forEach((f) => { if (f.ans === 'yes' && i < s.q.length) { const can = f.kg; f.kg = s.q[i++]; if (f.kg < can && f.kg > 0) f.note = `${can - f.kg} kg more as a backup`; if (!f.kg) { f.ans = 'no'; f.note = 'Not needed this time' } } })
  sure(d, o)
}
export const setIdea = (k: 'monday', v: '' | 'asked' | 'yes') => mut((d) => { d.ideas[k] = v })
export const checkLoad = (id: string, check: Load['check'], retake?: string) => mut((d) => { const l = d.loads.find((x) => x.id === id)!; l.check = check; l.retake = retake })
export const listLoad = (id: string, n: number, note: string) => mut((d) => {
  const l = d.loads.find((x) => x.id === id)!; l.lot = 'asked'; l.note = note
  d.lots = d.lots.filter((x) => x.load !== id)
  d.lots.push({ id: 'A' + id, crop: l.crop, kg: n, left: n, price: Math.round(CROPS[l.crop].price * 0.55), flaw: l.crop === 'Cabbage' ? 'Yellow outer leaves' : l.why, why: note, centre: 'n', farm: l.farm, load: id, order: l.order ?? undefined, status: 'asked', day: d.day })
})
export const returnLoad = (id: string) => mut((d) => { const l = d.loads.find((x) => x.id === id)!; l.lot = 'back'; d.lots = d.lots.filter((x) => x.load !== id) })
export const suggest = (id: string, crop: Crop, what: 'lower' | 'loss') => mut((d) => {
  const o = d.orders[id], r = o.rejects.find((x) => x.crop === crop)!; r.suggest = what
  toCentre(d, o, 'n', 'n', what === 'lower' ? `It was fine at the farm. The photos show the same ${low(r.why)}. It is still firm, so I suggest listing the ${fkg(r.staff?.kg ?? r.kg)} at a lower price.` : `The ${fkg(r.staff?.kg ?? r.kg)} is not good enough to eat. I suggest recording it as a loss.`)
})
export const undoSuggest = (id: string, crop: Crop) => mut((d) => { const o = d.orders[id], r = o.rejects.find((x) => x.crop === crop)!; if (r.decision) return; r.suggest = undefined; o.toCentre.n?.pop() }, 0)
export const doubtReject = (id: string, crop: Crop) => mut((d) => { const o = d.orders[id], r = o.rejects.find((x) => x.crop === crop)!; r.decision = 'dispute'; toCentre(d, o, 'n', 'n', `The photos of the ${low(crop)} don’t match. Please check with ${buyerOf(o)}.`) })
export const addReminder = (id: string, crop: Crop, t: string) => mut((d) => { d.orders[id].rejects.find((x) => x.crop === crop)!.reminder = t })
export const decideQuestion = (id: string, status: 'keep' | 'change' | 'meera', reason: string, n?: number) => mut((d) => {
  const q = d.questions.find((x) => x.id === id)!; q.status = status; q.reason = reason
  if (status === 'meera') return
  const l = q.about === '1031' ? d.loads.find((x) => x.id === 'L10') : d.loads.find((x) => x.order === q.about && x.farm === q.farmer)
  if (l) { if (status === 'change' && n) { q.was = good(l); l.weighed = n + l.bad } l.ok = 'yes' }
  if (q.farmer === 'Suresh') {
    const v = loadVars(d)
    if (status === 'keep') tellSuresh(d, 'weighed', { ...v, why: reason })
    else tellSuresh(d, 'free', {}, { who: 'Farah', free: [`We checked again. The weight is now ${v.g} kg, and you get ${inr(Number(v.a))}.`, `आम्ही पुन्हा तपासले. वजन आता ${v.g} किलो आहे, आणि तुम्हाला ${inr(Number(v.a))} मिळतील.`, `हमने दोबारा जाँचा। वज़न अब ${v.g} किलो है, और आपको ${inr(Number(v.a))} मिलेंगे।`] })
    if (l && !allItems(d).some((i) => i.t === 'bot' && i.n === 'bill') && q.about === '1042') { d.chat.queue.push(bot('bill', { ...v, kg: Number(v.g) }, d.day, d.clock)); d.chat.upto = 3 }
  }
})
export const replyFarmer = (id: string, text: string, note: string, more: { voice?: boolean; free?: [string, string, string]; late?: boolean } = {}) => mut((d) => {
  (d.replies[id] ??= []).push({ text, day: d.day, at: d.clock, note, voice: more.voice })
  if (id === 'suresh') {
    if (more.late !== undefined) d.tiles['suresh-late'] = more.late
    if (d.chat.items.length) { tellSuresh(d, 'free', {}, { who: 'Farah', free: more.free ?? [text, text, text] }); if (more.late && allItems(d).some((i) => i.t === 'bot' && i.n === 'tom')) d.chat.queue.push(bot('tom9', { kg: 40 }, d.day, d.clock)) }
  }
})
export const addPlanting = (p: Data['planting'][number]) => mut((d) => { d.planting.push(p) })
export const setCrop = (k: string, v: string) => mut((d) => { d.crops[k] = v })

/* ---------- collection staff ---------- */
export interface CheckIn { order: string; farm: Farmer; crop: Crop; weighed: number; bad: number; why: string; answers: Load['answers'] }
export const sendLoad = (c: CheckIn, by: Load['by'] = 'Arun') => mut((d) => addLoad(d, c, by))
function addLoad(d: Data, c: CheckIn, by: Load['by'], at = d.clock, auto = false) {
  const id = `K${c.order}${c.farm}${c.crop}${d.loads.filter((l) => l.order === c.order && l.farm === c.farm).length}`
  d.loads.push({ id, order: c.order, farm: c.farm, crop: c.crop, day: d.day, at, by, weighed: c.weighed, bad: c.bad, why: c.bad ? c.why : '', answers: c.answers, ok: c.farm === 'Suresh' && !auto ? '' : 'yes', keep: '', check: auto ? 'ok' : '', lot: '', note: c.bad ? `${cap(c.why)}. Firm, and good for cooking this week.` : '' })
  if (c.bad && d.orders[c.order]) tell(d, d.orders[c.order], 'arun', `I kept ${fkg(c.bad)} of ${low(c.crop)} apart at the farm. ${c.bad > 1 ? 'They were' : 'It was'} ${low(c.why || 'not good enough')}, so ${c.bad > 1 ? 'they do' : 'it does'} not go in your order.`)
  if (c.farm === 'Suresh') { if (c.order === '1042') { catchUp(d, 2); tellWeight(d) } else tellWeightFor(d, id) }
  return id
}
export const retakePhoto = (id: string) => mut((d) => { const l = d.loads.find((x) => x.id === id)!; l.check = 'retaken' })
export const unload = (day: number) => mut((d) => { finishCollect(d, day) })
function finishCollect(d: Data, day: number) {
  Object.values(d.orders).forEach((o) => { if (collectDay(o) === day && o.accepted && o.collected == null && runsHere(d, o) && !shareReady(d, o)) { o.collected = day; const n = sum(onVan(d, o.id).map((l) => l.kg)), all = Math.max(n, sum(o.lines.map((l) => l.kg)) - sum(planOf(d, o.id).parts.filter((p) => p.later).flatMap((p) => p.items.map((x) => x.kg)))); tell(d, o, 'arun', n < all ? `${fkg(n)} of ${fkg(all)} is collected and checked. It comes on ${fday(o.deliver)}.` : `All ${fkg(n)} is collected and checked. It comes on ${fday(o.deliver)}.`) } })
}
export const setOut = (day: number) => mut((d) => { Object.values(d.orders).forEach((o) => { if (o.deliver === day && o.left == null && o.collected != null) { o.left = d.clock; tell(d, o, 'arun', `The van has left. I will be there at about ${clock(etaOf(d, o))}.`) } }) })
export const dropArrived = (id: string) => mut((d) => { const o = d.orders[id]; o.arrived = Math.max(d.clock, 500); tell(d, o, 'arun', 'I have arrived. Please check it within two hours.') })
/** The van is late on the way to a buyer. Everyone gets the new time at once. */
export const runLate = (id: string, min: number) => mut((d) => { const o = d.orders[id]; o.lateBy = (o.lateBy ?? 0) + min; tell(d, o, 'arun', `I am about ${min === 60 ? '1 hour' : `${min} minutes`} late because of traffic. I will be there at about ${clock(etaOf(d, o))}.`) })
export const dropDone = (id: string) => mut((d) => { const o = d.orders[id]; if (!o.received) { onVan(d, id).forEach((l) => { o.arrival[l.crop] ??= { state: 'ok', kg: 0, why: '', photo: false } }); receive(d, o); o.signed = buyerOf(o) } })
export const staffReject = (id: string, crop: Crop, s: NonNullable<Order['rejects'][number]['staff']>) => mut((d) => { const o = d.orders[id]; o.rejects.find((x) => x.crop === crop)!.staff = s; tell(d, o, 'arun', `I took photos too, and I am bringing the ${fkg(s.kg)} back.`) })

/* ---------- farmer ---------- */
export const chatOpen = () => mut((d) => { startChat(d); d.chat.opened = true; flush(d); flow(d) }, 0)
export const chatNext = () => mut((d) => { const x = d.chat.queue.shift(); if (x) d.chat.items.push(x); if (x?.t === 'day' && d.chat.queue.length) d.chat.items.push(d.chat.queue.shift()!) }, 0)
export const chatAnswer = (j: number, voice?: boolean) => mut((d) => { flush(d); answer(d, j, voice) }, 0)
export const chatKg = (n: number) => mut((d) => { d.chat.kg = n }, 0)
export const chatAsk = (q: string, to: string, v: Record<string, string | number> = {}, free?: [string, string, string]) => mut((d) => {
  flush(d)
  const last = d.chat.items.at(-1), day = Math.max(last?.d ?? 7, 7)
  d.chat.items.push({ t: 'ask', q, d: day, at: last && 'at' in last ? last.at + 1 : 540, voice: !free, free })
  d.chat.queue.push(bot(to, { ...loadVars(d), ...v }, day, last && 'at' in last ? last.at + 2 : 541))
}, 0)
export const chatPlay = (from: 'start' | 'next') => mut((d) => {
  if (from === 'start') { d.chat = { ...fresh().chat, opened: true }; const f = d.orders['1042'].farms.find((x) => x.farm === 'Suresh')!; if (!d.loads.some((l) => l.order === '1042')) { f.ans = 'yes'; f.kg = 40 } startChat(d); return }
  flush(d)
}, 0)
export const saveHarvest = (k: string, p: { a: number; e: number; kg: number }) => mut((d) => { d.chat.plans[k] = p; answered(d, 'Suresh', 'In the app') })
const answered = (d: Data, farm: string, how: SurveyHow) => { d.survey[farm] = { day: d.day, how } }
/** A farm’s answer to the monthly survey. Each crop is saved the same way as a crop check. */
export const saveSurvey = (farm: string, how: SurveyHow, crops: Record<string, string> = {}) => mut((d) => { Object.assign(d.crops, crops); answered(d, farm, how) })
export const setCredit = (b: BuyerId, days: number) => mut((d) => { d.credit[b] = days; if (b === 'amart') d.cart.terms = Math.min(d.cart.terms, days) }, 0)
export interface NewOrder { buyer: BuyerId; deliver: number; items: { crop: Crop; kg: number }[] }
/** Orders read from a spreadsheet. They wait for Meera to choose a centre, like any new order. */
export const addOrders = (list: NewOrder[]) => { const ids: string[] = []; mut((d) => { list.forEach((n) => {
  const id = String(Math.max(1056, ...Object.keys(d.orders).map(Number)) + 1), o = blankOrder(id, n.buyer, 'n', n.deliver, n.items.map((x) => line(x.crop, x.kg)), d.day, d.clock, { kind: 'choose', started: null, accepted: null })
  o.centre = bestCentre(d, o); o.plan = newPlan(o.centre); d.orders[id] = o; ids.push(id)
}) }); return ids }
export const setLang = (l: 0 | 1 | 2) => mut((d) => { d.lang = l }, 0)
export const setVoice = (v: boolean) => mut((d) => { d.voice = v }, 0)
export const lakshmiSays = (n: number) => mut((d) => { const f = d.orders['1042'].farms.find((x) => x.farm === 'Lakshmi')!; if (d.day > 13) return; f.kg = n || 30; f.ans = n ? 'yes' : 'no' })
export const addFarmer = (f: Data['farmsAdded'][number]) => mut((d) => { d.farmsAdded.push(f) })

/* ---------- moving the demo to another day ---------- */
const AUTO: Record<string, 'yes' | 'no'> = {}
export function goTo(day: number) {
  if (day <= now().day) return
  mut((d) => {
    d.filled = []
    const say = (who: string, text: string) => { d.filled.push({ who, text }) }
    while (d.day < day) {
      const n = DAYS.find((x) => x > d.day) ?? day
      endOf(d, Math.min(n, day), say)
      d.day = Math.min(n, day); d.clock = START[d.day] ?? 540
      morning(d)
    }
  }, 0)
}
function endOf(d: Data, next: number, say: (who: string, text: string) => void) {
  const B = BUYERS.amart.name
  if (!d.orders['1054']) { placeInto(d); say(B, 'placed order 1054') }
  // Tasks that belong to 13 January
  if (d.day === 13) {
    d.loads.forEach((l) => { if (l.day === 13 && !l.check) l.check = 'ok' })
    const g = d.loads.find((l) => l.id === 'L1')!
    if (!g.lot) { g.lot = 'asked'; d.lots.push({ id: 'AL1', crop: 'Cabbage', kg: 6, left: 6, price: 10, flaw: 'Yellow outer leaves', why: 'It is fresh and tight inside, with yellow outer leaves. It was checked again at Mhasrul centre.', centre: 'n', farm: 'George', load: 'L1', order: '1049', status: 'asked', day: 13 }); say('Farah', 'asked to list 6 kg of cabbage at a lower price') }
    d.lots.filter((l) => l.status === 'asked').forEach((l) => { l.status = 'listed'; const x = d.loads.find((y) => y.id === l.load); if (x) x.lot = 'listed'; say('Meera', `listed ${fkg(l.kg)} of ${low(l.crop)} at a lower price`) })
    const r = d.orders['1036'].rejects[0]
    if (!r.suggest) r.suggest = 'lower'
    if (!r.decision) { r.decision = 'lower'; d.lots.push({ id: 'R1036C', crop: 'Cauliflower', kg: 8, left: 8, price: 18, flaw: 'Brown spots', why: 'It is firm and good to eat, with some brown spots. It came back from another delivery and was checked again at Mhasrul centre.', centre: 'n', order: '1036', status: 'listed', day: 13 }); say('Meera', 'listed 8 kg of cauliflower at a lower price') }
    const q = d.questions[0]; if (!q.status) { q.status = 'keep'; q.reason = 'The farm scale, the centre scale and the photos all show 48 kg.'; say('Farah', 'kept Lakshmi’s weight at 48 kg, with the photos') }
    if (d.orders['1042'].accepted && shorts(d, d.orders['1042']).length && !isBegun(d.orders['1042'])) {
      const o = d.orders['1042']
      const was = missing(d, o).kg; let left = 33 - sum(o.farms.filter((f) => f.called).map((f) => f.kg)); const names: string[] = []
      for (const n of ['Anita', 'Mohan', 'Joseph'] as Farmer[]) { const f = o.farms.find((x) => x.farm === n)!; if (left > 0 && !f.told) { f.kg = Math.min(f.kg, left); f.ans = 'yes'; f.told = true; f.called = true; left -= f.kg; names.push(n) } }
      if (names.length) say('Farah', `called ${and(names)}, who cover the missing tomatoes`)
      covers(d, o, was)
      sure(d, o)
    }
    if (d.ideas.early === 'asked') d.ideas.early = 'no'
  }
  for (const id of Object.keys(d.orders)) {
    const o = d.orders[id], left = () => o.deliver - next
    if (o.received || o.kind === 'done') continue
    // Meera's choices
    const waits = !isBegun(o) && (o.kind === 'choose' || (o.kind === 'fix' && o.centre !== 'n'))
    if (waits && (next > o.placed + 1 || left() <= 6)) {
      const p = planOf(d, id)
      if (p.change && o.plan.sent !== 'buyer') { o.plan.sent = 'buyer'; toBuyer(d, o, 'coop', p.message) }
      if (p.change && !p.agreed) { o.plan.ans = 'yes'; o.plan.accepted = false; toBuyer(d, o, 'buyer', 'Yes, that is fine. Please go ahead.'); say(buyerOf(o), `agreed to the change in order ${id}`) }
      begin(d, o); say('Meera', `started the collection for order ${id}`)
    }
    if (isBegun(o) && !o.accepted && runsHere(d, o)) { acceptDefault(d, o); say('Farah', `chose farms for order ${id}`) }
    if (shareReady(d, o)) { shareOut(d, id); say('Farah', `shared out the onions for order ${id}`) }
    if (o.accepted && left() <= 5) o.farms.forEach((f) => { if (f.told && !f.ans && f.kg > 0) { f.ans = AUTO[f.farm] ?? 'yes'; if (f.farm === 'Suresh') settleSuresh(d) } })
    if (o.accepted && runsHere(d, o)) sure(d, o)
    if (o.id !== '1042' && o.accepted && left() <= 2 && shorts(d, o).length) cover(d, o, say)
    if (left() <= 3) o.check2 = true
    if (!runsHere(d, o) && !o.confirmedAt && next >= confirmDay(o)) { o.confirmedAt = { day: confirmDay(o), at: 970 }; if (o.kind === 'choose' && isBegun(o)) tell(d, o, 'coop', `Our farms have said yes. The order is confirmed for ${fday(o.deliver)}.`) }
  }
  // Pickups and deliveries up to the next day
  for (let t = d.day; t < next; t++) {
    const was = d.day; d.day = t; const clk = d.clock
    if (t !== was) d.clock = 600
    const trips = collectTrips(d, t)
    trips.forEach((tr) => { d.trips[tr.key] = true; if (d.trouble[t]?.kind === 'away' && !d.trouble[t].fix) d.trouble[t].fix = 'back'
      tr.stops.forEach((s) => s.items.forEach((x) => { if (!x.load) { const sur = x.order === '1042' && s.farm === 'Suresh'; addLoad(d, { order: x.order, farm: s.farm, crop: x.line.crop, weighed: x.line.kg, bad: sur ? Math.min(3, x.line.kg) : 0, why: sur ? 'Cracked' : '', answers: Object.fromEntries(d.orders[x.order].lines.find((l) => l.crop === x.line.crop)!.checks.map((c) => [c, sur && c === 'No cracks' ? 'n' : 'y'])) }, tr.who, s.at, true) } })) })
    if (trips.length) { finishCollect(d, t); say(t === 14 ? 'Arun and Nisha' : 'Arun', `collected from the farms on ${fday(t)}`) }
    d.loads.forEach((l) => { if (l.day === t && (!l.check || l.check === 'retake' || l.check === 'retaken')) l.check = 'ok' })
    deliveryTrips(d, t).forEach((tr) => { d.trips[tr.key] = true })
    Object.values(d.orders).forEach((o) => { if (o.deliver === t && !o.received && o.kind !== 'done') {
      o.collected ??= collectDay(o); o.left ??= 455; o.arrived ??= 505
      onVan(d, o.id).forEach((l) => { if (!o.arrival[l.crop]?.state) o.arrival[l.crop] = { state: 'ok', kg: 0, why: '', photo: false } })
      const c = d.clock; d.clock = Math.max(530, t === was ? clk : 530); receive(d, o); d.clock = c; o.signed ||= buyerOf(o); say('The van', `delivered order ${o.id} to ${buyerOf(o)} on ${fday(t)}`)
    } else if (o.received && !o.signed) o.signed = buyerOf(o) })
    d.day = was; d.clock = clk
  }
  Object.values(d.orders).forEach((o) => {
    if (next > o.deliver) o.rejects.forEach((r) => { r.staff ??= { agrees: true, kg: r.kg, cause: 'Not sure', at: 550 }; r.suggest ??= 'lower'; if (!r.decision) { r.decision = 'lower'; const near = planOf(d, o.id).near; if (!d.lots.some((l) => l.id === 'R' + o.id + r.crop[0])) d.lots.push({ id: 'R' + o.id + r.crop[0], crop: r.crop, kg: r.kg, left: r.kg, price: Math.round(CROPS[r.crop].price * 0.55), flaw: r.why, why: `Firm and good to eat, with some ${low(r.why)}. Checked again at ${CENTRES[near].name} centre.`, centre: near, order: o.id, status: 'listed', day: o.deliver }) } })
    if (o.received && !o.farmsPaid && next >= payFarmsDay(o)) o.farmsPaid = payFarmsDay(o)
    if (o.received && !o.buyerPaid && next >= payDay(o) - 1) o.buyerPaid = payDay(o) - 1
  })
}
const confirmDay = (o: Order) => Math.min(o.deliver - 6, Math.max(o.placed + 3, 14))
function settleSuresh(d: Data) { flush(d); const q = d.chat.items.find((i) => i.t === 'bot' && i.n === 'g_ask' && !i.done); if (q && q.t === 'bot') { q.done = true; d.chat.items.push({ t: 'me', n: 'g_ask', j: 0, v: q.v, d: d.day, at: d.clock }, bot('g_done', { ...q.v, a: Number(q.v.kg) * Number(q.v.p) }, d.day, d.clock + 1)) } }
function cover(d: Data, o: Order, say: (w: string, t: string) => void) {
  const was = missing(d, o).kg
  shorts(d, o).forEach((s) => { const f = o.farms.find((x) => x.crop === s.crop && x.backup && !x.called); if (f) { f.kg = Math.min(f.kg, s.kg); f.told = true; f.ans = 'yes'; f.called = true; say('Farah', `called ${f.farm} for ${fkg(f.kg)} of ${low(f.crop)}`) } })
  covers(d, o, was)
}
/** AgriFlow's suggestion for a job: the ordered kilos plus 10%, and a backup where a crop often falls short. */
export function suggestFarms(d: Data, id: string): Choice[] {
  const o = d.orders[id], out: Choice[] = []
  needHere(d, o).forEach(({ crop, kg }) => {
    let left = kg + Math.ceil(kg / 10)
    const farms = farmsFor(d, o, crop)
    farms.forEach((f) => { const n = Math.min(f.can, left); if (n > 0 && !(crop === 'Potatoes' && f.farm === 'Mohan' && left < f.can && out.some((x) => x.crop === crop))) { out.push({ farm: f.farm, crop, kg: n }); left -= n } })
    if (CROPS[crop].short > 10) { const b = farms.find((f) => !out.some((x) => x.farm === f.farm && x.crop === crop)); if (b) out.push({ farm: b.farm, crop, kg: b.can, backup: true }) }
  })
  return out
}
function acceptDefault(d: Data, o: Order) {
  o.accepted = { day: d.day, at: d.clock }
  o.farms = suggestFarms(d, o.id).map((c): FarmLine => ({ farm: c.farm, crop: c.crop, kg: c.kg, ans: c.backup ? '' : 'yes', told: !c.backup, ...(c.backup ? { backup: true } : {}) }))
  const s = o.farms.find((f) => f.farm === 'Suresh' && !f.backup); if (s) { askSuresh(d, o.id, s.crop, s.kg); settleSuresh(d) }
}
/** What is already true when a new day begins. */
function morning(d: Data) {
  if (d.day >= 14) catchUp(d, 2)
  if (d.day >= 15) catchUp(d, 3)
  if (d.day > SURVEY.by) farmNames(d).filter((f) => !d.survey[f]).forEach((f) => { d.survey[f] = { day: SURVEY.by, how: 'By phone' } })
  Object.values(d.orders).forEach((o) => {
    if (o.deliver === d.day && o.kind !== 'done') { o.collected ??= collectDay(o); if (o.buyer === 'amart' && o.kind === 'choose') { o.left = 455; o.lateBy = 0; tell(d, o, 'arun', `The van has left. I will be there at about ${clock(etaOf(d, o))}.`) } }
    if (o.farmsPaid === d.day) d.loads.filter((l) => l.order === o.id && l.farm === 'Suresh').forEach((l) => { if (o.id === '1042') flow(d); else tellSuresh(d, 'g_paid', { crop: l.crop, g: good(l), a: good(l) * CROPS[l.crop].farm }) })
  })
  d.loads.filter((l) => l.farm === 'Suresh' && l.order && d.orders[l.order].farmsPaid && d.orders[l.order].farmsPaid! < d.day && l.order !== '1042' && !allItems(d).some((i) => i.t === 'bot' && i.n === 'g_paid' && i.v.crop === l.crop)).forEach((l) => { const day = d.orders[l.order!].farmsPaid!; if (day > 13) d.chat.queue.push({ t: 'day', d: day }, bot('g_paid', { crop: l.crop, g: good(l), a: good(l) * CROPS[l.crop].farm }, day, 660)) })
  flow(d); flush(d)
}
export { linesFor, loadFor, jobHere, FARM_CAN }
