import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { BUYERS, CENTRES, CENTRE_IDS, type Crop } from '@/data/story'
import { day, kg, low } from '@/lib/format'
import { slow, swap } from '@/lib/motion'
import { useApp } from '@/store/store'
import { planOf } from '@/store/derive'
import { supplyShort } from './needs'
import { hasAt, planWeek, usual, weekCrops, weekText } from './supplyData'
import { CropImage, Nothing, Page, PageHead, Pair, Section, StatusBadge, TextLink } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

/** Bar: what is coming. Line: what is ordered. */
export function SupplyBar({ have, want, tone, className }: { have: number; want: number; tone: string; className?: string }) {
  const top = Math.max(have, want, 1)
  return <span aria-hidden className={cn('relative block h-3', className)}><span className="absolute inset-0 rounded-sm bg-muted" /><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: have / top }} transition={slow} className={cn('absolute inset-0 origin-left rounded-sm', tone === 'bad' ? 'bg-chart-4' : tone === 'warn' ? 'bg-chart-3' : 'bg-chart-2')} />{want > 0 && <span className="absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-foreground ring-2 ring-background" style={{ left: `calc(${(want / top) * 100}% - 1px)` }} />}</span>
}
export default function Supply() {
  const d = useApp(), w = planWeek(d), { asked, rest } = weekCrops(d, w), [pick, set] = useState<Crop | null>(null)
  const cur = asked.find((x) => x.crop === pick) ?? asked.find((x) => x.crop === 'Potatoes' && x.rank < 2) ?? asked[0], u = cur && usual(d, cur.crop, w), short = supplyShort(d)
  const gap = cur?.wants.filter((x) => !x.fixed).map((x) => ({ x, n: planOf(d, x.id).miss(d.orders[x.id].plan.c, x.i), c: d.orders[x.id].plan.c })).find((g) => g.n > 0)
  return (
    <Page>
      <PageHead title="Plan supply" sub={`${weekText(w)}, all centres`}>{short.length > 0 && <Button asChild><Link to="/co-op/supply/short">Compare options</Link></Button>}</PageHead>
      {!cur ? <Nothing action={<Button variant="outline" asChild><Link to="/co-op/harvests">See upcoming harvests</Link></Button>}>No orders for {weekText(w)} yet.</Nothing> : <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="mb-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground"><span className="flex items-center gap-2"><span className="h-3 w-6 rounded-sm bg-chart-2" />Coming from farms</span><span className="flex items-center gap-2"><span className="h-4 w-[3px] rounded-full bg-foreground" />Ordered</span></p>
          <div className="divide-y" role="radiogroup" aria-label="Crop">{asked.map((x) => <div key={x.crop}><button type="button" role="radio" aria-checked={x === cur} onClick={() => { set(x.crop); if (innerWidth < 1024) requestAnimationFrame(() => document.getElementById('crop')?.scrollIntoView({ behavior: 'smooth', block: 'center' })) }} className={cn('press focus-ring -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-xl px-3 py-4 text-left hover:bg-muted/60 active:!scale-100', x === cur && 'bg-leaf-soft hover:bg-leaf-soft')}>
            <CropImage crop={x.crop} alt="" className="size-12" /><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><span className="font-semibold">{x.crop}</span><StatusBadge tone={x.tone}>{x.label}</StatusBadge></span><SupplyBar have={x.have} want={x.want} tone={x.tone} className="mt-2.5" /><span className="mt-2 flex justify-between gap-3 text-sm text-muted-foreground"><span>{kg(x.have)} coming</span><span>{kg(x.want)} ordered</span></span></span>
          </button></div>)}</div>
          {rest.length > 0 && <Section title="No orders yet" className="mt-9"><ul className="grid gap-x-10 sm:grid-cols-2">{rest.map((x) => <li key={x.crop} className="flex items-center gap-3 border-b py-3"><CropImage crop={x.crop} alt="" className="size-9" w={96} /><span className="flex-1">{x.crop}</span><span className="font-medium">{kg(x.have)}</span></li>)}</ul></Section>}
        </div>
        <aside id="crop" className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+24px)]"><AnimatePresence mode="popLayout" initial={false}><motion.div key={cur.crop} {...swap}>
          <h2 className="text-lg font-semibold">{cur.crop}</h2>
          <p className="mt-1">{cur.have < cur.want ? (cur.have ? `${kg(cur.want - cur.have)} more is ordered than is coming.` : 'None is coming this week.') : gap ? `Enough in total, but ${CENTRES[gap.c].name}, which supplies ${gap.x.who}, is ${kg(gap.n)} short.` : 'Enough for every order.'}</p>
          {u && cur.have > 0 && <p className="mt-2 text-sm text-muted-foreground">Usually falls short by about {kg(u.kg)} ({u.pct}%). {cur.have - cur.want >= u.kg ? 'The spare covers it.' : 'That is more than the spare, so find another farm early.'}</p>}
          {cur.have > 0 && <><h3 className="mt-5 text-sm font-semibold">Who has it</h3>{CENTRE_IDS.filter((c) => hasAt(d, c, cur.crop, w)).sort((a, b) => hasAt(d, b, cur.crop, w) - hasAt(d, a, cur.crop, w)).map((c) => <Pair key={c} k={CENTRES[c].name} v={kg(hasAt(d, c, cur.crop, w))} className="py-1.5" />)}</>}
          <h3 className="mt-5 text-sm font-semibold">Who ordered it</h3>
          <ul className="mt-1">{cur.wants.map((x) => <li key={x.id} className="flex items-baseline justify-between gap-3 py-1.5"><span><TextLink to={`/co-op/orders/${x.id}`}>{x.who}</TextLink><span className="block text-sm text-muted-foreground">{day(x.deliver)}, {low(BUYERS[x.buyer].type)} buyer</span></span><span className="font-semibold">{kg(x.kg)}</span></li>)}</ul>
          {cur.wants.some((x) => !x.fixed) && <Button className="mt-5 w-full" asChild>{cur.have < cur.want ? <Link to={`/co-op/supply/short?order=${cur.wants.find((x) => !x.fixed)!.id}`}>Compare options</Link> : <Link to={`/co-op/supply/${encodeURIComponent(cur.crop)}`}>Choose where it comes from</Link>}</Button>}
        </motion.div></AnimatePresence></aside>
      </div>}
    </Page>
  )
}
