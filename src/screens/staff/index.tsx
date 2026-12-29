import { Suspense } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ChevronLeft, Sprout, Truck } from 'lucide-react'
import { PhoneShell } from '@/components/agri/shell'
import { Face } from '@/components/agri/bits'
import { base } from '@/lib/motion'
import { day } from '@/lib/format'
import { useApp } from '@/store/store'
import { cn } from '@/lib/utils'

export default function StaffShell() {
  return <PhoneShell label="Collection staff app"><Suspense fallback={<div className="min-h-[60vh]" />}><Outlet /></Suspense></PhoneShell>
}
export function StaffPage({ title, sub, back, children, footer, tabs }: { title: string; sub?: string; back?: string; children: React.ReactNode; footer?: React.ReactNode; tabs?: boolean }) {
  const d = useApp(), go = useNavigate(), { pathname } = useLocation()
  return (
    <>
      <header className="flex min-h-16 shrink-0 items-center gap-2 border-b bg-background px-4 pt-1">
        {back && <button type="button" aria-label="Back" onClick={() => void go(back)} className="press focus-ring -ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"><ChevronLeft className="size-6" /></button>}
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg leading-tight font-semibold">{title}</h1><p className="truncate text-sm text-muted-foreground">{sub ?? day(d.day)}</p></div>
        {!back && <Face name="Arun" className="size-10" />}
      </header>
      <motion.div key={pathname} initial={{ opacity: 0, x: back ? 16 : 0 }} animate={{ opacity: 1, x: 0 }} transition={base} className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6">{children}</motion.div>
      {footer && <div className="shrink-0 border-t bg-background px-4 pt-3 pb-4">{footer}</div>}
      {tabs && <nav aria-label="Main" className="grid shrink-0 grid-cols-2 border-t bg-background pb-2">{([['/staff', 'Trip', Truck], ['/staff/add-farmer', 'Add a farm', Sprout]] as const).map(([to, n, I]) => <button key={to} type="button" aria-current={pathname === to ? 'page' : undefined} onClick={() => void go(to)} className={cn('press focus-ring grid h-14 place-items-center content-center gap-0.5 text-[13px] font-semibold text-muted-foreground', pathname === to && 'text-primary')}><I className="size-6" />{n}</button>)}</nav>}
    </>
  )
}
