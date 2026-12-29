import { Link } from 'react-router'
import { and, cap, clock, day, dayLong, kg, low, sum } from '@/lib/format'
import { useApp } from '@/store/store'
import { buyerOf, collectDay, collectTrips, deliveryTrips, good, orderKg, statusOf } from '@/store/derive'
import { CropRow, Kg, Page, Section, StatusBadge, TextLink } from '@/components/agri/bits'
import { NeedsYouList } from '@/components/agri/needs'
import { ShotImage } from '@/components/agri/photo'
import { centreNeeds, centreOrders, toCheck } from './needs'
import { cn } from '@/lib/utils'

export default function Home() {
  const d = useApp(), today = d.loads.filter((l) => l.day === d.day), needs = centreNeeds(d)
  const plan = collectTrips(d, d.day).flatMap((t) => t.stops), farms = d.day === 13 ? 6 : new Set([...plan.map((s) => s.farm)]).size, seen = new Set(today.map((l) => l.farm)).size
  const total = sum(today.map(good)), checked = sum(today.filter((l) => l.check === 'ok' || l.check === 'hand').map(good))
  const drops = deliveryTrips(d, d.day).flatMap((t) => t.drops), del = d.day === 13 ? [2, 3] : [drops.filter((x) => d.orders[x.order].received).length, drops.length]
  const next = d.day === 13 ? 'Next: Valley Grocers, 2:30 pm' : drops.find((x) => !d.orders[x.order].received) ? `Next: ${buyerOf(d.orders[drops.find((x) => !d.orders[x.order].received)!.order])}, ${clock(drops.find((x) => !d.orders[x.order].received)!.at)}` : ''
  const photos = toCheck(d), orders = centreOrders(d).filter((o) => !o.received)
  const stages = [
    { t: 'Collected from farms', a: seen, b: farms, n: <Kg n={total} />, s: farms ? `${Math.min(seen, farms)} of ${farms} farms` : 'No pickups today' },
    { t: 'Quality checked', a: checked, b: total, n: <Kg n={checked} />, s: total ? (total - checked ? `${kg(total - checked)} still to check` : 'All of it checked') : 'Nothing to check' },
    { t: 'Delivered to buyers', a: del[0], b: del[1], n: del[1] ? `${del[0]} of ${del[1]}` : 'None today', s: next || (del[1] ? 'All delivered' : 'No deliveries today') },
  ]
  return (
    <Page>
      <p className="text-muted-foreground">{dayLong(d.day)}</p>
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.015em]">Good morning, Farah</h1>
      <ol className="mt-5 grid overflow-hidden rounded-2xl bg-deep text-deep-foreground sm:grid-cols-3" aria-label="Today at Mhasrul centre">
        {stages.map((x, i) => <li key={x.t} className={cn('px-6 py-5', i && 'border-white/15 max-sm:border-t sm:border-l')}><p className="text-sm text-deep-foreground/80">{x.t}</p><p className="mt-1 text-[26px] leading-tight font-semibold">{x.n}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full origin-left rounded-full bg-chart-2 transition-transform duration-(--dur-slow) ease-out" style={{ transform: `scaleX(${x.b ? x.a / x.b : 0})` }} /></div><p className="mt-2 text-sm text-deep-foreground/80">{x.s}</p></li>)}
      </ol>
      <Section title="Needs you" className="mt-9"><NeedsYouList items={needs} empty="Nothing needs you right now." /></Section>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Section title="Orders for this centre" action={<TextLink to="/centre/requests" className="text-sm">All requests</TextLink>}>
          <ul className="divide-y">{orders.map((o) => { const st = statusOf(d, o.id, 'centre'); return <li key={o.id}><Link to={`/centre/requests/${o.id}`} className="press focus-ring flex items-center gap-3.5 py-3 hover:bg-muted/60 active:!scale-100"><CropRow crops={o.lines.map((l) => l.crop)} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{buyerOf(o)}</span><span className="block truncate text-sm text-muted-foreground">{o.lines.length > 2 ? `${o.lines.length} items` : cap(and(o.lines.map((l) => low(l.crop))))}, {kg(orderKg(o))}, collect {day(collectDay(o))}</span></span><StatusBadge tone={st.tone}>{st.label}</StatusBadge></Link></li> })}</ul>
        </Section>
        <Section title="New photos" action={photos.length ? <TextLink to="/centre/quality" className="text-sm">Check them</TextLink> : undefined}>
          {photos.length ? <ul className="flex flex-col gap-4">{photos.slice(0, 3).map((l) => <li key={l.id}><Link to="/centre/quality" className="press focus-ring block overflow-hidden rounded-xl"><ShotImage shot={{ kind: 'load', crop: l.crop, label: `${l.crop} from ${l.farm}` }} className="aspect-[5/3] w-full rounded-xl" /><span className="mt-1.5 block font-medium">{l.crop}, {kg(good(l))} from {l.farm}</span><span className="block text-sm text-muted-foreground">{l.bad ? `${kg(l.bad)} did not pass, and is kept apart` : 'Passed at the farm'}</span></Link></li>)}</ul> : <p className="text-muted-foreground">Every load has been checked.</p>}
        </Section>
      </div>
    </Page>
  )
}
