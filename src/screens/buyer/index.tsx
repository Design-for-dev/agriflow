import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ClipboardCheck, FileText, PackageSearch, Search, ShoppingCart, Truck, X } from 'lucide-react'
import { RoleShell } from '@/components/agri/shell'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { BUYER_NAME, LAST_DAY } from '@/data/story'
import { asDate, day, fromDate } from '@/lib/format'
import { quick } from '@/lib/motion'
import { setCart, useApp } from '@/store/store'
import { statusOf } from '@/store/derive'
import { cartSum, firstDay } from './shop'

export default function BuyerShell() {
  const d = useApp(), n = Object.values(d.orders).filter((o) => o.buyer === 'amart' && (statusOf(d, o.id, 'buyer').group === 'need' && o.plan.sent === 'buyer' && !o.plan.ans || (o.deliver === d.day && o.kind === 'choose' && !o.signed))).length
  return <RoleShell role="buyer" base="/buyer" person={BUYER_NAME} place="Grocery chain, Nashik" items={[
    { to: '/buyer', end: true, label: 'My orders', icon: PackageSearch, n },
    { to: '/buyer/order', label: 'Order produce', icon: ShoppingCart },
    { to: '/buyer/quality', label: 'Quality checks', icon: ClipboardCheck },
    { to: '/buyer/invoices', label: 'Invoices', icon: FileText },
  ]} />
}
/** Delivery day, search and cart. Shown while ordering. */
export function ShopBar({ find, onFind }: { find?: string; onFind?: (t: string) => void }) {
  const d = useApp(), { pathname } = useLocation(), go = useNavigate(), c = cartSum(d), first = firstDay(d)
  return (
    <div className="sticky top-(--demo-h) z-20 border-b bg-background/95 max-md:static">
      <div className="mx-auto flex h-[72px] max-w-[1180px] items-center gap-3 px-5 max-md:h-auto max-md:flex-wrap max-md:py-3 md:px-8">
        <DayPick first={first} />
        <div className="relative min-w-40 flex-1 max-md:order-3 max-md:basis-full"><Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden /><input value={find ?? ''} onChange={(e) => (onFind ? onFind(e.target.value) : go('/buyer/order'))} onFocus={() => { if (!onFind) void go('/buyer/order') }} placeholder="Search produce" aria-label="Search produce" className="focus-ring h-11 w-full rounded-full border border-input bg-card pr-10 pl-11 outline-none placeholder:text-muted-foreground" />{find && <button type="button" onClick={() => onFind?.('')} aria-label="Clear the search" className="press focus-ring absolute top-0 right-0 grid size-11 place-items-center rounded-full"><X className="size-4" /></button>}</div>
        <Link to="/buyer/cart" aria-label={`Cart, ${c.items} items`} aria-current={pathname === '/buyer/cart' ? 'page' : undefined} className="press focus-ring relative flex h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-white max-md:ml-auto"><ShoppingCart className="size-5" />Cart<AnimatePresence mode="popLayout" initial={false}>{c.items > 0 && <motion.span key={c.items} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={quick} className="grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 text-[13px] text-primary">{c.items}</motion.span>}</AnimatePresence></Link>
      </div>
    </div>
  )
}
export function DayPick({ first, className }: { first: number; className?: string }) {
  const n = useApp((d) => d.cart.deliver), [open, set] = useState(false)
  return (
    <Popover open={open} onOpenChange={set}><PopoverTrigger className={'press focus-ring flex h-12 items-center gap-3 rounded-xl pr-3 pl-1 text-left hover:bg-muted ' + (className ?? '')} aria-label={`Delivery ${day(n)}. Change the day`}><span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground"><Truck className="size-5" /></span><span className="leading-tight"><span className="block font-semibold">Delivery {day(n)}</span><span className="block text-[13px] text-muted-foreground">Before 9 am. <span className="font-semibold text-primary">Change</span></span></span></PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2"><DayCalendar first={first} onDone={() => set(false)} /><p className="px-2 pb-1 text-xs text-muted-foreground">Order at least a week ahead, up to {day(LAST_DAY)}.</p></PopoverContent></Popover>
  )
}
export function DayCalendar({ first, onDone, className }: { first: number; onDone?: () => void; className?: string }) {
  const n = useApp((d) => d.cart.deliver)
  return <Calendar mode="single" required className={className} selected={asDate(n)} defaultMonth={asDate(n)} startMonth={asDate(first)} endMonth={asDate(LAST_DAY)} disabled={[{ before: asDate(first) }, { after: asDate(LAST_DAY) }]} onSelect={(x) => { if (x) { setCart((c) => { c.deliver = fromDate(x) }); onDone?.() } }} />
}
export const Totals = ({ children }: { children?: ReactNode }) => {
  const c = cartSum(useApp())
  return <><div className="flex justify-between py-1.5"><span className="text-muted-foreground">Weight</span><span className="font-medium">{c.kg.toLocaleString('en-IN')} kg</span></div><div className="flex justify-between py-1.5"><span className="text-muted-foreground">Delivery</span><span className="font-medium">Included</span></div>{children}</>
}
