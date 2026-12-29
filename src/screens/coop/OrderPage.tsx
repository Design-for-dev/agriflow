import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { MapPin, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { BUYERS, CENTRES, CENTRE_IDS, CROPS, type CentreId, type Crop } from '@/data/story'
import { and, clock, day, inr, kg, list, low, plural, rel, sum, own } from '@/lib/format'
import type { Mode } from '@/lib/planner'
import { acceptIdea, askBuyer, coopSays, decideReject, payItself, setDraft, setPlan, startCollection, undoReject, useApp } from '@/store/store'
import { buyerOf, heldBy, isBegun, ledger, good, linesFor, loadFor, loadsOf, onVan, orderKg, orderMoney, payDay, payFarmsDay, termsOf, planOf, shorts, statusOf, stepsOf, weekOf } from '@/store/derive'
import { Choice, CropImage, DoneMark, Face, Fold, Kg, KgStepper, Money, Note, Page, PageHead, Pair, Panel, Section, Segments, StatusBadge, TextLink } from '@/components/agri/bits'
import { OrderTimeline } from '@/components/agri/timeline'
import { CentreMap } from '@/components/agri/map'
import { Everyone } from '@/components/agri/ordertalk'
import { Conversation } from '@/components/agri/talk'
import { Confirm, Details } from '@/components/agri/panels'
import { PhotoStrip } from '@/components/agri/photo'
import { cn } from '@/lib/utils'

const NOTES: Record<string, Partial<Record<CentreId, string>>> = {
  '1054': { n: 'Mhasrul’s chillies come from one farm, about 10 kg a week.' },
  '1055': { s: 'Sinnar lost 110 kg to rain.' },
  '1056': { e: 'The beans are a week late, now ready 25 to 31 Jan. No other centre grows them.' }, '1047': { n: 'Mhasrul is the only centre with 300 kg this week.' },
}
export const nameOf = (c: CentreId) => `${CENTRES[c].name} centre`

export default function OrderPage() {
  const { id = '' } = useParams(), d = useApp(), o = d.orders[id]
  const [look, setLook] = useState<CentreId | null>(null), [sure, setSure] = useState(false), [checks, setChecks] = useState(false)
  if (!o) return <Navigate to="/co-op/orders" replace />
  const p = planOf(d, id), st = statusOf(d, id), tl = stepsOf(d, id, 'coop'), m = orderMoney(d, id), B = buyerOf(o), begun = isBegun(o), s = o.plan
  const sup = s.c, v = look ?? sup, done = o.kind === 'done'
  const canPlan = !done && !begun && (o.kind === 'choose' || o.kind === 'fix' || s.c !== o.centre) && o.collected == null
  const gapsOpen = canPlan && p.short.length > 0 && (o.kind !== 'fix' || o.id !== '1042' || shorts(d, o).length > 0)
  const waiting = s.sent === 'buyer' && !s.ans, ready = p.agreed && !s.go
  const now = whatNow()

  function whatNow(): { t: string; s: string; tone: 'ok' | 'warn' | 'bad' | 'info' } {
    const rej = o.rejects.find((r) => !r.decision)
    if (rej) return { t: `${B} rejected ${kg(rej.kg)} of ${low(rej.crop)}`, s: 'It passed at the farm, so the damage came later and the co-op bears the loss. List it at a lower price, or record the loss.', tone: 'bad' }
    if (o.buyerPaid) return { t: 'This order is finished', s: `The farms were paid on ${day(o.farmsPaid ?? 0)}, and ${B} paid the contract on ${day(o.buyerPaid)}.`, tone: 'ok' }
    if (o.received) return { t: 'Delivered', s: `${o.farmsPaid ? `The farms were paid on ${day(o.farmsPaid)}.` : `The farms are paid on ${day(payFarmsDay(o))}.`} ${B} pays by ${day(payDay(o))}.`, tone: 'ok' }
    if (o.collected != null) return { t: o.left != null && o.deliver === d.day ? 'The van is on its way' : 'Collected and ready for the buyer', s: `${kg(sum(onVan(d, id).map((x) => x.kg)))} passed the checks at the farms. Delivery is ${day(o.deliver)}.`, tone: 'ok' }
    if (begun) {
      const names = and(p.jobs.map((j) => CENTRES[j.centre].manager))
      if (st.label === 'Confirmed') return { t: 'Every farm has said yes', s: d.day > o.deliver - 3 ? `The farms were asked again two days before. It is collected on ${day(o.pick ?? o.deliver - 1)}.` : `Farms are asked again on ${day(o.deliver - 3)}, and it is collected on ${day(o.pick ?? o.deliver - 1)}.`, tone: 'ok' }
      return { t: 'Collection started', s: `${names} ${p.jobs.length > 1 ? 'have' : 'has'} the job. The order is confirmed when the farms say yes.`, tone: 'info' }
    }
    if (ready) return { t: s.ans === 'day' ? `New day agreed: ${day(o.deliver)}` : `${B} agreed`, s: `Start the collection now. Farms need time to get ready before pickup on ${day(o.deliver - 1)}.`, tone: 'ok' }
    if (s.ans === 'nopay') return { t: `${B} won’t pay the extra ${inr(p.asked)}`, s: 'Pay it yourself and deliver, or change the plan and ask again.', tone: 'warn' }
    if (s.ans === 'no') return { t: `${B} said no`, s: 'Choose another way to cover what is missing, then ask again.', tone: 'bad' }
    if (s.ans === 'day') return { t: `${B} suggests ${day(s.altDay ?? o.deliver + 3)}`, s: 'Accept the new day, or change the plan and ask again.', tone: 'warn' }
    if (s.ans === 'swap') return { t: `${B} would like ${low(s.swap ?? '')} instead`, s: 'Accept it, or change the plan and ask again.', tone: 'warn' }
    if (waiting) return { t: `Waiting for ${B} to answer`, s: 'Nothing goes to the centres until they agree. No reply does not count as yes.', tone: 'info' }
    if (o.kind === 'choose') return { t: 'Choose a centre for this order', s: p.short.length ? `${CENTRES[s.c].name} covers ${p.cover(s.c)} of ${plural(o.lines.length, 'item')}. ${and(p.short.map((i) => `${o.lines[i].crop} are ${kg(p.miss(s.c, i))} short`))}.` : `${CENTRES[s.c].name} has everything ${B} needs.`, tone: 'warn' }
    if (o.kind === 'fix' && gapsOpen) return id === '1056' ? { t: 'The beans won’t be ready in time', s: `Ozar’s beans are a week late, and no other centre grows them. Agree another plan with ${B}.`, tone: 'bad' }
      : id === '1055' ? { t: 'Potatoes are 60 kg short', s: 'Sinnar lost 110 kg to rain and now has 140 kg. Choose how to cover the rest by Fri 15 Jan.', tone: 'bad' }
        : { t: `Tomatoes are ${kg(sum(shorts(d, o).map((x) => x.kg)))} short`, s: 'Farah is calling backup farms near Mhasrul. If they can’t cover it by 5 pm, choose another way.', tone: 'bad' }
    if (id === '1042') return { t: 'Nothing for you to do', s: `${and(linesFor(o).filter((f) => f.called).map((f) => f.farm))} cover the missing tomatoes. It is collected on ${day(14)}.`, tone: 'ok' }
    if (st.label === 'Confirmed') return { t: 'Nothing for you to do', s: `${o.check2 ? 'Every farm said yes in the two-day check.' : 'The centre has all of it.'} It is collected on ${day(o.pick ?? o.deliver - 1)} and delivered on ${day(o.deliver)}.`, tone: 'ok' }
    return { t: 'Nothing for you to do', s: id === '1051' ? 'Farah is sharing the 200 kg between farms. The order is confirmed once that is done.' : `${CENTRES[o.centre].manager} is asking the farms.`, tone: 'info' }
  }

  const start = () => { startCollection(id); toast.success(`Collection started for order ${id}`, { description: `${and(planOf(useApp.getState(), id).jobs.map((j) => `${CENTRES[j.centre].manager} at ${CENTRES[j.centre].name}`))} can now choose farms.` }) }
  return (
    <Page>
      <PageHead back={{ to: '/co-op/orders', label: 'All orders' }} title={B} badge={<StatusBadge tone={st.tone}>{st.label}</StatusBadge>} sub={<>Order {id}, {o.lines.length > 1 ? `${o.lines.length} items, ` : `${low(o.lines[0].crop)}, `}{kg(orderKg(o))}, delivery {day(o.deliver)}</>}>
        <Button variant="outline" onClick={() => setChecks(true)}>What was ordered</Button>
        <Button variant="outline" asChild><a href={`#/co-op/orders/${id}/money`}>Money</a></Button>
      </PageHead>
      <OrderTimeline steps={tl.steps} at={tl.at} className="mb-6 rounded-xl bg-sidebar px-2 pt-4 pb-4 max-sm:px-4" />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <div><h2 className="text-xl font-semibold">{now.t}</h2><p className="mt-0.5 max-w-2xl text-muted-foreground">{now.s}</p>
            {s.ans === 'nopay' && !begun && <Button className="mt-3" onClick={() => payItself(id)}>Pay {inr(p.asked)} and deliver</Button>}
            {(s.ans === 'day' || s.ans === 'swap') && !s.accepted && !begun && <Button className="mt-3" onClick={() => acceptIdea(id)}>{s.ans === 'day' ? `Accept ${day(s.altDay ?? o.deliver + 3)}` : `Send ${low(s.swap ?? '')} instead`}</Button>}
          </div>
          {o.rejects.length > 0 && <Rejected id={id} />}
          {!done && <Section title={o.collected == null ? 'Where it comes from' : 'Where it came from'} action={v !== sup && canPlan ? <Button size="sm" onClick={() => { setPlan(id, (x) => { x.c = v; x.picks = {}; x.ask = {} }); setLook(null) }}>Use {nameOf(v)}</Button> : undefined}>
            <CentreMap buyer={o.buyer} total={o.lines.length} picked={sup} looking={v} onLook={setLook} cover={p.cover} routes={p.parts.filter((x, i, a) => !x.later && a.findIndex((y) => y.from === x.from) === i).map((x) => ({ from: x.from, via: x.via }))} className="h-[330px] max-sm:h-[230px]" />
            <Compare id={id} c={v} used={v === sup} />
          </Section>}
          {o.accepted && linesFor(o).length > 0 && <Section title="Farms">{(() => { const L = linesFor(o).filter((f) => f.ans !== 'no'); return <ul className="grid gap-x-10 sm:grid-cols-2">{L.map((f, i) => { const l = loadFor(d, id, f); return <li key={f.farm + f.crop + i} className="flex items-center gap-3 border-b py-3"><Face name={f.farm} /><span className="min-w-0 flex-1"><span className="block font-semibold">{f.farm}</span><span className="block text-sm text-muted-foreground">{f.crop}{f.called ? ', called as a backup' : ''}</span></span><span className="text-right"><span className="block font-semibold">{kg(l ? good(l) : f.kg)}</span><span className={cn('block text-sm', l ? l.bad ? 'text-warn' : 'text-ok' : 'text-muted-foreground')}>{l ? (l.bad ? `${kg(l.bad)} kept apart` : 'Collected') : f.ans === 'yes' ? 'Said yes' : 'Asked'}</span></span></li> })}</ul> })()}</Section>}
          {gapsOpen && !waiting && !ready && p.short.map((i) => <Gap key={i} id={id} i={i} />)}
          {begun && <Jobs id={id} />}
        </div>

        <aside className="flex min-w-0 flex-col gap-8">
          <div className="lg:sticky lg:top-[calc(var(--demo-h)+1.25rem)]">
            <Panel className="p-5">
              <h2 className="text-lg font-semibold">Delivery plan</h2>
              <ul className="divide-y">
                {(done ? p.parts.slice(0, 1) : p.parts).map((x) => <li key={x.from + x.day} className="flex gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-semibold">{day(x.day)}</p><p className="text-sm text-muted-foreground">{nameOf(x.from)}{x.via ? `, through ${CENTRES[x.via].name}` : x.later ? ', later harvest' : ''}</p><p className="mt-0.5 text-sm">{and(x.items.map((y) => `${kg(y.kg)} ${low(y.crop)}`))}</p></div><Money n={x.cost} className="text-sm" /></li>)}
                {p.gone.length > 0 && <li className={cn('py-3 text-sm', !p.agreed && 'text-bad')}><b className="font-semibold">Not supplied:</b> {and(p.gone.map((x) => `${kg(x.kg)} ${low(x.crop)}`))}. {p.agreed ? `${B} agreed.` : `${B} has to agree.`}</li>}
              </ul>
              <div className="border-t pt-2">
                <Pair k={m.rejected ? 'Buyer pays, less rejected' : 'Buyer pays, as agreed'} v={<Money n={m.buyer} />} className="py-1.5" />
                <Pair k="Farmers are paid" v={<span className="inline-flex">−<Money n={m.farm} /></span>} className="py-1.5" />
                <Pair k="Transport" v={<span className="inline-flex">−<Money n={m.transport} /></span>} className="py-1.5" />
                <Pair k={m.keep < 0 ? 'Co-op loses' : 'Co-op keeps'} v={<Money n={Math.abs(m.keep)} />} strong bad={m.keep < 0} className="mt-1 border-t pt-3" />
                {!done && p.plain - p.keep > 0 && <p className="text-sm text-muted-foreground">{inr(p.plain - p.keep)} less than if nothing was missing.</p>}
              </div>
              {o.kind === 'choose' && !o.received && <Cash id={id} />}
              {canPlan && !waiting && !ready && !s.ans && (p.change
                ? <div className="mt-4 border-t pt-4"><label htmlFor="msg" className="text-sm font-semibold">Message to {B}</label><Textarea id="msg" value={p.message} onChange={(e) => setDraft(id, e.target.value)} className="mt-1.5 min-h-36" /><Button size="lg" className="mt-3 w-full" onClick={() => { askBuyer(id); toast.success(`Sent to ${B}`, { description: 'Nothing goes to the centres until they answer.' }) }}>Ask {B}</Button><p className="mt-2 text-sm text-muted-foreground">{B} has to agree first. The stock is not set aside yet.</p></div>
                : (o.kind !== 'fix' || gapsOpen) && <div className="mt-4"><Button size="lg" className="w-full" onClick={() => setSure(true)}>Start collection</Button></div>)}
              {ready && <Button size="lg" className="mt-4 w-full" onClick={() => setSure(true)}>Start collection</Button>}
              {begun && !o.collected && <DoneMark className="mt-3">Collection started {rel(o.started?.day ?? d.day, d.day).toLowerCase()}</DoneMark>}
              {(waiting || s.ans === 'no' || s.ans === 'nopay' || (s.ans === 'day' && !s.accepted)) && !begun && <Button variant="outline" className="mt-4 w-full" onClick={() => setPlan(id, () => {})}>Change the plan</Button>}
            </Panel>
          </div>
        </aside>
      </div>

      <Talk id={id} />
      <Details open={checks} onClose={() => setChecks(false)} title="What was ordered" sub={`${B}, ${kg(orderKg(o))} in total`} footer={<p className="text-sm text-muted-foreground">Up to {o.lines[0].tol}% small defects is fine. The centre and the collection team use the same list.</p>}>
        <ul className="divide-y">{o.lines.map((l) => <li key={l.crop} className="flex gap-3.5 py-4"><CropImage crop={l.crop} className="size-16" /><div className="flex-1"><div className="flex justify-between gap-3 font-semibold"><span>{l.crop}</span><span>{kg(l.kg)}</span></div><p className="text-sm text-muted-foreground">{list(l.checks)}. {l.size}.</p><p className="mt-1 text-sm">Buyer pays {inr(l.price)} a kg</p></div></li>)}</ul>
        <div className="border-t pt-4"><p className="flex gap-2 text-sm"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{B}, {o.buyer === 'amart' ? d.places[o.place]?.address : 'Example address, Nashik district'}</p>{o.note && <p className="mt-3 text-sm">“{o.note}”</p>}</div>
        <AboutBuyer id={id} />
      </Details>
      <Confirm open={sure} onClose={() => setSure(false)} onYes={start} title={`Start collection: ${plural(p.jobs.length, 'centre')} will be told`} yes="Start collection"><p>{and(p.jobs.map((j) => `${CENTRES[j.centre].manager} at ${CENTRES[j.centre].name}`))} {p.jobs.length > 1 ? 'get their jobs' : 'gets the job'} now, and the stock is set aside for {B}. No other order can use it.</p></Confirm>
    </Page>
  )

  function Compare({ id, c, used }: { id: string; c: CentreId; used: boolean }) {
    const w = weekOf(o.asked), far = BUYERS[o.buyer].dist[c]
    const mine = used && (o.id === '1042' || begun || o.kind === 'asked')
    return (
      <div className="mt-4">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold">{nameOf(c)}{used && <span className="ml-2 text-sm font-medium text-primary">{o.collected == null ? 'Supplies this order' : 'Supplied this order'}</span>}</h3><span className="text-sm text-muted-foreground">{far.km} km to {B}, {far.min} by van</span></div>
        <ul className="divide-y">
          {o.lines.map((l, i) => {
            const held = sum(heldBy(d, c, l.crop, w).filter((h) => h.order === id).map((h) => h.kg)), free = p.has(c, i, 'o', c), miss = p.miss(c, i), us = p.usual(c, i)
            return (
              <li key={l.crop} className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 py-3">
                <CropImage crop={l.crop} className="size-10" w={96} alt="" />
                <div className="min-w-0"><div className="flex items-baseline justify-between gap-3"><span className="font-medium">{l.crop}</span><span className="text-sm text-muted-foreground">{kg(Math.min(free, 9999))} {mine && held ? 'before setting aside' : 'free'}, needs {kg(l.kg)}</span></div><span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted"><span className={cn('block h-full origin-left rounded-full bg-chart-2 transition-transform duration-(--dur-slow) ease-out', miss && 'bg-chart-4')} style={{ transform: `scaleX(${Math.min(1, free / l.kg)})` }} /></span><p className="mt-1 text-[13px] text-muted-foreground">{us.none ? 'None to send' : `Usually falls ${us.rate}% short, about ${kg(us.kg)}. ${us.covered ? 'The spare covers it.' : 'No spare for this.'}`}</p></div>
                <span className={cn('w-20 text-right text-sm font-semibold', miss ? 'text-bad' : 'text-ok')}>{miss ? free ? `${kg(miss)} short` : 'None' : 'Enough'}</span>
              </li>
            )
          })}
        </ul>
        {(NOTES[id]?.[c]) && <p className="mt-1 text-sm text-muted-foreground">{NOTES[id]![c]} <TextLink to="/co-op/harvests">See harvests</TextLink></p>}
      </div>
    )
  }
}

/** One missing item: how to cover it, from where, and who pays. */
function Gap({ id, i }: { id: string; i: number }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id), s = o.plan, l = o.lines[i], c = s.c, B = buyerOf(o)
  const need = p.miss(c, i), got = l.kg - need, pick = p.pickOf(i), rec = p.best(c, i), sub = id === '1042' ? null : id === '1056' ? { name: 'cabbage', price: 18, farm: 12 } : null
  const put = (m: Mode, a: Record<string, number>) => setPlan(id, (x) => { if (m !== p.pickOf(i).m) x.ask[i] = null; x.picks[i] = { m, a } })
  const opt = (m: Mode, title: string, why: string) => {
    const a = m === pick.m ? pick.a : p.fill(c, i, m), src = p.sources(c, i, m), off = m !== 'x' && !src.length, n = sum(Object.values(a)), used = Object.keys(a).filter((k) => a[k] > 0)
    const cost = m === 'o' ? sum(used.map((k) => p.cost(k as CentreId))) : m === 'l' ? used.length * p.cost(c) : m === 'b' ? p.subCost : 0
    const keep = n * (m === 'b' && sub ? sub.price - sub.farm : l.price - l.farm) - cost
    const when = m === 'l' && used.length ? (got ? `${kg(got)} on ${day(o.deliver)}, the rest by ${day(p.slotDay[used.at(-1)!])}` : `All by ${day(p.slotDay[used.at(-1)!])}`) : got + n ? `${got + n >= l.kg ? 'All' : ''} ${kg(got + n)} on ${day(o.deliver)}` : 'Nothing to send'
    return (
      <Choice key={m} on={pick.m === m && !off} disabled={off} onPick={() => put(m, a)} title={title} tag={rec === m && !off ? 'Recommended' : undefined} note={off ? (m === 'l' ? `${nameOf(c)} has none coming in the next two weeks.` : 'No other centre has any free.') : why}>
        {!off && <span className="mt-2 flex flex-wrap gap-x-5 gap-y-0.5 text-sm"><span>{when.trim()}</span><span>{cost ? `${inr(cost)} transport` : 'No extra transport'}</span>{n > 0 && <span className={cn('font-semibold', keep < 0 ? 'text-bad' : 'text-ok')}>{keep < 0 ? `Loses ${inr(-keep)}` : `Co-op keeps ${inr(keep)}`}</span>}</span>}
      </Choice>
    )
  }
  const left = need - sum(Object.values(pick.a)), share = p.share(i), ask = p.askOf(i)
  return (
    <Section title={`${l.crop}: ${kg(need)} missing`} sub={`${nameOf(c)} has ${got ? `${got} of the ${kg(l.kg)}` : 'none'}.`}>
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={`Cover the missing ${low(l.crop)}`}>
        {opt('o', 'Bring from another centre', `${B} gets it on the day it asked for.`)}
        {opt('l', got ? 'Deliver part later' : 'Deliver later', `${nameOf(c)} has more soon, but ${B} must agree to wait.`)}
        {sub && opt('b', 'Offer a substitute', `It arrives on time, but ${B} must agree to ${sub.name}.`)}
        {opt('x', got ? 'Send less' : 'Leave it out', got ? `No extra trip, but ${B} must agree to less.` : `${B} must agree to go without it.`)}
      </div>
      <Fold open={pick.m === 'o' || pick.m === 'l'} className="pt-4">
        <ul className="divide-y">
          {p.sources(c, i, pick.m).map((k) => {
            const h = p.has(c, i, pick.m, k), a = pick.a[k] ?? 0
            return <li key={k} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5"><div><p className="font-medium">{pick.m === 'o' ? nameOf(k as CentreId) : `${nameOf(c)}, ${day(p.slotDay[k])}`}</p><p className="text-sm text-muted-foreground">{pick.m === 'o' ? `${kg(h)} free, ${BUYERS[o.buyer].dist[k as CentreId].km} km, ${inr(p.cost(k as CentreId))}` : `${kg(h)} more, harvest ${p.slotRange[k]}, ${inr(p.cost(c))}`}</p></div><KgStepper value={a} max={Math.min(h, a + Math.max(0, left))} label={pick.m === 'o' ? nameOf(k as CentreId) : day(p.slotDay[k])} onChange={(n) => put(pick.m, { ...pick.a, [k]: n })} /></li>
          })}
        </ul>
        {left > 0 && <Note tone="warn" className="mt-2">{kg(left)} is still not covered. {B} would have to agree to go without it.</Note>}
      </Fold>
      <Fold open={share > 0} className="pt-4">
        <p className="mb-2 font-semibold">This costs {inr(share)} more. Who pays?</p>
        <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Who pays the extra cost">
          <Choice on={!ask} onPick={() => setPlan(id, (x) => { x.ask[i] = null })} title="The co-op pays it" note={`${own(B)} price stays as agreed.`} />
          <Choice on={!!ask} onPick={() => setPlan(id, (x) => { x.ask[i] = ask || share })} title={`Ask ${B} to pay`} note={`${B} has to agree first.`} />
        </div>
        <Fold open={!!ask} className="pt-3"><div className="flex flex-wrap items-center gap-3"><KgStepper unit="₹" step={20} min={20} max={share} value={ask || share} label="Extra to ask for" onChange={(n) => setPlan(id, (x) => { x.ask[i] = n })} /><span className="text-sm text-muted-foreground">{ask < share ? `The co-op pays the other ${inr(share - ask)}.` : 'This covers the whole extra cost.'}</span></div></Fold>
      </Fold>
    </Section>
  )
}

function Cash({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], m = orderMoney(d, id), L = ledger(d, id), at = L.at(payFarmsDay(o)), left = at - m.farm - m.transport, low1 = L.low[0]
  return (
    <div className="mt-2 border-t pt-2.5 text-sm">
      <div className="flex justify-between gap-3"><span className={cn('font-semibold', left < 0 && 'text-bad')}>{left >= 0 ? 'Enough cash for this' : 'Not enough cash for this'}</span><TextLink to="/co-op/money">See cash</TextLink></div>
      <p className="text-muted-foreground">{inr(left)} left after paying the farms on {day(payFarmsDay(o))}.{low1 && d.day <= low1.day && low1.day > payFarmsDay(o) ? ` It runs ${inr(-low1.left)} short on ${day(low1.day)}.` : ''} {buyerOf(o)} pays by {day(payDay(o))}, {termsOf(o)} days after delivery.</p>
    </div>
  )
}

function Jobs({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id)
  return (
    <Section title="Who does what">
      <ul className="divide-y">
        {p.jobs.map((j) => {
          const held = j.collect, state = j.centre === 'n' ? (!o.accepted ? 'Choosing farms' : statusOf(d, id, 'centre').label) : o.collected != null ? 'Done' : d.day > (o.started?.day ?? 13) ? 'Farms said yes' : 'Asking farms'
          return <li key={j.centre} className="flex gap-3.5 py-4"><Face name={CENTRES[j.centre].manager} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="font-semibold">{CENTRES[j.centre].manager}, {nameOf(j.centre)}</p><span className="text-sm font-medium text-muted-foreground">{state}</span></div><ul className="mt-1 text-sm">{j.steps.map((x, i) => <li key={i} className="py-0.5"><span className="inline-block w-24 text-muted-foreground">{day(x.by)}</span>{x.what}{x.detail && j.steps.length > 1 && !x.detail.startsWith('Everything') ? `, ${low(x.detail)}` : ''}</li>)}</ul><p className="mt-1.5 text-sm text-muted-foreground">{kg(sum(held.map((x) => x.kg)))} set aside. No other order can use it.</p></div></li>
        })}
      </ul>
    </Section>
  )
}

function Rejected({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], r = o.rejects[0], line = o.lines.find((l) => l.crop === r.crop)!, near = planOf(d, id).near
  const lot = d.lots.find((l) => l.id === 'R' + id + r.crop[0])
  const [what, setWhat] = useState<'lower' | 'loss'>(r.suggest ?? 'lower'), [price, setP] = useState(Math.round(CROPS[r.crop].price * 0.6)), [n, setN] = useState(r.kg)
  const loads = loadsOf(d, id).filter((l) => l.crop === r.crop), paid = r.kg * line.farm, B = buyerOf(o)
  return (
    <Section title={`What should happen to the ${kg(r.kg)}?`} sub={r.staff ? `The van took it to ${nameOf(near)}, the nearest to ${B}. ${CENTRES[near].manager} weighed it there: ${kg(r.staff.kg)}.` : `The van is taking it to ${nameOf(near)}, the nearest to ${B}.`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Look title="At the farm" note={`${loads[0] ? `${day(loads[0].day)}, ${clock(loads[0].at)}` : ''}. Passed`} tone="ok"><PhotoStrip cols={1} shots={[{ kind: 'load', crop: r.crop, label: 'Photo before loading' }]} /></Look>
        <Look title={`${own(B)} photo`} note={`${rel(r.day, d.day)}, ${clock(r.at)}. ${r.why}`} tone="bad"><PhotoStrip cols={1} shots={[{ kind: 'fail', crop: r.crop, label: r.why }]} /></Look>
        <Look title="Delivery person’s photo" note={r.staff ? `${clock(r.staff.at)}. ${r.staff.agrees ? 'Same marks' : 'Not the same'}` : 'Not sent yet'} tone={r.staff ? 'bad' : 'ok'}>{r.staff ? <PhotoStrip cols={1} shots={[{ kind: 'scale', crop: r.crop, kg: r.staff.kg, label: `Scale shows ${kg(r.staff.kg)}` }]} /> : <div className="grid aspect-[4/3] place-items-center rounded-lg bg-muted text-sm text-muted-foreground">Waiting</div>}</Look>
      </div>
      {r.staff && <p className="mt-3 text-sm"><b className="font-semibold">Likely cause:</b> {low(r.staff.cause)}.{r.reminder ? ` Farah added a reminder: ${low(r.reminder)}` : ''}{r.suggest ? ` Farah suggests ${r.suggest === 'lower' ? 'listing it at a lower price' : 'recording a loss'}.` : ''}</p>}
      {r.decision && r.decision !== 'dispute'
        ? <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ok-soft px-4 py-3"><div><p className="font-semibold text-ok">{r.decision === 'lower' ? `Listed: ${kg(lot?.kg ?? r.kg)} of second quality at ${inr(lot?.price ?? 0)} a kg` : `Recorded as a loss of ${inr(paid)}`}</p><p className="text-sm">{r.decision === 'lower' ? 'Buyers can see it now. ' : ''}The farmers’ payment does not change.</p></div>{(!lot || lot.left === lot.kg) && d.day === r.day && <Button variant="outline" size="sm" onClick={() => undoReject(id, r.crop)}><Undo2 />Undo</Button>}</div>
        : <div className="mt-5"><div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="What should happen">
          <Choice on={what === 'lower'} onPick={() => setWhat('lower')} title="List it at a lower price" tag={r.suggest === 'lower' ? 'Farah suggests this' : undefined} note="Buyers see it as second quality, next to first quality." />
          <Choice on={what === 'loss'} onPick={() => setWhat('loss')} title="Record it as a loss" tag={r.suggest === 'loss' ? 'Farah suggests this' : undefined} note={`The co-op loses the ${inr(paid)} it paid. Pick this if it is not good enough to eat.`} />
        </div>
          <Fold open={what === 'lower'} className="pt-4"><div className="flex flex-wrap gap-x-8 gap-y-4"><label className="flex flex-col gap-1.5 text-sm font-semibold">Price a kg<KgStepper unit="₹" step={1} min={5} max={line.price - 1} value={price} label="Price a kg" onChange={setP} /></label><label className="flex flex-col gap-1.5 text-sm font-semibold">How much to list<KgStepper step={1} min={1} max={r.kg} value={n} label="How much to list" onChange={setN} /></label></div><p className="mt-3 text-sm text-muted-foreground">If it all sells, the co-op gets back {inr(price * n)} of the {inr(paid)} it paid.{n < r.kg ? ` The other ${kg(r.kg - n)} is recorded as a loss.` : ''}</p></Fold>
          <Button className="mt-4" onClick={() => { decideReject(id, r.crop, what, price, n); toast.success(what === 'lower' ? 'Listed for buyers' : 'Loss recorded') }}>{what === 'lower' ? 'List for buyers' : 'Record the loss'}</Button></div>}
    </Section>
  )
}
function Look({ title, note, tone, children }: { title: string; note: string; tone: 'ok' | 'bad'; children: React.ReactNode }) {
  return <div><p className="font-semibold">{title}</p><p className={cn('mb-2 text-sm', tone === 'bad' ? 'text-bad' : 'text-muted-foreground')}>{note}</p>{children}</div>
}
function AboutBuyer({ id }: { id: string }) {
  const b = BUYERS[useApp().orders[id].buyer]
  return <div className="mt-5 border-t pt-4"><h3 className="font-semibold">About {b.name}</h3><Pair k="Buys from us" v={`For ${b.since}`} className="py-1.5" /><Pair k="How much" v={b.size} className="py-1.5" /><Pair k="Paid on time" v={b.paysOnTime} className="py-1.5" /><Pair k="Rejected some produce" v={b.rejected} className="py-1.5" /><TextLink to="/co-op/buyers" className="mt-1 inline-block">Compare all buyers</TextLink></div>
}
function Talk({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], B = buyerOf(o), p = planOf(d, id)
  const cs = CENTRE_IDS.filter((c) => c === o.plan.c || o.toCentre[c]?.length || (isBegun(o) && p.jobs.some((j) => j.centre === c))).sort((a, b) => Number(b === o.plan.c) - Number(a === o.plan.c))
  const [who, setWho] = useState<'all' | 'buyer' | CentreId>('all'), w = who !== 'buyer' && who !== 'all' && !cs.includes(who) ? 'all' : who
  return (
    <Section title="Messages" className="mt-10 max-w-3xl">
      <Segments label="Messages with" value={w} onChange={setWho} items={[{ id: 'all' as const, label: 'Everyone', n: o.all.length || undefined }, { id: 'buyer' as const, label: `Only ${B}`, n: o.toBuyer.length || undefined }, ...cs.map((c) => ({ id: c, label: `Only ${CENTRES[c].manager}`, n: o.toCentre[c]?.length || undefined }))]} className="mb-4" />
      {w === 'all' ? <Everyone id={id} role="coop" max="max-h-[26rem]" /> : <><Conversation key={w} msgs={w === 'buyer' ? o.toBuyer : o.toCentre[w] ?? []} me={['coop']} names={{ buyer: B, ...Object.fromEntries(CENTRE_IDS.map((c) => [c, `${CENTRES[c].manager}, ${CENTRES[c].name}`])) }} today={d.day} label={w === 'buyer' ? B : CENTRES[w].manager} onSend={(t) => coopSays(id, w, t)} />
      <p className="mt-2 text-sm text-muted-foreground">{w === 'buyer' ? 'Only the buyer sees these. The centres don’t.' : `Only ${CENTRES[w].name} centre sees these. The buyer doesn’t.`}</p></>}
    </Section>
  )
}
export type { Crop }
export { Kg }
