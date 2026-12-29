import { SURVEY } from '@/data/farms'
import { cropsOf, toAsk } from '@/store/farms'
import type { NeedRow } from '@/components/agri/needs'
import type { Data, Order } from '@/store/types'
import { and, cap, day, kg, low, plural, sum } from '@/lib/format'
import { buyerOf, collectDay, collectTrips, deliveryTrips, needHere, orderKg, runsHere, shareReady, shorts, statusOf, waiting } from '@/store/derive'

/** Orders this centre works on. Finished ones drop off a few days after delivery. */
export const centreOrders = (d: Data): Order[] => Object.values(d.orders).filter((o) => runsHere(d, o) && (o.accepted || o.plan.sent) && (!o.received || o.deliver >= d.day - 2) && !(o.kind === 'done' && d.day > o.deliver)).sort((a, b) => collectDay(a) - collectDay(b) || a.deliver - b.deliver || a.id.localeCompare(b.id))
export const newRequests = (d: Data) => centreOrders(d).filter((o) => { const g = statusOf(d, o.id, 'centre'); return g.group === 'need' && !o.received })
export const openChats = (d: Data) => ['suresh', 'harish', 'george'].filter((k) => !d.replies[k]?.length && (k !== 'suresh' || d.day === 13)).concat(d.questions.filter((q) => q.farmer === 'Suresh' && !q.status).map(() => 'q'))
export const toCheck = (d: Data) => d.loads.filter((l) => !l.check || l.check === 'retaken')
export const tripsToApprove = (d: Data) => { const n: string[] = []; for (let t = d.day; t <= d.day + 3; t++) { collectTrips(d, t).forEach((x) => { if (!x.approved && t >= d.day && t <= d.day + 1) n.push(x.key) }); deliveryTrips(d, t).forEach((x) => { if (!x.approved && t <= d.day + 2 && !x.drops.every((y) => d.orders[y.order].received)) n.push(x.key) }) } return n }
export const cropChecks = (d: Data) => ['harish', 'vijay'].filter((k) => !d.crops[k] && d.day <= 18)
export const openDisputes = (d: Data) => d.questions.filter((q) => !q.status)
export const openRejects = (d: Data) => Object.values(d.orders).filter((o) => runsHere(d, o)).flatMap((o) => o.rejects.filter((r) => !r.suggest && !r.decision).map((r) => ({ o, r })))

export function centreNeeds(d: Data): NeedRow[] {
  const out: NeedRow[] = []
  centreOrders(d).forEach((o) => {
    const st = statusOf(d, o.id, 'centre'), to = `/centre/requests/${o.id}`, crops = o.lines.map((l) => l.crop), s = shorts(d, o)
    if (o.received) return
    if (!o.accepted) out.push({ id: o.id, title: `New job from Meera: ${buyerOf(o)}, ${kg(sum(needHere(d, o).map((x) => x.kg)) || orderKg(o))}`, text: `Order ${o.id}. Collect on ${day(collectDay(o))}. Choose which farms to ask.`, when: 'Today', to, cta: 'Choose farms', crops, hot: true })
    else if (shareReady(d, o)) out.push({ id: o.id, title: `${o.lines[0].crop} are ready to share out`, text: `Order ${o.id}, ${buyerOf(o)}. 5 of 6 farms have replied.`, when: 'Tomorrow', to: to + '/share', cta: 'Share out', crops })
    else if (s.length && st.group === 'need' && !o.collected) out.push({ id: o.id, title: `${and(s.map((x) => cap(low(x.crop))))} are ${kg(sum(s.map((x) => x.kg)))} short`, text: `Order ${o.id}, ${buyerOf(o)}.`, when: 'Today', to: o.id === '1042' ? to + '/short' : to, cta: 'Call a backup', crops: s.map((x) => x.crop), hot: true })
    else if (waiting(o).some((f) => f.farm === 'George') && waiting(o).length === 1) out.push({ id: 'g' + o.id, title: 'George has not answered', text: `Order ${o.id}. ${kg(waiting(o)[0].kg)} of ${low(waiting(o)[0].crop)}. They often answer late.`, when: 'Today', to, cta: 'Call George', crops: [waiting(o)[0].crop] })
  })
  const ch = openChats(d); if (ch.length) out.push({ id: 'chat', title: `${plural(ch.length, 'farmer')} ${ch.length > 1 ? 'are' : 'is'} waiting for an answer`, text: ch.includes('suresh') ? 'Suresh asks if the van can come later tomorrow.' : ch.includes('harish') ? 'Harish’s carrots have yellow leaves.' : 'George asks when a payment arrives.', when: 'Today', to: '/centre/chat', cta: 'Open messages', crops: [] })
  openRejects(d).forEach(({ o, r }) => out.push({ id: 'r' + o.id, title: `${buyerOf(o)} rejected ${kg(r.kg)} of ${low(r.crop)}`, text: `Order ${o.id}. ${r.staff ? 'The delivery photos are in.' : 'Waiting for the delivery photos.'}`, when: 'Today', to: '/centre/rejections', cta: 'Compare photos', crops: [r.crop] }))
  openDisputes(d).forEach((q) => out.push({ id: q.id, title: `${q.farmer} says their weight is wrong`, text: `Order ${q.about}. ${q.about === '1031' ? 'They say 52 kg, the invoice says 48 kg. ' : ''}Photos are ready.`, when: 'By 5 pm', to: '/centre/disputes', cta: 'Check photos', crops: ['Tomatoes'] }))
  const t = tripsToApprove(d); if (t.length) out.push({ id: 'trips', title: 'Trips are ready to approve', text: `${plural(t.length, 'trip')}. Farmers and buyers get their times when you approve.`, when: 'By 6 pm', to: '/centre/trips', cta: 'Check trips', crops: [] })
  const p = toCheck(d); if (p.length) out.push({ id: 'photos', title: `${plural(p.length, 'load')} to check`, text: and(p.map((l) => `${kg(l.weighed - l.bad)} of ${low(l.crop)} from ${l.farm}`)).replace(/^./, (x) => x.toUpperCase()) + '.', when: 'Today', to: '/centre/quality', cta: 'Check photos', crops: p.map((l) => l.crop) })
  const ask = toAsk(d); if (ask.length && d.day <= SURVEY.by) out.push({ id: 'survey', title: `${plural(ask.length, 'farm')} still to ask about ${SURVEY.month}’s crops`, text: `${and(ask)}. The harvest calendar needs their answers.`, when: `By ${day(SURVEY.by)}`, to: '/centre/survey', cta: 'Ask them', crops: cropsOf(d, ask[0]).slice(0, 2).map((x) => x.crop) })
  const c = cropChecks(d); if (c.length && !ask.length) out.push({ id: 'crops', title: `${plural(c.length, 'crop')} ${c.length > 1 ? 'need' : 'needs'} a check before harvest`, text: c.length > 1 ? 'Harish’s carrots, then Vijay’s tomatoes.' : c[0] === 'harish' ? 'Harish’s carrots.' : 'Vijay’s tomatoes.', when: 'By Fri 15 Jan', to: '/centre/calendar', cta: 'See crops', crops: ['Carrots', 'Tomatoes'].slice(0, c.length) })
  return out
}
