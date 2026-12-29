import type { Data } from '@/store/types'
import { CENTRES } from '@/data/story'
import { and, clock, day, inr, kg, low, plural, sum } from '@/lib/format'
import { buyerOf, invoicesOf, isBegun, ledger, orderKg, planOf, shorts, statusOf } from '@/store/derive'

export interface Need { id: string; title: string; text: string; when: string; to: string; cta: string; crops: string[]; hot?: boolean; big?: boolean }
/** Meera's to-do list, most urgent first. The menu counts and the Overview use the same list. */
export function coopNeeds(d: Data): Need[] {
  const out: Need[] = []
  for (const o of Object.values(d.orders).sort((a, b) => Number(b.id === '1054') - Number(a.id === '1054'))) {
    const st = statusOf(d, o.id), B = buyerOf(o), to = `/co-op/orders/${o.id}`
    if (st.group !== 'need') continue
    const crops = o.lines.map((l) => l.crop)
    if (o.rejects.some((r) => !r.decision)) { const r = o.rejects.find((x) => !x.decision)!; if (r.staff || d.day > r.day) out.push({ id: o.id, title: `${B} rejected ${kg(r.kg)} of ${low(r.crop)}`, text: r.suggest ? `Farah suggests ${r.suggest === 'lower' ? 'listing it at a lower price' : 'recording a loss'}.` : 'List it at a lower price, or record the loss.', when: 'Today', to, cta: 'Decide', crops: [r.crop], hot: true }); continue }
    if (o.plan.ans && !isBegun(o)) { out.push({ id: o.id, title: planOf(d, o.id).agreed ? `${B} agreed. Start the collection` : `${B} answered your question`, text: `Order ${o.id}, for ${day(o.deliver)}.`, when: 'Now', to, cta: 'Open order', crops, hot: true, big: true }); continue }
    if (o.kind === 'choose') { out.push({ id: o.id, title: `${B} has placed an order`, text: `${and(o.lines.map((l) => `${low(l.crop)} ${kg(l.kg)}`)).replace(/^./, (x) => x.toUpperCase())}. Delivery on ${day(o.deliver)}. ${o.buyer === 'xyz' && o.id === '1054' ? 'New buyer, large first order.' : ''}`, when: `Today, ${clock(o.placedAt)}`, to, cta: 'Open order', crops, big: true }); continue }
    if (o.id === '1042') { const n = sum(shorts(d, o).map((x) => x.kg)); out.push({ id: o.id, title: `Tomatoes for ${B} are ${kg(n)} short`, text: `Order ${o.id}, for ${day(o.deliver)}. Mhasrul is calling its backup farms.`, when: 'Today', to, cta: 'See order', crops, hot: true }); continue }
    if (o.id === '1055' || o.id === '1056') continue
    out.push({ id: o.id, title: `${low(o.lines[0].crop).replace(/^./, (x) => x.toUpperCase())} for ${B} are short`, text: `Order ${o.id}, for ${day(o.deliver)}.`, when: 'Today', to, cta: 'See order', crops, hot: true })
  }
  d.lots.filter((l) => l.status === 'asked').forEach((l) => out.push({ id: 'lot' + l.id, title: `Mhasrul asks to list ${kg(l.kg)} of ${low(l.crop)} at a lower price`, text: `It did not pass the check at ${l.farm}’s farm, but is good to eat. Buyers can’t see it until you approve.`, when: 'Today', to: '/co-op/lower-price', cta: 'Decide', crops: [l.crop] }))
  d.questions.filter((q) => q.status === 'meera' && !q.meera).forEach((q) => out.push({ id: 'q' + q.id, title: `Farah passed on ${q.farmer}’s question`, text: `About order ${q.about}. Farah wants you to decide.`, when: 'Today', to: '/co-op/questions', cta: 'Answer', crops: [] }))
  if (d.replies.george?.some((r) => r.note.startsWith('Passed')) && !d.replies.george.some((r) => r.note.startsWith('Meera'))) out.push({ id: 'george', title: 'George asks when a payment arrives', text: 'Farah passed it on, because it is about money.', when: 'Today', to: '/co-op/questions', cta: 'Answer', crops: [] })
  if (d.ideas.early === 'asked') out.push({ id: 'early', title: 'Can FreshMart take potatoes a day early?', text: 'Both deliveries could go in one van on Fri 15 Jan. Farah asks if you can check with the buyer.', when: 'Today', to: '/co-op/questions', cta: 'Answer', crops: ['Potatoes'] })
  invoicesOf(d).filter((i) => d.invoiceQ[i.id] && !d.invoiceQ[i.id].answer).forEach((i) => out.push({ id: 'i' + i.id, title: `A question about invoice ${i.id}`, text: `“${d.invoiceQ[i.id].text || d.invoiceQ[i.id].about}”`, when: 'Now', to: '/co-op/questions', cta: 'Answer', crops: [] }))
  const s = supplyShort(d)
  if (s.length) out.push({ id: 'supply', title: `${and(s.map((o) => low(o.lines[0].crop))).replace(/^./, (x) => x.toUpperCase())} ${s.length > 1 ? 'are' : 'are'} short next week`, text: `${and(s.map((o) => `${kg(o.id === '1055' ? 60 : orderKg(o))} for ${buyerOf(o)}`))}.`, when: 'By Fri 15 Jan', to: '/co-op/supply', cta: 'Compare options', crops: s.map((o) => o.lines[0].crop) })
  const L = ledger(d).low.filter((x) => x.day >= d.day)
  if (L[0]) out.push({ id: 'cash', title: `Cash will run short on ${day(L[0].day).replace(/ Jan| Feb/, (m) => m)}`, text: `${inr(-L[0].left)} short${d.cash.cityLate ? ', because CityFresh pays late' : ', before CityFresh pays on Wednesday'}.`, when: day(L[0].day), to: '/co-op/money', cta: 'See money', crops: [] })
  return out
}
export const supplyShort = (d: Data) => ['1055', '1056'].map((i) => d.orders[i]).filter((o) => o && !isBegun(o) && !o.plan.sent && !o.received)
export const centreLine = (c: keyof typeof CENTRES) => CENTRES[c].name
export const orderNeeds = (d: Data) => Object.keys(d.orders).filter((i) => statusOf(d, i).group === 'need').length
export { plural }
