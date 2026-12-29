import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BUYER_NAME, COOP_NAME } from '@/data/story'
import { and, clock, day, inr, kg, list, low, plural, sum } from '@/lib/format'
import { move } from '@/lib/motion'
import { savePdf } from '@/lib/pdf'
import { buyerSays, checkItem, confirmDelivery, signContract, useApp, vanArrives } from '@/store/store'
import { invoicesOf, laterParts, onVan, payDay } from '@/store/derive'
import { CropImage, DoneMark, Fold, KgStepper, Money, Note, Nothing, Page, PageHead, Panel, Rise } from '@/components/agri/bits'
import { PhotoSlot } from '@/components/agri/photo'
import { Conversation } from '@/components/agri/talk'
import { VanRoad } from '@/components/agri/map'
import { promise, reasons } from './shop'
import { cn } from '@/lib/utils'

export default function Track() {
  const { id = '' } = useParams(), d = useApp(), o = d.orders[id]
  if (!o || o.buyer !== 'xyz') return <Navigate to="/buyer" replace />
  if (o.left == null) return <Page><PageHead back={{ to: `/buyer/orders/${id}`, label: `Order ${id}` }} title="Not on its way yet" /><Nothing action={<Button asChild><Link to={`/buyer/orders/${id}`}>See the order</Link></Button>}>The van leaves on {day(o.deliver)}, early in the morning.</Nothing></Page>
  const van = onVan(d, id), here = o.arrived != null || !!o.received, eta = 505 + (o.lateBy ?? 0), more = laterParts(d, id).filter((x) => x.day > d.day)
  return (
    <Page>
      <PageHead back={{ to: '/buyer', label: 'My orders' }} title={o.signed ? 'All done' : o.received ? 'Sign the contract' : here ? 'Check your order' : 'Your order is on its way'} sub={`Order ${id}, ${kg(sum(van.map((x) => x.kg)))} on this trip`} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {!here && <Rise className="mb-8 overflow-hidden rounded-2xl bg-deep text-deep-foreground"><div className="flex flex-wrap items-end justify-between gap-4 p-6 pb-4"><div><p className="opacity-80">Expected at your back gate</p><p className="text-5xl font-semibold tracking-tight">About {clock(eta)}</p><p className="mt-2 max-w-md opacity-80">{(o.lateBy ?? 0) > 0 ? `${15 + o.lateBy!} minutes later than planned, because of traffic.` : '15 minutes later than planned, because of traffic.'} {eta < 540 ? 'Still before 9 am.' : 'This is after 9 am. Meera has told you why.'}</p></div><Button size="lg" className="bg-white text-deep hover:bg-white/90" onClick={() => vanArrives(id)}>It’s here</Button></div><VanRoad /></Rise>}
          {o.received ? <Contract id={id} /> : <Checks id={id} here={here} />}
        </div>
        <aside className="flex flex-col gap-8">
          {here && !o.received && <section><h2 className="font-semibold">Check it by {clock((o.arrived ?? eta) + 120)}</h2><p className="mt-1 text-muted-foreground">Accept what is good. Reject only what fails your checks, with a photo. Arun takes it back.</p></section>}
          {more.length > 0 && <section><h2 className="mb-1 font-semibold">Still to come</h2><ul className="divide-y border-y">{more.map((x) => <li key={x.day} className="flex justify-between gap-3 py-2.5"><span>{day(x.day)}</span><span className="font-medium">{and(x.items.map((y) => `${kg(y.kg)} ${low(y.crop)}`))}</span></li>)}</ul></section>}
          <section><h2 className="mb-3 font-semibold">Messages with the co-op</h2><Conversation msgs={o.toBuyer.slice(-4)} me={['buyer']} names={{ coop: 'Meera' }} today={d.day} label="Meera" onSend={(t) => buyerSays(id, t)} /></section>
        </aside>
      </div>
    </Page>
  )
}
function Checks({ id, here }: { id: string; here: boolean }) {
  const d = useApp(), o = d.orders[id], van = onVan(d, id), a = (c: string) => o.arrival[c], min = (l: (typeof van)[number]) => Math.floor((l.kg * l.tol) / 100) + 1
  const left = van.filter((l) => !a(l.crop)?.state).length, bad = van.filter((l) => a(l.crop)?.state === 'bad'), miss = bad.filter((l) => !a(l.crop)!.why || !a(l.crop)!.photo), total = promise(d, id), ok = sum(van.map((l) => l.kg)) - sum(bad.map((l) => a(l.crop)!.kg))
  return (
    <>
      <ul className="divide-y border-y">
        {van.map((l) => { const x = a(l.crop), on = x?.state; return (
          <li key={l.crop} className="py-5">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 max-sm:grid-cols-[auto_minmax(0,1fr)]">
              <span className="relative"><CropImage crop={l.crop} alt="" className="size-[72px] rounded-2xl" w={200} /><AnimatePresence>{on && <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={move} className={cn('absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border-2 border-background text-white', on === 'ok' ? 'bg-ok' : 'bg-bad')}>{on === 'ok' ? <Check className="size-4" strokeWidth={3} /> : <span className="text-xs font-bold">!</span>}</motion.span>}</AnimatePresence></span>
              <div className="min-w-0"><p className="text-lg leading-tight font-semibold">{l.crop}, {kg(l.kg)}</p><p className="text-sm text-muted-foreground">{list(l.checks)}</p></div>
              {here && <div className="flex gap-2 max-sm:col-span-2"><Button variant={on === 'ok' ? 'default' : 'outline'} aria-pressed={on === 'ok'} onClick={() => checkItem(id, l.crop, { state: 'ok', kg: 0, why: '', photo: false })} className="max-sm:flex-1">All fine</Button><Button variant={on === 'bad' ? 'danger' : 'outline'} aria-pressed={on === 'bad'} onClick={() => on !== 'bad' && checkItem(id, l.crop, { state: 'bad', kg: Math.min(l.kg, Math.max(min(l) + 1, 8)) })} className="max-sm:flex-1">Reject some</Button></div>}
            </div>
            <Fold open={on === 'bad'}>{x && <div className="mt-4 grid gap-6 rounded-2xl bg-muted/60 p-5 sm:grid-cols-[minmax(0,1fr)_190px]">
              <div className="flex flex-col gap-5"><div><p className="mb-2 font-semibold">How much?</p><KgStepper value={x.kg} min={1} max={l.kg} step={1} label={l.crop} onChange={(v) => checkItem(id, l.crop, { kg: v })} />{x.kg < min(l) && <p role="alert" className="mt-2 text-sm font-medium text-bad">Up to {l.tol}% small marks is agreed. For {kg(l.kg)}, you can reject from {kg(min(l))}.</p>}</div>
                <fieldset><legend className="mb-2 font-semibold">Which check failed?</legend><div className="flex flex-wrap gap-2">{reasons(l.checks).map((r) => <button key={r} type="button" role="radio" aria-checked={x.why === r} onClick={() => checkItem(id, l.crop, { why: r })} className={cn('press focus-ring min-h-11 rounded-xl border border-input bg-card px-3.5 text-sm font-medium', x.why === r && 'border-bad bg-bad-soft font-semibold text-bad')}>{r}</button>)}</div></fieldset></div>
              <PhotoSlot shot={{ kind: 'fail', crop: l.crop, label: x.why ? `Shows: ${low(x.why)}` : 'What is wrong' }} taken={x.photo} onTake={() => checkItem(id, l.crop, { photo: true })} onClear={() => checkItem(id, l.crop, { photo: false })} />
            </div>}</Fold>
          </li>) })}
      </ul>
      {here && <div className="sticky bottom-0 z-10 mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-t bg-background/95 py-4"><div className="flex-1"><p className="text-sm text-muted-foreground">{left ? `${plural(left, 'item')} left to check` : `You accept ${kg(ok)}`}</p><p className="text-2xl font-semibold"><Money n={total} /></p></div><Button size="xl" disabled={left > 0 || miss.length > 0 || bad.some((l) => a(l.crop)!.kg < min(l))} onClick={() => { confirmDelivery(id); window.scrollTo({ top: 0 }) }}>Accept {kg(ok)}</Button>{!left && miss.length > 0 && <p className="basis-full text-sm font-medium text-bad">Pick the check that failed and add a photo for {and(miss.map((l) => low(l.crop)))}.</p>}</div>}
    </>
  )
}
function Contract({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], [agree, setAgree] = useState(false), [name, setName] = useState(''), van = onVan(d, id), total = promise(d, id), inv = invoicesOf(d).find((i) => i.id === `INV-${id}-1`), due = day(payDay(o))
  const off = Object.entries(o.arrival).filter(([, x]) => x?.state === 'bad')
  return (
    <>
      {o.signed && <Rise className="mb-7 flex flex-wrap items-center gap-4 rounded-2xl bg-ok-soft p-5"><div className="min-w-0 flex-1"><DoneMark className="text-lg">Contract signed</DoneMark><p className="text-muted-foreground">Pay {inr(total)} by {due}. We remind you two days before.</p></div>{inv && <Button onClick={() => savePdf(inv)}><Download />Download</Button>}<Button variant="outline" asChild><Link to="/buyer/invoices">Invoices</Link></Button></Rise>}
      <Panel className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">Invoice INV-{id}-1</h2><p className="text-muted-foreground">Delivered {day(o.received!.day)}, {clock(o.received!.at)}</p></div><div className="sm:text-right"><p className="font-semibold">{COOP_NAME}</p><p className="text-sm text-muted-foreground">to {BUYER_NAME}</p></div></div>
        <table className="mt-6 w-full"><thead><tr className="border-b text-left text-sm text-muted-foreground"><th className="pb-2 font-medium">Accepted</th><th className="pb-2 text-right font-medium">Weight</th><th className="pb-2 text-right font-medium max-sm:hidden">Price</th><th className="pb-2 text-right font-medium">Total</th></tr></thead><tbody>{van.map((l) => { const q = l.kg - (o.arrival[l.crop]?.state === 'bad' ? o.arrival[l.crop]!.kg : 0); return <tr key={l.crop} className="border-b"><td className="py-2.5">{l.crop}</td><td className="py-2.5 text-right">{kg(q)}</td><td className="py-2.5 text-right text-muted-foreground max-sm:hidden">{inr(l.price)} a kg</td><td className="py-2.5 text-right font-medium">{inr(q * l.price)}</td></tr> })}</tbody></table>
        {off.map(([c, x]) => <p key={c} className="mt-3 text-sm text-muted-foreground">Not billed: {kg(x!.kg)} of {low(c)}, {low(x!.why)}.</p>)}
        <div className="mt-4 flex items-baseline justify-between"><span className="text-lg font-semibold">Total</span><span className="text-3xl font-semibold tracking-tight">{inr(total)}</span></div>
        <div className="mt-7 border-t pt-6"><p className="text-lg text-pretty">{BUYER_NAME} promises to pay <b className="font-semibold">{inr(total)}</b> to {COOP_NAME} by <b className="font-semibold">{due}</b>.</p>
          {o.signed ? <div className="mt-6 inline-block"><motion.p initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: 0.32, delay: 0.12 }} className="border-b px-1 pb-1 font-hand text-4xl text-primary">{o.signed}</motion.p><p className="mt-1.5 text-sm text-muted-foreground">Signed for {BUYER_NAME}, {day(o.received!.day)}</p></div> : (
            <form className="mt-5 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (agree && name.trim()) signContract(id, name.trim()) }}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3"><Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} />I can sign for {BUYER_NAME}, and I agree</label>
              <div className="flex flex-wrap items-end gap-3"><div className="min-w-56 flex-1"><Label htmlFor="sig" className="mb-1.5">Your full name</Label><Input id="sig" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={40} className={cn('h-14', name && 'font-hand text-3xl! text-primary')} /></div><Button type="submit" size="xl" disabled={!agree || !name.trim()}>Sign the contract</Button></div>
            </form>)}</div>
      </Panel>
      {off.length > 0 && !o.signed && <Note className="mt-4">Arun takes back {and(off.map(([c, x]) => `${kg(x!.kg)} of ${low(c)}`))}. You don’t pay for it.</Note>}
    </>
  )
}
