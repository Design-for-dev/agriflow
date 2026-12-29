import { useRef, type ReactNode } from 'react'
import { useIsMobile } from '@/hooks/use-mobile'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Look at details without leaving: from the right on a laptop, from the bottom on a phone. */
export function Details({ open, onClose, title, sub, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const phone = useIsMobile(), from = useRef<HTMLElement | null>(null)
  // Closing puts the focus back on what opened the panel
  const focus = { onOpenAutoFocus: () => { from.current = document.activeElement as HTMLElement | null }, onCloseAutoFocus: (e: Event) => { e.preventDefault(); from.current?.focus({ preventScroll: true }) } }
  if (phone) return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}><DrawerContent {...focus} aria-describedby={undefined}><DrawerHeader className="text-left"><DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>{sub && <DrawerDescription>{sub}</DrawerDescription>}</DrawerHeader><div className="scroll-quiet overflow-y-auto px-4 pb-6">{children}</div>{footer && <DrawerFooter className="border-t">{footer}</DrawerFooter>}</DrawerContent></Drawer>
  )
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}><SheetContent {...focus} aria-describedby={undefined} className={cn(wide && 'data-[side=right]:sm:max-w-xl')}><SheetHeader><SheetTitle>{title}</SheetTitle>{sub && <SheetDescription>{sub}</SheetDescription>}</SheetHeader><div className="scroll-quiet flex-1 overflow-y-auto px-5 pb-6 text-[15px]">{children}</div>{footer && <SheetFooter>{footer}</SheetFooter>}</SheetContent></Sheet>
  )
}
/** For anything that can't be undone. It names the result. */
export function Confirm({ open, onClose, onYes, title, children, yes, no = 'Not yet', danger }: { open: boolean; onClose: () => void; onYes: () => void; title: ReactNode; children: ReactNode; yes: string; no?: string; danger?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}><DialogContent aria-describedby={undefined}><DialogHeader><DialogTitle className="pr-8 text-lg leading-snug">{title}</DialogTitle><DialogDescription asChild><div className="text-[15px] text-muted-foreground">{children}</div></DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={onClose}>{no}</Button><Button variant={danger ? 'danger' : 'default'} onClick={() => { onYes(); onClose() }}>{yes}</Button></DialogFooter></DialogContent></Dialog>
  )
}
