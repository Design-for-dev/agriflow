import { useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BUYERS, CENTRES, CENTRE_IDS, type CentreId } from '@/data/story'
import { and, cap, day, inr, kg, low, sum } from '@/lib/format'
import { cn } from '@/lib/utils'
import { plan, type Mode, type Pick, type Plan } from '@/lib/planner'
import type { Data, Order } from '@/store/types'
import { setPlan, useApp } from '@/store/store'
import { buyerOf, planOf, sheet } from '@/store/derive'
import { Choice, CropImage, DoneMark, Fold, KgStepper, Note, Segments } from '@/components/agri/bits'
import { OrderMap, type CardRow } from '@/components/agri/map'
import { Details } from '@/components/agri/panels'

/** Missing items nobody has decided about yet. The planner has a suggestion for each, but Meera has to choose. */
export const undecided = (o: Order, p: Plan) => p.short.filter((i) => !o.plan.picks[i])
/** The plan as chosen so far: what is undecided is not counted as coming. `as` tries another choice for some items. */
export function planSoFar(d: Data, o: Order, as: Record<number, Pick> = {}): Plan {
  const none = Object.fromEntries(undecided(o, planOf(d, o.id)).map((i) => [i, { m: 'x' as Mode, a: {} }]))
  return plan(sheet(d, o), { ...o.plan, picks: { ...o.plan.picks, ...none, ...as } })
}

/** A new order has no main centre until Meera picks one. Orders that already run have had one all along. */
export const hasMain = (o: Order) => o.kind !== 'choose' || !!o.plan.main || !!o.plan.sent || (Object.keys(o.plan.picks).length > 0 && o.plan.main !== false)
const total = (a: Record<string, number>) => sum(Object.values(a))
const short = (crop: string) => low(crop.split(' ').at(-1)!)
const names = (a: Record<string, number>, not?: string) => and(Object.keys(a).filter((k) => a[k] > 0 && k !== not).map((k) => CENTRES[k as CentreId].name))

/** Everything the map, the list and the centre panel need to know about the order as chosen so far. */
function reach(d: Data, o: Order) {
  const p = planOf(d, o.id), c = o.plan.c, main = hasMain(o) ? c : null, n = o.lines.length
  const free = (k: CentreId, i: number) => p.has(c, i, 'o', k)
  const from = (i: number) => (o.plan.picks[i]?.m === 'o' ? o.plan.picks[i].a : {})
  /** What the main centre can't give. Without one, that is all of it. */
  const need = (i: number) => (main ? p.miss(c, i) : o.lines[i].kg)
  /** Nobody has said yet how this part is covered */
  const open = (i: number) => (main ? (o.plan.picks[i] ? 0 : p.miss(c, i)) : o.lines[i].kg - total(from(i)))
  const covers = (k: CentreId) => o.lines.filter((l, i) => free(k, i) >= l.kg).length
  const lacks = o.lines.map((_, i) => i).filter((i) => main && p.short.includes(i))
  const brings: Partial<Record<CentreId, number>> = {}
  o.lines.forEach((_, i) => { const x = o.plan.picks[i]; if (x?.m === 'o') Object.entries(x.a).forEach(([k, v]) => { if (v > 0) brings[k as CentreId] = (brings[k as CentreId] ?? 0) + v }); if (x?.m === 'b' && total(x.a)) { const k = sheet(d, o).sub!.centre; brings[k] = (brings[k] ?? 0) + total(x.a) } })
  if (main) brings[main] = sum(p.base) + sum(p.short.map((i) => (o.plan.picks[i]?.m === 'l' ? total(o.plan.picks[i].a) : 0)))
  const note = (k: CentreId) => {
    if (k === main) return 'Main centre'
    if (brings[k]) return `Brings ${kg(brings[k]!)}`
    if (n === 1) return free(k, 0) ? `${kg(free(k, 0))} free` : 'None free'
    // First what is still missing. After that, what could be swapped.
    const miss = lacks.filter((i) => open(i) > 0), about = miss.length ? miss : lacks, l = o.lines[about[0]]
    if (about.length === 1) return free(k, about[0]) ? `${kg(free(k, about[0]))} ${short(l.crop)}` : `No ${short(l.crop)}`
    return miss.length ? `${miss.filter((i) => free(k, i) > 0).length} of ${miss.length} needed` : `${covers(k)} of ${n} items`
  }
  return { p, main, n, free, from, need, open, covers, brings, note }
}

/** The buyer's card: what is missing until everything has a plan, then what arrives and when. */
function card(d: Data, o: Order): { title: string; rows: CardRow[] } {
  const { p, main, need, open, from } = reach(d, o), B = buyerOf(o), L = o.lines
  if (!main || L.some((_, i) => open(i) > 0)) return { title: `${B} is missing`, rows: L.flatMap((l, i): CardRow[] => {
    const left = open(i), x = o.plan.picks[i]
    if (left > 0) return [{ t: l.crop, v: kg(left), tone: 'miss' }]
    if (!need(i) || !x) return []
    return [x.m === 'o' ? { t: l.crop, v: `from ${names(x.a)}`, tone: 'add' } : x.m === 'l' ? { t: l.crop, v: 'later', tone: 'add' } : x.m === 'b' ? { t: l.crop, v: 'cabbage instead', tone: 'add' } : { t: l.crop, v: 'not sent', tone: 'gone' }]
  }).sort((a, b) => Number(b.tone === 'miss') - Number(a.tone === 'miss')) }
  const some = (l: { crop: string; kg: number }[]) => (L.length > 1 || l[0]?.crop === 'cabbage') && l.length === 1 ? `${kg(l[0].kg)} ${short(l[0].crop)}` : kg(sum(l.map((x) => x.kg)))
  const now = p.parts.filter((x) => !x.later).flatMap((x) => x.items), all = !p.changed.length, rows: CardRow[] = []
  if (now.length) rows.push({ t: day(o.deliver), v: some(now), tone: all || L.some((_, i) => total(from(i)) > 0 || o.plan.picks[i]?.m === 'b') ? 'add' : undefined })
  p.parts.filter((x) => x.later).forEach((x) => rows.push({ t: day(x.day), v: some(x.items), tone: 'add' }))
  p.gone.forEach((x) => rows.push({ t: 'Not sent', v: some([x]), tone: 'gone' }))
  return { title: all ? `${B} gets everything` : `${B} gets`, rows }
}
export function PlanMap({ id, looking, onOpen, className }: { id: string; looking?: CentreId | null; onOpen?: (c: CentreId) => void; className?: string }) {
  const d = useApp(), o = d.orders[id], { p, main, brings, note } = reach(d, o)
  return <OrderMap buyer={o.buyer} {...card(d, o)} main={main} brings={brings} direct={!sum(p.base)} note={note} looking={looking} onOpen={onOpen} className={className} />
}

const choose = (id: string, i: number, m: Mode | null, a: Record<string, number> = {}) => setPlan(id, (x) => {
  if (x.picks[i]?.m !== m) x.ask[i] = null
  if (m) x.picks[i] = { m, a }; else { delete x.picks[i]; delete x.cap?.[i] }
})
/** Makes a centre the main one. What was already picked from other centres stays when the first main centre is chosen. */
const setMain = (id: string, k: CentreId) => setPlan(id, (x, o) => {
  const first = !hasMain(o), free = o.lines.map((_, i) => planOf(useApp.getState(), id).has(x.c, i, 'o', k))
  o.lines.forEach((l, i) => {
    const a = Object.fromEntries(Object.entries(x.picks[i]?.a ?? {}).filter(([c, v]) => c !== k && v > 0)), n = total(a), keep = first && x.picks[i]?.m === 'o' && n > 0 && Math.min(free[i], l.kg - n) + n >= l.kg
    if (keep) { x.picks[i] = { m: 'o', a }; x.cap = { ...x.cap, [i]: l.kg - n } } else { delete x.picks[i]; delete x.cap?.[i] }
  })
  x.c = k; x.main = true; x.ask = {}
})
const noMain = (id: string) => setPlan(id, (x, o) => { x.c = o.centre; x.main = false; x.picks = {}; x.cap = {}; x.ask = {} })
/** Brings items from a centre that is not the main one. More from here means less from the others. */
const bring = (id: string, k: CentreId, want: Record<number, number>, need: (i: number) => number) => setPlan(id, (x, o) => {
  const main = hasMain(o)
  Object.entries(want).forEach(([key, v]) => {
    const i = Number(key), old = x.picks[i]?.m === 'o' ? x.picks[i].a : {}, a: Record<string, number> = { [k]: v }
    let r = need(i) - v
    Object.entries(old).forEach(([c, q]) => { const y = c === k ? 0 : Math.min(r, q); if (y > 0) { a[c] = y; r -= y } })
    if (!v && !old[k]) return
    if (!total(a)) { delete x.picks[i]; delete x.cap?.[i]; return }
    if (x.picks[i]?.m !== 'o') x.ask[i] = null
    x.picks[i] = { m: 'o', a }
    if (!main || x.cap?.[i] != null) x.cap = { ...x.cap, [i]: o.lines[i].kg - total(a) }
  })
  if (!main) x.main = false
})

/** The map beside what Meera decides next: first the main centre, then each missing item. */
export function Shortage({ id, at, onAt, onOpen, looking }: { id: string; at: number | undefined; onAt: (i: number) => void; onOpen: (c: CentreId) => void; looking: CentreId | null }) {
  const d = useApp(), o = d.orders[id], p = planOf(d, id), main = hasMain(o)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="sticky top-[calc(var(--demo-h)+3.5rem)] z-10 -mx-5 bg-background px-5 py-2 md:top-(--demo-h) md:mx-0 md:px-0 lg:top-[calc(var(--demo-h)+1.25rem)] lg:py-0"><PlanMap id={id} looking={looking} onOpen={onOpen} className="h-[330px] sm:h-[380px] lg:h-[470px]" /></div>
      <div id="cover" className="min-w-0 scroll-mt-24">
        {!main || at == null ? <Centres id={id} onOpen={onOpen} /> : <>
          {p.short.length > 1 && <Segments label="Missing items" className="mb-4" value={String(at)} onChange={(v) => onAt(Number(v))} items={p.short.map((i) => ({ id: String(i), label: o.lines[i].crop }))} />}
          <Ways key={at} id={id} i={at} />
        </>}
      </div>
    </div>
  )
}

/** The same centres as on the map, as a list: the one that covers most comes first. */
function Centres({ id, onOpen }: { id: string; onOpen: (c: CentreId) => void }) {
  const d = useApp(), o = d.orders[id], { main, n, covers, free, brings } = reach(d, o), far = BUYERS[o.buyer].dist
  const list = [...CENTRE_IDS].sort((a, b) => Number(b === main) - Number(a === main) || covers(b) - covers(a) || far[a].km - far[b].km)
  return (
    <section>
      <h2 className="text-lg leading-snug font-semibold">Centres</h2>
      <ul className="mt-2 divide-y border-y">{list.map((k) => {
        const has = o.lines.filter((l, i) => free(k, i) >= l.kg).map((l) => low(l.crop))
        return <li key={k}><button type="button" aria-haspopup="dialog" onClick={() => onOpen(k)} className="press focus-ring flex min-h-16 w-full items-center gap-3 rounded-md py-3 text-left hover:bg-muted/60 active:!scale-100">
          <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2 font-semibold">{CENTRES[k].name}{k === main ? <Tag>Main centre</Tag> : brings[k] ? <Tag>Brings {kg(brings[k]!)}</Tag> : !main && k === o.centre && <Tag>Recommended</Tag>}</span><span className="block text-sm text-muted-foreground">{has.length ? cap(and(has)) : 'Not enough of any item'}</span></span>
          <span className="text-right text-sm"><span className="block font-semibold">{covers(k)} of {n} items</span><span className="block text-muted-foreground">{far[k].km} km</span></span><ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button></li>
      })}</ul>
    </section>
  )
}
const Tag = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">{children}</span>

/** One centre: what it can send for this order, and the two ways to use it. */
export function CentrePanel({ id, k, live, note, onClose }: { id: string; k: CentreId | null; live: boolean; note?: ReactNode; onClose: () => void }) {
  // Keeps the last centre on screen while the panel slides away
  const [seen, setSeen] = useState<{ k: CentreId; open: boolean; n: number }>({ k: 'n', open: false, n: 0 })
  if (k ? k !== seen.k || !seen.open : seen.open) setSeen(k ? { k, open: true, n: seen.n + 1 } : { ...seen, open: false })
  return <Inside key={seen.n} id={id} k={seen.k} open={!!k} live={live} note={note} onClose={onClose} />
}
function Inside({ id, k, open, live, note, onClose }: { id: string; k: CentreId; open: boolean; live: boolean; note?: ReactNode; onClose: () => void }) {
  const d = useApp(), o = d.orders[id], R = reach(d, o), { p, main, free, from, need } = R, B = buyerOf(o), far = BUYERS[o.buyer].dist[k], here = CENTRES[k].name
  const [set, setSet] = useState<Record<number, number>>({})
  const rows = o.lines.map((l, i) => ({ l, i, has: free(k, i) })), gives = rows.filter((x) => x.has > 0), none = rows.filter((x) => !x.has).map((x) => low(x.l.crop))
  const fit = live && k !== main ? gives.filter((x) => need(x.i) > 0) : [], rest = gives.filter((x) => !fit.includes(x)), now = (i: number) => from(i)[k] ?? 0
  const some = fit.some((x) => now(x.i) > 0), amount = (i: number, has: number) => set[i] ?? (some ? now(i) : Math.min(has, need(i))), sums = sum(fit.map((x) => amount(x.i, x.has)))
  const same = some && fit.every((x) => amount(x.i, x.has) === now(x.i))
  const row = (x: (typeof rows)[number], end: ReactNode, sub: ReactNode) => <li key={x.i} className="flex items-center gap-3.5 py-3.5"><CropImage crop={x.l.crop} className="size-12" w={112} alt="" /><span className="min-w-0 flex-1"><span className="block font-semibold">{x.l.crop}</span><span className="block text-sm text-muted-foreground">{sub}</span></span>{end}</li>
  return (
    <Details open={open} onClose={onClose} title={`${here} centre`} sub={`${far.km} km to ${B}, ${far.min} by van`} footer={!live ? undefined : k === main
      ? <div className="flex w-full items-center justify-between gap-3"><DoneMark>Main centre</DoneMark>{o.kind === 'choose' && <Button variant="outline" onClick={() => { noMain(id); onClose() }}>Remove</Button>}</div>
      : <div className="grid w-full gap-2.5">
        <Button size="lg" variant={main ? 'outline' : 'default'} disabled={!gives.length} onClick={() => { setMain(id, k); onClose() }}>Use as main centre</Button>
        <Button size="lg" variant={main ? 'default' : 'outline'} disabled={!fit.length || same || (!sums && !some)} onClick={() => { bring(id, k, Object.fromEntries(fit.map((x) => [x.i, amount(x.i, x.has)])), need); onClose() }}>{same ? `Bringing ${kg(sums)}` : sums ? `Bring ${kg(sums)} from here` : some ? 'Bring nothing from here' : 'Bring items from here'}</Button>
      </div>}>
      {fit.length > 0 && <section><h3 className="font-semibold">{main ? `${B} is missing` : 'Can send'}</h3><ul className="divide-y">{fit.map((x) => {
        const others = names(from(x.i), k), n = amount(x.i, x.has)
        return row(x, <KgStepper size="sm" value={n} max={Math.min(x.has, need(x.i))} label={x.l.crop} onChange={(v) => setSet({ ...Object.fromEntries(fit.map((y) => [y.i, amount(y.i, y.has)])), [x.i]: v })} />, <>{kg(x.has)} free, needs {kg(need(x.i))}{others && <span className="block">{others} brings it now</span>}</>)
      })}</ul></section>}
      {rest.length > 0 && <section className={cn(fit.length > 0 && 'mt-5 border-t pt-5')}><h3 className="font-semibold">{fit.length ? 'Also has' : 'Can send'}</h3><ul className="divide-y">{rest.map((x) => {
        const us = p.usual(k, x.i), gap = x.l.kg - x.has
        return row(x, <span className={cn('text-right text-sm font-semibold', gap > 0 ? 'text-bad' : 'text-ok')}>{gap > 0 ? `${kg(gap)} short` : 'Enough'}</span>, <>{kg(x.has)} free, needs {kg(x.l.kg)}{!us.covered && us.kg > 0 && <span className="block">Often comes about {kg(us.kg)} short</span>}</>)
      })}</ul></section>}
      {none.length > 0 && <p className={cn('text-muted-foreground', gives.length > 0 && 'mt-2 border-t pt-4')}>{gives.length ? `No ${none.length > 1 ? none.slice(0, -1).join(', ') + ' or ' + none.at(-1) : none[0]} free.` : 'It has none of these items free that week.'}</p>}
      {note && <p className="mt-4 text-sm text-muted-foreground">{note}</p>}
    </Details>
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
  const left = pick ? need - total(pick.a) : 0, share = pick ? soFar.share(i) : 0, ask = pick ? soFar.askOf(i) : 0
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
  if (pick?.m === 'o' && !left && o.plan.cap?.[i] != null && p.has(c, i, 'o', c) > got) return (
    <div><h2 className="text-lg leading-snug font-semibold">{l.crop} from {names(pick.a)}</h2><p className="text-sm text-muted-foreground">{kg(need)}, through {here}.</p><Button variant="outline" className="mt-4" onClick={() => choose(id, i, null)}>Use {here}’s {crop} instead</Button></div>
  )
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
