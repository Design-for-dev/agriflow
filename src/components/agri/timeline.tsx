import { Check, Truck } from 'lucide-react'
import { motion } from 'motion/react'
import { move, quick } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { Step } from '@/store/derive'

/** The order's road, the same in every role. The van sits where the order is now. */
export function OrderTimeline({ steps, at, className }: { steps: Step[]; at: number; className?: string }) {
  const n = steps.length, done = Math.min(at, n), here = Math.min(at, n - 1), pos = (i: number) => ((i + 0.5) / n) * 100
  const van = at >= n ? pos(n - 1) : at === 0 ? pos(0) : (pos(at - 1) + pos(at)) / 2
  return (
    <div className={className}>
      <ol className="relative hidden sm:grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-label="Where this order is">
        <span aria-hidden className="absolute top-[13px] h-1 rounded-full bg-input/70" style={{ left: `${pos(0)}%`, right: `${100 - pos(n - 1)}%` }} />
        <motion.span aria-hidden className="absolute top-[13px] h-1 origin-left rounded-full bg-primary" style={{ left: `${pos(0)}%`, width: `${pos(n - 1) - pos(0)}%` }} initial={false} animate={{ scaleX: (van - pos(0)) / (pos(n - 1) - pos(0)) }} transition={move} />
        {steps.map((s, i) => (
          <li key={s.key} aria-current={i === here && at < n ? 'step' : undefined} className="relative flex flex-col items-center px-1 text-center">
            <Dot done={i < done} now={i === here && at < n} />
            <span className={cn('mt-2 text-[13px] leading-tight font-semibold', i > here && 'font-medium text-muted-foreground')}>{s.name}</span>
            <span className={cn('mt-0.5 text-[12.5px] leading-tight text-muted-foreground', i === here && at < n && 'font-semibold text-primary')}>{s.when}</span>
          </li>
        ))}
        {at > 0 && at < n && <motion.span aria-hidden className="absolute -top-[1px] -ml-4 grid h-[31px] w-8 place-items-center rounded-lg bg-deep text-deep-foreground" initial={false} animate={{ left: `${van}%` }} transition={move}><Truck className="size-[17px]" /></motion.span>}
      </ol>
      <ol className="relative flex flex-col gap-0 sm:hidden" aria-label="Where this order is">
        {steps.map((s, i) => (
          <li key={s.key} className="relative flex min-h-11 gap-3 pb-1">
            {i < n - 1 && <span aria-hidden className={cn('absolute top-7 bottom-0 left-[13px] w-1 rounded-full bg-muted transition-colors duration-(--dur-slow)', i < done && 'bg-primary')} />}
            <Dot done={i < done} now={i === here && at < n} van />
            <span className="flex flex-1 items-baseline justify-between gap-3 pt-0.5"><span className={cn('font-semibold', i > here && 'font-medium text-muted-foreground')}>{s.name}</span><span className={cn('text-sm text-muted-foreground', i === here && at < n && 'font-semibold text-primary')}>{s.when}</span></span>
          </li>
        ))}
      </ol>
    </div>
  )
}
function Dot({ done, now, van }: { done: boolean; now: boolean; van?: boolean }) {
  return (
    <span className={cn('relative z-[1] grid size-[30px] shrink-0 place-items-center rounded-full')}>
      <span className={cn('grid size-6 place-items-center rounded-full border-2 border-input bg-card transition-colors duration-(--dur-slow)', done && 'border-primary bg-primary text-white', now && 'border-primary')}>
        {done ? <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...quick, delay: 0.18 }}><Check className="size-3.5" strokeWidth={3} /></motion.span> : now ? van ? <Truck className="size-3 text-primary" /> : <span className="size-2 rounded-full bg-primary" /> : null}
      </span>
    </span>
  )
}
