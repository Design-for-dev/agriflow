import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { BUYERS, CENTRES, CENTRE_IDS, transport, type CentreId, type Crop } from '@/data/story'
import { and, day, inr, kg, low, sum } from '@/lib/format'
import { setPlan, useApp } from '@/store/store'
import { heldBy, planOf } from '@/store/derive'
import { amounts, hasAt, planWeek, wants, weekCrops, weekText, type Want } from './supplyData'
import { KgStepper, Money, Page, PageHead, Pair, Section, Segments, StatusBadge, TextLink } from '@/components/agri/bits'
import { FlowMap } from '@/components/agri/map'
import { cn } from '@/lib/utils'

/** One crop, every order that wants it, and how much each centre sends. */
export default function PlanCrop() {
  const { crop = '' } = useParams(), d = useApp(), go = useNavigate(), w = planWeek(d), C = crop as Crop, W = wants(d, C, w)
  if (!W.length) return <Navigate to="/co-op/supply" replace />
  const others = weekCrops(d, w).asked.filter((x) => x.have && x.wants.some((y) => !y.fixed)), A = W.map((x) => ({ ...x, a: amounts(d, x.id, x.i), later: planOf(d, x.id).short.includes(x.i) && planOf(d, x.id).pickOf(x.i).m === 'l' }))
  // Stock another order has already set aside for a week, but that isn't in this list
  const away = (c: CentreId) => sum(heldBy(d, c, C, w).filter((h) => !W.some((x) => x.id === h.order)).map((h) => h.kg))
  const has = (c: CentreId) => hasAt(d, c, C, w) - away(c), used = (c: CentreId) => sum(A.map((x) => x.a[c] ?? 0)), left = (c: CentreId) => has(c) - used(c)
  const miss = (x: (typeof A)[number]) => x.kg - sum(Object.values(x.a) as number[]), over = CENTRE_IDS.filter((c) => left(c) < 0), open = A.filter((x) => miss(x) > 0 && !x.later), mine = A.filter((x) => !x.fixed), moved = mine.some((x) => d.orders[x.id].plan.cap?.[x.i] != null || d.orders[x.id].plan.picks[x.i])
  const trips = sum(A.flatMap((x) => (Object.keys(x.a) as CentreId[]).filter((c) => x.a[c]).map((c) => transport(x.buyer, c))))
  const put = (x: (typeof A)[number], c: CentreId, n: number) => setPlan(x.id, (p) => {
    const rest = Object.fromEntries(Object.entries(x.a).filter(([k]) => k !== p.c)) as Record<string, number>
    if (c === p.c) { p.cap = { ...p.cap, [x.i]: n }; p.picks[x.i] = { m: 'o', a: rest } } else p.picks[x.i] = { m: 'o', a: { ...rest, [c]: n } }
  })
  const reset = () => mine.forEach((x) => setPlan(x.id, (p) => { delete p.cap?.[x.i]; delete p.picks[x.i] }))
  const shown = (x: Want & { a: Partial<Record<CentreId, number>> }) => CENTRE_IDS.filter((c) => (x.fixed ? x.a[c] : has(c) > 0 || x.a[c])).sort((a, b) => BUYERS[x.buyer].dist[a].km - BUYERS[x.buyer].dist[b].km)
  return (
    <Page>
      <PageHead back={{ to: '/co-op/supply', label: 'Plan supply' }} title={`Where the ${low(C)} come from`} sub={weekText(w)} />
      {others.length > 1 && <Segments label="Crop" className="-mt-2 mb-5" value={C} onChange={(v) => void go(`/co-op/supply/${encodeURIComponent(v)}`, { replace: true })} items={others.map((x) => ({ id: x.crop, label: x.crop }))} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <FlowMap className="h-[340px] max-sm:h-[240px]" buyers={[...new Map(A.map((x) => [x.buyer, { id: x.buyer, name: x.who, note: `Wants ${kg(sum(A.filter((y) => y.buyer === x.buyer).map((y) => y.kg)))}` }])).values()]} flows={A.flatMap((x) => (Object.entries(x.a) as [CentreId, number][]).map(([from, n]) => ({ from, to: x.buyer, kg: n })))} note={(c) => (has(c) > 0 ? `${kg(Math.max(0, left(c)))} left` : 'has none')} />
          {A.map((x) => <Section key={x.id} className="mt-9" title={`${x.who} wants ${kg(x.kg)}`} sub={`Order ${x.id}, for ${day(x.deliver)}. ${BUYERS[x.buyer].type} buyer`} action={<StatusBadge tone={x.fixed ? 'done' : x.later ? 'warn' : miss(x) ? 'bad' : 'ok'}>{x.fixed ? 'Already set' : x.later ? 'Part comes later' : miss(x) ? `${kg(miss(x))} missing` : 'Covered'}</StatusBadge>}>
            <ul className="divide-y">{shown(x).map((c) => { const n = x.a[c] ?? 0, far = BUYERS[x.buyer].dist[c]; return <li key={c} className="flex items-center justify-between gap-x-5 py-3"><span><span className="block font-medium">{CENTRES[c].name}</span><span className="block text-sm text-muted-foreground">{far.km} km, {far.min}{n ? `, ${inr(transport(x.buyer, c))} transport` : ''}</span></span>{x.fixed ? <span className="font-semibold">{kg(n)}</span> : <KgStepper label={`${CENTRES[c].name} for ${x.who}`} step={10} value={n} max={Math.max(n, Math.min(n + Math.max(0, miss(x)), n + Math.max(0, left(c))))} onChange={(v) => put(x, c, v)} />}</li> })}</ul>
          </Section>)}
        </div>
        <aside className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+24px)]" aria-live="polite">
          <h2 className={cn('text-lg font-semibold', (over.length || open.length) && 'text-bad')}>{over.length ? `${and(over.map((c) => `${CENTRES[c].name} is ${kg(-left(c))} over`))}` : open.length ? `${and(open.map((x) => x.who))} ${open.length > 1 ? 'are' : 'is'} not covered` : 'Every order is covered'}</h2>
          <h3 className="mt-4 text-sm font-semibold">Left at each centre</h3>
          {CENTRE_IDS.filter((c) => has(c) > 0).map((c) => <Pair key={c} k={CENTRES[c].name} v={`${Math.max(0, left(c))} of ${kg(has(c))}`} bad={left(c) < 0} className="py-1.5" />)}
          <Pair k="Transport in total" v={<Money n={trips} />} strong className="mt-2 border-t pt-3" />
          <div className="mt-4 flex flex-col gap-2">
            <Button disabled={!!over.length} onClick={() => { toast.success(`Plan for ${low(C)} saved`, { description: 'Start the collection on each order when you are ready.' }); void go('/co-op/supply') }}>Save plan</Button>
            {moved && <Button variant="outline" onClick={reset}>Go back to the suggestion</Button>}
          </div>
          {mine.length > 0 && <p className="mt-4 border-t pt-4 text-sm">Next, start the collection: {mine.map((x, i) => <span key={x.id}>{i > 0 && ', '}<TextLink to={`/co-op/orders/${x.id}`}>order {x.id}</TextLink></span>)}</p>}
          {mine.some((x) => planOf(d, x.id).miss(d.orders[x.id].centre, x.i) > 0 && !d.orders[x.id].plan.cap) && <Button variant="link" className="mt-1 h-10 px-0" asChild><Link to="/co-op/supply/short">Compare other ways</Link></Button>}
        </aside>
      </div>
    </Page>
  )
}
