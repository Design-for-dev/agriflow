import { useEffect, useLayoutEffect, useRef, useState, Suspense, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { ChevronsUpDown, LogOut, type LucideIcon } from 'lucide-react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { quick, slow } from '@/lib/motion'
import { signOut } from '@/store/store'
import type { Role } from '@/data/story'
import { Face } from './bits'

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8 shrink-0', className)} aria-hidden><rect width="32" height="32" rx="9" fill="var(--deep)" /><path d="M6 23.5c5.5 0 5-9 10-9s4.5 9 10 9" fill="none" stroke="var(--mark)" strokeWidth="2.6" strokeLinecap="round" /><path d="M16 14.5V9.2M16 10.4c0-2.5-1.9-3.9-4.6-3.9 0 2.6 1.8 4.1 4.6 3.9Zm0 1.2c0-2.2 1.6-3.5 4.1-3.5 0 2.3-1.6 3.7-4.1 3.5Z" fill="white" stroke="white" strokeWidth="1.2" strokeLinejoin="round" /></svg>
  )
}
export interface NavItem { to: string; label: string; icon: LucideIcon; n?: number; end?: boolean; under?: boolean }
export function RoleShell({ role, items, person, place, face, base }: { role: Role; items: NavItem[]; person: string; place: string; face?: string; base: string }) {
  return (
    <SidebarProvider style={{ ['--sidebar-width' as string]: '15.5rem' }}>
      <Sidebar>
        <SidebarHeader className="px-4 pt-5 pb-2"><NavLink to={base} className="focus-ring flex items-center gap-2.5 rounded-md text-[19px] font-semibold tracking-tight"><Mark />AgriFlow</NavLink></SidebarHeader>
        <SidebarContent><SidebarGroup className="px-2.5"><SidebarMenu className="gap-0.5">{items.map((x) => <NavRow key={x.to} x={x} />)}</SidebarMenu></SidebarGroup></SidebarContent>
        <SidebarFooter className="p-2.5"><Me role={role} person={person} place={place} face={face} /></SidebarFooter>
      </Sidebar>
      <main id="main" className="min-w-0 flex-1 bg-background">
        <div className="sticky top-(--demo-h) z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-3 md:hidden"><SidebarTrigger className="size-11" aria-label="Open the menu" /><span className="flex items-center gap-2 font-semibold"><Mark className="size-7" />AgriFlow</span></div>
        <Suspense fallback={<div className="min-h-[60vh]" />}><Outlet /></Suspense>
      </main>
    </SidebarProvider>
  )
}
function NavRow({ x }: { x: NavItem }) {
  const { setOpenMobile } = useSidebar(), Icon = x.icon
  return (
    <SidebarMenuItem>
      <NavLink to={x.to} end={x.end} onClick={() => setOpenMobile(false)} className={({ isActive }) => cn('press focus-ring flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium hover:bg-sidebar-accent/60', x.under && 'ml-7 h-10 text-sm', isActive && 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground')}>
        {!x.under && <Icon className="size-[19px] shrink-0 opacity-80" aria-hidden />}<span className="truncate">{x.label}</span>
      </NavLink>
      <AnimatePresence>{!!x.n && <SidebarMenuBadge className="top-2.5! right-2.5 h-6 min-w-6 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground peer-hover/menu-button:text-primary-foreground"><motion.span key={x.n} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={quick}>{x.n}</motion.span><span className="sr-only"> waiting</span></SidebarMenuBadge>}</AnimatePresence>
    </SidebarMenuItem>
  )
}
function Me({ role, person, place, face }: { role: Role; person: string; place: string; face?: string }) {
  const go = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="press focus-ring flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-sidebar-accent/60"><Face name={face ?? person} className="size-9" /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-semibold">{person}</span><span className="block truncate text-[13px] text-muted-foreground">{place}</span></span><ChevronsUpDown className="size-4 opacity-50" aria-hidden /></DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56"><DropdownMenuItem className="h-10" onSelect={() => { signOut(role); void go('/sign-in/' + role) }}><LogOut />Sign out</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The device, edge to edge: 9 wide by 16 tall. The room is the space left around it. */
const PHONE = { w: 405, h: 720, room: 32, min: 0.6, max: 840 / 720 }
/** Moving parts are measured on the screen, so they need the phone's own scale to land in the right place. */
const inPhone = (p: { x: number; y: number }) => { const e = document.getElementById('phone'), k = e?.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth : 1; return { x: p.x / k, y: p.y / k } }
/** A phone on a laptop screen: always 9:16, made smaller or larger as one piece. On a real phone it fills the screen. */
export function PhoneShell({ children, label, bg = 'bg-background' }: { children: ReactNode; label: string; bg?: string }) {
  const space = useRef<HTMLSpanElement>(null), [k, setK] = useState(1)
  useLayoutEffect(() => {
    const e = space.current; if (!e) return
    const fit = () => setK(Math.min(PHONE.max, Math.max(PHONE.min, (e.offsetHeight - PHONE.room) / PHONE.h)))
    fit(); const o = new ResizeObserver(fit); o.observe(e); return () => o.disconnect()
  }, [])
  return (
    <main id="main" className="relative flex min-h-[calc(100svh-var(--demo-h))] items-stretch justify-center bg-stage sm:items-center sm:py-4">
      <span ref={space} aria-hidden className="pointer-events-none absolute top-0 left-0 h-[calc(100svh-var(--demo-h))] w-0" />
      <div className="w-full sm:h-[calc(var(--phone-h)*var(--phone-k))] sm:w-[calc(var(--phone-w)*var(--phone-k))]" style={{ ['--phone-w' as string]: PHONE.w + 'px', ['--phone-h' as string]: PHONE.h + 'px', ['--phone-k' as string]: k }}>
        <div id="phone" aria-label={label} className={cn('relative isolate flex h-[calc(100svh-var(--demo-h))] w-full flex-col overflow-hidden sm:h-(--phone-h) sm:w-(--phone-w) sm:origin-top-left sm:scale-(--phone-k) sm:rounded-[44px] sm:border-[7px] sm:border-phone sm:shadow-2xl', bg)}><MotionConfig transformPagePoint={inPhone}>{children}</MotionConfig></div>
      </div>
    </main>
  )
}
/** A sheet that stays inside the phone. */
export function PhoneSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const was = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !box.current) return
      const f = box.current.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea,a[href]'), a = f[0], z = f[f.length - 1]
      if (e.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { e.preventDefault(); z?.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus() }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); was?.focus?.() }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AnimatePresence>
      {open && <motion.div key="veil" className="absolute inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={quick} onClick={onClose} aria-hidden />}
      {open && (
        <motion.div key="sheet" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={slow} className="absolute inset-x-0 bottom-0 z-50 max-h-[88%] overflow-y-auto rounded-t-3xl bg-background px-5 pt-3 pb-6 outline-none">
          <span className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-input" aria-hidden />
          <h2 className="mb-3 text-xl font-semibold">{title}</h2>{children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
/** Back to the top on every page change. */
export function ScrollTop() {
  const { pathname } = useLocation(), last = useRef(pathname)
  useEffect(() => { if (last.current !== pathname) { last.current = pathname; window.scrollTo({ top: 0, behavior: 'instant' }) } }, [pathname])
  return null
}
