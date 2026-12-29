import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ChevronRight, Download, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CASH_NOW } from '@/data/story'
import { day, dayShort, inr, sum, weekday } from '@/lib/format'
import { slow } from '@/lib/motion'
import { useApp } from '@/store/store'
import { buyerOf, itemsText, ledger, orderMoney } from '@/store/derive'
import { Money, Page, PageHead, Section, TextLink } from '@/components/agri/bits'
import { LateFreshMart } from './Buyers'
import { ExportTally } from './ExportTally'
import { MONTHS, settled } from './moneyData'
import { cn } from '@/lib/utils'

const TOP = 40000
export default function MoneyPage() {
  const d = useApp(), [m, setM] = useState(5), [out, setOut] = useState(false), [n, full, v] = MONTHS[m], est = m === 5 && d.day < 32
  const L = ledger(d), days = L.days.filter((x) => x.day >= d.day).slice(0, 8), low = days.find((x) => x.left < 0), now = [...L.days].reverse().find((x) => x.day < d.day)?.left ?? CASH_NOW, got = sum(L.days.filter((x) => x.day === d.day).flatMap((x) => x.rows).filter((r) => r.id.startsWith('n')).map((r) => r.in ?? 0))
  const [pick, setPick] = useState<number | null>(null), at = days.find((x) => x.day === pick) ?? low ?? days[0]
  return (
    <Page>
      <PageHead title="Payments"><Button variant="outline" onClick={() => setOut(true)}><Download />Export to Tally</Button></PageHead>
      <ExportTally open={out} onClose={() => setOut(false)} />
      <div className="grid items-end gap-x-14 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div><p className="text-[30px] leading-[1.2] font-semibold tracking-tight">{est ? 'You should make' : 'You made'}<br /><Money n={v} className="text-primary" /><br />in {full}</p><p className="mt-3 max-w-xs text-muted-foreground">Profit from all orders, after every cost and loan interest.</p></div>
        <div>
          <div className="relative h-44" aria-hidden>
            {[40000, 20000, 0].map((x) => <span key={x} className="absolute inset-x-0 border-t text-xs text-muted-foreground" style={{ top: `${100 - (x / TOP) * 100}%` }}><span className="absolute -top-2 left-0 bg-background pr-1.5">{inr(x)}</span></span>)}
            <div className="absolute inset-y-0 right-0 left-14 grid grid-cols-6">{MONTHS.map(([k, , x], i) => <button key={k} type="button" tabIndex={-1} onClick={() => setM(i)} className="flex flex-col justify-end px-[22%]"><motion.span initial={{ height: 0 }} animate={{ height: (x / TOP) * 176 }} transition={slow} className={cn('block rounded-t transition-colors duration-(--dur-quick)', i === 5 && est ? 'border-2 border-b-0 border-dashed border-primary bg-accent' : i === m ? 'bg-primary' : 'bg-chart-2')} /></button>)}</div>
          </div>
          <div className="grid grid-cols-6 pl-14" role="radiogroup" aria-label="Month">{MONTHS.map(([k, f, x], i) => <button key={k} type="button" role="radio" aria-checked={i === m} aria-label={`${f}, ${inr(x)}`} onClick={() => setM(i)} className={cn('press focus-ring mt-1 h-10 rounded-full text-sm font-semibold text-muted-foreground', k === n && 'bg-foreground text-background')}>{k}</button>)}</div>
        </div>
      </div>

      <Section title="Cash in the next days" sub={<>You have {inr(now + got)} today</>} className="mt-12" action={<TextLink to="/co-op/loans" className="text-sm">Loans</TextLink>}>
        {low && <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-bad-soft p-5"><TriangleAlert className="size-6 shrink-0 text-bad" aria-hidden /><div className="min-w-0 flex-1 basis-64"><p className="text-lg leading-snug font-semibold">{inr(-low.left)} short on {day(low.day)}</p><p>{low.pay ? `Farmers are due ${inr(low.pay)} that day, but ` : ''}{d.cash.amartLate ? 'A.Mart now pays on Wed 27 Jan.' : 'A.Mart pays on Wed 20 Jan.'}</p></div><Button asChild><Link to="/co-op/loans?new=1">Borrow against a contract</Link></Button></div>}
        {days.length ? <><CashChart days={days} at={at.day} onPick={setPick} />
          <div className="mt-5 rounded-2xl border p-5"><div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="text-lg font-semibold">{day(at.day)}</h3><p className={cn('font-semibold', at.left < 0 && 'text-bad')}>{at.left < 0 ? `Short by ${inr(-at.left)}` : `${inr(at.left)} left`}</p></div>
            <ul className="mt-2 divide-y">{at.rows.map((r) => { const x = r.in ?? -(r.out ?? r.loan ?? 0); return <li key={r.id} className="flex justify-between gap-4 py-2.5"><span>{r.what}</span><span className={cn('shrink-0 font-medium', x > 0 && 'text-ok')}>{x > 0 ? '+' : ''}{inr(x)}</span></li> })}</ul></div></> : <p className="text-muted-foreground">Nothing is planned after today.</p>}
      </Section>
      {d.day <= 20 && <div className="mt-8"><LateFreshMart /></div>}

      <Section title="Money by order" sub="Before running costs and loan interest" className="mt-10">
        <div className="hidden grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_1fr_20px] gap-4 border-b pb-2 text-right text-sm text-muted-foreground md:grid" aria-hidden><span className="text-left">Order</span><span>Buyer pays</span><span>Farmers</span><span>Transport</span><span>Co-op keeps</span></div>
        <ul className="divide-y">{[...settled(d).map((o) => ({ id: o.id, who: buyerOf(o), what: itemsText(o), ...orderMoney(d, o.id), to: `/co-op/orders/${o.id}/money` })), { id: '1029', who: 'Valley Grocers', what: 'Tomatoes', buyer: 2400, farm: 1650, transport: 300, keep: 450, to: '' }].map((r) => {
          const row = <><span className="min-w-0"><span className="block font-semibold">{r.who}</span><span className="block text-sm text-muted-foreground">Order {r.id}, {r.what.toLowerCase()}</span></span><span className="max-md:hidden">{inr(r.buyer)}</span><span className="text-muted-foreground max-md:hidden">{inr(-r.farm)}</span><span className="text-muted-foreground max-md:hidden">{inr(-r.transport)}</span><span className="font-semibold">{inr(r.keep)}</span>{r.to ? <ChevronRight className="size-4 text-muted-foreground" aria-hidden /> : <span />}</>
          const c = 'grid grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-4 py-3.5 text-right md:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_1fr_20px] [&>span:first-child]:text-left'
          return <li key={r.id}>{r.to ? <Link to={r.to} className={cn('press focus-ring hover:bg-muted/60 active:!scale-100', c)}>{row}</Link> : <div className={c}>{row}</div>}</li>
        })}</ul>
      </Section>
    </Page>
  )
}

/** Cash left after each payment day. Below the line means the co-op can't pay everyone. */
function CashChart({ days, at, onPick }: { days: ReturnType<typeof ledger>['days']; at: number; onPick: (d: number) => void }) {
  const hi = Math.max(...days.map((x) => x.left), 1), lo = Math.min(...days.map((x) => x.left), 0), H = 150, scale = H / (hi - lo), zero = hi * scale, below = -lo * scale
  return (
    <div className="scroll-quiet overflow-x-auto pt-2"><div className="relative grid min-w-fit gap-2" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(76px, 1fr))` }} role="radiogroup" aria-label="Cash left by day">
      {days.map((x) => { const h = Math.max(3, Math.abs(x.left) * scale), neg = x.left < 0, on = x.day === at; return (
        <Tooltip key={x.day}><TooltipTrigger asChild><button type="button" role="radio" aria-checked={on} aria-label={`${day(x.day)}, ${neg ? 'short by' : ''} ${inr(Math.abs(x.left))}`} onClick={() => onPick(x.day)} className={cn('press focus-ring flex flex-col items-center rounded-xl pb-2 hover:bg-muted active:!scale-100', on && 'bg-leaf-soft hover:bg-leaf-soft')}>
          <span className="relative block w-full" style={{ height: zero + Math.max(below, 0) + 56 }}>
            <span className="absolute inset-x-0 border-t border-foreground/25" style={{ top: zero + 28 }} />
            <motion.span initial={{ height: 0 }} animate={{ height: h }} transition={slow} className={cn('absolute left-1/2 w-9 -translate-x-1/2', neg ? 'rounded-b bg-bad' : 'rounded-t bg-chart-2', on && !neg && 'bg-primary')} style={neg ? { top: zero + 28 } : { bottom: Math.max(below, 0) + 28 }} />
            <span className={cn('absolute inset-x-0 text-center text-[13px] font-semibold whitespace-nowrap', neg && 'text-bad')} style={neg ? { top: zero + 28 + h + 4 } : { bottom: Math.max(below, 0) + 28 + h + 4 }}>{inr(x.left)}</span>
          </span>
          <span className="mt-1 text-sm font-semibold">{dayShort(x.day)}</span><span className="text-xs text-muted-foreground">{weekday(x.day)}</span>
        </button></TooltipTrigger><TooltipContent>In {inr(x.inn)}, out {inr(sum([x.pay, x.loan]))}</TooltipContent></Tooltip>
      ) })}
    </div></div>
  )
}
