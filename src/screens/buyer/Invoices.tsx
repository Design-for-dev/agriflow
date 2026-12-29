import { useState } from 'react'
import { Link } from 'react-router'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { and, day, inr, kg, low, plural, rel, sum } from '@/lib/format'
import { savePdf } from '@/lib/pdf'
import { askInvoice, useApp } from '@/store/store'
import { invoicesOf, type Invoice } from '@/store/derive'
import { CropRow, Nothing, Note, Page, PageHead, Segments, StatusBadge } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'
import { cn } from '@/lib/utils'

type F = 'all' | 'due' | 'paid'
export default function Invoices() {
  const d = useApp(), all = invoicesOf(d), due = all.filter((i) => !i.paid), late = due.filter((i) => i.due < d.day), [f, setF] = useState<F>('all'), [id, setId] = useState(''), v = all.find((i) => i.id === id)
  const rows = all.filter((i) => f === 'all' || (f === 'paid') === !!i.paid), next = [...due].sort((a, b) => a.due - b.due)[0], get = (i: Invoice) => { savePdf(i); toast(`${i.id}.pdf saved`) }
  return (
    <Page>
      <PageHead title="Invoices" />
      {all.length === 0 ? <Nothing action={<Button variant="outline" asChild><Link to="/buyer">My orders</Link></Button>}>No invoices yet. You get one after each delivery, only for what you accept.</Nothing> : <>
        <p className="text-muted-foreground">To pay</p><p className="text-5xl font-semibold tracking-tight">{inr(sum(due.map((i) => i.total)))}</p>
        <p className={cn('mt-1.5 text-muted-foreground', late.length && 'font-semibold text-bad')}>{late.length ? `${plural(late.length, 'invoice')} overdue` : next ? `Next is ${inr(next.total)} by ${day(next.due)}` : 'Everything is paid. Thank you.'}</p>
        <Segments label="Invoices" value={f} onChange={setF} className="mt-7 mb-2" items={[{ id: 'all', label: 'All', n: all.length }, { id: 'due', label: 'To pay', n: due.length }, { id: 'paid', label: 'Paid', n: all.length - due.length }]} />
        {rows.length ? <ul className="divide-y border-t">{rows.map((i) => <li key={i.id} className="flex items-center gap-2 border-b"><button type="button" onClick={() => setId(i.id)} className="press focus-ring grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-4 text-left hover:bg-muted/60 active:!scale-100 md:grid-cols-[auto_minmax(0,1fr)_9rem_6rem]"><CropRow crops={i.order ? i.lines.map((l) => l.crop.split(',')[0]) : ['Tomatoes', 'Onions', 'Potatoes', 'Cauliflower']} size="size-14" /><span className="min-w-0"><span className="block truncate font-semibold">{i.lines.length > 1 ? `${i.lines.length} items, ${kg(sum(i.lines.map((l) => l.kg)))}` : `${i.lines[0]?.crop}, ${kg(i.lines[0]?.kg ?? 0)}`}</span><span className="block truncate text-sm text-muted-foreground">{i.order ? `Order ${i.order}, delivered ${day(i.day)}` : `December bill, sent ${day(i.day)}`}</span></span><span className="max-md:col-start-2"><StatusBadge tone={i.paid ? 'done' : i.due < d.day ? 'bad' : 'warn'}>{i.paid ? `Paid ${day(i.paid)}` : `By ${day(i.due)}`}</StatusBadge></span><span className="text-right font-semibold max-md:col-start-3 max-md:row-start-1">{inr(i.total)}</span></button><Button variant="ghost" size="icon" aria-label={`Download ${i.id}`} onClick={() => get(i)}><Download /></Button></li>)}</ul> : <Nothing>{f === 'paid' ? 'No paid invoices yet.' : 'Nothing to pay.'}</Nothing>}
      </>}
      <Details open={!!v} onClose={() => setId('')} title={v?.id} sub={v ? (v.paid ? `Paid on ${day(v.paid)}` : `Pay by ${day(v.due)}`) : ''} footer={v && <Button onClick={() => get(v)}><Download />Download</Button>}>{v && <One key={v.id} v={v} />}</Details>
    </Page>
  )
}
function One({ v }: { v: Invoice }) {
  const d = useApp(), q = d.invoiceQ[v.id], [open, setOpen] = useState(false), [w, setW] = useState(''), [t, setT] = useState('')
  return (
    <>
      <p className="text-4xl font-semibold tracking-tight">{inr(v.total)}</p><p className="mt-1 text-muted-foreground">{v.order ? `Order ${v.order}, delivered ${day(v.day)}` : `One bill for December, sent ${day(v.day)}`}</p>
      <ul className="mt-5 divide-y border-y">{v.lines.map((l) => <li key={l.crop} className="flex justify-between gap-3 py-3"><span>{l.crop}<span className="block text-sm text-muted-foreground">{kg(l.kg)} at {inr(l.price)}</span></span><span className="font-medium">{inr(l.kg * l.price)}</span></li>)}{v.extra > 0 && <li className="flex justify-between py-3"><span>Extra transport, as you agreed</span><span className="font-medium">{inr(v.extra)}</span></li>}</ul>
      {v.rejected.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Not billed: {and(v.rejected.map((r) => `${kg(r.kg)} of ${low(r.crop)} (${low(r.why)})`))}.</p>}
      {v.signed && <p className="mt-3 text-sm text-muted-foreground">Contract signed by {v.signed}.</p>}
      <div className="mt-7">{q ? <Note tone={q.answer ? 'ok' : 'info'}><b className="font-semibold">You asked about {low(q.about)}, {rel(q.day, d.day).toLowerCase()}.</b> {q.text}<span className="mt-1 block">{q.answer ? `Meera: ${q.answer}` : 'Meera answers within one day, with a reason.'}</span></Note> : !open ? <Button variant="outline" onClick={() => setOpen(true)}>Something is not right</Button> : (
        <form onSubmit={(e) => { e.preventDefault(); askInvoice(v.id, w, t.trim()); toast.success('Sent to Meera') }}><p className="mb-2 font-semibold">What is it about?</p><div className="flex flex-wrap gap-2">{['Weight', 'Quality', 'Price', 'Something else'].map((x) => <button key={x} type="button" role="radio" aria-checked={w === x} onClick={() => setW(x)} className={cn('press focus-ring min-h-11 rounded-xl border border-input px-3.5 text-sm font-medium', w === x && 'border-primary bg-leaf-soft font-semibold text-accent-foreground')}>{x}</button>)}</div><Textarea value={t} onChange={(e) => setT(e.target.value)} placeholder="Tell Meera what happened" aria-label="Tell Meera what happened" className="mt-3" /><div className="mt-3 flex gap-2"><Button type="submit" disabled={!w}>Send to Meera</Button><Button variant="ghost" type="button" onClick={() => setOpen(false)}>Cancel</Button></div>{!v.paid && <p className="mt-2 text-sm text-muted-foreground">Pay the part you agree with by {day(v.due)}.</p>}</form>)}</div>
    </>
  )
}
