import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Phone, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { tellMeera, useApp } from '@/store/store'
import { buyerOf, isBegun, linesFor, shorts } from '@/store/derive'
import { and, clock, day, kg, sum } from '@/lib/format'
import { DoneMark, Face, Kg, Note, Page, PageHead } from '@/components/agri/bits'
import type { FarmLine } from '@/store/types'
import { CallSheet } from './Request'
import { cn } from '@/lib/utils'

const EXTRA: Record<string, [number, string]> = { Anita: [10, '9:35 am'], Mohan: [15, '9:50 am'], Joseph: [40, '10:20 am'] }
export default function Shortage() {
  const d = useApp(), o = d.orders['1042'], [call, setCall] = useState<FarmLine | null>(null)
  const got = sum(linesFor(o).filter((f) => f.ans === 'yes' && !f.called).map((f) => f.kg)), need = o.lines[0].kg - got, called = o.farms.filter((f) => f.called), cov = sum(called.map((f) => f.kg)), left = shorts(d, o)[0]?.kg ?? 0
  const backs = o.farms.filter((f) => f.backup), nobody = backs.every((f) => f.ans === 'no' || f.called) && left > 0, over = o.collected != null
  return (
    <Page className="max-w-[780px]">
      <PageHead back={{ to: '/centre/requests/1042', label: `Order 1042, ${buyerOf(o)}` }} title={left ? `Tomatoes are ${kg(left)} short` : 'The tomatoes are covered'} sub={`${and(linesFor(o).filter((f) => f.ans === 'yes' && !f.called).map((f) => f.farm))} confirmed ${got} of ${kg(o.lines[0].kg)}. ${o.farms.some((f) => f.farm === 'Ravi') ? 'Ravi has none ready. ' : ''}Delivery is ${day(o.deliver)}.`} />
      <div className="rounded-2xl bg-sidebar p-5">
        <div className="flex items-baseline justify-between"><p className="font-semibold"><Kg n={got + cov} /> of {kg(o.lines[0].kg)}</p><p className={cn('text-sm font-semibold', left ? 'text-bad' : 'text-ok')}>{left ? `${kg(left)} to find` : cov > need ? `${kg(cov - need)} extra, just in case` : 'Covered'}</p></div>
        <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${got + cov} of 100 kg`}>{linesFor(o).filter((f) => f.ans === 'yes').map((f) => <span key={f.farm} className={cn('h-full border-r-2 border-sidebar transition-[width] duration-(--dur-slow) ease-out last:border-0', f.called ? 'bg-chart-2' : 'bg-primary')} style={{ width: `${(f.kg / Math.max(o.lines[0].kg, got + cov)) * 100}%` }} />)}</div>
        <p className="mt-2 text-sm text-muted-foreground">{linesFor(o).filter((f) => f.ans === 'yes').map((f) => `${f.farm} ${f.kg}`).join(', ')}</p>
      </div>
      <h2 className="mt-8 text-lg font-semibold">Backup farms</h2>
      <p className="text-sm text-muted-foreground">They have tomatoes ready by Thursday. They hear about it only when you call.</p>
      <ul className="mt-2 divide-y">
        {backs.map((f) => <li key={f.farm} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4"><Face name={f.farm} className="size-12" /><div className="min-w-0 flex-1"><p className="font-semibold">{f.farm}, {f.called ? kg(f.kg) : `${kg(f.kg)} free`}</p><p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Truck className="size-4" aria-hidden />{f.called ? `Pickup added tomorrow, ${EXTRA[f.farm]?.[1] ?? clock(600)}` : `Adds about ${EXTRA[f.farm]?.[0] ?? 20} minutes to the trip`}</p></div>{f.called ? <DoneMark>Said yes</DoneMark> : f.ans === 'no' ? <span className="font-semibold text-bad">Said no</span> : <Button variant={left && !over ? 'default' : 'outline'} disabled={!left || over} onClick={() => setCall(f)}><Phone />Call {f.farm}</Button>}</li>)}
      </ul>
      {!left ? <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ok-soft px-4 py-3.5"><p className="text-ok"><b className="font-semibold">Meera can see that it is covered.</b> The new pickups are on tomorrow’s trip.</p><Button asChild><Link to="/centre/trips">Check the trips</Link></Button></div>
        : <div className="mt-6 border-t pt-5"><h2 className="font-semibold">{nobody ? 'No backup farm can help' : 'No farm can help?'}</h2><p className="mt-0.5 text-muted-foreground">Meera can ask another centre, or offer the buyer a choice.</p>{o.toldCoop || isBegun(o) ? <DoneMark className="mt-1">Meera knows, and decides what to do</DoneMark> : <Button variant={nobody ? 'default' : 'outline'} className="mt-3" onClick={() => { tellMeera('1042', `Tomatoes are ${kg(left)} short, and my backup farms can’t cover it. Please decide what to do.`); toast.success('Meera has been told') }}>Tell Meera</Button>}</div>}
      {cov > need && <Note tone="info" className="mt-4">{kg(cov - need)} more than ordered, because tomatoes usually fall 14% short.</Note>}
      <CallSheet f={call} o={o} max={Math.max(left + 3, 5)} onClose={() => setCall(null)} onDone={(a, n) => call && (a === 'yes' ? toast.success(`${call.farm} gives ${kg(n)}`, { description: `Their pickup is on tomorrow’s trip, at ${EXTRA[call.farm]?.[1]}.` }) : toast(`${call.farm} can’t help this time`))} />
    </Page>
  )
}
