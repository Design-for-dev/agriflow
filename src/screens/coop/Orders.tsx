import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, FileSpreadsheet, Search, X } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CENTRES } from '@/data/story'
import { asDate, day, dayShort, fromDate, kg } from '@/lib/format'
import { useApp } from '@/store/store'
import { buyerOf, itemsText, orderKg, statusOf } from '@/store/derive'
import { CropRow, Nothing, Page, PageHead, Segments, StatusBadge } from '@/components/agri/bits'

type Tab = 'all' | 'need' | 'wait' | 'track' | 'done'
export default function Orders() {
  const d = useApp(), [tab, setTab] = useState<Tab>('all'), [q, setQ] = useState(''), [buyer, setB] = useState('any'), [r, setR] = useState<DateRange>()
  const rows = useMemo(() => Object.keys(d.orders).map((id) => ({ id, o: d.orders[id], st: statusOf(d, id) })).sort((a, b) => ({ need: 0, wait: 1, track: 2, done: 3 })[a.st.group] - ({ need: 0, wait: 1, track: 2, done: 3 })[b.st.group] || Number(b.id === '1054') - Number(a.id === '1054') || a.o.deliver - b.o.deliver), [d])
  const from = r?.from && fromDate(r.from), to = r?.to ? fromDate(r.to) : from
  const match = rows.filter(({ id, o, st }) => (buyer === 'any' || o.buyer === buyer) && (!from || (o.deliver >= from && o.deliver <= to!)) && (!q || `${id} ${buyerOf(o)} ${o.lines.map((l) => l.crop).join(' ')} ${st.label} ${CENTRES[o.plan.c].name}`.toLowerCase().includes(q.toLowerCase().trim())))
  const list = match.filter((x) => tab === 'all' || x.st.group === tab), n = (g: Tab) => match.filter((x) => g === 'all' || x.st.group === g).length
  const clear = () => { setQ(''); setB('any'); setR(undefined); setTab('all') }, filtered = q || buyer !== 'any' || r
  const buyers = [...new Map(rows.map((x) => [x.o.buyer, buyerOf(x.o)]))].sort((a, b) => a[1].localeCompare(b[1]))
  return (
    <Page>
      <PageHead title="Orders"><Button variant="outline" asChild><Link to="/co-op/orders/import"><FileSpreadsheet />Import from Excel</Link></Button></PageHead>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by buyer, crop or order number" aria-label="Search orders" className="h-11 pl-10" /></div>
        <Select value={buyer} onValueChange={setB}><SelectTrigger className="h-11! w-44" aria-label="Buyer"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="any">Every buyer</SelectItem>{buyers.map(([k, t]) => <SelectItem key={k} value={k}>{t}</SelectItem>)}</SelectContent></Select>
        <Popover><PopoverTrigger asChild><Button variant="outline" className="font-medium"><CalendarDays className="text-muted-foreground" />{from ? (to && to !== from ? `${dayShort(from)} to ${dayShort(to)}` : day(from)) : 'Any delivery date'}</Button></PopoverTrigger><PopoverContent align="end" className="w-auto p-2"><Calendar mode="range" defaultMonth={asDate(13)} selected={r} onSelect={setR} startMonth={asDate(1)} endMonth={asDate(45)} /></PopoverContent></Popover>
        {filtered && <Button variant="ghost" onClick={clear}><X />Clear</Button>}
      </div>
      <Segments label="Orders by status" value={tab} onChange={setTab} className="mt-4 mb-2" items={[{ id: 'all', label: 'All', n: n('all') }, { id: 'need', label: 'Needs you', n: n('need') }, { id: 'wait', label: 'Before confirming', n: n('wait') }, { id: 'track', label: 'On track', n: n('track') }, { id: 'done', label: 'Delivered', n: n('done') }]} />
      {list.length ? (
        <div role="table" aria-label="Orders">
          <div role="row" className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_0.7fr_0.8fr_auto] gap-4 border-b px-3 py-2.5 text-[13px] font-medium text-muted-foreground lg:grid"><span role="columnheader">Buyer</span><span role="columnheader">Items</span><span role="columnheader">Centre</span><span role="columnheader">Delivery</span><span role="columnheader" className="w-44">Status</span></div>
          {list.map(({ id, o, st }) => (
            <Link key={id} to={`/co-op/orders/${id}`} role="row" className="press focus-ring grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b px-3 py-3.5 hover:bg-muted/60 active:!scale-100 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_0.7fr_0.8fr_auto]">
              <span role="cell" className="flex min-w-0 items-center gap-3"><CropRow crops={o.lines.map((l) => l.crop)} className="max-sm:hidden" /><span className="min-w-0"><span className="block truncate font-semibold">{buyerOf(o)}</span><span className="text-sm text-muted-foreground">Order {id}</span></span></span>
              <span role="cell" className="max-lg:order-3 max-lg:text-sm"><span className="block truncate">{itemsText(o)}</span><span className="text-sm text-muted-foreground">{kg(orderKg(o))}</span></span>
              <span role="cell" className="text-muted-foreground max-lg:hidden">{CENTRES[o.plan.c].name}</span>
              <span role="cell" className="max-lg:order-4 max-lg:text-right max-lg:text-sm">{day(o.deliver)}</span>
              <span role="cell" className="lg:w-44"><StatusBadge tone={st.tone}>{st.label}</StatusBadge></span>
            </Link>
          ))}
        </div>
      ) : <Nothing className="mt-4" action={<Button variant="outline" onClick={clear}>Show all orders</Button>}>No orders match this search.</Nothing>}
    </Page>
  )
}
