import { CATALOGUE, CATALOGUE_WEEKS, CROPS, FAIL_WHY, FIRST_DAY, LAST_DAY, type Crop } from '@/data/story'
import { baseRule } from '@/data/start'
import { and, cap, low, sum } from '@/lib/format'
import { isBegun, onVan, orderMoney, planOf } from '@/store/derive'
import type { Data, Rule } from '@/store/types'

/** Buyers order at least a week ahead, up to a month out. */
export const firstDay = (d: Data) => Math.min(LAST_DAY, Math.max(FIRST_DAY, d.day + 7))
export const weekOfDay = (n: number) => (n < FIRST_DAY || n > LAST_DAY ? -1 : n <= 24 ? 0 : n <= 31 ? 1 : n <= 38 ? 2 : 3)
export const expected = (crop: Crop, n: number) => { const w = weekOfDay(n); return w < 0 ? 0 : CATALOGUE.find((c) => c.crop === crop)?.a[w] ?? 0 }
export function when(crop: Crop, n: number) { const a = CATALOGUE.find((c) => c.crop === crop)!.a, w = weekOfDay(n), i = a.findIndex((v, k) => k > w && v > 0); return i < 0 ? 'Finished for this month' : `Ready ${CATALOGUE_WEEKS[i]}` }
export const ruleOf = (d: Data, crop: Crop): Rule => d.cart.over[crop] ?? d.rules[crop] ?? baseRule(crop)
export const checksOf = (r: Rule) => [...r.on, ...r.own]
export const ruleText = (r: Rule) => `${cap(and(checksOf(r).map((x, i) => (i ? low(x) : x)))) || 'No rules yet'}. ${r.size}. ${r.tol ? `Up to ${r.tol}% small marks.` : 'No small marks.'}`
export const cartLines = (d: Data) => (Object.keys(CROPS) as Crop[]).filter((c) => d.cart.qty[c]).map((c) => ({ crop: c, kg: d.cart.qty[c]!, price: CROPS[c].price, total: d.cart.qty[c]! * CROPS[c].price, have: expected(c, d.cart.deliver) }))
export const lowLines = (d: Data) => Object.entries(d.cart.low).filter(([, n]) => n > 0).flatMap(([id, n]) => { const l = d.lots.find((x) => x.id === id); return l ? [{ lot: l, kg: Math.min(n, l.left), total: Math.min(n, l.left) * l.price }] : [] })
export const cartSum = (d: Data) => { const a = cartLines(d), b = lowLines(d); return { lines: a, low: b, items: a.length + b.length, kg: sum(a.map((x) => x.kg)) + sum(b.map((x) => x.kg)), total: sum(a.map((x) => x.total)) + sum(b.map((x) => x.total)), over: a.filter((x) => x.kg > x.have) } }
export const lowDay = (d: Data) => Math.max(15, d.day + 2)
export const enough = (crop: Crop, want: number) => { const a = CATALOGUE.find((c) => c.crop === crop)!.a, i = a.findIndex((v) => v >= want); return i < 0 ? '' : `There is enough ${CATALOGUE_WEEKS[i]}.` }
/** The buyer sees a plan only after Meera has sent it, never her drafts. */
export const planShown = (d: Data, id: string) => d.orders[id].plan.sent === 'buyer' || isBegun(d.orders[id])
export const buyerTotal = (d: Data, id: string) => (planShown(d, id) || d.orders[id].received ? orderMoney(d, id).buyer : sum(d.orders[id].lines.map((l) => l.kg * l.price)))
/** The agreed checks, said the way they fail. */
export const reasons = (checks: string[]) => [...checks.map((c) => FAIL_WHY[c] ?? `Not ${low(c)}`), 'Wrong size']
export const promise = (d: Data, id: string) => sum(onVan(d, id).map((l) => (l.kg - (d.orders[id].arrival[l.crop]?.state === 'bad' ? d.orders[id].arrival[l.crop]!.kg : 0)) * l.price)) + planOf(d, id).extraAgreed
