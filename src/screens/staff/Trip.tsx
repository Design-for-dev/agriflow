import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Camera, Check, CircleAlert, House, MapPin, Phone, Store, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { and, clock, day, kg, low, plural, sum } from '@/lib/format'
import { dropArrived, dropDone, setOut, setTrouble, unload, useApp } from '@/store/store'
import { buyerOf, collectTrips, deliveryTrips, good, onVan } from '@/store/derive'
import { CropImage, DoneMark, Face, Note } from '@/components/agri/bits'
import { PhoneSheet } from '@/components/agri/shell'
import { StaffPage } from './index'
import { cn } from '@/lib/utils'

export default function StaffTrip() {
  const d = useApp(), go = useNavigate(), [help, setHelp] = useState(false)
  const trip = collectTrips(d, d.day).find((x) => x.who === 'Arun'), drops = deliveryTrips(d, d.day).filter((x) => x.who === 'Arun').flatMap((x) => x.drops)
  const stops = trip?.stops.filter((s) => !(s.away && d.trouble[d.day]?.fix === 'skip')) ?? [], isDone = (s: (typeof stops)[number]) => s.items.every((i) => i.load), left = stops.filter((s) => !isDone(s)), cur = left[0]
  const tr = d.trouble[d.day], away = tr?.kind === 'away' && cur?.farm === 'Suresh' && !tr.fix, van = tr?.kind === 'van' && !tr.fix
  const again = d.loads.filter((l) => l.by === 'Arun' && l.day === d.day && l.check === 'retake')
  const rej = Object.values(d.orders).flatMap((o) => o.rejects.filter((r) => !r.staff && r.day === d.day).map((r) => ({ o, r })))
  const collected = Object.values(d.orders).some((o) => o.collected === d.day) && !left.length
  const nextDay = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => d.day + n).find((t) => collectTrips(d, t).some((x) => x.who === 'Arun') || deliveryTrips(d, t).some((x) => x.who === 'Arun'))
  const nx = nextDay ? collectTrips(d, nextDay).find((x) => x.who === 'Arun') : undefined, nd = nextDay && !nx ? deliveryTrips(d, nextDay)[0] : undefined
  return (
    <StaffPage title={stops.length ? 'Today’s pickups' : drops.length ? 'Today’s deliveries' : 'Hello, Arun'} sub={stops.length ? `${day(d.day)}, van 1. ${stops.length - left.length} of ${plural(stops.length, 'farm')} done` : drops.length ? `${day(d.day)}, van 1. ${plural(drops.length, 'stop')}` : day(d.day)} tabs>
      {again.map((l) => <div key={l.id} className="mb-4 rounded-2xl bg-warn-soft p-4"><p className="flex items-center gap-2 text-sm font-semibold text-warn"><Camera className="size-4" />Farah asks</p><p className="mt-1 text-lg leading-snug font-semibold">{l.retake ?? 'Take the scale photo again'}</p><p className="text-muted-foreground">{l.farm}’s {low(l.crop)}, {kg(l.weighed)}. The number is blurred.</p><Button size="xl" className="mt-3 w-full" onClick={() => void go(`/staff/photo/${l.id}`)}>Take photo</Button></div>)}
      {rej.map(({ o, r }) => <div key={o.id + r.crop} className="mb-4 rounded-2xl bg-bad-soft p-4"><p className="flex items-center gap-2 text-sm font-semibold text-bad"><Undo2 className="size-4" />Before you leave</p><p className="mt-1 text-lg leading-snug font-semibold">{buyerOf(o)} rejected {kg(r.kg)} of {low(r.crop)}</p><p className="text-muted-foreground">Take three photos and bring it back.</p><Button size="xl" className="mt-3 w-full" onClick={() => void go(`/staff/reject/${o.id}`)}>Start the check</Button></div>)}

      {tr?.kind && tr.kind !== 'del' && stops.length > 0 && !away && <Said d={tr} n={left.length} onUndo={() => setTrouble(d.day, { kind: '' })} />}

      {stops.length > 0 && (cur ? (
        <section className="overflow-hidden rounded-2xl border">
          <div className="bg-deep px-4 py-3.5 text-deep-foreground"><p className="text-sm opacity-80">{stops.length === left.length ? 'First stop' : 'Next stop'}, {van ? 'waiting for a van' : clock(cur.at)}</p><div className="mt-1.5 flex items-center gap-3"><Face name={cur.farm} className="size-14" /><div className="flex-1"><p className="text-2xl leading-tight font-semibold">{cur.farm}</p><p className="flex items-center gap-1 text-sm opacity-80"><MapPin className="size-4" />{plural(cur.items.length, 'item')} to collect</p></div><Button size="icon" variant="secondary" aria-label={`Call ${cur.farm}`} className="size-12 rounded-full" onClick={() => setHelp(true)}><Phone /></Button></div></div>
          <ul className="divide-y px-4">{cur.items.map((i) => { const l = d.orders[i.order].lines.find((x) => x.crop === i.line.crop)!; return <li key={i.order + i.line.crop} className="flex items-center gap-3 py-3.5"><CropImage crop={i.line.crop} alt="" className="size-14 rounded-xl" w={180} /><div className="min-w-0 flex-1"><p className="text-lg leading-tight font-semibold">{kg(i.line.kg)} of {low(i.line.crop)}</p><p className="text-sm text-muted-foreground">Look for: {and(l.checks.map(low))}</p></div>{i.load && <Check className="size-6 text-ok" strokeWidth={3} />}</li> })}</ul>
          <div className="p-4 pt-1">{(() => { const i = cur.items.find((x) => !x.load)!; return <Button size="xl" className="w-full" disabled={van} onClick={() => void go(`/staff/check/${i.order}/${cur.farm}/${encodeURIComponent(i.line.crop)}`)}>Check and weigh{cur.items.length > 1 ? ` the ${low(i.line.crop)}` : ''}</Button> })()}</div>
        </section>
      ) : !collected ? (
        <section className="rounded-2xl bg-ok-soft p-5 text-center"><House className="mx-auto size-10 text-ok" /><p className="mt-2 text-xl font-semibold">Every farm is done</p><p className="text-muted-foreground">Drive to Mhasrul centre with {kg(sum(stops.flatMap((s) => s.items.map((i) => (i.load ? i.load.weighed : 0)))))}.</p><Button size="xl" className="mt-4 w-full" onClick={() => unload(d.day)}>I unloaded everything</Button></section>
      ) : <section className="rounded-2xl bg-ok-soft p-5 text-center"><DoneMark className="justify-center text-lg">Everything is at the centre</DoneMark><p className="text-muted-foreground">You are done with the pickups for today.</p></section>)}

      {stops.length > 0 && <ol className="mt-5 flex flex-col">
        {[...stops.filter(isDone), ...left.slice(1)].map((s) => { const ok = isDone(s); return <li key={s.farm} className="flex items-center gap-3 border-b py-3 last:border-0"><span className="w-16 shrink-0 text-sm font-semibold tabular-nums">{van && !ok ? 'Waiting' : clock(s.at)}</span><Face name={s.farm} /><span className="min-w-0 flex-1"><span className="block font-semibold">{s.farm}</span><span className="block text-sm text-muted-foreground">{and(s.items.map((i) => `${kg(i.load ? good(i.load) : i.line.kg)} of ${low(i.line.crop)}`))}</span>{s.farm === 'Deepa' && s.items.some((i) => i.line.crop === 'Cauliflower') && !ok && <span className="mt-0.5 block text-sm font-medium text-warn">Stack 3 crates high at most</span>}</span>{ok && <span className="grid size-7 place-items-center rounded-full bg-ok text-white"><Check className="size-4" strokeWidth={3} /><span className="sr-only">Done</span></span>}</li> })}
        {trip && <li className="flex items-center gap-3 py-3"><span className="w-16 shrink-0 text-sm font-semibold tabular-nums">{van ? 'Waiting' : clock(trip.end)}</span><span className="grid size-10 place-items-center rounded-full bg-leaf-soft text-primary"><House className="size-5" /></span><span className="flex-1"><span className="block font-semibold">Mhasrul centre</span><span className="text-sm text-muted-foreground">Unload everything</span></span></li>}
      </ol>}
      {left.length > 0 && !tr?.kind && <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => setHelp(true)}><CircleAlert />Something went wrong</Button>}
      {away && <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => setHelp(true)}><CircleAlert />{cur.farm} isn’t here</Button>}

      {drops.map((p) => { const o = d.orders[p.order], items = onVan(d, p.order); return (
        <section key={p.order} className="mb-4 overflow-hidden rounded-2xl border">
          <div className="flex items-center gap-3 bg-deep px-4 py-3.5 text-deep-foreground"><span className="grid size-12 place-items-center rounded-full bg-white/15"><Store className="size-6" /></span><div className="flex-1"><p className="text-xl leading-tight font-semibold">{buyerOf(o)}</p><p className="text-sm opacity-80">{o.received ? `Delivered at ${clock(o.received.at)}` : `By ${clock(p.at + (o.lateBy ?? 0))}, order ${p.order}`}</p></div></div>
          <ul className="divide-y px-4">{items.map((i) => <li key={i.crop} className="flex items-center gap-3 py-2.5"><CropImage crop={i.crop} alt="" /><span className="flex-1 font-semibold">{i.crop}</span><span>{kg(i.kg)}</span></li>)}</ul>
          <div className="p-4 pt-2">
            {o.received ? <DoneMark>{o.signed ? 'Checked and signed' : 'Checked by the buyer'}</DoneMark>
              : o.left == null ? <Button size="xl" className="w-full" onClick={() => setOut(d.day)}>I have loaded it, set out</Button>
                : o.arrived == null ? <Button size="xl" className="w-full" onClick={() => dropArrived(p.order)}>I have arrived</Button>
                  : o.kind === 'choose' && o.buyer === 'amart' ? <Note tone="info">{buyerOf(o)} is checking each item on their own screen. Wait until they finish.</Note>
                    : <Button size="xl" className="w-full" onClick={() => dropDone(p.order)}>They checked it, all good</Button>}
          </div>
        </section>) })}

      {!stops.length && !drops.length && <section className="rounded-2xl bg-leaf-soft p-5"><p className="text-lg font-semibold">No trip today</p><p className="mt-0.5 text-muted-foreground">{d.day === 13 ? 'Yesterday’s loads are at the centre, and your photos are in.' : 'You get your next trip as soon as Farah approves it.'}</p></section>}
      {nextDay && !left.length && !drops.some((p) => !d.orders[p.order].received) && (
        <section className="mt-6"><h2 className="text-lg font-semibold">Next trip, {day(nextDay)}</h2>
          <ol className="mt-1 divide-y">{nx?.stops.map((s) => <li key={s.farm} className="flex items-center gap-3 py-3"><span className="w-16 shrink-0 text-sm font-semibold tabular-nums">{clock(s.at)}</span><Face name={s.farm} /><span className="min-w-0 flex-1"><span className="block font-semibold">{s.farm}</span><span className="block text-sm text-muted-foreground">{and(s.items.map((i) => `${kg(i.line.kg)} of ${low(i.line.crop)}`))}</span></span></li>)}{nd?.drops.map((p) => <li key={p.order} className="flex items-center gap-3 py-3"><span className="w-16 shrink-0 text-sm font-semibold tabular-nums">{clock(p.at)}</span><span className="grid size-10 place-items-center rounded-full bg-leaf-soft text-primary"><Store className="size-5" /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{buyerOf(d.orders[p.order])}</span><span className="block text-sm text-muted-foreground">{and(p.items.map((i) => `${kg(i.kg)} of ${low(i.crop)}`))}</span></span></li>)}</ol>
          {nx && !nx.approved && <p className="mt-2 text-sm text-muted-foreground">Farah has not approved this trip yet. Times can still change.</p>}
        </section>
      )}
      <Wrong open={help} onClose={() => setHelp(false)} farm={cur?.farm ?? ''} />
    </StaffPage>
  )
}
function Said({ d, n, onUndo }: { d: { kind: string; min?: number; fix?: string }; n: number; onUndo: () => void }) {
  const T: Record<string, [string, string]> = {
    late: ['New times sent', `The ${plural(n, 'farm')} left and Farah know you are ${d.min === 60 ? '1 hour' : `${d.min ?? 30} minutes`} late.`],
    van: d.fix ? ['Another van is coming', d.fix === 'oz' ? 'Ozar’s van reaches you at about 8:30 am. The farms have new times.' : 'Van 2 reaches you at about 10:45 am. The farms have new times.'] : ['Farah knows the van broke down', 'Stay with the van, and keep the produce in the shade. The farms are told to wait.'],
    away: d.fix === 'back' ? ['You go back to Suresh at 9:40 am', 'Suresh gets a message and a call. Farah knows too.'] : ['Farah knows 40 kg is missing', 'Farah is looking for a backup farm. Go on to the next stop.'],
  }
  const x = T[d.kind]; if (!x) return null
  return <div role="status" className={cn('mb-4 rounded-2xl p-4', d.kind === 'van' && !d.fix ? 'bg-warn-soft' : 'bg-ok-soft')}><p className="font-semibold">{x[0]}</p><p className="text-sm text-muted-foreground">{x[1]}</p><button type="button" onClick={onUndo} className="press focus-ring mt-1 h-11 rounded font-semibold text-primary">Undo</button></div>
}
function Wrong({ open, onClose, farm }: { open: boolean; onClose: () => void; farm: string }) {
  const d = useApp(), [step, set] = useState<'' | 'late' | 'away'>(''), [rang, ring] = useState(false), t = d.day
  const shut = () => { set(''); ring(false); onClose() }, done = (x: Parameters<typeof setTrouble>[1]) => { setTrouble(t, x); shut() }
  const B = (p: { children: React.ReactNode; onClick: () => void }) => <Button variant="outline" size="xl" className="w-full justify-start" onClick={p.onClick}>{p.children}</Button>
  return (
    <PhoneSheet open={open} onClose={shut} title={step === 'late' ? 'How late are you?' : step === 'away' ? `${farm} isn’t there` : 'What happened?'}>
      <div className="flex flex-col gap-2.5">
        {step === '' && <><B onClick={() => set('late')}>I am running late</B>{farm && <B onClick={() => set('away')}>{farm} isn’t there</B>}<B onClick={() => done({ kind: 'van' })}>The van broke down</B></>}
        {step === 'late' && <div className="grid grid-cols-3 gap-2">{([[10, '10 minutes'], [30, '30 minutes'], [60, '1 hour']] as const).map(([m, l]) => <Button key={m} variant="outline" size="xl" className="min-w-0 px-1" onClick={() => done({ kind: 'late', min: m })}>{l}</Button>)}</div>}
        {step === 'away' && <><Button size="xl" className="w-full" onClick={() => ring(true)}><Phone />{rang ? 'No answer. Call again' : `Call ${farm}`}</Button><B onClick={() => done({ kind: 'away', fix: 'back' })}>Come back later, at 9:40 am</B><B onClick={() => done({ kind: 'away', fix: 'skip' })}>Skip this farm, tell Farah</B></>}
        <button type="button" onClick={step ? () => set('') : shut} className="press focus-ring h-12 rounded-lg font-semibold text-muted-foreground">{step ? 'Back' : 'Close'}</button>
      </div>
    </PhoneSheet>
  )
}
