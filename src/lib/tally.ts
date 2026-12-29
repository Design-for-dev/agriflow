import { asDate } from './format'

/** One line for the accounts: money a buyer owes, money a farm is owed, or a payment that came in. */
export interface Entry { kind: 'Sales' | 'Purchase' | 'Receipt'; id: string; day: number; who: string; what: string; amount: number }
const LEDGER = { Sales: 'Vegetable Sales', Purchase: 'Vegetable Purchases', Receipt: 'Bank' } as const
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const isoDay = (d: number) => { const t = asDate(d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` }

/** The XML that Tally reads from Import, Vouchers. In Tally, a debit is a negative amount. */
export function tallyXml(list: Entry[]) {
  const people = new Map<string, string>(); list.forEach((e) => people.set(e.who, e.kind === 'Purchase' ? 'Sundry Creditors' : 'Sundry Debtors'))
  const own = [[LEDGER.Sales, 'Sales Accounts'], [LEDGER.Purchase, 'Purchase Accounts']] as const
  const ledger = ([name, parent]: readonly [string, string]) => `<TALLYMESSAGE xmlns:UDF="TallyUDF"><LEDGER NAME="${esc(name)}" ACTION="Create"><NAME>${esc(name)}</NAME><PARENT>${parent}</PARENT></LEDGER></TALLYMESSAGE>`
  const side = (name: string, amount: number) => `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${esc(name)}</LEDGERNAME><ISDEEMEDPOSITIVE>${amount < 0 ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE><AMOUNT>${amount.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`
  const voucher = (e: Entry) => { const [debit, credit] = e.kind === 'Sales' ? [e.who, LEDGER.Sales] : e.kind === 'Purchase' ? [LEDGER.Purchase, e.who] : [LEDGER.Receipt, e.who]; return `<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="${e.kind}" ACTION="Create"><DATE>${isoDay(e.day).replace(/-/g, '')}</DATE><VOUCHERTYPENAME>${e.kind}</VOUCHERTYPENAME><VOUCHERNUMBER>${esc(e.id)}</VOUCHERNUMBER><PARTYLEDGERNAME>${esc(e.who)}</PARTYLEDGERNAME><NARRATION>${esc(e.what)}</NARRATION>${side(debit, -e.amount)}${side(credit, e.amount)}</VOUCHER></TALLYMESSAGE>` }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Example figures from a design prototype -->\n<ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>All Masters</REPORTNAME></REQUESTDESC><REQUESTDATA>\n${[...own, ...people].map(ledger).join('\n')}\n${list.map(voucher).join('\n')}\n</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>\n`
}
export const entryRows = (list: Entry[]) => [['Date', 'Type', 'Number', 'Name', 'Details', 'Amount in rupees'], ...list.map((e) => [isoDay(e.day), e.kind, e.id, e.who, e.what, e.amount])]
export const KIND = { Sales: 'Buyer invoices', Purchase: 'Farm payments', Receipt: 'Money received' }
