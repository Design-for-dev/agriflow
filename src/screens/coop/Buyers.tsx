import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { BUYERS, TERMS, type BuyerId } from '@/data/story'
import { day, inr, kg, low, sum } from '@/lib/format'
import { swap } from '@/lib/motion'
import { setCash, setCredit, useApp } from '@/store/store'
import { itemsText, orderKg, statusOf } from '@/store/derive'
import { Money, Page, PageHead, Pair, Segments, StatusBadge, TextLink } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'
import { duesOf, owed } from './moneyData'
import { cn } from '@/lib/utils'

const ORDER: BuyerId[] = ['amart', 'fresh', 'hill', 'valley']
export default function Buyers() {
  const d = useApp(), [open, set] = useState<BuyerId | ''>(''), late = sum(ORDER.flatMap((b) => duesOf(d, b).filter((x) => x.late).map((x) => x.amount)))
  const orders = (b: BuyerId) => Object.values(d.orders).filter((o) => o.buyer === b && !o.received)
  const cur = open || 'amart', B = BUYERS[cur], D = duesOf(d, cur)
  return (
    <Page>
      <PageHead title="Buyers" sub={<>Still to pay <Money n={owed(d)} className="font-semibold text-foreground" />{late > 0 && <>, of which <b className="font-semibold text-bad">{inr(late)}</b> is late</>}</>}><TextLink to="/co-op/money" className="text-sm">See money</TextLink></PageHead>
      <LateFreshMart />
      <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.3fr)_20px] gap-5 border-b pb-2 text-sm text-muted-foreground md:grid" aria-hidden><span>Buyer</span><span>Paid on time</span><span>Still to pay</span><span>On order now</span></div>
      <ul className="divide-y">{ORDER.map((b) => {
        const x = BUYERS[b], u = duesOf(d, b), t = sum(u.map((y) => y.amount)), bad = u.find((y) => y.late), on = orders(b), next = u.filter((y) => !y.late).sort((a, c) => a.day - c.day)[0]
        return <li key={b}><button type="button" onClick={() => set(b)} className="press focus-ring grid w-full grid-cols-[minmax(0,1fr)_20px] items-center gap-x-5 gap-y-1 py-4 text-left hover:bg-muted/60 active:!scale-100 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.3fr)_20px]">
          <span><span className="block font-semibold">{x.name}</span><span className="block text-sm text-muted-foreground">{x.type}, {low(x.size)}</span></span>
          <ChevronRight className="size-4 text-muted-foreground max-md:row-span-3 md:order-last" aria-hidden />
          <span className="text-sm md:text-base"><span className="text-muted-foreground md:hidden">Paid on time: </span>{x.paysOnTime}</span>
          <span>{t ? <><span className="block font-semibold">{inr(t)}</span><span className={cn('block text-sm', bad ? 'font-medium text-bad' : 'text-muted-foreground')}>{bad ? `${inr(bad.amount)} is late` : `Next by ${day(next.day)}`}</span></> : <span className="text-muted-foreground">Nothing now</span>}</span>
          <span className="max-md:hidden">{on.length ? <><span className="block">{on.length === 1 ? itemsText(on[0]) : `${on.length} orders`}</span><span className="block text-sm text-muted-foreground">{kg(sum(on.map(orderKg)))}</span></> : <span className="text-muted-foreground">Nothing now</span>}</span>
        </button></li>
      })}</ul>
      <Details open={!!open} onClose={() => set('')} title={B.name} sub={`Buys every week, for ${B.since}`}>
        <Pair k="How much" v={B.size} /><Pair k="Paid on time" v={B.paysOnTime} /><Pair k="Rejected some produce" v={B.rejected} />
        <h3 className="mt-6 mb-1 font-semibold">Still to pay</h3>
        {D.length ? <ul className="divide-y">{D.sort((a, b) => a.day - b.day).map((x, i) => <li key={i} className="flex items-baseline justify-between py-2.5"><span className={cn(x.late && 'font-medium text-bad')}>{x.late ? `Late, was due ${day(x.day)}` : `By ${day(x.day)}`}</span><span className="font-semibold">{inr(x.amount)}</span></li>)}</ul> : <p className="text-muted-foreground">Nothing now.</p>}
        <h3 className="mt-6 mb-2 font-semibold">Can pay up to</h3>
        <div role="radiogroup" aria-label={`Longest time ${B.name} can take to pay`} className="grid grid-cols-3 gap-2">{TERMS.map((t) => <button key={t} type="button" role="radio" aria-checked={d.credit[cur] === t} onClick={() => { setCredit(cur, t); toast.success(`${B.name} can now take ${t} days to pay`) }} className={cn('press focus-ring min-h-11 rounded-xl border border-input px-2 font-medium', d.credit[cur] === t && 'border-primary bg-leaf-soft font-semibold text-accent-foreground')}>{t} days</button>)}</div>
        <p className="mt-2 text-sm text-muted-foreground">You can borrow against each contract {B.name} signs, up to 80% of it.</p>
        <h3 className="mt-6 mb-1 font-semibold">On order now</h3>
        {orders(cur).length ? <ul className="divide-y">{orders(cur).map((o) => { const s = statusOf(d, o.id); return <li key={o.id} className="flex items-center justify-between gap-3 py-3"><span><TextLink to={`/co-op/orders/${o.id}`}>Order {o.id}</TextLink><span className="block text-sm text-muted-foreground">{itemsText(o)}, {kg(orderKg(o))}, for {day(o.deliver)}</span></span><StatusBadge tone={s.tone}>{s.label}</StatusBadge></li> })}</ul> : <p className="text-muted-foreground">Nothing now.</p>}
      </Details>
    </Page>
  )
}

const ANS = {
  '': ['FreshMart Grocers is ₹40,000 late', 'It was due on Fri 8 Jan. Your cash plan counts on it by Thu 14 Jan.'], asked: ['Reminder sent to FreshMart Grocers', 'You see their answer here.'],
  today: ['FreshMart will pay ₹40,000 by Thu 14 Jan', 'That is in time for the farmers’ payments on Mon 18 Jan.'], week: ['FreshMart can only pay on Wed 20 Jan', 'Without it you are ₹65,000 short on Mon 18 Jan, not ₹25,000.'],
  dispute: ['FreshMart says the bill is wrong', 'They say part of it was never delivered. Check the delivery weights and photos, then answer them.'],
} as const
/** A reminder, and the three answers a buyer can give to it. */
export function LateFreshMart() {
  const d = useApp(), k = d.cash.fresh, [write, setWrite] = useState(false), [t, setT] = useState('Hello, ₹40,000 was due on Fri 8 Jan. When can you pay it? If something is wrong with the bill, please tell us here.')
  useEffect(() => { if (k !== 'asked') return; const x = setTimeout(() => setCash((c) => { if (c.fresh === 'asked') c.fresh = 'today' }), 2600); return () => clearTimeout(x) }, [k])
  if (d.day > 14 && k !== 'week' && k !== 'dispute') return null
  if (d.day >= 20 && k === 'week') return null
  const [a, b] = ANS[k], tone = k === 'today' ? 'bg-ok-soft' : k === 'asked' ? 'bg-info-soft' : k === 'week' ? 'bg-warn-soft' : 'bg-bad-soft'
  return (
    <section aria-live="polite" className={cn('mb-8 rounded-2xl p-5 transition-colors duration-(--dur-base)', tone)}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <AnimatePresence mode="popLayout" initial={false}><motion.div key={k} {...swap} className="min-w-0 flex-1 basis-72"><p className="text-lg leading-snug font-semibold">{a}</p><p>{b}</p></motion.div></AnimatePresence>
        {!k && !write && <Button onClick={() => setWrite(true)}>Remind FreshMart</Button>}
        {k === 'week' && <Button asChild><TextLink to="/co-op/loans?new=1" className="!text-primary-foreground hover:!no-underline">Borrow against a contract</TextLink></Button>}
      </div>
      {!k && write && <div className="mt-4"><Textarea value={t} onChange={(e) => setT(e.target.value)} aria-label="Message to FreshMart" className="bg-background" /><div className="mt-3 flex gap-2"><Button disabled={!t.trim()} onClick={() => { setCash((c) => { c.fresh = 'asked' }); setWrite(false); toast.success('Reminder sent to FreshMart Grocers') }}>Send</Button><Button variant="ghost" onClick={() => setWrite(false)}>Cancel</Button></div></div>}
      {k && k !== 'asked' && <div className="mt-3 flex flex-wrap items-center gap-x-3 border-t border-foreground/10 pt-2 text-sm"><span>Example answers</span><Segments label="FreshMart’s answer" value={k} onChange={(v) => setCash((c) => { c.fresh = v as 'today' })} items={[{ id: 'today', label: 'Pays by Thursday' }, { id: 'week', label: 'Pays on 20 Jan' }, { id: 'dispute', label: 'Bill is wrong' }]} /></div>}
    </section>
  )
}
