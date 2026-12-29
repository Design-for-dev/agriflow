import type { CSSProperties, ReactNode, Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, ArrowUp, Check, CircleDashed, CircleHelp, Clock3, Truck } from 'lucide-react'
import { FACE, PHOTO } from '@/data/images'
import { Mark } from '@/components/agri/shell'
import { cn } from '@/lib/utils'
import { draw, slow, swap } from '@/lib/motion'
import { CLIPS } from './clips'
import { GROWERS, P, PROBLEMS, STATUS, type Side, type Status } from './problems'
import { BUSINESS, CHAPTERS, INSIGHTS, MEASURES, STORY_A, STORY_B, TESTS, VOICES, type Scene } from './script'

/** Everything here is drawn on a fixed canvas and scaled to fit: 1920 by 1080, or 780 by 1400 on a tall screen. */
export interface SceneProps { s: Scene; beat: number; cap: string; tall: boolean; captions: boolean; video: Ref<HTMLVideoElement>; actions?: ReactNode }

/** Keeps “co-op” and amounts such as “30 kg” on one line. */
const keep = (t: string) => t.replace(/co-op/gi, (x) => x.replace('-', '-\u2060')).replace(/(\d) (kg|to|days|hours|kilo|lakh)\b/g, '$1\u00a0$2').replace(/Rs /g, 'Rs\u00a0')
const src = (f: string) => `${import.meta.env.BASE_URL}clips/${f}`
/** Each part keeps its place from the start, so nothing jumps when it appears. */
function At({ on, children, className }: { on: boolean; children: ReactNode; className?: string }) {
  return <motion.div initial={false} animate={{ opacity: on ? 1 : 0, y: on ? 0 : 8 }} transition={slow} aria-hidden={!on} className={className}>{children}</motion.div>
}
const faceSrc = (who: string) => (who === 'XYZ' ? PHOTO.shelves(240, 240) : FACE[who](240, 240))
/** Load the pictures before their scene comes up. */
export function warmUp(tall: boolean) {
  for (const u of [...new Set(PROBLEMS.map((p) => faceSrc(p.face))), tall ? PHOTO.fields(1100, 1900) : PHOTO.fields(1920, 1080)]) new Image().src = u
}
function Face({ who, className }: { who: string; className?: string }) {
  return <img src={faceSrc(who)} alt="" className={cn('shrink-0 rounded-full bg-leaf-soft object-cover', className)} />
}
function Dir({ to, className }: { to: 'up' | 'down'; className?: string }) {
  const I = to === 'up' ? ArrowUp : ArrowDown
  return <span className={cn('grid size-11 shrink-0 place-items-center rounded-full bg-leaf-soft text-primary', className)}><I className="size-6" strokeWidth={2.5} aria-label={to === 'up' ? 'Should go up' : 'Should go down'} /></span>
}

/** The clip in its frame. The phone gets a phone, the laptop gets a plain window. */
function Screen({ clip, video, style, className }: { clip: string; video: Ref<HTMLVideoElement>; style: CSSProperties; className?: string }) {
  const phone = CLIPS[clip].phone
  return (
    <div style={style} className={cn('shrink-0 overflow-hidden bg-card shadow-2xl shadow-deep/20', phone ? 'rounded-[44px] ring-[10px] ring-phone' : 'rounded-[18px] ring-1 ring-deep/10', className)}>
      <video ref={video} data-clip={clip} src={src(`${clip}.mp4`)} poster={src(`${clip}.jpg`)} muted playsInline preload="auto" className="block size-full object-cover" />
    </div>
  )
}
function Caption({ text, className }: { text: string; className?: string }) {
  return <div className={cn('grid', className)}><AnimatePresence initial={false}><motion.p key={text} {...swap} className="[grid-area:1/1] text-balance">{keep(text)}</motion.p></AnimatePresence></div>
}

/** The road from the field to the shop. The van stops at each chapter. */
const roadY = (x: number, w: number) => 46 + Math.sin((x / w) * Math.PI * 5) * 20
export function Road({ from, to, stops, width }: { from: number; to: number; stops: number; width: number }) {
  const pts = Array.from({ length: 121 }, (_, i) => { const x = 40 + ((width - 80) * i) / 120; return `${x.toFixed(1)},${roadY(x, width).toFixed(1)}` }).join(' ')
  const at = (k: number) => 40 + ((width - 80) * k) / (stops - 1), path = Array.from({ length: 13 }, (_, i) => at(from + ((to - from) * i) / 12))
  return (
    <svg viewBox={`0 0 ${width} 100`} width={width} height={100} aria-hidden="true" className="overflow-visible">
      <polyline points={pts} fill="none" className="stroke-white/15" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pts} fill="none" className="stroke-white/45" strokeWidth={2} strokeDasharray="14 14" />
      {Array.from({ length: stops }, (_, i) => <circle key={i} cx={at(i)} cy={roadY(at(i), width)} r={8} className={i <= from || i === to ? 'fill-leaf' : 'fill-white/40'} />)}
      <motion.g initial={{ x: path[0], y: roadY(path[0], width) }} animate={{ x: path, y: path.map((x) => roadY(x, width)) }} transition={{ ...draw, duration: 1.6, delay: 0.3 }}><circle r={30} className="fill-white" /><g transform="translate(-17 -17)"><Truck width={34} height={34} className="text-deep" /></g></motion.g>
    </svg>
  )
}

const MARKS: Record<Status, { icon: typeof Check; cls: string }> = {
  solved: { icon: Check, cls: 'bg-primary text-white' }, last: { icon: Check, cls: 'bg-primary text-white' }, part: { icon: CircleDashed, cls: 'bg-warn-soft text-warn' }, open: { icon: CircleHelp, cls: 'bg-bad-soft text-bad' }, later: { icon: Clock3, cls: 'bg-muted text-muted-foreground' },
}
function StatusMark({ st, className }: { st: Status; className?: string }) {
  const m = MARKS[st]
  return <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', m.cls, className)}><m.icon className="size-[60%]" strokeWidth={2.75} aria-label={STATUS[st]} /></span>
}

export default function SceneView(p: SceneProps) {
  switch (p.s.kind) {
    case 'title': return <Title {...p} />
    case 'question': return <Question {...p} />
    case 'chart': return <Growers {...p} />
    case 'voices': return <Voices {...p} />
    case 'insights': return <Insights {...p} />
    case 'chapter': return <Chapter {...p} />
    case 'story': return <Story {...p} />
    case 'problem': return <ProblemScene {...p} />
    case 'grid': return <Grid {...p} />
    case 'later': return <Later {...p} />
    case 'measure': return <Measure {...p} />
    case 'business': return <Business {...p} />
    case 'next': return <Next {...p} />
    case 'end': return <End {...p} />
  }
}

const H = ({ tall, children, className }: { tall: boolean; children: ReactNode; className?: string }) => <h2 className={cn('font-semibold tracking-[-0.02em] text-balance', tall ? 'text-[52px] leading-[1.08]' : 'text-[64px] leading-[1.05]', className)}>{children}</h2>
const pad = (tall: boolean) => (tall ? 'px-14 py-16' : 'px-28 py-24')

function Photo({ tall, children }: { tall: boolean; children: ReactNode }) {
  return <div className="relative isolate flex size-full flex-col justify-end overflow-hidden bg-deep text-white"><img src={tall ? PHOTO.fields(1100, 1900) : PHOTO.fields(1920, 1080)} alt="" className="absolute inset-0 -z-10 size-full object-cover" /><div className={cn('absolute inset-0 -z-10', tall ? 'bg-linear-to-t from-deep via-deep/75 to-deep/10' : 'bg-linear-to-r from-deep via-deep/70 to-transparent')} />{children}</div>
}
function Title({ tall }: SceneProps) {
  return <Photo tall={tall}><div className={cn(pad(tall), !tall && 'max-w-[1240px]')}><span className="mb-10 flex items-center gap-5 text-[40px] font-semibold tracking-tight"><Mark className="size-16" />AgriFlow</span><p className={cn('font-semibold tracking-[-0.03em] text-balance', tall ? 'text-[80px] leading-[1.02]' : 'text-[116px] leading-[0.98]')}>One order everyone can trust, from field to shop</p></div></Photo>
}
function Question({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center gap-16 bg-background', pad(tall))}>
      <H tall={tall} className={tall ? 'text-[60px] leading-[1.1]' : 'max-w-[1560px] text-[88px] leading-[1.04]'}>{keep('How might we help farmers, co-op managers and buyers keep their promises to each other when supply changes after an order is confirmed?')}</H>
      <At on={beat >= 1} className="flex gap-12">{VOICES.slice().reverse().map((v) => <div key={v.who} className={cn('flex items-center gap-5', tall && 'flex-col text-center')}><Face who={v.face} className="size-24" /><p className="text-[30px] leading-tight font-medium">{v.who}</p></div>)}</At>
    </div>
  )
}
function Growers({ tall, beat }: SceneProps) {
  const max = tall ? 440 : 940, bar = (n: number | undefined, cls: string) => <div className="flex h-7 items-center gap-3">{n == null ? <span className="text-[22px] text-muted-foreground">No figure</span> : <><motion.span initial={{ width: 0 }} animate={{ width: beat >= 1 ? (max * n) / 100 : 0 }} transition={{ ...draw, duration: 0.7 }} className={cn('block h-full rounded-r-[4px]', cls)} /><At on={beat >= 1} className="text-[24px] font-semibold tabular-nums">{n}%</At></>}</div>
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <H tall={tall}>What vegetable growers named as a problem</H>
      <div className={cn('mt-8 flex flex-wrap gap-x-10 gap-y-2 text-[26px]', tall && 'text-[24px]')}><span className="flex items-center gap-3"><i className="size-5 rounded-[4px] bg-chart-1" />Tomato growers, Karnataka, 2020</span><span className="flex items-center gap-3"><i className="size-5 rounded-[4px] bg-chart-2" />Vegetable growers, Gwalior, 2017</span></div>
      <div className="mt-10 flex flex-col gap-7">{GROWERS.map((g) => <div key={g.label} className={cn('grid', tall ? 'gap-2' : 'grid-cols-[480px_1fr] items-center gap-8')}><p className="text-[32px] font-medium">{g.label}</p><div className="flex flex-col gap-0.5 border-l-2 border-border">{bar(g.karnataka, 'bg-chart-1')}{bar(g.gwalior, 'bg-chart-2')}</div></div>)}</div>
      <p className="mt-10 max-w-[1500px] text-[26px] text-muted-foreground">120 growers in each study. We used published studies, company reports and app reviews. We haven’t interviewed users yet.</p>
    </div>
  )
}
function Voices({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <H tall={tall}>One broken promise, seen from three sides</H>
      <ul className={cn('mt-16 grid', tall ? 'gap-12' : 'grid-cols-3 gap-16')}>{VOICES.map((v, i) => <li key={v.who}><At on={beat >= i + 1} className={cn('flex gap-7', tall ? 'items-start' : 'flex-col')}><Face who={v.face} className={tall ? 'size-24' : 'size-36'} /><div><p className={cn('font-medium text-balance', tall ? 'text-[38px] leading-[1.18]' : 'min-h-[160px] text-[44px] leading-[1.18]')}>{keep(v.say)}</p><p className="mt-3 text-[28px] text-muted-foreground">{v.who}</p></div></At></li>)}</ul>
      <At on={beat >= 4} className="mt-16"><p className="text-[26px] text-muted-foreground">Our summary of the research, not interview quotes.</p></At>
    </div>
  )
}
function Insights({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <H tall={tall}>What we learned, and what it changed</H>
      <ul className={cn('mt-10', tall ? 'space-y-6' : 'divide-y')}>{INSIGHTS.map(([a, b], i) => <li key={a}><At on={beat >= i} className={cn('grid', tall ? 'gap-1' : 'grid-cols-[1fr_680px] items-center gap-16 py-[22px]')}><p className={tall ? 'text-[29px] leading-snug font-medium' : 'text-[32px] leading-snug'}>{keep(a)}</p><p className={cn('flex items-start gap-4 font-semibold text-primary', tall ? 'text-[27px] leading-snug' : 'text-[32px] leading-snug')}><Check className="mt-1 size-8 shrink-0" strokeWidth={2.5} aria-hidden="true" />{keep(b)}</p></At></li>)}</ul>
    </div>
  )
}
function Chapter({ s, tall, beat }: SceneProps) {
  const c = CHAPTERS[s.ch], face = c.side === 'farmer' ? 'Suresh' : c.side === 'coop' ? 'Meera' : 'XYZ'
  return (
    <div className={cn('flex size-full flex-col justify-between bg-deep text-deep-foreground', pad(tall))}>
      <div className={cn('grid flex-1 content-center', !tall && c.ids ? 'grid-cols-[1fr_720px] items-center gap-20' : 'gap-12')}>
        <div>{c.side && <Face who={face} className="mb-10 size-36" />}<h2 className={cn('font-semibold tracking-[-0.03em] text-balance', tall ? 'text-[80px] leading-[1.02]' : 'text-[112px] leading-[0.98]')}>{c.title}</h2><p className={cn('mt-7 max-w-[1100px] text-balance text-white/85', tall ? 'text-[34px] leading-snug' : 'text-[42px] leading-[1.25]')}>{c.side ? keep(`“${c.line}”`) : keep(c.line)}</p></div>
        {c.ids && <At on={beat >= 1}><ul className={tall ? 'space-y-3' : 'space-y-5'}>{c.ids.map((id) => <li key={id} className={cn('flex items-center gap-5 font-medium', tall ? 'text-[29px]' : 'text-[34px]')}><StatusMark st="solved" className="size-9 bg-white text-deep" />{keep(P[id].title)}</li>)}</ul></At>}
      </div>
      <Road from={s.ch - 1} to={s.ch} stops={CHAPTERS.length} width={tall ? 668 : 1696} />
    </div>
  )
}
/** Problem on the left, the working screen on the right. The same place every time. */
function Split({ s, tall, beat, cap, captions, video, left, head, foot }: SceneProps & { left: ReactNode; head?: string; foot?: ReactNode }) {
  const phone = CLIPS[s.clip!].phone, big = s.kind === 'story'
  if (tall) return (
    <div className="flex size-full flex-col bg-background">
      <div className="flex h-[374px] flex-col justify-center px-12">{left}</div>
      <div className={cn('flex h-[636px] shrink-0 items-center justify-center bg-stage px-8', phone ? 'gap-10' : 'flex-col gap-5')}>
        {!phone && head && <At on={beat >= 1}><p className="px-4 text-center text-[30px] leading-[1.3] font-semibold text-balance">{keep(head)}</p></At>}
        <Screen clip={s.clip!} video={video} style={phone ? { width: 272, height: 558 } : { width: 640, height: 400 }} className={phone ? 'rounded-[34px] ring-8' : ''} />
        {phone ? <div className="w-[370px]">{head && <At on={beat >= 1}><p className="mb-6 text-[33px] leading-snug font-semibold text-balance">{keep(head)}</p></At>}{captions && <Caption text={cap} className="min-h-[190px] text-[29px] leading-snug" />}</div> : captions && <Caption text={cap} className="min-h-[76px] text-center text-[28px] leading-snug" />}
      </div>
      <div className="flex flex-1 flex-col justify-center px-12">{foot}</div>
    </div>
  )
  return (
    <div className="grid size-full bg-background" style={{ gridTemplateColumns: big ? '500px 1fr' : '640px 1fr' }}>
      <div className={cn('flex flex-col justify-between py-20 pr-12', big ? 'pl-16' : 'pl-20')}><div>{left}</div>{foot}</div>
      <div className={cn('flex items-center justify-center bg-stage', phone ? 'gap-24' : 'flex-col gap-8')}>
        {!phone && head && <At on={beat >= 1}><p className="max-w-[1100px] text-center text-[38px] leading-[1.2] font-semibold text-balance">{keep(head)}</p></At>}
        <Screen clip={s.clip!} video={video} style={phone ? { width: 449, height: 920 } : big ? { width: 1328, height: 830 } : { width: 1152, height: 720 }} />
        {phone ? <div className={big ? 'w-[600px]' : 'w-[520px]'}>{head && <At on={beat >= 1}><p className="mb-10 text-[46px] leading-[1.15] font-semibold tracking-[-0.01em] text-balance">{keep(head)}</p></At>}{captions && <Caption text={cap} className={cn('min-h-[180px]', big ? 'text-[44px] leading-[1.25] font-medium' : 'text-[36px] leading-[1.3]')} />}</div> : captions && <Caption text={cap} className="min-h-[52px] text-center text-[36px] leading-[1.3]" />}
      </div>
    </div>
  )
}
function Story(p: SceneProps) {
  const { s, tall } = p, st = s.step!, list = STORY_A.includes(st) ? STORY_A : STORY_B, n = list.indexOf(st)
  return <Split {...p} left={<div><div className="flex items-center gap-5"><Face who={st.face} className={tall ? 'size-24' : 'size-28'} /><div><p className="text-[32px] leading-tight font-semibold">{st.who}</p><p className="text-[26px] text-muted-foreground">{st.role}</p></div></div><h2 className={cn('mt-9 font-semibold tracking-[-0.02em] text-balance', tall ? 'text-[56px] leading-[1.05]' : 'text-[60px] leading-[1.05]')}>{st.title}</h2><p className="mt-5 text-[30px] text-muted-foreground">{st.when}</p></div>}
    foot={<ol className={tall ? 'grid grid-cols-2 gap-x-6 gap-y-4' : 'space-y-3.5'}>{list.map((x, i) => <li key={x.clip} aria-current={i === n ? 'step' : undefined} className={cn('flex items-center gap-4 text-[25px] leading-tight', i === n ? 'font-semibold' : i < n ? 'text-foreground' : 'text-muted-foreground')}><span className={cn('grid size-7 shrink-0 place-items-center rounded-full', i < n ? 'bg-primary text-white' : i === n ? 'ring-[7px] ring-primary ring-inset' : 'ring-2 ring-border ring-inset')}>{i < n && <Check className="size-4" strokeWidth={3} />}</span>{x.title}</li>)}</ol>} />
}
function ProblemScene(p: SceneProps) {
  const { s, tall, beat } = p, x = P[s.pid!], missing = x.missing
  const row = tall ? 'text-[29px] leading-[1.25]' : 'text-[30px] leading-[1.25]', label = 'mb-1 text-[23px] text-muted-foreground'
  return <Split {...p} head={x.answer} cap={beat >= 1 ? p.cap : ''}
    left={<div><div className="flex items-center gap-5"><Face who={x.face} className={tall ? 'size-20' : 'size-24'} /><div><p className="text-[30px] leading-tight font-semibold">{x.name}</p><p className="text-[25px] text-muted-foreground">{x.role}</p></div></div><h2 className={cn('font-semibold tracking-[-0.02em] text-balance', tall ? 'mt-6 text-[52px] leading-[1.05]' : 'mt-9 text-[60px] leading-[1.05]')}>{keep(x.title)}</h2><p className={cn('mt-5 text-muted-foreground', tall ? 'text-[27px] leading-[1.3]' : 'text-[29px] leading-[1.35]')}>{keep(x.evidence)}</p></div>}
    foot={<div className={tall ? 'space-y-4' : 'space-y-7'}><At on={beat >= 2}><p className={label}>We would measure</p><div className="flex items-start gap-4"><p className={cn('flex-1 font-semibold', row)}>{keep(x.measure)}</p><Dir to={x.dir} className="-mt-1" /></div></At><At on={beat >= 3}><p className={label}>It could mean</p><p className={row}>{keep(x.effect)}</p></At>{missing && <At on={beat >= 4}><p className="mb-1 flex items-center gap-2.5 text-[23px] font-semibold text-warn">{x.status === 'open' ? <CircleHelp className="size-6" /> : <CircleDashed className="size-6" />}{x.status === 'open' ? 'Still open' : 'Still missing'}</p><p className={row}>{keep(missing)}</p></At>}</div>} />
}
const SIDES: [Side, string][] = [['farmer', 'Farmers'], ['coop', 'The co-op'], ['buyer', 'Buyers']]
function Grid({ tall, beat }: SceneProps) {
  const n = (...st: Status[]) => PROBLEMS.filter((x) => st.includes(x.status)).length
  const key: [Status, string][] = [['solved', `${n('solved', 'last')} handled on screen`], ['part', `${n('part')} partly`], ['open', `${n('open')} still open`], ['later', `${n('later')} left for later`]]
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', tall ? 'px-10 py-10' : pad(tall))}>
      <H tall={tall}>All 38 problems</H>
      <div className={cn('mt-6 flex flex-wrap', tall ? 'gap-x-7 gap-y-2 text-[24px]' : 'gap-x-10 text-[28px]')}>{key.map(([st, t]) => <span key={st} className="flex items-center gap-3"><StatusMark st={st} />{t}</span>)}</div>
      <At on={beat >= 1} className={cn('grid', tall ? 'mt-7 grid-cols-2 gap-x-6 gap-y-6' : 'mt-11 grid-cols-3 gap-14')}>{SIDES.map(([id, t]) => <div key={id}><h3 className={cn('font-semibold', tall ? 'mb-2 text-[27px]' : 'mb-5 text-[32px]')}>{t}</h3><ul className={tall ? 'space-y-1.5' : 'space-y-2.5'}>{PROBLEMS.filter((x) => x.side === id).map((x) => <li key={x.id} className={cn('flex items-center gap-3', tall ? 'text-[21px] leading-tight' : 'text-[26px] leading-tight')}><StatusMark st={x.status} className={tall ? 'size-6' : ''} />{x.title}</li>)}</ul></div>)}</At>
      <p className={cn('text-muted-foreground', tall ? 'mt-6 text-[22px]' : 'mt-9 text-[26px]')}>“Handled” means a screen deals with it. Nobody has tested it with real users yet.</p>
    </div>
  )
}
function Later({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <H tall={tall}>Left for later, on purpose</H>
      <At on={beat >= 1} className={cn('mt-16 grid', tall ? 'gap-16' : 'grid-cols-2 gap-24')}>{PROBLEMS.filter((x) => x.status === 'later').map((x) => <div key={x.id}><StatusMark st="later" className="mb-7 size-16" /><h3 className="text-[44px] leading-tight font-semibold">{x.title}</h3><p className="mt-4 text-[34px] leading-snug">{x.missing}</p><p className="mt-7 text-[28px] text-muted-foreground">{x.id === 'pb13' ? 'We would measure the time to place a usual order. Making it shorter could mean more frequent orders.' : 'It could be a large next market.'}</p></div>)}</At>
    </div>
  )
}
function Measure({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <p className="text-[32px] text-muted-foreground">The one number that matters most</p>
      <h2 className={cn('mt-4 font-semibold tracking-[-0.03em] text-balance', tall ? 'text-[68px] leading-[1.03]' : 'max-w-[1500px] text-[104px] leading-[1]')}>Orders delivered as last agreed with the buyer</h2>
      <At on={beat >= 1} className={cn('mt-14 grid', tall ? 'gap-5' : 'grid-cols-2 gap-x-20 gap-y-7')}>{MEASURES.map(([t, d]) => <div key={t} className="flex items-center gap-5"><Dir to={d} /><p className={tall ? 'text-[29px] leading-snug' : 'text-[33px] leading-snug'}>{keep(t)}</p></div>)}</At>
      <At on={beat >= 2} className="mt-14"><p className="max-w-[1500px] text-[28px] leading-snug text-muted-foreground">There are no targets yet. We don’t know the co-op’s numbers today, so the first step is to record them. More shortages reported early may be a good sign: farmers trust the system enough to say so.</p></At>
    </div>
  )
}
function Business({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <H tall={tall}>What it could do for the business</H>
      <ul className={cn('mt-12', tall ? 'space-y-9' : 'divide-y')}>{BUSINESS.map(([a, b], i) => <li key={a}><At on={beat >= i} className={cn('grid', tall ? 'gap-2' : 'grid-cols-[640px_1fr] items-baseline gap-16 py-9')}><p className={cn('font-semibold', tall ? 'text-[38px] leading-tight' : 'text-[42px] leading-tight')}>{keep(a)}</p><p className={tall ? 'text-[30px] leading-snug' : 'text-[34px] leading-snug'}>{keep(b)}</p></At></li>)}</ul>
      <At on={beat >= 4} className="mt-12"><p className="text-[28px] text-muted-foreground">These amounts come from the example story in the prototype. They show the idea, not a forecast.</p></At>
    </div>
  )
}
function Next({ tall, beat }: SceneProps) {
  return (
    <div className={cn('flex size-full flex-col justify-center bg-background', pad(tall))}>
      <H tall={tall}>What to test first</H>
      <ol className={cn('mt-12', tall ? 'space-y-8' : 'divide-y')}>{TESTS.map(([a, b], i) => <li key={a}><At on={beat >= i} className={cn('grid', tall ? 'gap-2' : 'grid-cols-[760px_1fr] items-baseline gap-16 py-7')}><p className={cn('font-semibold', tall ? 'text-[33px] leading-tight' : 'text-[35px] leading-tight')}>{keep(a)}</p><p className={tall ? 'text-[28px] leading-snug text-muted-foreground' : 'text-[31px] leading-snug text-muted-foreground'}>{keep(b)}</p></At></li>)}</ol>
    </div>
  )
}
function End({ tall, actions }: SceneProps) {
  return <Photo tall={tall}><div className={cn(pad(tall), !tall && 'max-w-[1240px]')}><h2 className={cn('font-semibold tracking-[-0.03em] text-balance', tall ? 'text-[80px] leading-[1.02]' : 'text-[116px] leading-[0.98]')}>Every screen you saw works. Try it yourself.</h2>{actions ? <div className="mt-12 flex flex-wrap gap-5">{actions}</div> : <p className="mt-8 text-[36px] text-white/85">Open the AgriFlow prototype and follow an order.</p>}<p className="mt-12 max-w-[1100px] text-[26px] leading-snug text-white/80">People, companies, prices and amounts are made up. Nothing has been tested with real users yet. Photos are from Unsplash.</p></div></Photo>
}
