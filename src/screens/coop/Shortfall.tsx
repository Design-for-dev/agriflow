import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { BUYERS, CENTRES } from '@/data/story'
import { day, inr, kg, low } from '@/lib/format'
import { setPlan, useApp } from '@/store/store'
import { buyerOf } from '@/store/derive'
import { optionsFor, type Option } from './supplyData'
import { supplyShort } from './needs'
import { Choice, Nothing, Page, PageHead, Pair, Segments } from '@/components/agri/bits'
import { SupplyBar } from './Supply'

/** One order that can't be met as planned, and every way to fix it side by side. */
export default function Shortfall() {
  const d = useApp(), [q, setQ] = useSearchParams(), list = supplyShort(d).filter((o) => optionsFor(d, o.id)), o = list.find((x) => x.id === q.get('order')) ?? list[0]
  if (!o) return <Page><PageHead back={{ to: '/co-op/supply', label: 'Plan supply' }} title="What if it falls short?" /><Nothing action={<Button variant="outline" asChild><Link to="/co-op/supply">See supply</Link></Button>}>Nothing is short for next week.</Nothing></Page>
  const x = optionsFor(d, o.id)!, B = buyerOf(o)
  return (
    <Page>
      <PageHead back={{ to: '/co-op/supply', label: 'Plan supply' }} title={`${B} is ${kg(x.need)} short of ${low(x.crop)}`} sub={`Order ${o.id}, ${kg(o.lines[x.i].kg)} for ${day(o.deliver)}. ${o.id === '1055' ? 'Sinnar lost 110 kg to rain.' : o.id === '1056' ? 'Ozar’s beans are a week late.' : ''}`} />
      {list.length > 1 && <Segments label="Shortages" className="-mt-2 mb-6" value={o.id} onChange={(v) => setQ({ order: v }, { replace: true })} items={list.map((y) => ({ id: y.id, label: `${y.lines[0].crop}, ${buyerOf(y)}` }))} />}
      <div className="max-w-2xl"><SupplyBar have={x.got} want={x.got + x.need} tone={x.got ? 'ok' : 'bad'} /><p className="mt-2 flex justify-between gap-3 text-sm"><span className="text-muted-foreground">{kg(x.got)} ready in time at {CENTRES[o.plan.c].name}</span><span className="font-semibold text-bad">{kg(x.need)} missing</span></p></div>
      <p className="mt-6">{B} is a {low(BUYERS[o.buyer].type)} buyer: {low(BUYERS[o.buyer].size)}, paid on time for {BUYERS[o.buyer].paysOnTime}.</p>
      <Pickers key={o.id} id={o.id} i={x.i} list={x.list} B={B} />
    </Page>
  )
}
function Pickers({ id, i, list, B }: { id: string; i: number; list: Option[]; B: string }) {
  const go = useNavigate(), [m, set] = useState(list[0].m), cur = list.find((x) => x.m === m)!
  const save = () => { setPlan(id, (p) => { p.picks[i] = cur.pick; p.ask[i] = null; delete p.cap?.[i] }); toast.success('Plan changed', { description: m === 'o' ? 'Nothing changes for the buyer. Start the collection when you are ready.' : `Ask ${B} if this is fine before you start.` }); void go(`/co-op/orders/${id}`) }
  return (
    <>
      <div role="radiogroup" aria-label="Ways to cover it" className="mt-5 grid items-stretch gap-3 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">{list.map((x) => <Choice key={x.m} on={x.m === m} onPick={() => set(x.m)} title={x.title} tag={x.best ? 'Recommended' : undefined} note={x.why} className="h-full">
        <span className="mt-3 block divide-y border-t text-sm">{([['Buyer gets', x.gets], ['Arrives', x.arrives], ['Extra transport', x.cost ? inr(x.cost) : 'None'], [x.keep < 0 ? 'Co-op loses' : 'Co-op keeps', x.keep ? inr(Math.abs(x.keep)) : 'Nothing'], ['How sure', x.sure]] as const).map(([k, v]) => <Pair key={k} k={k} v={v} bad={k === 'Co-op loses'} className="py-2" />)}</span>
      </Choice>)}</div>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2"><Button size="lg" onClick={save}>Use this plan</Button><p className="text-sm text-muted-foreground">{m === 'o' ? `${B} doesn’t need to do anything.` : `${B} has to agree before anything is collected.`}</p></div>
      <p className="mt-6 text-sm text-muted-foreground">Transport is worked out from distance. Example figures.</p>
    </>
  )
}
