import { useState } from 'react'
import { motion } from 'motion/react'
import { Camera, Check, RotateCcw, X } from 'lucide-react'
import { CROP_PHOTO, PHOTO } from '@/data/images'
import { cn } from '@/lib/utils'
import { quick } from '@/lib/motion'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Pic } from './bits'

export type Shot = { kind: 'load' | 'scale' | 'fail'; crop: string; kg?: number; label: string; time?: string }
/** The scale photo is a crate with its reading, so the number is always the real one. */
export function ShotImage({ shot, className, big }: { shot: Shot; className?: string; big?: boolean }) {
  const s = big ? 900 : 360, h = big ? 640 : 270
  if (shot.kind === 'scale') return (
    <span className={cn('relative block overflow-hidden', className)}>
      <Pic src={PHOTO.crates(s, h)} alt={shot.label} className="size-full rounded-none" />
      <span aria-hidden className={cn('absolute rounded-md border-2 border-readout-edge bg-readout px-2 py-0.5 font-mono font-semibold tracking-wider text-readout-text', big ? 'right-5 bottom-5 text-4xl' : 'right-1.5 bottom-1.5 text-sm')}>{(shot.kg ?? 0).toFixed(1)} kg</span>
    </span>
  )
  const src = shot.kind === 'fail' && shot.crop === 'Cauliflower' ? PHOTO.cauliflowerClose(s, h) : shot.kind === 'fail' && shot.crop === 'Tomatoes' ? PHOTO.vine(s, h) : CROP_PHOTO[shot.crop](s, h)
  // The close-up of a defect is a tighter crop, so it never looks like the photo of the whole load
  return <Pic src={src} alt={shot.label} className={cn('rounded-none', shot.kind === 'fail' && '[&_img]:scale-[1.7] [&_img]:object-[70%_30%]', className)} />
}
/** Photos of a load. Tap one to see it large. */
export function PhotoStrip({ shots, className, cols = 3 }: { shots: Shot[]; className?: string; cols?: number }) {
  const [i, set] = useState<number | null>(null)
  return (
    <>
      <div className={cn('grid gap-2', className)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
        {shots.map((s, n) => <button key={n} type="button" onClick={() => set(n)} className="press focus-ring group overflow-hidden rounded-lg text-left"><ShotImage shot={s} className="aspect-[4/3] w-full rounded-lg" /><span className="mt-1 block truncate text-xs text-muted-foreground group-hover:text-foreground">{s.label}</span></button>)}
      </div>
      <Dialog open={i != null} onOpenChange={(o) => !o && set(null)}><DialogContent aria-describedby={undefined} className="overflow-hidden p-0 sm:max-w-3xl">{i != null && <><ShotImage big shot={shots[i]} className="aspect-[4/3] w-full" /><div className="px-5 pb-5"><DialogTitle className="text-base">{shots[i].label}</DialogTitle>{shots[i].time && <p className="text-sm text-muted-foreground">{shots[i].time}</p>}<p className="mt-1 text-xs text-muted-foreground">Example photo from Unsplash.</p></div></>}</DialogContent></Dialog>
    </>
  )
}
/** An empty slot that fills itself with a short flash when the photo is taken. */
export function PhotoSlot({ shot, taken, onTake, onClear, className }: { shot: Shot; taken: boolean; onTake: () => void; onClear?: () => void; className?: string }) {
  if (taken) return (
    <span className={cn('relative block overflow-hidden rounded-xl', className)}>
      <ShotImage shot={shot} className="aspect-[4/3] w-full" />
      <motion.span aria-hidden initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.32 }} className="pointer-events-none absolute inset-0 bg-white" />
      <span className="absolute top-2 left-2 grid size-6 place-items-center rounded-full bg-ok text-white"><Check className="size-3.5" strokeWidth={3} /></span>
      {onClear && <button type="button" onClick={onClear} aria-label={`Take it again: ${shot.label}`} className="press focus-ring absolute top-0 right-0 grid size-11 place-items-center"><span className="grid size-8 place-items-center rounded-full bg-black/55 text-white"><RotateCcw className="size-4" /></span></button>}
      <span className="block px-0.5 pt-1.5 text-sm font-medium">{shot.label}</span>
    </span>
  )
  return <button type="button" onClick={onTake} className={cn('press focus-ring block w-full text-left', className)}><span className="grid aspect-[4/3] w-full place-items-center rounded-xl border-2 border-dashed border-ring bg-leaf-soft text-primary"><span className="grid justify-items-center gap-1.5 px-2 text-center text-sm font-semibold"><Camera className="size-7" />Take photo</span></span><span className="block px-0.5 pt-1.5 text-sm font-medium">{shot.label}</span></button>
}
/** The buyer's checks next to what the team recorded. */
export function PhotoCheck({ checks, answers }: { checks: string[]; answers: Record<string, 'y' | 'n' | undefined> }) {
  return <ul className="flex flex-wrap gap-x-4 gap-y-1.5">{checks.map((c) => { const a = answers[c]; return <li key={c} className={cn('flex items-center gap-1.5 text-sm font-medium', a === 'n' ? 'text-bad' : a === 'y' ? 'text-foreground' : 'text-muted-foreground')}><motion.span initial={false} animate={{ scale: 1 }} transition={quick} className={cn('grid size-5 place-items-center rounded-full', a === 'n' ? 'bg-bad-soft text-bad' : a === 'y' ? 'bg-ok-soft text-ok' : 'bg-muted')}>{a === 'n' ? <X className="size-3" strokeWidth={3} /> : a === 'y' ? <Check className="size-3" strokeWidth={3} /> : null}</motion.span>{c}{a === 'n' && <span className="sr-only">, some did not pass</span>}</li> })}</ul>
}
