import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Check, House, Store, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CENTRES } from '@/data/story'
import { and, clock, kg, low, plural, rel, sum } from '@/lib/format'
import { approveTrip, setTrouble, undoTrip, useApp } from '@/store/store'
import { buyerOf, collectTrips, deliveryTrips, shorts, type Delivery, type Trip } from '@/store/derive'
import { CropImage, DoneMark, Face, Fold, Note, Nothing, Page, PageHead, Segments, TextLink } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

const FULL = 600
export default function Trips() {
  const d = useApp()
  const days = Array.from({ length: 24 }, (_, i) => d.day + i).filter((t) => collectTrips(d, t).length || deliveryTrips(d, t).length).slice(0, 7)
  const [at, set] = useState<string>(''), t = days.includes(Number(at)) ? Number(at) : days[0]
  const col = t ? collectTrips(d, t) : [], del = t ? deliveryTrips(d, t) : []
  const wait = (x: number) => [...collectTrips(d, x), ...deliveryTrips(d, x)].filter((y) => !y.approved && x <= d.day + 2).length
  return (
    <Page className="max-w-[900px]">
      <PageHead title="Trips" />
      {!days.length ? <Nothing>No trips planned yet. They show up here as soon as farms say yes.</Nothing> : <>
        <Segments label="Day" className="mb-6" value={String(t)} onChange={set} items={days.map((x) => ({ id: String(x), label: rel(x, d.day), n: wait(x) || undefined }))} />
        <Trouble t={t} trips={col} del={del} />
        {t === 14 && shorts(d, d.orders['1042']).length > 0 && !d.orders['1042'].collected && <Note tone="warn" className="mb-5">Order 1042 is still {kg(shorts(d, d.orders['1042'])[0].kg)} short. When a backup farm says yes, its pickup is added to Van 1. <TextLink to="/centre/requests/1042/short" className="text-warn underline">Call a backup</TextLink></Note>}
        <div className="flex flex-col gap-10">
          {col.map((x) => <Pickup key={x.key} x={x} />)}
          {del.map((x) => <Deliver key={x.key} x={x} />)}
        </div>
      </>}
    </Page>
  )
}
function Head({ van, who, title, n, k, done, onYes, onUndo, told, over }: { van: number; who: string; title: string; n: string; k: number; done: boolean; onYes: () => void; onUndo: () => void; told: string; over: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b pb-4">
      <span className="grid size-12 place-items-center rounded-xl bg-deep text-deep-foreground"><Truck className="size-6" aria-hidden /></span>
      <div className="min-w-0 flex-1"><h2 className="text-lg leading-tight font-semibold">{title}</h2><p className="text-sm text-muted-foreground">Van {van} with {who}, {n}</p></div>
      <div className="w-36 max-sm:order-3 max-sm:w-full"><p className="text-sm"><b className="font-semibold">{kg(k)}</b> <span className="text-muted-foreground">of {FULL}</span></p><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-chart-2 transition-[width] duration-(--dur-slow) ease-out" style={{ width: `${Math.min(100, (k / FULL) * 100)}%` }} /></div></div>
      {over ? null : done ? <div className="flex items-center gap-2"><DoneMark>{told}</DoneMark><Button variant="ghost" size="sm" onClick={onUndo}>Undo</Button></div> : <Button onClick={onYes}>Approve trip</Button>}
    </div>
  )
}
const Rail = ({ children }: { children: React.ReactNode }) => <ol className="relative before:absolute before:top-7 before:bottom-7 before:left-[83px] before:w-0.5 before:bg-border max-sm:before:left-[67px]">{children}</ol>
function Row({ at, icon, title, sub, right, done, dim }: { at: string; icon: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode; done?: boolean; dim?: boolean }) {
  return (
    <li className={cn('relative grid grid-cols-[64px_40px_minmax(0,1fr)_auto] items-center gap-x-4 py-3 max-sm:grid-cols-[50px_36px_minmax(0,1fr)] max-sm:gap-x-3', dim && 'opacity-60')}>
      <span className="text-right text-sm font-semibold tabular-nums max-sm:text-[13px]">{at}</span>
      <span className="relative grid place-items-center">{icon}{done && <span className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full border-2 border-background bg-ok text-white"><Check className="size-3" strokeWidth={3.5} /></span>}</span>
      <span className="min-w-0"><span className="block font-semibold">{title}</span>{sub && <span className="block text-sm text-muted-foreground">{sub}</span>}</span>
      <span className="max-sm:col-start-3">{right}</span>
    </li>
  )
}
const Dot = ({ icon: I }: { icon: typeof House }) => <span className="grid size-10 place-items-center rounded-full border bg-card text-primary max-sm:size-9"><I className="size-5" aria-hidden /></span>
function Pickup({ x }: { x: Trip }) {
  const d = useApp(), past = x.stops.every((s) => s.items.every((i) => i.load))
  return (
    <section>
      <Head van={x.van} who={x.who} title="Collect from farms" n={plural(x.stops.length, 'farm')} k={x.kg} done={x.approved} over={past} told="Farms have their times" onYes={() => { approveTrip(x.key); toast.success('Trip approved', { description: `${and(x.stops.map((s) => s.farm))} get their pickup time in their own language.` }) }} onUndo={() => undoTrip(x.key)} />
      <Rail>
        {x.stops.map((s) => {
          const done = s.items.every((i) => i.load), orders = [...new Set(s.items.map((i) => i.order))]
          return <Row key={s.farm} at={s.away ? '' : clock(s.at)} done={done} icon={<Face name={s.farm} className="max-sm:size-9" />} title={<>{s.farm}{s.away && <span className="ml-2 text-sm font-semibold text-bad">Not at the farm</span>}{s.later && <span className="ml-2 text-sm font-medium text-info">Going back later</span>}</>}
            sub={<>{and(s.items.map((i) => `${kg(i.line.kg)} of ${low(i.line.crop)}${i.line.called ? ', backup' : ''}`))}. {orders.length > 1 ? 'Orders' : 'Order'} {and(orders)}{s.items.some((i) => i.line.crop === 'Cauliflower') && d.orders['1036']?.rejects[0]?.reminder ? '. Reminder for Arun: ' + low(d.orders['1036'].rejects[0].reminder!) : ''}</>}
            right={<span className="flex -space-x-2 max-sm:hidden">{s.items.map((i) => <CropImage key={i.order + i.line.crop} crop={i.line.crop} alt="" className="size-10 rounded-lg border-2 border-background" />)}</span>} />
        })}
        {x.receive.length > 0 && <Row at="By noon" icon={<Dot icon={Truck} />} title={`${and([...new Set(x.receive.map((r) => CENTRES[r.from].name))])} centre brings the rest`} sub={and(x.receive.map((r) => `${kg(r.kg)} of ${low(r.crop)}`))} />}
        <Row at={clock(x.end)} icon={<Dot icon={House} />} title="Mhasrul centre" sub={x.end > 720 ? 'Unload everything. Later than the usual noon' : 'Unload everything'} done={past} />
      </Rail>
    </section>
  )
}
function Deliver({ x }: { x: Delivery }) {
  const d = useApp(), over = x.drops.every((p) => d.orders[p.order].received), out = x.drops.some((p) => d.orders[p.order].left != null)
  return (
    <section>
      <Head van={x.van} who={x.who} title="Deliver to buyers" n={plural(x.drops.length, 'stop')} k={x.kg} done={x.approved || out} over={over} told={out ? 'On the way' : 'Buyers have their times'} onYes={() => { approveTrip(x.key); toast.success('Trip approved', { description: `${and(x.drops.map((p) => buyerOf(d.orders[p.order])))} can see when to expect the van.` }) }} onUndo={() => undoTrip(x.key)} />
      <Rail>
        <Row at="" icon={<Dot icon={House} />} title="Mhasrul centre" sub="Load the van" done={out || over} />
        {x.drops.map((p, i) => { const o = d.orders[p.order], less = p.items.filter((q) => q.kg < q.of); return <Row key={p.order + i} at={clock(p.at)} icon={<Dot icon={Store} />} done={!!o.received} title={<Link to={`/centre/requests/${p.order}`} className="focus-ring rounded hover:underline">{buyerOf(o)}</Link>} sub={<>{p.items.length > 2 ? `${plural(p.items.length, 'item')}, ${kg(sum(p.items.map((q) => q.kg)))}` : and(p.items.map((q) => `${kg(q.kg)} of ${low(q.crop)}`))}. Order {p.order}{less.length ? `. ${and(less.map((q) => `${kg(q.of - q.kg)} of ${low(q.crop)}`))} still missing` : ''}</>} right={<span className="flex -space-x-2 max-sm:hidden">{p.items.slice(0, 4).map((q) => <CropImage key={q.crop} crop={q.crop} alt="" className="size-10 rounded-lg border-2 border-background" />)}</span>} /> })}
      </Rail>
    </section>
  )
}

/** What went wrong on this day, and what Farah can do about it. */
function Trouble({ t, trips, del }: { t: number; trips: Trip[]; del: Delivery[] }) {
  const d = useApp(), go = useNavigate(), tr = d.trouble[t], x = trips.find((y) => y.van === 1)
  if (!tr?.kind || (tr.kind !== 'del' && !x)) return null
  const left = x?.stops.filter((s) => !s.items.every((i) => i.load)) ?? [], n = left.length, k = sum(left.flatMap((s) => s.items.map((i) => i.line.kg))), end = x ? clock(x.end) : ''
  const box = (title: string, text: string, tone: 'bad' | 'ok', opts: [string, () => void][] = [], undo?: () => void) => (
    <div role="status" className={cn('mb-7 rounded-2xl p-5', tone === 'bad' ? 'bg-bad-soft' : 'bg-ok-soft')}>
      <p className={cn('text-lg font-semibold', tone === 'bad' ? 'text-bad' : 'text-ok')}>{title}</p><p className="mt-0.5">{text}</p>
      <Fold open={opts.length > 0}><div className="mt-4 flex flex-wrap gap-2">{opts.map(([l, a], i) => <Button key={l} variant={i ? 'outline' : 'default'} onClick={a}>{l}</Button>)}</div></Fold>
      {undo && <Button variant="outline" size="sm" className="mt-3" onClick={undo}>Choose something else</Button>}
    </div>
  )
  const fix = (f: string) => () => setTrouble(t, { ...tr, fix: f }), un = () => setTrouble(t, { ...tr, fix: undefined })
  if (tr.kind === 'late') return box(`Arun is running ${tr.min ?? 30} minutes late`, `The ${plural(n, 'farm')} left on the trip have their new times. The van reaches the centre at ${end}, so you have nothing to do.`, 'ok', [], () => setTrouble(t, { kind: '' }))
  if (tr.kind === 'away') return tr.fix === 'back' ? box('Arun goes back at 9:40 am', `Suresh gets a message and a call. The van reaches the centre at ${end}.`, 'ok', [], un)
    : tr.fix === 'skip' ? box('40 kg of tomatoes is missing from order 1042', 'Call a backup farm. Tell Meera if nobody can cover it.', 'bad', [['Call a backup farm', () => void go('/centre/requests/1042/short')], ['Choose something else', un]])
    : box('Suresh was not at the farm at 7 am', 'Arun phoned and got no answer. Order 1042 needs these 40 kg of tomatoes.', 'bad', [['Send Arun back at 9:40 am', fix('back')], ['Use a backup farm', fix('skip')]])
  if (tr.kind === 'van') return tr.fix ? box(tr.fix === 'oz' ? 'Ozar’s van takes over at 8:30 am' : 'Van 2 takes over at 10:45 am', `The ${plural(n, 'farm')} have their new times. The van reaches the centre at ${end}${tr.fix === 'v2' ? ', after the usual noon' : ''}.`, 'ok', [], un)
    : box('Van 1 has broken down', `Arun is stuck on the way. ${plural(n, 'farm')} ${n === 1 ? 'is' : 'are'} waiting, with ${kg(k)}.`, 'bad', [['Ask Ozar centre for a van, about 8:30 am', fix('oz')], ['Send Van 2 after its trip, about 10:45 am', fix('v2')]])
  const o = del[0] && d.orders[del[0].drops[0].order]
  return o ? box(`${rel(t, d.day)}’s delivery to ${buyerOf(o)} is late`, `Van 1 will arrive at ${clock(del[0].drops[0].at)}. ${buyerOf(o)} has the new time and can reply to Meera.`, 'ok', [], () => setTrouble(t, { kind: '' })) : null
}
