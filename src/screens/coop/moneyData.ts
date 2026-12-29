import type { BuyerId } from '@/data/story'
import { BUYERS } from '@/data/story'
import { sum } from '@/lib/format'
import type { Data } from '@/store/types'
import { invoicesOf, isBegun, ledger, orderMoney, payDay, payFarmsDay } from '@/store/derive'

export interface Due { amount: number; day: number; late?: boolean; note?: string }
/** What a buyer still has to pay: monthly bills, then invoices for single orders. */
export function duesOf(d: Data, b: BuyerId): Due[] {
  const out: Due[] = [], rows = ledger(d).days.flatMap((x) => x.rows)
  const bill = (amount: number, day: number, id: string) => { const pays = rows.find((r) => r.id === id)?.day ?? 99; if (d.day < pays) out.push({ amount, day, late: day < d.day }) }
  if (b === 'city') bill(210000, 20, 'city20')
  if (b === 'fresh') { bill(40000, 8, 'fresh-late'); bill(60000, 22, 'fresh22') }
  if (b === 'hill') bill(17600, 15, 'small15')
  if (b === 'valley') bill(2400, 15, 'small15')
  invoicesOf(d, b).filter((i) => !i.paid).forEach((i) => out.push({ amount: i.total, day: i.due, late: i.due < d.day }))
  return out
}
export const owed = (d: Data) => sum((Object.keys(BUYERS) as BuyerId[]).flatMap((b) => duesOf(d, b).map((x) => x.amount)))

/** Profit by month, after every cost. January is worked out from what is expected. Example figures. */
export const MONTHS: [string, string, number][] = [['Aug', 'August', 18200], ['Sep', 'September', 21500], ['Oct', 'October', 24800], ['Nov', 'November', 12400], ['Dec', 'December', 27600], ['Jan', 'January', 30125]]
export const RUNNING = 58000, SALES = 620637, RATE = 18
/** One order after its share of January's running costs, and with a loan for the wait. */
export function deepMoney(d: Data, id: string) {
  const o = d.orders[id], m = orderMoney(d, id), days = payDay(o) - payFarmsDay(o), running = Math.round((m.buyer / SALES) * RUNNING), loan = Math.round((m.farm * RATE) / 100 * days / 365)
  return { ...m, days, running, clear: m.keep - running, loan, after: m.keep - running - loan }
}
export const settled = (d: Data) => Object.values(d.orders).filter((o) => o.received).sort((a, b) => b.deliver - a.deliver)
export const running = (d: Data) => Object.values(d.orders).filter((o) => !o.received && (o.kind !== 'choose' || isBegun(o))).sort((a, b) => a.deliver - b.deliver)
