import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { approveSplit, setSplit, useApp } from '@/store/store'
import { buyerOf } from '@/store/derive'
import { day, kg, sum } from '@/lib/format'
import { DoneMark, Face, KgStepper, Page, PageHead, Roll, Section } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

const CAN = [['Suresh', 90, 'Always gives in full'], ['Anita', 70, '4 km from Suresh, same trip'], ['Mohan', 60, 'New to onions']] as const
export default function Split() {
  const d = useApp(), o = d.orders['1051'], s = d.splits['1051'], need = o.lines[0].kg, total = sum(s.q), left = need - total, spare = CAN.map(([n, c], i) => [n, c - s.q[i]] as const).filter((x) => x[1] > 0)
  return (
    <Page className="max-w-[780px]">
      <PageHead back={{ to: '/centre/requests/1051', label: `Order 1051, ${buyerOf(o)}` }} title={`Share out ${kg(need)} of onions`} sub={`Collect ${day(o.deliver - 1)}, deliver ${day(o.deliver)}`} />
      <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>{CAN.map(([n], i) => <span key={n} className={cn('h-full border-r-2 border-background transition-[width] duration-(--dur-base) ease-out', ['bg-primary', 'bg-chart-2', 'bg-chart-3'][i])} style={{ width: `${(s.q[i] / Math.max(need, total)) * 100}%` }} />)}</div>
      <ul className="mt-3 divide-y">
        {CAN.map(([n, c, why], i) => <li key={n} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"><span className={cn('size-3 rounded-sm', ['bg-primary', 'bg-chart-2', 'bg-chart-3'][i])} aria-hidden /><Face name={n} className="size-12" /><div className="min-w-0 flex-1"><p className="font-semibold">{n}</p><p className="text-sm text-muted-foreground">Can give {kg(c)}. {why}</p></div>{s.ok ? <span className="font-semibold">{kg(s.q[i])}</span> : <KgStepper value={s.q[i]} max={c} label={`${n} gives`} onChange={(v) => setSplit('1051', i, v)} />}</li>)}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"><p className={cn('text-lg font-semibold', left > 0 ? 'text-bad' : 'text-ok')}><Roll text={`${total} of ${kg(need)}`} /><span className="block text-sm font-medium">{left > 0 ? `${kg(left)} still needed` : left < 0 ? `${kg(-left)} more than ordered` : 'The order is covered'}</span></p>
        {s.ok ? <DoneMark>Shared out. The farms have been told</DoneMark> : <Button size="lg" disabled={left > 0} onClick={() => { approveSplit('1051'); toast.success('The farms have been told', { description: 'The buyer’s order is confirmed.' }) }}>Approve and tell the farms</Button>}</div>
      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <Section title="Not used"><ul className="flex flex-col gap-3">{[['Joseph', '50 kg, but ready 20 to 24 Jan, too late'], ['Farida', 'Nothing ready'], ['Vijay', 'No reply yet, asked yesterday at 4 pm']].map(([n, t]) => <li key={n} className="flex items-center gap-3"><Face name={n} /><span><span className="block font-medium">{n}</span><span className="text-sm text-muted-foreground">{t}</span></span></li>)}</ul></Section>
        <Section title="Backup">{spare.length ? <ul className="flex flex-col gap-3">{spare.map(([n, k]) => <li key={n} className="flex items-center gap-3"><Face name={n} /><span><span className="block font-medium">{n}, {kg(k)} more</span><span className="text-sm text-muted-foreground">Not told. Call only if there is a shortage</span></span></li>)}</ul> : <p className="text-muted-foreground">Every farm gives all it can.</p>}{s.ok && <Button variant="outline" className="mt-4" asChild><Link to="/centre/trips">See trips</Link></Button>}</Section>
      </div>
    </Page>
  )
}
