import { CENTRES, CENTRE_IDS, CENTRE_SHORT, CROPS, CROP_LIST, WEEK_START, type BuyerId, type CentreId, type Crop } from '@/data/story'
import { and, day, kg, low, range, sum } from '@/lib/format'
import type { Mode, Pick } from '@/lib/planner'
import type { Data } from '@/store/types'
import { buyerOf, isBegun, planOf, supply, weekOf, type Tone } from '@/store/derive'
import { expectAt } from '@/store/farms'

/** The week Meera plans for: always the one after this. */
export const planWeek = (d: Data) => Math.min(4, weekOf(d.day) + 1)
export const weekText = (w: number) => range(WEEK_START[w], WEEK_START[w] + 6)
export const hasAt = (d: Data, c: CentreId, crop: Crop, w: number) => (c === 'n' ? expectAt(d, crop, w) : supply(c, crop, w))
export const coming = (d: Data, crop: Crop, w: number) => sum(CENTRE_IDS.map((c) => hasAt(d, c, crop, w)))
export interface Want { id: string; who: string; buyer: BuyerId; kg: number; deliver: number; i: number; fixed: boolean }
export const wants = (d: Data, crop: Crop, w: number): Want[] => Object.values(d.orders).filter((o) => weekOf(o.asked) === w && !o.received).flatMap((o) => o.lines.map((l, i) => ({ l, i, o }))).filter((x) => x.l.crop === crop)
  .map(({ l, i, o }) => ({ id: o.id, who: buyerOf(o), buyer: o.buyer, kg: l.kg, deliver: o.deliver, i, fixed: isBegun(o) || !!o.plan.sent || o.kind === 'asked' || o.kind === 'done' })).sort((a, b) => a.deliver - b.deliver)
/** Short, tight (under 10% to spare) or enough. The same words on every supply screen. */
export function judge(have: number, want: number): { label: string; tone: Tone; rank: number } {
  if (!have && !want) return { label: 'None coming', tone: 'done', rank: 9 }
  if (have < want) return { label: `Short by ${kg(want - have)}`, tone: 'bad', rank: 0 }
  if (want && have - want < want * 0.1) return { label: `Tight, ${kg(have - want)} spare`, tone: 'warn', rank: 1 }
  return { label: `${kg(have - want)} spare`, tone: 'ok', rank: 2 }
}
export function usual(d: Data, crop: Crop, w: number) {
  const all = coming(d, crop, w), n = Math.round(sum(CENTRE_IDS.map((c) => (hasAt(d, c, crop, w) * (CROPS[crop].short + CENTRE_SHORT[c])) / 100)))
  return { kg: n, pct: all ? Math.round((n / all) * 100) : CROPS[crop].short }
}
export function weekCrops(d: Data, w: number) {
  const all = CROP_LIST.map((crop) => { const have = coming(d, crop, w), W = wants(d, crop, w), want = sum(W.map((x) => x.kg)); return { crop, have, want, wants: W, ...judge(have, want) } })
  return { asked: all.filter((x) => x.want).sort((a, b) => a.rank - b.rank || (a.have - a.want) / a.want - (b.have - b.want) / b.want), rest: all.filter((x) => !x.want && x.have) }
}

/** What each centre sends for one item of an order, as planned now. */
export function amounts(d: Data, id: string, i: number): Partial<Record<CentreId, number>> {
  const p = planOf(d, id), c = d.orders[id].plan.c, a: Partial<Record<CentreId, number>> = {}
  if (p.base[i]) a[c] = p.base[i]
  if (p.short.includes(i) && p.pickOf(i).m === 'o') Object.entries(p.pickOf(i).a).forEach(([k, n]) => { if (n) a[k as CentreId] = n })
  return a
}

export interface Option { m: Mode; title: string; why: string; gets: string; arrives: string; cost: number; keep: number; sure: string; pick: Pick; best: boolean }
/** Every way to cover the first missing item of an order, side by side. */
export function optionsFor(d: Data, id: string): { need: number; got: number; crop: Crop; i: number; list: Option[] } | null {
  const o = d.orders[id], p = planOf(d, id), c = o.plan.c, i = p.short[0]
  if (i == null || isBegun(o) || o.received) return null
  const l = o.lines[i], need = p.miss(c, i), got = l.kg - need, B = buyerOf(o), rec = p.best(c, i), on = day(o.deliver), here = CENTRES[c].name, list: Option[] = []
  const put = (m: Mode, x: Omit<Option, 'm' | 'pick' | 'best'>, a: Record<string, number> = {}) => list.push({ m, ...x, pick: { m, a }, best: m === rec })
  const far = p.fill(c, i, 'o'), FK = Object.keys(far).filter((k) => far[k] > 0) as CentreId[], fn = sum(Object.values(far)), gain = l.price - l.farm
  if (fn) { const cost = sum(FK.map(p.cost)); put('o', { title: `Get ${kg(fn)} from ${and(FK.map((k) => CENTRES[k].name))}`, why: `${B} gets ${got + fn >= l.kg ? 'everything' : 'more of it'} on the day it asked for.`, gets: got + fn >= l.kg ? `All ${kg(l.kg)}` : `${got + fn} of ${kg(l.kg)}`, arrives: on, cost, keep: fn * gain - cost, sure: `Checked by ${CENTRES[FK[0]].name}` }, far) }
  const lat = p.fill(c, i, 'l'), LK = Object.keys(lat).filter((k) => lat[k] > 0), ln = sum(Object.values(lat))
  if (ln) { const last = day(p.slotDay[LK.at(-1)!]), cost = LK.length * p.cost(c); put('l', { title: got ? `Send the last ${kg(ln)} on ${last}` : `Send it on ${last}`, why: got ? `${here} has more then. It costs less, but part of the order is late.` : `${here}’s ${low(l.crop)} are ready by then. ${B} has to wait.`, gets: got ? `${kg(got)}, then ${kg(ln)}` : `All ${kg(ln)}`, arrives: got ? `${on}, then ${last}` : last, cost, keep: ln * gain - cost, sure: id === '1056' ? `Checked by ${here}` : 'First guess, not checked yet' }, lat) }
  if (id === '1056') { const sub = p.fill(c, i, 'b'), n = sum(Object.values(sub)), cost = p.subCost; if (n) put('b', { title: `Send ${kg(n)} of cabbage instead`, why: `It arrives on time, but ${B} has to agree to cabbage.`, gets: `${kg(n)} of cabbage`, arrives: on, cost, keep: n * (CROPS.Cabbage.price - CROPS.Cabbage.farm) - cost, sure: 'Checked by Sinnar' }, sub) }
  put('x', { title: got ? `Send only ${kg(got)}` : `Leave out the ${low(l.crop)}`, why: got ? `No extra trip, but ${B} has to find ${kg(need)} somewhere else.` : `${B} has to buy them somewhere else.`, gets: got ? `${got} of ${kg(l.kg)}` : 'Nothing', arrives: got ? on : 'Not sent', cost: 0, keep: 0, sure: got ? `Checked by ${here}` : 'None needed' })
  return { need, got, crop: l.crop, i, list: list.sort((a, b) => Number(b.best) - Number(a.best)) }
}
