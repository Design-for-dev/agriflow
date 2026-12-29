import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { MapPin, Phone, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Crop } from '@/data/story'
import { and, clock, day, inr, kg, list, low, plural, sum } from '@/lib/format'
import { buyerAnswers, buyerSays, undoAnswer, useApp } from '@/store/store'
import { confirmBy, etaOf, invoicesOf, isBegun, laterParts, onVan, orderKg, payDay, planOf, shorts, statusOf, stepsOf } from '@/store/derive'
import { CropImage, DoneMark, Money, Note, Page, PageHead, Rise, Section, StatusBadge } from '@/components/agri/bits'
import { OrderTimeline } from '@/components/agri/timeline'
import { Everyone, Talks } from '@/components/agri/ordertalk'
import { Conversation, ReplyChoice } from '@/components/agri/talk'
import { buyerTotal, planShown } from './shop'

export default function BuyerOrder() {
  const { id = '' } = useParams(), d = useApp(), o = d.orders[id]
  if (!o || o.buyer !== 'amart') return <Navigate to="/buyer" replace />
  const st = statusOf(d, id, 'buyer'), tl = stepsOf(d, id, 'buyer'), p = planOf(d, id), shown = planShown(d, id), ask = o.plan.sent === 'buyer' && !o.plan.ans && !o.plan.go, total = buyerTotal(d, id)
  const inv = invoicesOf(d).filter((i) => i.order === id), more = laterParts(d, id).filter((x) => x.day > d.day && isBegun(o)), place = d.places[o.place] ?? d.places[0]
  const parts = (i: number) => (shown ? p.parts.flatMap((x) => x.items.filter((y) => y.index === i).map((y) => ({ day: x.day, later: x.later, kg: y.kg, crop: y.crop }))) : [])
  return (
    <Page>
      <PageHead back={{ to: '/buyer', label: 'My orders' }} title={`Order ${id}`} badge={<StatusBadge tone={st.tone}>{st.label}</StatusBadge>} sub={`Delivery ${day(o.deliver)}, before 9 am. ${plural(o.lines.length, 'item')}, ${kg(orderKg(o))}.`}>
        {o.deliver === d.day && !o.signed && o.collected != null && <Button asChild><Link to={`/buyer/orders/${id}/track`}>{o.received ? 'Sign the contract' : 'Track the van'}</Link></Button>}
        {inv.length > 0 && <Button variant="outline" asChild><Link to="/buyer/invoices">{plural(inv.length, 'invoice')}</Link></Button>}
      </PageHead>
      <OrderTimeline steps={tl.steps} at={tl.at} className="mb-7 rounded-xl bg-sidebar px-2 pt-4 pb-4 max-sm:px-4" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-10">
          {ask && <Ask id={id} />}
          {!ask && <Answered id={id} />}
          <Section title="What you ordered"><ul className="divide-y border-y">{o.lines.map((l, i) => { const x = parts(i), changed = shown && p.changed.includes(i), off = o.received && o.arrival[l.crop]?.state === 'bad' ? o.arrival[l.crop]! : null, got = o.received ? onVan(d, id).find((v) => v.crop === l.crop)?.kg ?? 0 : 0; return (
            <li key={l.crop} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 py-4"><CropImage crop={l.crop} alt="" className="size-16 rounded-2xl" w={180} />
              <div className="min-w-0"><p className="font-semibold">{l.crop}, {kg(l.kg)}</p>
                {off ? <p className="text-sm">{kg(got - off.kg)} accepted, <span className="font-medium text-bad">{kg(off.kg)} rejected</span></p> : changed ? <p className="text-sm">{x.length ? and(x.map((y) => `${kg(y.kg)}${y.crop !== l.crop ? ` of ${low(y.crop)}` : ''} on ${day(y.day)}`)) : 'Not supplied'}</p> : <p className="text-sm text-muted-foreground">{inr(l.price)} a kg</p>}</div>
              <Money n={(changed ? sum(x.map((y) => y.kg)) : l.kg) * l.price - (off?.kg ?? 0) * l.price} className="font-semibold" /></li>) })}</ul>
            {p.extraAgreed > 0 && shown && <div className="flex justify-between border-b py-3"><span>Extra transport, as you agreed</span><Money n={p.extraAgreed} className="font-semibold" /></div>}
            <div className="flex items-baseline justify-between py-4"><span className="text-lg font-semibold">{o.received ? 'You accepted' : 'Your total'}</span><Money n={total} className="text-2xl font-semibold" /></div>
            <p className="text-sm text-muted-foreground">You pay only for what you accept on delivery, by {day(payDay(o))}.</p>
          </Section>
        </div>
        <aside className="flex flex-col gap-8">
          {more.length > 0 && <section className="rounded-2xl bg-info-soft p-5"><h2 className="font-semibold">Still to come</h2><ul className="mt-2 divide-y divide-info/15">{more.map((x) => <li key={x.day} className="flex justify-between gap-3 py-2.5"><span>{day(x.day)}</span><span className="text-right font-medium">{and(x.items.map((y) => `${kg(y.kg)} ${low(y.crop)}`))}</span></li>)}</ul></section>}
          <section><h2 className="mb-3 text-lg font-semibold">Messages</h2>{ask ? <Everyone id={id} role="buyer" /> : <Talks id={id} role="buyer" other="Only Meera" count={o.toBuyer.length}><Talk id={id} /></Talks>}</section>
          <section><h2 className="mb-2 text-lg font-semibold">Deliver to</h2><p className="flex gap-2.5"><MapPin className="mt-1 size-4 shrink-0 text-primary" aria-hidden /><span><b className="font-semibold">{place.name}</b><br />{place.address}, {place.pin}</span></p>{o.note && <p className="mt-3 rounded-xl bg-muted p-3.5 text-sm">{o.note}</p>}</section>
        </aside>
      </div>
    </Page>
  )
}
function Talk({ id }: { id: string }) { const d = useApp(); return <Conversation msgs={d.orders[id].toBuyer} me={['buyer']} names={{ coop: 'Meera' }} today={d.day} label="Meera" onSend={(t) => buyerSays(id, t)} empty="Write to Meera, the co-op manager, any time." /> }

/** The co-op's question, with ready answers. */
function Ask({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id), [swap, setSwap] = useState<Crop>('Cabbage'), [alt, setAlt] = useState(o.deliver + 3)
  const n = sum(p.short.map((i) => p.miss(o.plan.c, i))), cut = sum(p.short.map((i) => p.miss(o.plan.c, i) * o.lines[i].price)), got = and(p.changed.map((i) => `${kg(p.base[i])} of ${low(o.lines[i].crop)}`))
  const swaps = (['Cabbage', 'Carrots', 'Cauliflower'] as Crop[]).filter((c) => !p.changed.some((i) => o.lines[i].crop === c)), others = (c: Crop) => (o.lines.some((l) => l.crop === c) ? `More ${low(c)}` : c)
  return (
    <section aria-label="The co-op needs your answer">
      <div className="rounded-2xl border-2 border-warn/35 bg-warn-soft/60 p-5">
        <Conversation msgs={o.toBuyer} me={['buyer']} names={{ coop: 'Meera' }} today={d.day} label="Meera" max="max-h-96" />
        {p.changed.length > 0 && <div className="mt-4 ml-9 rounded-xl bg-card p-4">{p.changed.map((i) => { const x = p.parts.flatMap((q) => q.items.filter((y) => y.index === i).map((y) => ({ day: q.day, later: q.later, kg: y.kg, crop: y.crop }))); return <div key={i} className="flex gap-4 not-first:mt-4 not-first:border-t not-first:pt-4"><CropImage crop={o.lines[i].crop} alt="" className="size-14 rounded-xl" w={160} /><div className="flex-1"><p className="font-semibold">{o.lines[i].crop}, {kg(o.lines[i].kg)}</p><ul>{x.map((y) => <li key={y.day + y.crop} className="flex justify-between gap-3 py-1"><span>{day(y.day)}{!y.later && <span className="text-muted-foreground">, with the rest</span>}</span><span className="font-semibold">{kg(y.kg)}{y.crop !== o.lines[i].crop && ` ${low(y.crop)}`}</span></li>)}{!x.length && <li className="py-1 font-medium text-bad">Can’t be supplied</li>}</ul></div></div> })}{!p.asked && <p className="mt-2 text-sm font-semibold text-ok">No extra cost to you</p>}</div>}
      </div>
      <h2 className="mt-6 text-lg font-semibold">Your answer</h2><p className="mb-3 text-muted-foreground">Please answer by Thu 14 Jan, 5 pm. No answer never counts as yes. If we don’t hear from you, the co-op calls.</p>
      <ReplyChoice own="Write your own answer" onOwn={(t) => buyerSays(id, t)} items={[
        { key: 'yes', text: p.asked ? `Yes, pay ${inr(p.asked)} extra` : p.lateCost || p.changed.some((i) => p.pickOf(i).m === 'l') ? 'Yes, bring the rest later' : 'Yes, that is fine', note: p.asked ? 'It is added to your invoice.' : 'Your price stays as agreed. The co-op pays for the extra trips.', onSend: () => buyerAnswers(id, 'yes') },
        ...(p.asked ? [{ key: 'nopay', text: 'No, we can’t pay extra', note: 'Your price was agreed. The co-op asks you again if your order has to change.', onSend: () => buyerAnswers(id, 'nopay') }] : []),
        ...(p.changed.length && sum(p.changed.map((i) => p.base[i])) ? [{ key: 'less', text: `Send only the ${got}`, note: `Your total goes down by ${inr(cut)}.`, onSend: () => buyerAnswers(id, 'less') }] : []),
        ...(p.changed.length ? [{ key: 'swap', text: <span className="flex flex-wrap items-center gap-2">Send another crop instead of the {kg(n)}<Select value={swap} onValueChange={(v) => setSwap(v as Crop)}><SelectTrigger className="h-11! w-44" aria-label="Which crop"><SelectValue /></SelectTrigger><SelectContent>{swaps.map((c) => <SelectItem key={c} value={c}>{others(c)}</SelectItem>)}</SelectContent></Select></span>, note: 'Meera checks it and tells you the price first.', onSend: () => buyerAnswers(id, 'swap', { swap }) }] : []),
        { key: 'day', text: <span className="flex flex-wrap items-center gap-2">Move the whole order to<Select value={String(alt)} onValueChange={(v) => setAlt(Number(v))}><SelectTrigger className="h-11! w-36" aria-label="Which day"><SelectValue /></SelectTrigger><SelectContent>{[3, 4, 5].map((k) => <SelectItem key={k} value={String(o.deliver + k)}>{day(o.deliver + k)}</SelectItem>)}</SelectContent></Select></span>, note: 'Meera answers if the co-op can do that day.', onSend: () => buyerAnswers(id, 'day', { altDay: alt }) },
      ]} />
      <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Phone className="size-4" aria-hidden />Prefer to talk? The co-op calls you before the deadline.</p>
    </section>
  )
}
function Answered({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], s = o.plan, p = planOf(d, id), hear = `You hear by ${day(confirmBy(o))} if the order is confirmed.`
  if (o.received) return o.signed ? null : <Note tone="warn">The contract for this order is not signed yet. <Link to={`/buyer/orders/${id}/track`} className="font-semibold underline">Review and sign</Link></Note>
  if (o.deliver === d.day && o.left != null) return <Rise><Link to={`/buyer/orders/${id}/track`} className="press focus-ring block rounded-2xl bg-deep p-6 text-deep-foreground active:!scale-100"><p className="opacity-80">{o.arrived != null ? 'The van is at your back gate' : 'On its way'}</p><p className="text-3xl font-semibold tracking-tight">{o.arrived != null ? 'Check your order' : `About ${clock(etaOf(d, o))}`}</p></Link></Rise>
  const yes: Record<string, [string, string]> = {
    yes: [p.asked ? `You agreed to pay ${inr(p.asked)} extra` : 'You agreed', isBegun(o) ? hear : `Meera starts the collection next. ${hear}`], less: [`You will get ${and(p.changed.map((i) => `${kg(p.base[i])} of ${low(o.lines[i].crop)}`))}`, `Meera starts the collection next. ${hear}`],
    nopay: ['You said no to paying extra', 'You still have your order at the agreed price. Meera decides how to go on.'], no: ['You said no', 'Meera looks for another way and asks you again.'],
    swap: [`You asked for ${low(s.swap ?? '')} instead`, s.accepted ? 'Meera accepted. ' + hear : 'Meera checks if it can be supplied. Nothing changes until you both agree.'], day: [`You suggested ${day(s.altDay ?? o.deliver)}`, s.accepted ? 'Meera accepted the new day. ' + hear : 'Meera checks that day and answers you. Nothing changes until then.'],
  }
  if (s.sent === 'buyer' && s.ans) return <Rise><div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ok-soft p-5"><div className="min-w-0 flex-1"><DoneMark className="text-lg">{yes[s.ans][0]}</DoneMark><p className="text-muted-foreground">{statusOf(d, id, 'buyer').label === 'Confirmed' ? `All farms said yes. It arrives ${day(o.deliver)}, before 9 am.` : yes[s.ans][1]}</p></div>{!s.go && !s.accepted && <Button variant="outline" onClick={() => undoAnswer(id)}><Undo2 />Change my answer</Button>}</div></Rise>
  const more = shorts(d, o)
  if (more.length && o.confirmedAt) return <Note tone="warn"><b className="font-semibold">{and(more.map((x) => `${kg(x.kg)} of your ${low(x.crop)}`))} is missing.</b> Farah is calling other farms now, and your delivery day stays {day(o.deliver)}.</Note>
  if (statusOf(d, id, 'buyer').label === 'Confirmed') return <Note tone="ok">All farms said yes. Your order arrives {day(o.deliver)}, before 9 am.</Note>
  return <Note>We are asking our farms. {hear} If anything has to change, we ask you first.</Note>
}
export function Placed() {
  const { id = '' } = useParams(), d = useApp(), o = d.orders[id], l = d.lows.find((x) => x.id === id), also = o ? d.lows.find((x) => x.placed === o.placed && x.at >= o.placedAt) : undefined
  if (!o && !l) return <Navigate to="/buyer" replace />
  const tl = o ? stepsOf(d, id, 'buyer') : null
  return (
    <Page className="mx-auto max-w-[780px]">
      <Rise className="py-6 text-center"><span className="mx-auto grid size-16 place-items-center rounded-full bg-ok text-white"><svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path className="tick" d="M5 12.5 10 17.5 19 7.5" /></svg></span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Order placed</h1>
        <p className="mx-auto mt-2 max-w-lg text-lg text-pretty text-muted-foreground">{o ? <>We ask our farms now. You hear by {day(confirmBy(o))} if everything is confirmed for {day(o.deliver)}. If anything has to change, we ask you first.</> : <>It is in stock, and arrives by {day(l!.deliver)}.</>}</p>
        <div className="mt-6 flex justify-center gap-3"><Button size="lg" asChild><Link to={o ? `/buyer/orders/${id}` : '/buyer'}>{o ? 'See this order' : 'My orders'}</Link></Button><Button size="lg" variant="outline" asChild><Link to="/buyer/order">Order more</Link></Button></div></Rise>
      {tl && <OrderTimeline steps={tl.steps} at={tl.at} className="mt-6 rounded-xl bg-sidebar px-2 pt-4 pb-4 max-sm:px-4" />}
      <ul className="mt-8 divide-y border-y">{(o?.lines ?? []).map((x) => <li key={x.crop} className="flex items-center gap-4 py-3.5"><CropImage crop={x.crop} alt="" className="size-14 rounded-xl" w={160} /><div className="min-w-0 flex-1"><p className="font-semibold">{x.crop}, {kg(x.kg)}</p><p className="truncate text-sm text-muted-foreground">{list(x.checks)}. {x.size}.</p></div><span className="font-semibold">{inr(x.kg * x.price)}</span></li>)}
        {(l ?? also)?.lots.map((x) => <li key={x.lot} className="flex items-center gap-4 py-3.5"><CropImage crop={x.crop} alt="" className="size-14 rounded-xl" w={160} /><div className="flex-1"><p className="font-semibold">{x.crop}, second quality, {kg(x.kg)}</p><p className="text-sm text-muted-foreground">Arrives by {day((l ?? also)!.deliver)}</p></div><span className="font-semibold">{inr(x.kg * x.price)}</span></li>)}</ul>
      {o && <div className="flex items-baseline justify-between py-4"><span><b className="text-lg font-semibold">Total</b><span className="block text-sm text-muted-foreground">Nothing to pay today. Pay by {day(payDay(o))}.</span></span><span className="text-2xl font-semibold">{inr(buyerTotal(d, id) + sum((also?.lots ?? []).map((x) => x.kg * x.price)))}</span></div>}
    </Page>
  )
}
