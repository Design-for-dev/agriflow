import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { CalendarDays, Check, ChevronDown, Compass, RotateCcw, Users, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { BUYER_NAME, type Role } from '@/data/story'
import { day as fday } from '@/lib/format'
import type { Data } from '@/store/types'
import { DAYS, buyerAnswers, enter, goTo, now, restart, setCash, setGuide, setTrouble, useApp } from '@/store/store'
import { buyerOf, isBegun, planOf, shorts } from '@/store/derive'
import { tomatoLoad } from '@/store/chat'

export const ROLES: { id: Role; who: string; face: string; what: string; path: string }[] = [
  { id: 'coop', who: 'Meera', face: 'Meera', what: 'Co-op manager', path: '/co-op' },
  { id: 'centre', who: 'Farah', face: 'Farah', what: 'Centre manager', path: '/centre' },
  { id: 'staff', who: 'Arun', face: 'Arun', what: 'Collection staff', path: '/staff' },
  { id: 'farmer', who: 'Suresh', face: 'Suresh', what: 'Farmer', path: '/farmer' },
  { id: 'buyer', who: BUYER_NAME, face: BUYER_NAME, what: 'Buyer', path: '/buyer' },
]
export interface GuideStep { role: Role; text: string; path: string; day?: number; done: (d: Data) => boolean }
export const GUIDE: Record<'a' | 'b', { title: string; steps: GuideStep[] }> = {
  a: { title: 'A new order', steps: [
    { role: 'buyer', text: `${BUYER_NAME} orders 485 kg`, path: '/buyer/cart', done: (d) => !!d.orders['1054'] },
    { role: 'coop', text: 'Meera chooses centres and starts', path: '/co-op/orders/1054', done: (d) => !!d.orders['1054'] && isBegun(d.orders['1054']) },
    { role: 'centre', text: 'Farah chooses which farms to ask', path: '/centre/requests/1054', done: (d) => !!d.orders['1054']?.accepted },
    { role: 'centre', text: 'The farms answer', path: '/centre/requests/1054', done: (d) => !!d.orders['1054']?.confirmedAt },
    { role: 'staff', text: 'Arun collects from the farms', path: '/staff', day: 21, done: (d) => d.orders['1054']?.collected != null },
    { role: 'buyer', text: `${BUYER_NAME} checks the delivery and signs`, path: '/buyer/orders/1054/track', day: 22, done: (d) => !!d.orders['1054']?.signed },
    { role: 'buyer', text: 'The contract is paid', path: '/buyer/invoices', day: 36, done: (d) => !!d.orders['1054']?.buyerPaid },
  ] },
  b: { title: 'When supply falls short', steps: [
    { role: 'farmer', text: 'Suresh is asked for 40 kg', path: '/farmer', done: (d) => d.chat.upto >= 1 && d.chat.items.some((i) => i.t === 'bot' && ['yes2', 'less'].includes(i.n)) || d.day > 13 },
    { role: 'centre', text: 'Farah calls backup farms for 30 kg', path: '/centre/requests/1042/short', done: (d) => !shorts(d, d.orders['1042']).length || isBegun(d.orders['1042']) },
    { role: 'centre', text: 'Farah approves tomorrow’s pickups', path: '/centre/trips', done: (d) => !!d.trips['c14-1'] },
    { role: 'staff', text: 'Arun checks and weighs the tomatoes', path: '/staff', day: 14, done: (d) => !!tomatoLoad(d) },
    { role: 'farmer', text: 'Suresh agrees the weight', path: '/farmer', done: (d) => !!tomatoLoad(d)?.ok && (tomatoLoad(d)?.bad === 0 || !!tomatoLoad(d)?.keep) },
    { role: 'farmer', text: 'The money reaches Suresh', path: '/farmer', day: 18, done: (d) => d.day >= 18 },
  ] },
}
const roleOf = (path: string) => ROLES.find((r) => path === r.path || path.startsWith(r.path + '/'))

/** The dark bar belongs to the prototype, not to the product. ?clean=1 hides it. */
export const CLEAN = typeof location !== 'undefined' && /[?&]clean=1/.test(location.search + location.hash)
export function DemoBar() {
  const { pathname } = useLocation(), go = useNavigate(), d = useApp(), here = roleOf(pathname)
  const show = !CLEAN && pathname !== '/' && !pathname.startsWith('/presentation')
  useEffect(() => { document.documentElement.style.setProperty('--demo-h', show ? '48px' : '0px') }, [show])
  const [openDay, setDay] = useState(false), [openWho, setWho] = useState(false), [openGuide, setG] = useState(false), [openTry, setTry] = useState(false)
  const guide = d.guide ? GUIDE[d.guide] : null
  const nextI = guide ? guide.steps.findIndex((s) => !s.done(d)) : -1, next = guide?.steps[nextI]
  const visit = (r: Role, path: string) => { if (here?.id !== r) toast.dismiss(); enter(r); void go(path) }
  const step = (s: GuideStep) => { if (s.day && now().day < s.day) { goTo(s.day); told() } visit(s.role, s.path); setG(false) }
  const told = () => { const f = now().filled; toast(`It is ${fday(now().day)}`, { description: f.length ? `Meanwhile: ${f.slice(0, 3).map((x) => `${x.who} ${x.text}`).join('. ')}${f.length > 3 ? `, and ${f.length - 3} more.` : '.'}` : undefined, duration: 4500, classNames: { toast: '!bg-demo !text-demo-foreground !border-demo-2', description: '!text-demo-foreground/80' } }) }
  const id = pathname.match(/\/(?:orders|requests)\/(\w+)/)?.[1], o = id ? d.orders[id] : undefined
  // Someone has to answer for the buyer, so the rest of the bar makes room for the answers
  const waits = o && o.plan.sent === 'buyer' && !o.plan.ans && here?.id === 'coop' ? o : undefined
  const asBuyer = useMemo(() => {
    if (!waits) return []
    const p = planOf(d, waits.id)
    return [{ t: 'Yes, go ahead', a: () => buyerAnswers(waits.id, 'yes') }, ...(p.asked ? [{ t: 'Won’t pay extra', a: () => buyerAnswers(waits.id, 'nopay') }] : []), ...(p.changed.length ? [{ t: 'Suggests another day', a: () => buyerAnswers(waits.id, 'day', { altDay: waits.deliver + (waits.id === '1042' ? 4 : 4) }) }] : []), { t: 'No', a: () => buyerAnswers(waits.id, 'no') }]
  }, [d, waits])
  if (!show) return null
  const B = 'press focus-ring flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold hover:bg-demo-2 max-sm:px-2 data-[state=open]:bg-demo-2'
  const Row = 'press focus-ring flex min-h-11 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted'
  return (
    <div className={cn('sticky top-0 z-40 bg-demo text-demo-foreground', waits && 'max-lg:[&_.lucide-chevron-down]:hidden')} role="region" aria-label="Prototype controls">
      <div className="flex h-12 items-center gap-0.5 px-2 sm:px-3">
        <button type="button" onClick={() => void go('/')} className={cn(B, 'pr-2 pl-2 text-demo-foreground/75')}><span className={waits ? 'max-xl:hidden' : 'max-sm:hidden'}>Prototype</span><span className={waits ? 'xl:hidden' : 'sm:hidden'}>Home</span></button>
        <Popover open={openWho} onOpenChange={setWho}><PopoverTrigger className={B}><Users className="size-4 opacity-80" />{here ? <span><span className={cn('font-normal opacity-75', waits ? 'max-xl:hidden' : 'max-sm:hidden')}>Viewing as </span>{here.who}</span> : 'View as'}<ChevronDown className="size-3.5 opacity-60 max-sm:hidden" /></PopoverTrigger>
          <PopoverContent align="start" className="w-64 gap-0 p-1.5">{ROLES.map((r) => <button key={r.id} type="button" className={Row} onClick={() => { visit(r.id, r.path); setWho(false) }}><span className="flex-1"><span className="block font-semibold">{r.who}</span><span className="text-muted-foreground">{r.what}</span></span>{here?.id === r.id && <Check className="size-4 text-primary" />}</button>)}</PopoverContent></Popover>
        <Popover open={openDay} onOpenChange={setDay}><PopoverTrigger className={B} aria-label={`Story day: ${fday(d.day)}. Move to another day`}><CalendarDays className="size-4 opacity-80" />{fday(d.day)}<ChevronDown className="size-3.5 opacity-60 max-sm:hidden" /></PopoverTrigger>
          <PopoverContent align="start" className="w-72 gap-0 p-1.5"><p className="px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">Move the story forward. Steps nobody has done are filled in.</p>{DAYS.map((n) => <button key={n} type="button" disabled={n <= d.day} className={cn(Row, 'disabled:pointer-events-none', n < d.day && 'opacity-45')} onClick={() => { goTo(n); setDay(false); told() }}><span className="w-24 font-semibold">{fday(n)}</span><span className="flex-1 text-muted-foreground">{({ 13: 'The order arrives', 14: 'Tomatoes are collected', 15: 'Tomatoes are delivered', 18: 'Farmers are paid', 21: 'Order 1054 is collected', 22: 'Order 1054 is delivered', 36: 'The contract is paid' } as Record<number, string>)[n]}</span>{n === d.day && <Check className="size-4 text-primary" />}</button>)}</PopoverContent></Popover>
        {waits && <div className="no-scrollbar ml-1 hidden min-w-0 items-center gap-1 overflow-x-auto border-l border-white/15 pl-2 md:flex"><span className="mr-1 shrink-0 text-[13px] opacity-75"><span className="max-lg:hidden">Answer as </span>{buyerOf(waits)}:</span>{asBuyer.map((x) => <button key={x.t} type="button" className={cn(B, 'bg-demo-2')} onClick={x.a}>{x.t}</button>)}</div>}
        <span className="flex-1" />
        {next && !waits && <button type="button" onClick={() => step(next)} className={cn(B, 'max-w-[46vw] bg-guide text-deep hover:bg-white max-md:hidden')}><Compass className="size-4" /><span className="truncate">Next: {next.text}{next.day && next.day > d.day ? `, on ${fday(next.day)}` : ''}</span></button>}
        <Popover open={openGuide} onOpenChange={setG}><PopoverTrigger className={B}><Compass className={cn('size-4 opacity-80', waits ? 'xl:hidden' : 'md:hidden')} /><span className={waits ? 'max-xl:sr-only' : 'max-md:sr-only'}>{guide ? 'Story' : 'Guided stories'}</span><ChevronDown className="size-3.5 opacity-60 max-sm:hidden" /></PopoverTrigger>
          <PopoverContent align="end" className="max-h-[80vh] w-80 gap-0 overflow-y-auto p-2">
            <div className="mb-1 grid grid-cols-2 gap-1">{(['a', 'b'] as const).map((g) => <button key={g} type="button" onClick={() => setGuide(g)} className={cn('press focus-ring min-h-11 rounded-lg px-2 text-[13px] font-semibold', d.guide === g ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted')}>{GUIDE[g].title}</button>)}</div>
            {guide ? guide.steps.map((s, i) => { const done = s.done(d); return <button key={i} type="button" onClick={() => step(s)} className={Row}><span className={cn('grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold', done ? 'border-primary bg-primary text-white' : i === nextI && 'border-primary text-primary')}>{done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}</span><span className="flex-1"><span className={cn('block font-medium', i === nextI && 'font-semibold')}>{s.text}</span>{s.day && s.day > d.day && <span className="text-xs text-muted-foreground">Moves to {fday(s.day)}</span>}</span></button> }) : <p className="px-2.5 py-3 text-sm text-muted-foreground">Pick a story, and the bar shows the next step and who does it.</p>}
          </PopoverContent></Popover>
        <Popover open={openTry} onOpenChange={setTry}><PopoverTrigger className={B} aria-label="Try a problem"><Zap className="size-4 opacity-80 lg:hidden" /><span className="max-lg:sr-only">Try a problem</span><ChevronDown className="size-3.5 opacity-60 max-sm:hidden" /></PopoverTrigger>
          <PopoverContent align="end" className="w-80 gap-0 p-2">
            {waits && <div className="mb-1 border-b pb-1 md:hidden"><p className="px-2.5 pt-1 text-xs text-muted-foreground">Answer as {buyerOf(waits)}</p>{asBuyer.map((x) => <button key={x.t} type="button" className={Row} onClick={() => { x.a(); setTry(false) }}>{x.t}</button>)}</div>}
            {PROBLEMS.map((x) => <button key={x.t} type="button" className={Row} disabled={x.off?.(d)} onClick={() => { x.run(d); if (x.path) visit(x.role!, x.path); setTry(false); if (x.say) toast(x.say) }}><span className={cn('flex-1', x.off?.(d) && 'opacity-45')}><span className="block font-semibold">{x.t}</span><span className="text-muted-foreground">{x.s}</span></span></button>)}
          </PopoverContent></Popover>
        <button type="button" className={B} onClick={() => { restart(); void go('/'); toast('The story is back at the beginning') }} aria-label="Start the demo again"><RotateCcw className="size-4 opacity-80" /><span className="max-xl:sr-only">Start again</span></button>
      </div>
    </div>
  )
}
const tripDay = (d: Data) => (d.day <= 14 ? 14 : d.day <= 21 ? 21 : 0)
const PROBLEMS: { t: string; s: string; role?: Role; path?: string; say?: string; off?: (d: Data) => boolean; run: (d: Data) => void }[] = [
  { t: 'The van is late', s: 'Farah moves the pickup times', role: 'centre', path: '/centre/trips', off: (d) => !tripDay(d), run: (d) => setTrouble(tripDay(d), { kind: 'late', min: 30 }) },
  { t: 'The farmer isn’t there', s: 'Arun finds nobody at the farm', role: 'centre', path: '/centre/trips', off: (d) => d.day > 14 || !!tomatoLoad(d), run: () => setTrouble(14, { kind: 'away' }) },
  { t: 'The van breaks down', s: 'Another van has to finish the trip', role: 'centre', path: '/centre/trips', off: (d) => !tripDay(d), run: (d) => setTrouble(tripDay(d), { kind: 'van' }) },
  { t: 'A buyer pays late', s: 'A.Mart pays seven days late', role: 'coop', path: '/co-op/money', off: (d) => d.day > 15, run: () => setCash((c) => { c.amartLate = !c.amartLate }) },
  { t: 'The farmer’s money is late', s: 'Suresh hears why, and the new day', role: 'farmer', path: '/farmer', off: (d) => d.day >= 18, say: 'On Mon 18 Jan, Suresh will hear that the money is late', run: () => setCash((c) => { c.lateFarm = true }) },
]
