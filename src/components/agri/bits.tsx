import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, Check, CircleDot, Clock3, Minus, Plus, Sparkles, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { arrive, base, leave, page, quick, swap } from '@/lib/motion'
import { CROP_PHOTO, FACE } from '@/data/images'
import type { Tone } from '@/store/derive'
import { asDate, inr, kg as fkg, range } from '@/lib/format'

/* ---------- status ---------- */
const TONE: Record<Tone, string> = {
  ok: 'bg-ok-soft text-ok', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', info: 'bg-info-soft text-info', new: 'bg-primary text-primary-foreground', done: 'bg-muted text-muted-foreground',
}
const ICON = { ok: Check, warn: Clock3, bad: AlertTriangle, info: CircleDot, new: Sparkles, done: CircleCheck }
/** One badge, one set of words, in every role. Cross-fades once when the status changes. */
export function StatusBadge({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  const Icon = ICON[tone], key = tone + String(children)
  return (
    <span className={cn('inline-grid h-7 w-fit shrink-0 overflow-hidden rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors duration-(--dur-quick)', TONE[tone], className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={key} {...swap} className="inline-flex items-center gap-1.5 px-2.5 [grid-area:1/1]"><Icon className="size-3.5" strokeWidth={2.4} aria-hidden />{children}</motion.span>
      </AnimatePresence>
    </span>
  )
}

/* ---------- pictures ---------- */
export function Pic({ src, alt, className, eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
  const [state, set] = useState<'' | 'ok' | 'bad'>('')
  return (
    <span className={cn('relative block shrink-0 overflow-hidden bg-leaf-soft', className)}>
      {state !== 'bad' && <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => set('ok')} onError={() => set('bad')} ref={(e) => { if (e?.complete && e.naturalWidth && !state) set('ok') }} className={cn('size-full object-cover transition-opacity duration-(--dur-base)', state ? 'opacity-100' : 'opacity-0')} />}
      {state === 'bad' && <span role="img" aria-label={alt} className="grid size-full place-items-center text-xs text-muted-foreground">{alt.slice(0, 1)}</span>}
    </span>
  )
}
export function CropImage({ crop, className, w = 160, h, alt }: { crop: string; className?: string; w?: number; h?: number; alt?: string }) {
  return <Pic src={(CROP_PHOTO[crop] ?? CROP_PHOTO.Tomatoes)(w, h)} alt={alt ?? crop} className={cn('size-12 rounded-lg', className)} />
}
/** The crops of an order in one tile. */
export function CropRow({ crops, className, size = 'size-11' }: { crops: string[]; className?: string; size?: string }) {
  const l = crops.slice(0, 4)
  return <span aria-hidden className={cn('grid shrink-0 gap-px overflow-hidden rounded-xl bg-card', l.length > 1 && 'grid-cols-2', l.length > 2 && 'grid-rows-2', size, className)}>{l.map((c, i) => <Pic key={c} src={(CROP_PHOTO[c] ?? CROP_PHOTO.Tomatoes)(112)} alt="" className={cn('size-full min-h-0', l.length === 3 && !i && 'row-span-2')} />)}</span>
}
export function Face({ name, className }: { name: string; className?: string }) {
  const f = FACE[name]
  if (f) return <Pic src={f(112)} alt={name} className={cn('size-10 rounded-full', className)} />
  return <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground', className)}>{name.slice(0, 1)}</span>
}

/* ---------- numbers that roll ---------- */
export function Roll({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-baseline whitespace-nowrap', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex">
        {[...text].map((c, i) => {
          const k = text.length - i
          return /\d/.test(c)
            ? <span key={k} className="relative inline-block h-[1.3em] w-[1ch] overflow-clip leading-[1.3]"><span className="invisible">0</span><span className="absolute inset-x-0 top-0 flex flex-col text-center transition-transform duration-(--dur-slow) ease-out" style={{ transform: `translateY(-${Number(c) * 10}%)` }}>{'0123456789'.split('').map((d) => <span key={d} className="h-[1.3em]">{d}</span>)}</span></span>
            : <span key={k} className="leading-[1.3] whitespace-pre">{c}</span>
        })}
      </span>
    </span>
  )
}
export const Money = ({ n, className }: { n: number; className?: string }) => <Roll text={inr(n)} className={className} />
export const Kg = ({ n, className }: { n: number; className?: string }) => <Roll text={fkg(n)} className={className} />

/* ---------- kilos ---------- */
/** Minus, a number you can type in, plus. Hold to go faster. */
export function KgStepper({ value, onChange, min = 0, max = 9999, step = 5, label, size = 'md', unit = 'kg', className }: {
  value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; label: string; size?: 'sm' | 'md' | 'lg' | 'xl'; unit?: string; className?: string
}) {
  const [text, setText] = useState<string | null>(null)
  const live = useRef(value), timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => { live.current = value }, [value])
  useEffect(() => () => clearTimeout(timer.current), [])
  const go = (d: number) => { const n = Math.min(max, Math.max(min, live.current % step && Math.abs(d) === step ? (d > 0 ? Math.ceil(live.current / step) : Math.floor(live.current / step)) * step : live.current + d)); if (n !== live.current) { live.current = n; onChange(n) } }
  const hold = (d: number) => { let wait = 380; const tick = () => { go(d); wait = Math.max(55, wait * 0.8); timer.current = setTimeout(tick, wait) }; timer.current = setTimeout(tick, 420) }
  const stop = () => clearTimeout(timer.current)
  const H = { sm: 'h-9', md: 'h-11', lg: 'h-12', xl: 'h-16' }[size], B = { sm: 'w-9', md: 'w-11', lg: 'w-12', xl: 'w-16' }[size], I = { sm: 'w-10 text-sm', md: 'w-12 text-[15px]', lg: 'w-14 text-base', xl: 'w-24 text-3xl' }[size]
  const btn = (d: number, Icon: typeof Plus, word: string, off: boolean) => (
    <button type="button" aria-label={`${word} ${label}`} disabled={off} onClick={() => go(d)} onPointerDown={(e) => { if (e.button === 0) hold(d) }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      className={cn('press focus-ring relative grid shrink-0 place-items-center text-primary select-none hover:bg-accent disabled:text-muted-foreground disabled:opacity-40', B, size === 'sm' && 'after:absolute after:-inset-1')}><Icon className={size === 'xl' ? 'size-7' : 'size-[18px]'} strokeWidth={2.4} /></button>
  )
  return (
    <span className={cn('inline-flex w-fit shrink-0 items-stretch overflow-hidden rounded-lg border border-input bg-card', size === 'xl' && 'rounded-2xl', H, className)}>
      {btn(-step, Minus, 'Less', value <= min)}
      <span className="flex items-baseline justify-center self-center">{unit === '₹' && <span className="pl-1.5 font-semibold">₹</span>}
        <input inputMode="numeric" aria-label={`${label}, ${unit}`} value={text ?? value} onFocus={(e) => { setText(String(value)); e.target.select() }} onChange={(e) => { const t = e.target.value.replace(/\D/g, '').slice(0, 4); setText(t); if (t) { const n = Math.min(max, Math.max(min, Number(t))); live.current = n; onChange(n) } }} onBlur={() => setText(null)} onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); setText(null); go(step) } if (e.key === 'ArrowDown') { e.preventDefault(); setText(null); go(-step) } if (e.key === 'Enter') e.currentTarget.blur() }}
          className={cn('bg-transparent text-right font-semibold outline-none', I, 'w-[calc(var(--n)*1ch+0.4ch)] min-w-0')} style={{ ['--n' as string]: Math.max(2, String(text ?? value).length) }} />
        {unit === '₹' ? <span className="w-1.5" /> : <span className={cn('pl-1 text-muted-foreground', size === 'xl' ? 'pr-2 text-lg' : 'pr-1.5 text-[13px]')}>{unit}</span>}
      </span>
      {btn(step, Plus, 'More', value >= max)}
    </span>
  )
}

/* ---------- harvest dates: always a range ---------- */
const X0 = 11, X1 = 46
export function HarvestRange({ from, to, today, className, tone = 'bg-chart-2' }: { from: number; to: number; today?: number; className?: string; tone?: string }) {
  const p = (d: number) => `${((Math.min(X1, Math.max(X0, d)) - X0) / (X1 - X0)) * 100}%`
  return (
    <span className={cn('relative block h-2 rounded-full bg-muted', className)} role="img" aria-label={`Harvest ${range(from, to)}`}>
      <span className={cn('absolute inset-y-0 rounded-full', tone)} style={{ left: p(from), right: `calc(100% - ${p(to + 1)})` }} />
      {today != null && <span className="absolute -inset-y-1 w-0.5 rounded bg-foreground" style={{ left: p(today) }} />}
    </span>
  )
}
export const weekTicks = [11, 18, 25, 32, 39].map((d) => ({ d, label: asDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), left: ((d - X0) / (X1 - X0)) * 100 }))

/* ---------- page layout ---------- */
export function PageHead({ title, sub, children, back, badge }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; back?: { to: string; label: string }; badge?: ReactNode }) {
  return (
    <header className="mb-6">
      {back && <Link to={back.to} className="focus-ring press -ml-1 mb-2 inline-flex h-9 items-center rounded-md px-1 text-sm font-medium text-muted-foreground hover:text-foreground">‹&nbsp; {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><h1 className="text-[28px] leading-tight font-semibold tracking-[-0.015em]">{title}</h1>{badge}</div>
          {sub && <p className="mt-1 text-muted-foreground">{sub}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  )
}
export const Page = ({ children, className }: { children: ReactNode; className?: string }) => <motion.div variants={page} initial="from" animate="to" className="mx-auto w-full max-w-[1180px] px-5 pt-7 pb-16 md:px-8">{className ? <div className={className}>{children}</div> : children}</motion.div>
export function Section({ title, sub, action, children, className, id }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-6', className)}>
      {title && <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1"><div><h2 className="text-lg leading-snug font-semibold">{title}</h2>{sub && <p className="text-sm text-muted-foreground">{sub}</p>}</div>{action}</div>}
      {children}
    </section>
  )
}
/** A quiet panel. Never put one inside another. */
export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('rounded-xl border bg-card', className)}>{children}</div>
export const TextLink = ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => <Link to={to} className={cn('focus-ring press relative rounded font-semibold text-primary underline-offset-4 after:absolute after:inset-x-0 after:-inset-y-3 hover:underline', className)}>{children}</Link>
export function Pair({ k, v, strong, bad, className }: { k: ReactNode; v: ReactNode; strong?: boolean; bad?: boolean; className?: string }) {
  return <div className={cn('flex items-baseline justify-between gap-4 py-2', strong && 'text-base font-semibold', className)}><span className={strong ? '' : 'text-muted-foreground'}>{k}</span><span className={cn('text-right font-medium', strong && 'font-semibold', bad && 'text-bad')}>{v}</span></div>
}
export function Nothing({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground', className)}><p className="max-w-sm">{children}</p>{action}</div>
}
export function Note({ tone = 'info', children, className }: { tone?: 'ok' | 'warn' | 'bad' | 'info'; children: ReactNode; className?: string }) {
  const Icon = ICON[tone]
  return <div className={cn('flex gap-2.5 rounded-lg px-3.5 py-3 text-sm leading-snug', TONE[tone], className)}><Icon className="mt-0.5 size-4 shrink-0" strokeWidth={2.4} aria-hidden /><div className="min-w-0">{children}</div></div>
}
export const Rise = ({ children, className }: { children: ReactNode; className?: string }) => <motion.div variants={arrive} initial="from" animate="to" className={className}>{children}</motion.div>
/** Opens and closes with its height, for things that appear after a choice. */
export function Fold({ open, children, className }: { open: boolean; children: ReactNode; className?: string }) {
  return <AnimatePresence initial={false}>{open && <motion.div key="f" {...leave} className="-mx-1 overflow-hidden"><div className={cn('px-1 pb-1', className)}>{children}</div></motion.div>}</AnimatePresence>
}

/* ---------- picking one ---------- */
export function Choice({ on, onPick, title, note, tag, children, className, disabled }: { on: boolean; onPick: () => void; title: ReactNode; note?: ReactNode; tag?: string; children?: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={on} disabled={disabled} onClick={onPick} className={cn('press focus-ring flex w-full gap-3 rounded-xl border bg-card p-4 text-left hover:border-ring disabled:opacity-50', on && 'border-primary bg-leaf-soft ring-1 ring-primary hover:border-primary', className)}>
      <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-input transition-colors duration-(--dur-quick)', on && 'border-primary bg-primary text-white')}>{on && <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={quick}><Check className="size-3" strokeWidth={3.5} /></motion.span>}</span>
      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">{title}{tag && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">{tag}</span>}</span>{note && <span className="mt-0.5 block text-sm text-muted-foreground">{note}</span>}{children}</span>
    </button>
  )
}
export function Segments<T extends string>({ value, onChange, items, label, className }: { value: T; onChange: (v: T) => void; items: { id: T; label: ReactNode; n?: number }[]; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cn('no-scrollbar flex gap-1 overflow-x-auto', className)}>
      {items.map((x) => (
        <button key={x.id} role="tab" type="button" aria-selected={value === x.id} onClick={() => onChange(x.id)} className={cn('press focus-ring relative h-10 shrink-0 rounded-full px-3.5 text-sm font-semibold text-muted-foreground hover:text-foreground', value === x.id && 'text-accent-foreground')}>
          {value === x.id && <motion.span layoutId={'seg' + label} transition={base} className="absolute inset-0 rounded-full bg-accent" />}
          <span className="relative">{x.label}{x.n != null && <span className="ml-1.5 font-medium opacity-85">{x.n}</span>}</span>
        </button>
      ))}
    </div>
  )
}
/** The button itself changes to done. */
export function DoneMark({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.span {...swap} className={cn('inline-flex min-h-11 items-center gap-2 font-semibold text-ok', className)}><span className="grid size-6 place-items-center rounded-full bg-ok text-white"><Check className="size-3.5" strokeWidth={3} /></span>{children}</motion.span>
}
