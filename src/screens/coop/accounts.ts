import { BUYERS, CENTRES, CROPS, type BuyerId } from '@/data/story'
import { kg, low, sum } from '@/lib/format'
import type { Entry } from '@/lib/tally'
import type { Data } from '@/store/types'
import { BILL, good, invoicesOf, linesFor, loadFor, planOf } from '@/store/derive'

/** Every invoice, farm payment and buyer payment so far, ready for the accounts. */
export function entriesOf(d: Data): Entry[] {
  const out: Entry[] = []
  for (const b of Object.keys(BUYERS) as BuyerId[]) for (const v of invoicesOf(d, b)) {
    const what = v.id === BILL ? 'December orders' : `Order ${v.order}`
    out.push({ kind: 'Sales', id: v.id, day: v.day, who: BUYERS[b].name, what, amount: v.total })
    if (v.paid && v.paid <= d.day) out.push({ kind: 'Receipt', id: `R-${v.id.slice(4)}`, day: v.paid, who: BUYERS[b].name, what: `${what}, paid`, amount: v.total })
  }
  for (const o of Object.values(d.orders)) {
    if (!o.received) continue
    const add = (who: string, what: string, amount: number) => { if (amount) out.push({ kind: 'Purchase', id: `F-${o.id}-${out.filter((e) => e.id.startsWith(`F-${o.id}`)).length + 1}`, day: o.received!.day, who, what: `${what}, order ${o.id}`, amount }) }
    linesFor(o).filter((f) => f.ans !== 'no' && f.kg > 0).forEach((f) => { const l = loadFor(d, o.id, f), n = l ? good(l) : f.kg; add(f.farm, `${kg(n)} of ${low(f.crop)}`, n * CROPS[f.crop].farm) })
    planOf(d, o.id).jobs.filter((j) => j.centre !== 'n' && j.collect.length).forEach((j) => add(`Farms at ${CENTRES[j.centre].name}`, kg(sum(j.collect.map((x) => x.kg))), sum(j.collect.map((x) => x.kg * CROPS[x.crop].farm))))
  }
  return out.sort((a, b) => a.day - b.day || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id))
}
