import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { BUYER_NAME } from '@/data/story'
import { and, clock, day, inr, kg, low, plural, sum } from '@/lib/format'
import { useApp } from '@/store/store'
import { etaOf, laterParts, orderKg, planOf, statusOf } from '@/store/derive'
import { CropRow, Nothing, Page, PageHead, Pic, Section, StatusBadge } from '@/components/agri/bits'
import { PHOTO } from '@/data/images'
import { buyerTotal } from './shop'

const name = (l: { crop: string }[]) => (l.length > 3 ? `${l[0].crop}, ${low(l[1].crop)} and ${l.length - 2} more` : and(l.map((x, i) => (i ? low(x.crop) : x.crop))))
export default function BuyerHome() {
  const d = useApp(), mine = Object.values(d.orders).filter((o) => o.buyer === 'amart').sort((a, b) => b.deliver - a.deliver || Number(b.id) - Number(a.id))
  const ask = mine.filter((o) => o.plan.sent === 'buyer' && !o.plan.ans && !o.plan.go), today = mine.find((o) => o.deliver === d.day && !o.signed && o.collected != null && (o.left != null || o.received))
  const cart = Object.keys(d.cart.qty) as string[], old = mine.filter((o) => o.received), open = mine.filter((o) => !o.received), lows = d.lows
  return (
    <Page>
      <PageHead title="My orders"><Button asChild><Link to="/buyer/order">Order produce</Link></Button></PageHead>
      {today && <Link to={`/buyer/orders/${today.id}/track`} className="press focus-ring mb-6 grid overflow-hidden rounded-2xl bg-deep text-deep-foreground active:!scale-100 sm:grid-cols-[minmax(0,1fr)_300px]"><div className="p-6"><p className="opacity-80">{today.received ? 'Checked. One thing left' : today.arrived != null ? 'The van is at your back gate' : 'Your order is on its way'}</p><p className="mt-1 text-4xl font-semibold tracking-tight">{today.received ? 'Sign the contract' : today.arrived != null ? 'Check your order' : `About ${clock(etaOf(d, today))}`}</p><p className="mt-2 opacity-80">Order {today.id}, {plural(today.lines.length, 'item')}, {kg(orderKg(today))}</p><span className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-4 font-semibold text-deep">{today.received ? 'Review and sign' : today.arrived != null ? 'Start checking' : 'Track the van'}</span></div><Pic src={PHOTO.van(640, 460)} alt="" className="h-full min-h-40 rounded-none max-sm:hidden" /></Link>}
      {ask.map((o) => { const p = planOf(d, o.id); return <Link key={o.id} to={`/buyer/orders/${o.id}`} className="press focus-ring mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-warn-soft p-5 active:!scale-100"><CropRow crops={p.changed.length ? p.changed.map((i) => o.lines[i].crop) : o.lines.map((l) => l.crop)} size="size-16" /><div className="min-w-0 flex-1"><p className="text-lg font-semibold">{p.changed.length ? `Can part of your ${and(p.changed.map((i) => low(o.lines[i].crop)))} come differently?` : 'The co-op has a question about the price'}</p><p className="text-muted-foreground">Meera needs your answer for order {o.id}. No answer never counts as yes.</p></div><span className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-white">Answer</span></Link> })}
      {!mine.length && !lows.length && (
        <section className="overflow-hidden rounded-2xl border sm:grid sm:grid-cols-[minmax(0,1fr)_380px]"><div className="flex flex-col items-start justify-center gap-2 p-8"><h2 className="text-2xl font-semibold">Welcome, {BUYER_NAME}</h2><p className="max-w-sm text-muted-foreground">Order from farms around Nashik, a week to a month ahead. {d.cart.deliver === 22 && Object.keys(d.cart.qty).length ? 'Your cart is ready.' : ''}</p><div className="mt-3 flex flex-wrap gap-2"><Button size="lg" asChild><Link to="/buyer/order">See what is growing</Link></Button>{Object.keys(d.cart.qty).length > 0 && <Button size="lg" variant="outline" asChild><Link to="/buyer/cart">Open your cart</Link></Button>}</div></div><Pic src={PHOTO.shelves(800, 560)} alt="" className="h-72 rounded-none max-sm:h-44" /></section>
      )}
      {mine.length > 0 && cart.length > 0 && <Link to="/buyer/cart" className="press focus-ring mb-8 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-leaf-soft p-5 active:!scale-100"><CropRow crops={cart} size="size-14" /><div className="min-w-0 flex-1"><p className="text-lg font-semibold">Your next order is in the cart</p><p className="text-muted-foreground">{name(cart.map((crop) => ({ crop })))}, for {day(d.cart.deliver)}</p></div><span className="inline-flex h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white">Open the cart</span></Link>}
      {(open.length > 0 || lows.some((l) => l.deliver >= d.day)) && <Section title="On the way"><ul className="divide-y border-y">
        {open.map((o) => { const st = statusOf(d, o.id, 'buyer'); return <Row key={o.id} to={`/buyer/orders/${o.id}`} crops={o.lines.map((l) => l.crop)} title={name(o.lines)} sub={`Order ${o.id}, ${kg(orderKg(o))}`} when={day(o.deliver)} badge={<StatusBadge tone={st.tone}>{st.label}</StatusBadge>} amount={inr(buyerTotal(d, o.id))} /> })}
        {lows.filter((l) => l.deliver >= d.day).map((l) => <Row key={l.id} crops={l.lots.map((x) => x.crop)} title={and(l.lots.map((x, i) => (i ? low(x.crop) : x.crop)))} sub={`Order ${l.id}, second quality, ${kg(sum(l.lots.map((x) => x.kg)))}`} when={day(l.deliver)} badge={<StatusBadge tone="ok">Confirmed</StatusBadge>} amount={inr(sum(l.lots.map((x) => x.kg * x.price)))} />)}
      </ul></Section>}
      {old.length > 0 && <Section title="Delivered" className="mt-10"><ul className="divide-y border-y">{old.map((o) => { const st = statusOf(d, o.id, 'buyer'), more = laterParts(d, o.id).filter((x) => x.day > d.day); return <Row key={o.id} to={`/buyer/orders/${o.id}${o.signed ? '' : '/track'}`} crops={o.lines.map((l) => l.crop)} title={name(o.lines)} sub={more.length ? `Order ${o.id}. More comes on ${day(more[0].day)}` : `Order ${o.id}`} when={day(o.deliver)} badge={<StatusBadge tone={o.signed ? st.tone : 'warn'}>{o.signed ? st.label : 'Sign the contract'}</StatusBadge>} amount={inr(buyerTotal(d, o.id))} /> })}</ul></Section>}
      {mine.length > 0 && !open.length && !old.length && <Nothing>No orders yet.</Nothing>}
    </Page>
  )
}
function Row({ to, crops, title, sub, when, badge, amount }: { to?: string; crops: string[]; title: string; sub: string; when: string; badge: React.ReactNode; amount: string }) {
  const inner = <><CropRow crops={crops} size="size-14" /><span className="min-w-0"><span className="block truncate font-semibold">{title}</span><span className="block truncate text-sm text-muted-foreground">{sub}</span></span><span className="max-md:hidden"><span className="block text-sm text-muted-foreground">Delivery</span>{when}</span><span className="max-md:col-start-2">{badge}</span><span className="text-right font-semibold max-md:col-start-3 max-md:row-start-1">{amount}</span></>
  const c = 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-1 py-4 md:grid-cols-[auto_minmax(0,1.6fr)_0.7fr_11rem_6rem]'
  return <li>{to ? <Link to={to} className={'press focus-ring hover:bg-muted/60 active:!scale-100 ' + c}>{inner}</Link> : <div className={c}>{inner}</div>}</li>
}
