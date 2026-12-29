import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FARM_CAN, type Crop, type Farmer } from '@/data/story'
import { and, cap, day, dayShort, kg, low, own, range, sum, weekday } from '@/lib/format'
import { askEarly, setIdea, useApp } from '@/store/store'
import { buyerOf, collectDay, collectTrips, deliveryTrips, orderKg, statusOf, jobHere } from '@/store/derive'
import { CropImage, CropRow, DoneMark, Nothing, Page, PageHead, Section, Segments, StatusBadge, TextLink, HarvestRange, weekTicks } from '@/components/agri/bits'
import { centreOrders } from './needs'
import { cn } from '@/lib/utils'

export default function Requests() {
  const d = useApp(), [tab, setTab] = useState<'del' | 'har'>('del'), list = centreOrders(d), start = d.day < 14 ? 14 : d.day
  const week = useMemo(() => Array.from({ length: 9 }, (_, i) => start + i).map((t) => { const c = sum(collectTrips(d, t).map((x) => x.kg)), v = sum(deliveryTrips(d, t).map((x) => x.kg)); return { t, c, v } }), [d, start])
  const top = Math.max(1, ...week.flatMap((x) => [x.c, x.v])), fri = deliveryTrips(d, 15)[0]?.kg ?? 0
  const o47 = d.orders['1047'], x54 = d.orders['1054']
  return (
    <Page>
      <PageHead title="Order requests" />
      {list.length ? <ul className="divide-y border-y">
        {list.map((o) => { const st = statusOf(d, o.id, 'centre'); return (
          <li key={o.id}><Link to={`/centre/requests/${o.id}`} className="press focus-ring grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-1 py-3.5 hover:bg-muted/60 active:!scale-100 lg:grid-cols-[auto_minmax(0,1.6fr)_0.7fr_0.7fr_11rem]">
            <CropRow crops={o.lines.map((l) => l.crop)} size="size-12" /><span className="min-w-0"><span className="block truncate font-semibold">{buyerOf(o)}</span><span className="block truncate text-sm text-muted-foreground">Order {o.id}, {o.lines.length > 2 ? `${o.lines.length} items` : low(and(o.lines.map((l) => l.crop)))}, {kg(orderKg(o))}</span></span>
            <span className="max-lg:hidden"><span className="block text-sm text-muted-foreground">Collect</span>{day(collectDay(o))}</span><span className="max-lg:hidden"><span className="block text-sm text-muted-foreground">Deliver</span>{day(o.deliver)}</span>
            <span><StatusBadge tone={st.tone}>{st.label}</StatusBadge></span>
          </Link></li>) })}
      </ul> : <Nothing>No order requests right now. New jobs from Meera show up here.</Nothing>}

      <Segments label="Look ahead" value={tab} onChange={setTab} className="mt-10 mb-4" items={[{ id: 'del', label: 'Collect and deliver' }, { id: 'har', label: 'Harvests' }]} />
      {tab === 'del' ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div><div className="grid h-44 grid-cols-9 items-end gap-2 max-sm:gap-1" role="img" aria-label="Kilos to collect and deliver each day">
            {week.map((x) => <div key={x.t} className="flex h-full items-end justify-center gap-1">{([[x.c, 'bg-primary', 'collect'], [x.v, 'bg-chart-3', 'deliver']] as const).map(([n, c, t]) => n ? <div key={t} className="group relative w-full max-w-6" style={{ height: `${Math.max(4, (n / top) * 86)}%` }}><span className="absolute inset-x-0 -top-5 text-center text-xs font-medium">{n}</span><div className={cn('size-full rounded-t-md', c)} /></div> : null)}</div>)}
          </div><div className="mt-2 grid grid-cols-9 gap-2 border-t pt-2 text-center text-[13px] max-sm:gap-1">{week.map((x) => <span key={x.t} className="text-muted-foreground"><span className="block">{weekday(x.t)}</span><span className="font-semibold text-foreground">{dayShort(x.t).split(' ')[0]}</span></span>)}</div>
            <p className="mt-3 flex gap-5 text-sm text-muted-foreground"><span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-primary" />Collect from farms, kg</span><span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-chart-3" />Deliver to buyers, kg</span></p></div>
          <Section title="Ways to save a trip">
            <ul className="flex flex-col gap-5">
              {d.day < 15 && <li><p className="font-semibold">Send FreshMart’s potatoes a day early</p><p className="mt-0.5 text-sm text-muted-foreground">Friday’s van carries {kg(fri - (d.ideas.early === 'yes' ? 300 : 0))} and has room for 600 kg. With these 300 kg, Saturday’s trip gets lighter. FreshMart has to agree.</p>{d.ideas.early === '' ? <Button size="sm" variant="outline" className="mt-2" onClick={() => { askEarly(); toast.success('Meera will ask FreshMart') }}>Ask Meera</Button> : d.ideas.early === 'asked' ? <p className="mt-2 text-sm font-semibold text-info">Waiting for FreshMart’s answer</p> : d.ideas.early === 'yes' ? <DoneMark className="text-sm">Agreed. They go on {day(o47.deliver)}</DoneMark> : <p className="mt-2 text-sm font-semibold text-muted-foreground">FreshMart prefers Saturday</p>}</li>}
              {x54 && jobHere(d, x54) && d.day < 18 && <li><p className="font-semibold">Collect {own(buyerOf(x54))} potatoes and carrots on Monday</p><p className="mt-0.5 text-sm text-muted-foreground">The van is out for onions that day. They keep well until Friday. Cauliflower and green chillies don’t, so they stay on Thursday.</p>{!x54.accepted ? <p className="mt-2 text-sm text-muted-foreground">Choose the farms for this order first. <TextLink to="/centre/requests/1054">Choose farms</TextLink></p> : d.ideas.monday ? <DoneMark className="text-sm">The farms were asked about Monday</DoneMark> : <Button size="sm" variant="outline" className="mt-2" onClick={() => { setIdea('monday', 'asked'); toast.success('The farms will get the question', { description: 'The pickup stays on Thursday until they say yes.' }) }}>Ask the farms</Button>}</li>}
              {d.day >= 18 && <li className="text-sm text-muted-foreground">No ideas right now. The vans are well filled this week.</li>}
            </ul>
          </Section>
        </div>
      ) : <Harvests />}
    </Page>
  )
}
const ROWS: [Crop, [Farmer, number, number, number][]][] = (Object.keys(FARM_CAN) as Crop[]).map((c) => [c, (FARM_CAN[c] ?? []).filter(([, f]) => f.from < 30).slice(0, 4).map(([n, f]) => [n, f.can, f.from, f.to])])
export function Harvests() {
  const d = useApp()
  const due = (c: Crop) => centreOrders(d).filter((o) => !o.received && o.lines.some((l) => l.crop === c)).map((o) => ({ t: collectDay(o), kg: o.lines.find((l) => l.crop === c)!.kg }))
  return (
    <div>
      <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-x-4 max-sm:grid-cols-[110px_minmax(0,1fr)]"><span /><div className="relative h-6 text-xs text-muted-foreground">{weekTicks.map((x, i) => <span key={x.d} className={cn('absolute', i > 2 && 'max-sm:hidden')} style={{ left: `${x.left}%` }}>{x.label}</span>)}</div></div>
      <ul className="divide-y border-y">{ROWS.map(([c, f]) => <li key={c} className="py-3.5"><div className="mb-2 flex items-center gap-3"><CropImage crop={c} alt="" className="size-9" w={80} /><span className="font-semibold">{c}</span><span className="text-sm text-muted-foreground">{due(c).length ? cap(and(due(c).map((x) => `${kg(x.kg)} to collect on ${day(x.t)}`))) : 'No order needs it yet'}</span></div>
        {f.map(([n, k, a, b]) => <div key={n} className="grid grid-cols-[180px_minmax(0,1fr)] items-center gap-x-4 py-1 text-sm max-sm:grid-cols-[110px_minmax(0,1fr)]"><span className="flex justify-between gap-2 pl-12 max-sm:pl-0"><span>{n}</span><span className="text-muted-foreground max-sm:hidden">{kg(k)}</span></span><HarvestRange from={a} to={b} today={d.day} /></div>)}
      </li>)}</ul>
      <p className="mt-2 text-sm text-muted-foreground">Harvests are always a range, for example {range(14, 26)}. The dark line is today.</p>
    </div>
  )
}
