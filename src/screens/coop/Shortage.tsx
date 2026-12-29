import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { CENTRES, CENTRE_IDS, type CentreId } from '@/data/story'
import { and, day, inr, kg, low, sum } from '@/lib/format'
import { plan, type Mode, type Pick, type Plan } from '@/lib/planner'
import type { Data, Order } from '@/store/types'
import { setPlan, useApp } from '@/store/store'
import { buyerOf, planOf, sheet } from '@/store/derive'
import { Choice, Fold, KgStepper, Note, Segments } from '@/components/agri/bits'
import { CoverMap, type Arrival } from '@/components/agri/map'

/** Missing items nobody has decided about yet. The planner has a suggestion for each, but Meera has to choose. */
export const undecided = (o: Order, p: Plan) => p.short.filter((i) => !o.plan.picks[i])
/** The plan as chosen so far: what is undecided is not counted as coming. `as` tries another choice for some items. */
export function planSoFar(d: Data, o: Order, as: Record<number, Pick> = {}): Plan {
  const none = Object.fromEntries(undecided(o, planOf(d, o.id)).map((i) => [i, { m: 'x' as Mode, a: {} }]))
  return plan(sheet(d, o), { ...o.plan, picks: { ...o.plan.picks, ...none, ...as } })
}

/** The map for one missing item. Without `live` it only shows what was chosen. */
export function ShortMap({ id, i, live, className }: { id: string; i: number; live?: boolean; className?: string }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id), c = o.plan.c, l = o.lines[i], need = p.miss(c, i), got = l.kg - need, pick = o.plan.picks[i] ?? (live ? null : p.pickOf(i))
  const a = pick?.a ?? {}, m = pick?.m, n = sum(Object.values(a)), left = need - n, on = day(o.deliver), sends: Partial<Record<CentreId, number>> = {}, rows: Arrival[] = []
  if (got || m === 'l') sends[c] = got + (m === 'l' ? n : 0)
  if (m === 'o') CENTRE_IDS.forEach((k) => { if (a[k] > 0) sends[k] = a[k] })
  if (m === 'b' && n) sends[sheet(d, o).sub!.centre] = n
  const now = got + (m === 'o' ? n : 0)
  if (now) rows.push({ t: on, n: now, tone: m === 'o' && n ? 'add' : undefined })
  if (m === 'l') (['l1', 'l2'] as const).forEach((k) => { if (a[k] > 0) rows.push({ t: day(p.slotDay[k]), n: a[k], tone: 'add' }) })
  if (m === 'b' && n) rows.push({ t: on, n, tone: 'add' })
  if (left) rows.push(pick ? { t: 'Not sent', n: left, tone: 'gone' } : { t: 'Missing', n: left, tone: 'miss' })
  const tap = (k: CentreId) => {
    if (m === 'o' && a[k] > 0) { const rest = Object.fromEntries(Object.entries(a).filter(([x, v]) => x !== k && v > 0)); return choose(id, i, Object.keys(rest).length ? 'o' : null, rest) }
    const next: Record<string, number> = { [k]: Math.min(need, p.has(c, i, 'o', k)) }
    let r = need - next[k]
    if (m === 'o') Object.entries(a).forEach(([x, v]) => { const q = Math.min(r, v); if (q > 0) { next[x] = q; r -= q } })
    choose(id, i, 'o', next)
  }
  return <CoverMap buyer={o.buyer} crop={m === 'b' && n ? 'cabbage' : l.crop} main={c} sends={sends} free={(k) => p.has(c, i, 'o', k)} rows={rows} direct={m === 'b' || !sum(p.base)} onPick={live ? tap : undefined} className={className} />
}

const choose = (id: string, i: number, m: Mode | null, a: Record<string, number> = {}) => setPlan(id, (x) => {
  if (x.picks[i]?.m !== m) x.ask[i] = null
  if (m) x.picks[i] = { m, a }; else delete x.picks[i]
})

/** The map beside the ways to cover what is missing. Each choice shows on the map at once. */
export function Shortage({ id, at, onAt }: { id: string; at: number; onAt: (i: number) => void }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="sticky top-[calc(var(--demo-h)+3.5rem)] z-10 -mx-5 bg-background px-5 py-2 md:top-(--demo-h) md:mx-0 md:px-0 lg:top-[calc(var(--demo-h)+1.25rem)] lg:py-0"><ShortMap id={id} i={at} live className="h-[290px] sm:h-[360px] lg:h-[470px]" /></div>
      <div id="cover" className="min-w-0 scroll-mt-24">
        {p.short.length > 1 && <Segments label="Missing items" className="mb-4" value={String(at)} onChange={(v) => onAt(Number(v))} items={p.short.map((i) => ({ id: String(i), label: o.lines[i].crop }))} />}
        <Ways key={at} id={id} i={at} />
      </div>
    </div>
  )
}

/** One missing item: how to cover it, from where, and who pays. Nothing is chosen at the start. */
function Ways({ id, i }: { id: string; i: number }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id), l = o.lines[i], c = o.plan.c, B = buyerOf(o), pick = o.plan.picks[i], on = day(o.deliver), here = CENTRES[c].name, crop = low(l.crop)
  const need = p.miss(c, i), got = l.kg - need, rec = p.best(c, i), sub = id === '1056', soFar = planSoFar(d, o), without = planSoFar(d, o, { [i]: { m: 'x', a: {} } }).transportTotal
  // What was set for a way that is not chosen now, so going back to it keeps the amounts
  const [was, setWas] = useState<Partial<Record<Mode, Record<string, number>>>>({})
  const set = (m: Mode, a: Record<string, number>) => { setWas((w) => ({ ...w, [m]: a })); choose(id, i, m, a) }
  const way = (m: Mode, title: string, note: (n: number, used: string[]) => string, none?: string, more?: ReactNode) => {
    const src = p.sources(c, i, m), off = m !== 'x' && !src.length, a = pick?.m === m ? pick.a : was[m] ?? p.fill(c, i, m), used = src.filter((k) => a[k] > 0), n = sum(Object.values(a))
    // Only what this choice adds: a van that already comes for another item costs nothing more
    const mine = pick?.m === m && !off, cost = m === 'x' ? 0 : mine && without ? soFar.share(i) : planSoFar(d, o, { [i]: { m, a } }).transportTotal - without
    return (
      <div key={m}>
        <Choice on={mine} disabled={off} onPick={() => (mine ? choose(id, i, null) : set(m, a))} className="px-3.5 py-3"
          title={<>{title}{rec === m && !off && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">Recommended</span>}{!off && <span className="ml-auto text-sm font-medium text-muted-foreground">{cost ? `${inr(cost)} ${without ? 'more' : 'transport'}` : 'No extra cost'}</span>}</>} note={off ? none : note(n, used)} />
        {more && <Fold open={mine}>{more}</Fold>}
      </div>
    )
  }
  const left = pick ? need - sum(Object.values(pick.a)) : 0, share = pick ? soFar.share(i) : 0, ask = pick ? soFar.askOf(i) : 0
  // More from one place means less from another, so a plus never has to wait for a minus
  const shift = (a: Record<string, number>, k: string, v: number) => {
    const next = { ...a, [k]: v }; let over = sum(Object.values(next)) - need
    for (const x of Object.keys(next).reverse()) if (x !== k && over > 0) { const q = Math.min(over, next[x]); next[x] -= q; over -= q }
    return next
  }
  const amounts = (m: 'o' | 'l') => {
    const a = pick?.m === m ? pick.a : {}
    return (
      <ul className="ml-4 divide-y border-l pl-4">
        {p.sources(c, i, m).map((k) => {
          const h = p.has(c, i, m, k), n = a[k] ?? 0, name = m === 'o' ? CENTRES[k as CentreId].name : day(p.slotDay[k])
          return <li key={k} className="flex items-center justify-between gap-3 py-2"><span><span className="block text-sm font-semibold">{name}</span><span className="block text-[13px] text-muted-foreground">{kg(h)} {m === 'o' ? 'free' : 'ready'}, {inr(p.cost(m === 'o' ? k as CentreId : c))}</span></span><KgStepper size="sm" value={n} max={Math.min(h, need)} label={name} onChange={(v) => set(m, shift(a, k, v))} /></li>
        })}
      </ul>
    )
  }
  return (
    <div>
      <h2 className="text-lg leading-snug font-semibold">{l.crop}: {kg(need)} missing</h2>
      <p className="text-sm text-muted-foreground">{here} has {got ? `${got} of the ${kg(l.kg)}` : 'none ready in time'}.</p>
      <div className="mt-3 flex flex-col gap-2" role="radiogroup" aria-label={`Cover the missing ${crop}`}>
        {way('o', 'Bring from another centre', (n) => `${got + n >= l.kg ? `All ${kg(l.kg)}` : `${got + n} of ${kg(l.kg)}`} on ${on}.`, 'No other centre has any free.', amounts('o'))}
        {way('l', got ? 'Send the rest later' : 'Send it later', (_, u) => `${got ? `${kg(got)} on ${on}, the rest` : 'All of it'} by ${day(p.slotDay[u.at(-1) ?? 'l1'])}. ${B} must agree.`, `${here} has none coming in the next two weeks.`, amounts('l'))}
        {sub && way('b', 'Send cabbage instead', (n) => `${kg(n)} on ${on}. ${B} must agree.`, 'There is no cabbage free.')}
        {way('x', got ? 'Send less' : 'Leave it out', () => `${got ? `Only ${kg(got)} on ${on}` : `No ${crop} in this order`}. ${B} must agree.`)}
      </div>
      {pick && <Button variant="ghost" size="sm" className="mt-1.5 -ml-3 text-muted-foreground" onClick={() => choose(id, i, null)}>Clear my choice</Button>}
      <Fold open={left > 0 && pick?.m !== 'x'} className="pt-2"><Note tone="warn">{kg(left)} is still not covered. {B} would have to go without it.</Note></Fold>
      <Fold open={share > 0} className="pt-3">
        <p className="mb-2 text-sm font-semibold">Who pays the extra {inr(share)}?</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Who pays the extra cost">
          <Choice className="p-3" on={!ask} onPick={() => setPlan(id, (x) => { x.ask[i] = null })} title="The co-op" />
          <Choice className="p-3" on={!!ask} onPick={() => setPlan(id, (x) => { x.ask[i] = ask || share })} title={`Ask ${B}`} />
        </div>
        <Fold open={!!ask} className="pt-3"><div className="flex flex-wrap items-center gap-3"><KgStepper size="sm" unit="₹" step={20} min={20} max={share} value={ask || share} label="Extra to ask for" onChange={(n) => setPlan(id, (x) => { x.ask[i] = n })} /><span className="text-sm text-muted-foreground">{ask < share ? `The co-op pays the other ${inr(share - ask)}.` : 'This covers all of it.'}</span></div></Fold>
      </Fold>
    </div>
  )
}

export const fineCrops = (o: Order, p: Plan) => and(o.lines.filter((_, i) => !p.short.includes(i)).map((l) => low(l.crop)))
