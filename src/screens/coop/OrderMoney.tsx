import { Link, Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CENTRES, CROPS } from '@/data/story'
import { day, inr, kg, own, plural, sum } from '@/lib/format'
import { payFarms, useApp } from '@/store/store'
import { buyerOf, good, invoicesOf, itemsText, linesFor, loadFor, orderKg, orderMoney, payDay, payFarmsDay, planOf, termsOf } from '@/store/derive'
import { Face, Note, Page, PageHead, Pair, Section, StatusBadge, TextLink } from '@/components/agri/bits'
import { RATE, deepMoney } from './moneyData'
import { cn } from '@/lib/utils'

export default function OrderMoney() {
  const { id = '' } = useParams(), d = useApp(), o = d.orders[id]
  if (!o) return <Navigate to="/co-op/money" replace />
  const m = deepMoney(d, id), B = buyerOf(o), done = !!o.received, r = o.rejects.find((x) => !x.decision), lost = sum(o.rejects.map((x) => x.kg * CROPS[x.crop].farm)), raw = orderMoney(d, id)
  const farms = linesFor(o).filter((f) => f.ans !== 'no' && f.kg > 0).map((f) => { const l = loadFor(d, id, f), n = l ? good(l) : f.kg; return { ...f, n, pay: n * CROPS[f.crop].farm } })
  const others = planOf(d, id).jobs.filter((j) => j.centre !== 'n' && j.collect.length).map((j) => ({ c: CENTRES[j.centre], n: sum(j.collect.map((x) => x.kg)), pay: sum(j.collect.map((x) => x.kg * CROPS[x.crop].farm)) }))
  const pay = payFarmsDay(o), due = payDay(o), rest = Math.max(0, m.keep), parts = [['Farmers', raw.farm, 'bg-primary'], ['Transport', raw.transport, 'bg-chart-3'], ['Co-op keeps', rest, 'bg-chart-2']] as const, all = sum(parts.map((x) => x[1]))
  const inv = o.signed ? invoicesOf(d, o.buyer).find((i) => i.order === id && !i.paid) : undefined
  return (
    <Page>
      <PageHead title={`Money for order ${id}`} sub={`${B}, ${itemsText(o).toLowerCase()}, ${done ? 'delivered' : 'for'} ${day(o.deliver)}`} back={{ to: `/co-op/orders/${id}`, label: `Order ${id}` }} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-10">
          <Section title={`Where ${inr(m.buyer)} ${done ? 'goes' : 'will go'}`}>
            <div className="flex h-9 gap-0.5 overflow-hidden rounded-lg" aria-hidden>{parts.map(([t, v, c]) => <span key={t} className={cn('min-w-1 origin-left', c)} style={{ width: `${(v / all) * 100}%` }} />)}</div>
            <ul className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-sm">{parts.map(([t, v, c]) => <li key={t} className="flex items-center gap-2"><span className={cn('size-3 rounded-sm', c)} />{t} <b className="font-semibold">{inr(v)}</b></li>)}</ul>
            <div className="mt-6 divide-y">
              <Pair k={<>Buyer pays<span className="block text-sm">{kg(orderKg(o) - sum(o.rejects.map((x) => x.kg)))} {done ? 'accepted' : 'ordered'}</span></>} v={inr(m.buyer)} />
              <Pair k={<>Farmers are paid<span className="block text-sm">{kg(orderKg(o))} bought</span></>} v={inr(-m.farm)} />
              <Pair k="Transport" v={inr(-m.transport)} />
              <Pair k={m.keep < 0 ? 'Co-op loses' : 'Co-op keeps'} v={inr(m.keep)} strong bad={m.keep < 0} />
              <Pair k={<>Staff, fuel and centres<span className="block text-sm">This order’s share of the month’s ₹58,000</span></>} v={inr(-m.running)} />
              <Pair k="Profit without a loan" v={inr(m.clear)} strong bad={m.clear < 0} />
              <Pair k={<>Loan interest<span className="block text-sm">If you borrow {inr(m.farm)} for {m.days} days at {RATE}% a year</span></>} v={inr(-m.loan)} />
              <Pair k="Profit with a loan" v={inr(m.after)} strong bad={m.after < 0} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Example figures.</p>
          </Section>
          {farms.length > 0 && <Section title="Farmers in this order" action={done && !o.farmsPaid ? <Button variant="outline" onClick={() => { payFarms(id); toast.success(`${plural(farms.length, 'farmer')} marked as paid`, { description: 'Pay them through your bank. They hear about it in their own language.' }) }}>Mark as paid</Button> : undefined}>
            <ul className="divide-y">{farms.map((f, i) => <li key={f.farm + f.crop + i} className="flex items-center gap-3.5 py-3"><Face name={f.farm} /><span className="min-w-0 flex-1"><span className="block font-semibold">{f.farm}</span><span className="block text-sm text-muted-foreground">{kg(f.n)} of {f.crop.toLowerCase()}</span></span><span className="text-right"><span className="block font-semibold">{inr(f.pay)}</span><span className={cn('block text-sm', o.farmsPaid ? 'text-ok' : 'text-muted-foreground')}>{o.farmsPaid ? `Paid ${day(o.farmsPaid)}` : `By ${day(pay)}`}</span></span></li>)}
              {others.map((x) => <li key={x.c.name} className="flex items-center gap-3.5 py-3"><Face name={x.c.manager} /><span className="min-w-0 flex-1"><span className="block font-semibold">Farms at {x.c.name}</span><span className="block text-sm text-muted-foreground">{kg(x.n)}</span></span><span className="font-semibold">{inr(x.pay)}</span></li>)}</ul>
          </Section>}
        </div>
        <aside className="flex h-fit flex-col gap-6 lg:sticky lg:top-[calc(var(--demo-h)+24px)]">
          <div className="rounded-2xl border p-5"><div className="flex items-start justify-between gap-3"><h2 className="text-lg font-semibold">{own(B)} contract</h2><StatusBadge tone={o.buyerPaid ? 'ok' : done ? 'warn' : 'done'}>{o.buyerPaid ? 'Paid' : done ? 'Not paid yet' : 'After delivery'}</StatusBadge></div><p className="mt-2 text-2xl font-semibold">{inr(m.buyer)}</p><p className="text-muted-foreground">{o.buyerPaid ? `Paid on ${day(o.buyerPaid)}` : `Due ${day(due)}, ${termsOf(o)} days after delivery`}</p>{inv && <Button variant="outline" className="mt-4 w-full" asChild><Link to={`/co-op/loans?new=${inv.id}`}>Borrow against this contract</Link></Button>}</div>
          <div><h2 className="font-semibold">The wait</h2><div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-2 text-sm font-semibold"><span>{day(pay)}</span><span className="relative h-1.5 rounded-full bg-chart-3"><span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 whitespace-nowrap">{m.days} days</span></span><span>{day(due)}</span></div><div className="mt-1 flex justify-between text-sm text-muted-foreground"><span>Farmers paid</span><span>Buyer pays</span></div><p className="mt-3">The co-op covers {inr(m.farm)} for {m.days} days.{!done && ' You can borrow against the contract as soon as the buyer signs it at delivery.'}</p></div>
          {lost > 0 && <Note tone="warn">The rejected produce cost the co-op {inr(lost)}. {r ? <TextLink to={`/co-op/orders/${id}`} className="text-warn underline">Decide what to do with it</TextLink> : o.rejects[0].decision === 'lower' ? 'You listed it at a lower price to win some of that back.' : ''}</Note>}
        </aside>
      </div>
    </Page>
  )
}
