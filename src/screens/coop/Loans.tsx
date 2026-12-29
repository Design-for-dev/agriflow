import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ChevronRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LENDERS } from '@/data/story'
import { day, inr, own, plural, sum } from '@/lib/format'
import { addLoan, useApp } from '@/store/store'
import { invoicesOf, ledger } from '@/store/derive'
import type { Loan } from '@/store/types'
import { Choice, Money, Page, PageHead, Pair, Section, StatusBadge } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'

interface More { kind: string; so: number; total: number; next: number; nextDay: number; start: string; end: string; use: [string, number][] }
const F = 'Paying farmers before buyers pay', N = 'Not used yet'
const MORE: Record<string, More> = {
  l1: { kind: '12-month loan', so: 27000, total: 37500, next: 50000, nextDay: 22, start: '1 Jul 2026', end: '30 Jun 2027', use: [[F, 320000], ['Crates and scales', 130000], ['Van repairs', 50000]] },
  l2: { kind: '18-month loan', so: 13750, total: 27500, next: 10000, nextDay: 32, start: '1 Jul 2026', end: '1 Dec 2027', use: [[F, 100000], [N, 100000]] },
}
export default function Loans() {
  const d = useApp(), [q, setQ] = useSearchParams(), [open, set] = useState(''), cur = d.loans.find((l) => l.id === open)
  const uses = new Map<string, number>(); d.loans.forEach((l) => (MORE[l.id]?.use ?? [[F, l.amount] as [string, number]]).forEach(([k, v]) => uses.set(k, (uses.get(k) ?? 0) + v)))
  const total = sum(d.loans.map((l) => l.amount)), left = (l: Loan) => (l.id === 'l1' && d.day >= 22 ? l.left - 50000 : l.back && d.day >= l.back ? 0 : l.left)
  return (
    <Page className="max-w-[920px]">
      <PageHead title="Loans" sub={<><Money n={sum(d.loans.map(left))} className="font-semibold text-foreground" /> left to repay on {plural(d.loans.length, 'loan')}</>}><Button onClick={() => setQ({ new: '1' })}><Plus />New loan</Button></PageHead>
      <ul className="divide-y border-y">{d.loans.map((l) => { const m = MORE[l.id], p = 1 - left(l) / l.amount; return <li key={l.id}><button type="button" onClick={() => set(l.id)} className="press focus-ring grid w-full grid-cols-[minmax(0,1fr)_20px] items-center gap-x-6 gap-y-3 py-5 text-left hover:bg-muted/60 active:!scale-100 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1fr)_20px]">
        <span><span className="block font-semibold">{l.lender}</span><span className="block text-sm text-muted-foreground">{m?.kind ?? `Against ${l.against}`}, {l.rate}% a year</span></span>
        <ChevronRight className="size-4 text-muted-foreground max-sm:row-span-3 sm:order-last" aria-hidden />
        <span><span className="flex justify-between gap-3 text-sm"><span><b className="font-semibold">{inr(left(l))}</b> left</span><span className="text-muted-foreground">of {inr(l.amount)}</span></span><span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full origin-left rounded-full bg-primary transition-transform duration-(--dur-slow) ease-out" style={{ transform: `scaleX(${p})` }} /></span></span>
        <span className="sm:text-right"><span className="block text-sm text-muted-foreground">Next repayment</span><span className="block font-semibold">{m ? `${inr(m.next)}, ${day(l.id === 'l1' && d.day >= 22 ? 53 : m.nextDay)}` : `${inr(l.amount + (l.cost ?? 0))}, ${day(l.back!)}`}</span></span>
      </button></li> })}</ul>
      <Section title="How the money is used" sub={`${inr(total)} borrowed in total`} className="mt-10"><ul className="flex max-w-xl flex-col gap-4">{[...uses].sort((a, b) => Number(a[0] === N) - Number(b[0] === N) || b[1] - a[1]).map(([k, v]) => <li key={k}><span className="flex justify-between"><span>{k}</span><span className="font-semibold">{inr(v)}</span></span><span aria-hidden className="mt-1.5 block h-2 rounded-r bg-chart-2" style={{ width: `${(v / total) * 100}%`, opacity: k === N ? 0.45 : 1 }} /></li>)}</ul></Section>
      <Details open={!!cur} onClose={() => set('')} title={cur ? `${inr(cur.amount)} from ${cur.lender}` : ''} sub={cur && (MORE[cur.id]?.kind ?? `Against ${cur.against}`)}>
        {cur && (MORE[cur.id] ? <><Pair k="Borrowed" v={inr(cur.amount)} /><Pair k="Paid back" v={inr(cur.amount - left(cur))} /><Pair k="Left to repay" v={inr(left(cur))} strong /><Pair k="Interest" v={`${cur.rate}% a year`} /><Pair k="Interest so far" v={inr(MORE[cur.id].so)} /><Pair k="Interest in total" v={inr(MORE[cur.id].total)} /><Pair k="Started" v={MORE[cur.id].start} /><Pair k="Ends" v={MORE[cur.id].end} /><h3 className="mt-6 mb-1 font-semibold">Used for</h3>{MORE[cur.id].use.map(([k, v]) => <Pair key={k} k={k} v={inr(v)} />)}</>
          : <><Pair k="Borrowed" v={inr(cur.amount)} /><Pair k="Interest" v={inr(cur.cost ?? 0)} /><Pair k="Total to pay back" v={inr(cur.amount + (cur.cost ?? 0))} strong /><Pair k="Pay back by" v={day(cur.back!)} /><Pair k="Paid back from" v={cur.against} /></>)}
        <p className="mt-6 text-sm text-muted-foreground">Example lender and figures.</p>
      </Details>
      <NewLoan open={q.has('new')} onClose={() => setQ({}, { replace: true })} />
    </Page>
  )
}

/** Borrow against a contract a buyer has signed. */
function NewLoan({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useApp(), go = useNavigate(), L = ledger(d), low = L.low.find((x) => x.day >= d.day), city = L.days.flatMap((x) => x.rows).find((r) => r.id === 'city20')?.day ?? 20
  const fresh = invoicesOf(d, 'fresh').find((i) => !i.paid), xyz = invoicesOf(d).find((i) => !i.paid)
  const C = [...(d.day < city ? [{ who: 'CityFresh Stores', v: 210000, pays: city, note: 'Paid on time, 17 of 18' }] : []), ...(fresh ? [{ who: 'FreshMart Grocers', v: fresh.total, pays: fresh.due, note: 'Paid on time, 15 of 24' }] : []), ...(xyz ? [{ who: 'XYZ', v: xyz.total, pays: xyz.due, note: 'First order' }] : [])]
  const [k, setK] = useState(0), c = C[k] ?? C[0], max = c ? Math.floor((c.v * 0.8) / 100) * 100 : 0, need = low ? Math.ceil(-low.left / 1000) * 1000 : 25000
  const [n, setN] = useState<number | null>(null), amt = Math.min(max, n ?? need), [rate, setRate] = useState('18'), [step, setStep] = useState(0)
  const days = c ? c.pays - d.day : 0, cost = Math.round((amt * Number(rate || 0)) / 100 * days / 365), short = low ? Math.max(0, -low.left - amt) : 0
  const close = () => { onClose(); setStep(0); setN(null); setK(0) }
  const save = () => { addLoan('Example Contract Lender', amt, Number(rate), `${own(c.who)} contract`, c.pays); toast.success(`${inr(amt)} added to your cash plan`, { description: low && !short ? `All farmers can be paid on ${day(low.day)}.` : undefined, action: { label: 'See cash', onClick: () => void go('/co-op/money') } }); close() }
  return (
    <Details open={open} onClose={close} title="Borrow against a contract" sub={low ? `You are ${inr(-low.left)} short on ${day(low.day)}` : 'Your cash is enough for every payment'} footer={c && (step === 0 ? <Button className="w-full" disabled={!amt || !Number(rate)} onClick={() => setStep(1)}>Next</Button> : <div className="flex w-full gap-2"><Button variant="outline" onClick={() => setStep(0)}>Back</Button><Button className="flex-1" onClick={save}>The money has arrived</Button></div>)}>
      {!c ? <p className="text-muted-foreground">No contract is waiting to be paid right now.</p> : step === 0 ? <div className="flex flex-col gap-7">
        <div><p className="mb-2.5 font-semibold">Which contract?</p><div role="radiogroup" aria-label="Contract" className="flex flex-col gap-2.5">{C.map((x, i) => <Choice key={x.who} on={i === k} onPick={() => { setK(i); setN(null) }} title={<span className="flex w-full justify-between gap-3"><span>{x.who}</span><span>{inr(x.v)}</span></span>} note={`Pays ${day(x.pays)}. ${x.note}`} />)}</div></div>
        <div><p className="mb-2.5 font-semibold">How much?</p><KgAmount value={amt} max={max} onChange={setN} /><p className="mt-2 text-sm text-muted-foreground">Up to {inr(max)}, 80% of the contract</p></div>
        <div><label htmlFor="rate" className="mb-2.5 block font-semibold">Interest a year</label><span className="flex items-center gap-2"><Input id="rate" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, '').slice(0, 4))} className="h-11 w-24" />%</span></div>
        <div className="rounded-xl bg-leaf-soft p-4"><Pair k={`Interest for ${days} days`} v={`About ${inr(cost)}`} className="py-1" /><Pair k="Total to pay back" v={inr(amt + cost)} strong className="py-1" />{low && <p className="mt-2 border-t border-primary/15 pt-2.5 text-sm">{short ? `${inr(short)} is still missing on ${day(low.day)}.` : `All farmers can be paid on ${day(low.day)}.`}</p>}</div>
      </div> : <div><StatusBadge tone="info">Agreed outside AgriFlow</StatusBadge><p className="mt-4 text-lg leading-snug">Agree the loan with your lender first. Then record it here, so your cash plan stays right.</p><div className="mt-5 divide-y border-y"><Pair k="Borrow" v={inr(amt)} /><Pair k="Interest" v={`${inr(cost)}, at ${rate}% a year`} /><Pair k="Pay back" v={`${inr(amt + cost)} by ${day(c.pays)}`} /><Pair k="Paid back from" v={`${own(c.who)} payment`} /></div><p className="mt-4 text-sm text-muted-foreground">Lender: Example Contract Lender. {LENDERS.length} other lenders are in your list.</p></div>}
    </Details>
  )
}
const KgAmount = ({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) => <span className="flex items-center gap-3"><Button variant="outline" onClick={() => onChange(Math.max(1000, value - 5000))} disabled={value <= 1000} aria-label="Less">−</Button><Money n={value} className="min-w-28 justify-center text-2xl font-semibold" /><Button variant="outline" onClick={() => onChange(Math.min(max, value + 5000))} disabled={value >= max} aria-label="More">+</Button></span>
