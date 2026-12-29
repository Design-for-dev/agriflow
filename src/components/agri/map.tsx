import { AnimatePresence, motion } from 'motion/react'
import { BUYERS, CENTRES, CENTRE_IDS, type BuyerId, type CentreId } from '@/data/story'
import { arrive, draw, move, quick } from '@/lib/motion'
import { cn } from '@/lib/utils'

const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, k = 0.13; return `M${a.x} ${a.y} Q${mx - dy * k} ${my + dx * k} ${b.x} ${b.y}` }
const Land = () => (
  <>
      <g fill="none" stroke="var(--map-line)" strokeWidth="1.2">{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-60 + i * 82} 440 C ${20 + i * 82} 300, ${-40 + i * 88} 150, ${40 + i * 80} -10`} />)}</g>
      <g fill="var(--map-field)">{[[60, 40, 120, 62], [70, 300, 170, 82], [390, 226, 128, 74], [470, 18, 60, 50], [800, 40, 90, 80], [690, 260, 60, 40], [255, 330, 110, 60], [820, 300, 80, 90]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="10" transform={`rotate(${(i % 3) * 5 - 5} ${x} ${y})`} />)}</g>
      <path d="M-10 262 C 130 210, 240 285, 372 214 S 560 150, 660 236 S 820 300, 910 240" fill="none" stroke="var(--map-river)" strokeWidth="13" strokeLinecap="round" />
      <g fill="none" stroke="white" strokeWidth="7" strokeLinecap="round"><path d="M-10 60 C 200 90, 380 130, 560 90 S 800 120, 910 90" /><path d="M250 -10 C 270 120, 300 250, 220 440" /><path d="M560 -10 C 540 160, 640 260, 640 440" /></g>
  </>
)
/** A drawn map of the five centres. The route draws from centre to buyer when chosen. */
export function CentreMap({ buyer, routes, picked, looking, cover, total, onLook, className }: { buyer: BuyerId; routes: { from: CentreId; via?: CentreId }[]; picked: CentreId; looking: CentreId; cover: (c: CentreId) => number; total: number; onLook: (c: CentreId) => void; className?: string }) {
  const B = BUYERS[buyer]
  const seen = new Set(routes.map((r) => r.from))
  return (
    <div className={cn('relative overflow-hidden rounded-xl bg-map', className)}>
      <svg viewBox="0 0 900 430" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
        <Land />
        {CENTRE_IDS.filter((c) => !seen.has(c)).map((c) => <path key={c} d={curve(CENTRES[c], B)} fill="none" stroke={c === looking ? 'var(--chart-2)' : 'var(--map-idle)'} strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />)}
        {routes.map((r) => { const to = r.via ? CENTRES[r.via] : B; return <motion.path key={r.from + (r.via ?? '')} d={curve(CENTRES[r.from], to)} fill="none" stroke="var(--primary)" strokeWidth="4.5" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={draw} /> })}
      </svg>
      <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${B.x / 9}%`, top: `${B.y / 4.3}%` }}><span className="flex flex-col items-center"><span className="rounded-lg bg-deep px-2.5 py-1.5 text-[13px] leading-none font-semibold text-white shadow-sm">{B.name}</span><span className="-mt-1 size-2.5 rotate-45 bg-deep" /></span></span>
      {CENTRE_IDS.map((c) => {
        const x = CENTRES[c], on = seen.has(c), n = cover(c)
        return (
          <button key={c} type="button" onClick={() => onLook(c)} aria-pressed={looking === c} aria-label={`${x.name} centre, ${B.dist[c].km} km, has ${n} of ${total} items`} style={{ left: `${x.x / 9}%`, top: `${x.y / 4.3}%` }}
            className={cn('press focus-ring absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card px-2.5 py-1.5 text-left leading-tight whitespace-nowrap shadow-sm hover:border-ring active:!scale-100 max-sm:after:absolute max-sm:after:-inset-2', on && 'border-primary bg-primary text-primary-foreground', looking === c && 'ring-3 ring-ring/45')}>
            <span className="block text-[13px] font-semibold">{x.name}</span>
            <span className={cn('hidden text-xs sm:block', on ? 'text-white/85' : 'text-muted-foreground')}>{B.dist[c].km} km, {total > 1 ? `${n} of ${total} items` : n ? 'has enough' : 'not enough'}</span>
            {c === picked && <span className="sr-only">Supplying this order</span>}
          </button>
        )
      })}
    </div>
  )
}

export interface CardRow { t: string; v: string; tone?: 'add' | 'miss' | 'gone' }
const ROW = { add: 'bg-ok-soft text-ok', miss: 'bg-bad-soft text-bad', gone: 'bg-muted text-muted-foreground' }
/** Where the road meets the buyer's card, and which way the card grows from there. Keeps it clear of the centres. */
const CARD: Record<BuyerId, { x: number; y: number; left?: number; shift: string; /** On a phone a long name goes over two lines */ fit?: string }> = {
  amart: { x: 330, y: 226, shift: 'translateX(-62%)' }, fresh: { x: 600, y: 222, shift: 'translateX(-50%)' },
  hill: { x: 490, y: 340, shift: 'translate(-100%, -50%)', fit: 'max-sm:max-w-[168px]' }, valley: { x: 760, y: 222, left: 885, shift: 'translateX(-100%)' },
}
/** A whole order on the map: what each centre can do for it, and what the buyer is still missing. A centre opens its panel. */
export function OrderMap({ buyer, title, rows, main, brings, direct, note, looking, onOpen, className }: {
  buyer: BuyerId; title: string; rows: CardRow[]; /** Not chosen yet when null */ main: CentreId | null; brings: Partial<Record<CentreId, number>>
  /** The others drive to the buyer themselves, not through the main centre */ direct?: boolean
  note: (c: CentreId) => string; looking?: CentreId | null; onOpen?: (c: CentreId) => void; className?: string
}) {
  const at = CARD[buyer], from = CENTRE_IDS.filter((c) => c !== main && (brings[c] ?? 0) > 0), solid = !!main && ((brings[main] ?? 0) > 0 || (from.length > 0 && !direct))
  const road = { fill: 'none', stroke: 'var(--primary)', strokeWidth: '4.5', strokeLinecap: 'round' as const, initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, exit: { opacity: 0, transition: quick }, transition: draw }
  return (
    <div className={cn('relative overflow-hidden rounded-xl bg-map', className)}>
      <svg viewBox="0 0 900 430" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
        <Land />
        {CENTRE_IDS.filter((c) => !from.includes(c) && !(c === main && solid) && (!main || c === main)).map((c) => <path key={'i' + c} d={curve(CENTRES[c], at)} fill="none" stroke="var(--map-idle)" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" />)}
        <AnimatePresence>
          {main && solid && <motion.path key={'m' + main} d={curve(CENTRES[main], at)} {...road} />}
          {from.map((c) => <motion.path key={c + (direct || !main ? '' : main)} d={curve(CENTRES[c], direct || !main ? at : CENTRES[main])} {...road} />)}
        </AnimatePresence>
      </svg>
      {CENTRE_IDS.map((c) => {
        const x = CENTRES[c], on = c === main || from.includes(c)
        const look = cn('absolute rounded-xl border bg-card px-2.5 py-1.5 text-left leading-tight whitespace-nowrap shadow-sm max-sm:px-2 max-sm:py-1', on && 'border-primary bg-primary text-primary-foreground', looking === c && 'ring-3 ring-ring/45')
        const text = <><span className="block text-[13px] font-semibold">{x.name}</span><span className={cn('block text-xs', on ? 'text-white/90' : 'text-muted-foreground')}>{note(c)}</span></>
        // Those near an edge lean inwards, so their labels stay on the map
        const style = { left: `${x.x / 9}%`, top: `${x.y / 4.3}%`, translate: `${x.x > 700 || x.x < 150 ? -x.x / 9 : -50}% -50%` }
        return onOpen ? <button key={c} type="button" onClick={() => onOpen(c)} aria-haspopup="dialog" aria-label={`${x.name} centre: ${note(c)}. See what it can send`} style={style} className={cn('press focus-ring hover:border-ring active:!scale-100 max-sm:after:absolute max-sm:after:-inset-1.5', look)}>{text}</button> : <span key={c} style={style} className={look}>{text}</span>
      })}
      <div aria-live="polite" className={cn('absolute w-max overflow-hidden rounded-xl border-2 border-deep bg-card text-[13px] shadow-sm max-sm:text-xs', at.fit)} style={{ left: `${(at.left ?? at.x) / 9}%`, top: `${at.y / 4.3}%`, transform: at.shift }}>
        <p className="bg-deep px-3 py-1.5 leading-tight font-semibold text-white">{title}</p>
        <ul className="divide-y">{rows.map((r) => <motion.li key={r.t + r.v + r.tone} variants={arrive} initial="from" animate="to" className={cn('flex justify-between gap-5 px-3 py-1.5 leading-tight font-semibold whitespace-nowrap max-sm:gap-3 max-sm:px-2.5 max-sm:py-1', r.tone && ROW[r.tone])}><span>{r.t}</span><span>{r.v}</span></motion.li>)}</ul>
      </div>
    </div>
  )
}

/** The van on its road, for the buyer. Not to scale. */
export function VanRoad() {
  const road = 'M-20 96 C 120 40, 230 128, 380 84 S 640 30, 760 78 S 930 96, 1010 60'
  return (
    <svg viewBox="0 0 1000 130" preserveAspectRatio="xMidYMid slice" className="block h-28 w-full" aria-hidden>
      <path d={road} fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="26" strokeLinecap="round" />
      <path d={road} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="10 14" />
      <motion.path d={road} fill="none" stroke="var(--chart-2)" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 0.74 }} transition={move} />
      <g transform="translate(905 58)"><circle r="15" fill="white" /><path d="M-6 6V-3L0-8 6-3V6Z" fill="var(--deep)" /></g>
      <motion.g initial={{ x: 640, opacity: 0 }} animate={{ x: 742, opacity: 1 }} transition={move}><g transform="translate(0 56)"><rect x="-27" y="-14" width="34" height="23" rx="4" fill="white" /><path d="M9-7h10l8 9v7H9z" fill="white" /><circle cx="-16" cy="11" r="5.5" fill="var(--deep)" stroke="white" strokeWidth="2.5" /><circle cx="15" cy="11" r="5.5" fill="var(--deep)" stroke="white" strokeWidth="2.5" /></g></motion.g>
    </svg>
  )
}

/** One crop, every buyer who wants it, and the centres that send it. */
export function FlowMap({ flows, buyers, note, className }: { flows: { from: CentreId; to: BuyerId; kg: number }[]; buyers: { id: BuyerId; name: string; note: string }[]; note: (c: CentreId) => string; className?: string }) {
  const live = flows.filter((f) => f.kg > 0), sends = new Set(live.map((f) => f.from))
  return (
    <div className={cn('relative overflow-hidden rounded-xl bg-map', className)}>
      <svg viewBox="0 0 900 430" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
        <Land />
        {live.map((f) => <motion.path key={f.from + f.to} d={curve(CENTRES[f.from], BUYERS[f.to])} fill="none" stroke="var(--primary)" strokeWidth="4.5" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={draw} />)}
      </svg>
      {live.map((f) => { const a = CENTRES[f.from], b = BUYERS[f.to], dx = b.x - a.x, dy = b.y - a.y; if (Math.hypot(dx, dy) < 170) return null; const x = (a.x + b.x) / 2 - dy * 0.065, y = (a.y + b.y) / 2 + dx * 0.065; return <span key={'k' + f.from + f.to} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-card px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap text-primary shadow-sm" style={{ left: `${x / 9}%`, top: `${y / 4.3}%` }}>{f.kg} kg</span> })}
      {buyers.map((b) => <span key={b.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${BUYERS[b.id].x / 9}%`, top: `${BUYERS[b.id].y / 4.3}%` }}><span className="block rounded-lg bg-deep px-2.5 py-1.5 text-[13px] leading-tight font-semibold whitespace-nowrap text-white shadow-sm">{b.name}<span className="block text-xs font-normal text-white/80 max-sm:hidden">{b.note}</span></span></span>)}
      {CENTRE_IDS.map((c) => <span key={c} style={{ left: `${CENTRES[c].x / 9}%`, top: `${CENTRES[c].y / 4.3}%` }} className={cn('absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card px-2.5 py-1.5 text-left leading-tight whitespace-nowrap shadow-sm', sends.has(c) && 'border-primary bg-primary text-primary-foreground')}><span className="block text-[13px] font-semibold">{CENTRES[c].name}</span><span className={cn('hidden text-xs sm:block', sends.has(c) ? 'text-white/85' : 'text-muted-foreground')}>{note(c)}</span></span>)}
    </div>
  )
}
