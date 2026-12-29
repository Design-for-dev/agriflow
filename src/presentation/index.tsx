import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Captions, CaptionsOff, List, Maximize, Minimize, Pause, Play, RotateCcw, SkipBack, SkipForward, Truck, Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { GUIDE } from '@/components/agri/demo'
import { enter, goTo, now, setGuide } from '@/store/store'
import { base } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { CLIPS } from './clips'
import { SOURCES } from './problems'
import SceneView, { warmUp } from './Scenes'
import { CHAPTERS, FULL, SHORT, starts, total } from './script'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const SPEEDS = [1, 1.25, 1.5, 2]
type W = Window & { __go?: boolean; __ready?: boolean; __done?: boolean }

export default function Presentation() {
  const resume = useRef(false), [q, setQ] = useSearchParams(), go = useNavigate(), still = useReducedMotion()
  const short = q.get('v') === 'short', film = q.get('export') === '1'
  const list = useMemo(() => { const l = short ? SHORT : FULL; return film ? l.slice(+(q.get('from') ?? 0), +(q.get('to') ?? l.length)) : l }, [short, film, q])
  const at = useMemo(() => starts(list), [list]), all = total(list)
  const [i, setI] = useState(() => Math.max(0, list.findIndex((s) => s.key === q.get('s')))), [beat, setBeat] = useState(0), [cap, setCap] = useState(''), [sec, setSec] = useState(0)
  const [playing, setPlaying] = useState(!still && !film), [speed, setSpeed] = useState(1), [cc, setCc] = useState(true), [panel, setPanel] = useState<'' | 'chapters' | 'sources'>(''), [full, setFull] = useState(false), [idle, setIdle] = useState(false), [ended, setEnded] = useState(false)
  const t = useRef(+(q.get('t') ?? 0)), stalled = useRef(0), video = useRef<HTMLVideoElement>(null), root = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const s = list[Math.min(i, list.length - 1)]
  // Both versions have a voice. Browsers may refuse sound until the person has pressed something.
  const voiced = !film, voice = `${import.meta.env.BASE_URL}voice/${short ? 'short' : 'full'}.m4a`, audio = useRef<HTMLAudioElement>(null), late = useRef(0), [sound, setSound] = useState(true), [blocked, setBlocked] = useState(false), loud = sound && !blocked
  const speaker = () => { if (blocked) { setBlocked(false); setSound(true) } else setSound((x) => !x) }

  /** Set the parts of the scene that depend on time. */
  const show = useCallback((n: number, time: number) => {
    const x = list[n], c = x.clip ? CLIPS[x.clip] : null, ct = time - (x.clipAt ?? 0)
    setBeat(x.beats.reduce((b, at, k) => (time >= at ? k : b), -1))
    setCap(c && ct >= -0.4 ? (c.caps.filter(([a]) => a <= Math.max(0.02, ct)).at(-1)?.[1] ?? '') : '')
    setSec(Math.floor((at[n] + time) * 4) / 4)
  }, [list, at])
  const jump = useCallback((n: number, time = 0) => { const k = Math.max(0, Math.min(list.length - 1, n)); t.current = time; stalled.current = 0; late.current = 0; setI(k); setEnded(false); show(k, time) }, [list, show])
  const seek = (to: number) => { const n = Math.max(0, at.findLastIndex((x) => x <= to)); jump(n, Math.min(to - at[n], list[n].d - 0.05)) }
  const toggle = useCallback(() => { if (ended) { jump(0); setPlaying(true) } else setPlaying((p) => !p) }, [ended, jump])
  const swap = (v: boolean) => { setQ(v ? { v: 'short' } : {}, { replace: true }); t.current = 0; setI(0); setEnded(false); setPlaying(true) }

  // The clock. It waits for a clip that is still loading, so words and pictures stay together.
  useEffect(() => {
    let raf = 0, last = performance.now()
    const tick = (ms: number) => {
      const dt = Math.min(0.1, (ms - last) / 1000); last = ms; raf = requestAnimationFrame(tick)
      const v = video.current?.dataset.clip === s.clip ? video.current : null, want = t.current - (s.clipAt ?? 0), inside = !!s.clip && want >= 0 && want < CLIPS[s.clip].d - 0.05
      let hold = false
      if (v) {
        if (v.playbackRate !== speed) v.playbackRate = speed
        if (inside && v.readyState < 3 && !v.error && stalled.current < 10) { hold = playing; stalled.current += dt }
        const pos = Math.max(0, Math.min(want, CLIPS[s.clip!].d - 0.04))
        if (inside && playing) { if (v.paused) void v.play().catch(() => {}); if (!v.seeking && Math.abs(v.currentTime - pos) > 0.3) v.currentTime = pos } else { if (!v.paused) v.pause(); if (!v.seeking && Math.abs(v.currentTime - pos) > 0.12) v.currentTime = pos }
      }
      const a = audio.current
      if (a) {
        a.muted = !sound; if (a.playbackRate !== speed) a.playbackRate = speed
        const pos = at[i] + t.current, off = a.currentTime - pos
        if (playing && !hold && !blocked) {
          if (a.paused) a.play().catch((e: Error) => { if (e.name === 'NotAllowedError') setBlocked(true) })
          if (a.readyState < 3 && sound && !a.error && late.current < 5) { hold = true; late.current += dt }
          if (!a.seeking && Math.abs(off) > 0.4) a.currentTime = pos
          else if (!hold && !a.seeking && a.readyState > 2) t.current = Math.max(0, t.current + off * 0.05)   // small drift: the picture follows the voice
        } else if (!a.paused) a.pause()
      }
      if (!playing || hold) return
      t.current += dt * speed
      if (t.current < s.d) return show(i, t.current)
      if (i + 1 < list.length) return jump(i + 1, 0)
      t.current = s.d; setPlaying(false); setEnded(true); (window as W).__done = true
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, s, i, at, list, show, jump, sound, blocked])
  useEffect(() => { const f = () => { if (document.hidden) audio.current?.pause() }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])
  useEffect(() => { show(i, t.current) }, [i, show])

  useEffect(() => warmUp(innerWidth < innerHeight), [])

  // Recording: wait until the page is told to start.
  useEffect(() => { if (!film) return; const w = window as W; w.__ready = true; const id = setInterval(() => { if (w.__go) { clearInterval(id); setPlaying(true) } }, 30); return () => clearInterval(id) }, [film])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (film || panel || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ' ' && el.tagName !== 'BUTTON') { e.preventDefault(); toggle() }
      else if (e.key === 'ArrowRight' && el.tagName !== 'INPUT') jump(i + 1)
      else if (e.key === 'ArrowLeft' && el.tagName !== 'INPUT') jump(t.current > 2 ? i : i - 1)
      else if (e.key.toLowerCase() === 'c') setCc((x) => !x)
      else if (e.key.toLowerCase() === 'm' && voiced) speaker()
      else if (e.key.toLowerCase() === 'f') void screen()
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  })
  const screen = async () => { try { await (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen()) } catch { /* The phone has no full screen. */ } }
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  useEffect(() => {
    if (!full || !playing) { setIdle(false); return }
    let id = setTimeout(() => setIdle(true), 2500)
    const wake = () => { setIdle(false); clearTimeout(id); id = setTimeout(() => setIdle(true), 2500) }
    addEventListener('pointermove', wake); addEventListener('keydown', wake); return () => { clearTimeout(id); removeEventListener('pointermove', wake); removeEventListener('keydown', wake) }
  }, [full, playing])

  // Fit the canvas to the space.
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => { const el = box.current!; const o = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); o.observe(el); return () => o.disconnect() }, [])
  const tall = !film && size.w > 0 && size.w < size.h * 0.95, W0 = tall ? 780 : 1920, H0 = tall ? 1400 : 1080, k = size.w ? Math.min(size.w / W0, size.h / H0) : 0
  const story = (g: 'a' | 'b') => { setGuide(g); const x = GUIDE[g].steps.find((y) => !y.done(now())) ?? GUIDE[g].steps[0]; if (x.day && now().day < x.day) goTo(x.day); enter(x.role); void go(x.path) }
  const ahead = list.slice(i + 1).find((x) => x.clip && x.clip !== s.clip)?.clip

  return (
    <div ref={root} className={cn('fixed inset-0 z-40 flex flex-col bg-deep text-deep-foreground', full && idle && 'cursor-none')}>
      <h1 className="sr-only">AgriFlow walkthrough</h1>
      {!film && !full && (
        <header className="flex h-14 shrink-0 items-center gap-1 px-2 md:px-4">
          <Ctl label="Back to the prototype" onClick={() => void go('/')} className="gap-2 px-3 max-sm:w-11 max-sm:px-0"><ArrowLeft /><span className="max-sm:sr-only">Prototype</span></Ctl>
          <div role="radiogroup" aria-label="Length" className="mx-auto flex rounded-full bg-white/10 p-1">{([[false, `Full, ${Math.round(total(FULL) / 60)} min`], [true, `Short, ${Math.round(total(SHORT) / 60)} min`]] as const).map(([v, l]) => <button key={l} type="button" role="radio" aria-checked={short === v} onClick={() => short !== v && swap(v)} className={cn('relative h-9 rounded-full px-3 text-sm font-semibold whitespace-nowrap sm:px-4 outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-white', short === v ? 'bg-white text-deep' : 'text-white/85 hover:text-white')}>{l}</button>)}</div>
          <Ctl label="Sources" onClick={() => { resume.current = playing; setPlaying(false); setPanel('sources') }} className="px-3">Sources</Ctl>
        </header>
      )}
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden" onClick={() => !film && s.kind !== 'end' && toggle()}>
        {k > 0 && <div className={cn('absolute overflow-hidden bg-background text-foreground', !full && !film && !tall && 'rounded-md')} style={{ width: W0, height: H0, left: (size.w - W0 * k) / 2, top: (size.h - H0 * k) / 2, transform: `scale(${k})`, transformOrigin: '0 0' }}>
          <AnimatePresence initial={false}>
            <motion.div key={`${s.key}${tall}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.22, duration: 0 } }} transition={base} className="absolute inset-0">
              <SceneView s={s} beat={beat} cap={cap} tall={tall} captions={cc} video={(el) => { if (el) video.current = el }} actions={film ? undefined : (['a', 'b'] as const).map((g) => <button key={g} type="button" onClick={() => story(g)} className={cn('h-20 rounded-2xl px-9 text-[30px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white', g === 'a' ? 'bg-white text-deep hover:bg-leaf-soft' : 'border-2 border-white/60 text-white hover:bg-white/15')}>{g === 'a' ? 'Follow a new order' : 'See a shortage solved'}</button>)} />
            </motion.div>
          </AnimatePresence>
        </div>}
        {ahead && <video key={ahead} src={`${import.meta.env.BASE_URL}clips/${ahead}.mp4`} preload="auto" muted className="hidden" />}
        {voiced && <audio key={voice} ref={audio} src={voice} preload="auto" />}
        {voiced && blocked && playing && <Button type="button" onClick={(e) => { e.stopPropagation(); setBlocked(false); setSound(true) }} className="absolute bottom-5 left-1/2 h-12 -translate-x-1/2 gap-2 rounded-full bg-white px-6 text-base font-semibold text-deep shadow-lg hover:bg-leaf-soft [&_svg]:size-5"><Volume2 />Turn on sound</Button>}
      </div>
      {!film && (
        <footer className={cn('shrink-0 px-3 pb-3 transition-opacity duration-(--dur-base) md:px-5', full && 'absolute inset-x-0 bottom-0 bg-linear-to-t from-deep to-deep/80', full && idle && 'pointer-events-none opacity-0')}>
          <Route list={list} at={at} all={all} pos={sec} onSeek={seek} name={`${s.name}, ${clock(sec)} of ${clock(all)}`} />
          <div className="flex items-center gap-1">
            <Ctl label={ended ? 'Play again' : playing ? 'Pause' : 'Play'} onClick={toggle}>{ended ? <RotateCcw /> : playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}</Ctl>
            <Ctl label="Previous scene" onClick={() => jump(i - 1)} disabled={!i}><SkipBack className="fill-current" /></Ctl>
            <Ctl label="Next scene" onClick={() => jump(i + 1)} disabled={i === list.length - 1}><SkipForward className="fill-current" /></Ctl>
            <span className="ml-1 shrink-0 text-sm tabular-nums">{clock(sec)} <span className={cn('text-white/75', voiced && 'max-[430px]:hidden')}>/ {clock(all)}</span></span>
            <span className="ml-4 min-w-0 flex-1 truncate text-sm font-medium max-md:hidden">{CHAPTERS[s.ch].title}</span><span className="flex-1 md:hidden" />
            <Ctl label={`Speed, now ${speed} times`} onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} className="w-14 tabular-nums max-sm:hidden">{speed}×</Ctl>
            {voiced && <Ctl label={loud ? 'Turn sound off' : 'Turn sound on'} onClick={speaker}>{loud ? <Volume2 /> : <VolumeX />}</Ctl>}
            <Ctl label={cc ? 'Hide captions' : 'Show captions'} aria-pressed={cc} onClick={() => setCc(!cc)}>{cc ? <Captions /> : <CaptionsOff />}</Ctl>
            <Ctl label="Chapters" onClick={() => setPanel('chapters')} className="gap-2 px-3 max-sm:w-11 max-sm:px-0"><List /><span className="max-sm:sr-only">Chapters</span></Ctl>
            {document.fullscreenEnabled && <Ctl label={full ? 'Leave full screen' : 'Full screen'} onClick={() => void screen()} className="max-sm:hidden">{full ? <Minimize /> : <Maximize />}</Ctl>}
          </div>
        </footer>
      )}
      <Sheet open={!!panel} onOpenChange={(o) => { if (o) return; if (panel === 'sources' && resume.current) setPlaying(true); setPanel('') }}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
          {panel === 'sources' ? <>
            <SheetHeader className="p-5 pb-2"><SheetTitle className="text-xl">Sources</SheetTitle><SheetDescription>These studies are about other groups and years. They show the problem exists. They aren’t AgriFlow’s own numbers.</SheetDescription></SheetHeader>
            <ul className="divide-y px-5 pb-8">{SOURCES.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer" className="focus-ring block rounded py-3.5 font-medium text-primary hover:underline">{x.t}</a></li>)}</ul>
          </> : <>
            <SheetHeader className="p-5 pb-2"><SheetTitle className="text-xl">Chapters</SheetTitle><SheetDescription className="sr-only">Choose a part to watch</SheetDescription></SheetHeader>
            <ol className="px-3 pb-8">{CHAPTERS.map((c, ch) => { const own = list.map((x, n) => [x, n] as const).filter(([x]) => x.ch === ch); return own.length > 0 && <li key={c.title} className="mb-4"><p className="flex justify-between px-2 py-1.5 font-semibold"><span>{c.title}</span><span className="text-sm font-normal text-muted-foreground tabular-nums">{clock(at[own[0][1]])}</span></p><ul>{own.map(([x, n]) => <li key={x.key}><button type="button" ref={(el) => { if (n === i) el?.scrollIntoView({ block: 'center' }) }} aria-current={n === i} onClick={() => { jump(n); setPlaying(true); setPanel('') }} className={cn('focus-ring flex min-h-11 w-full items-center rounded-lg px-2 text-left text-[15px] hover:bg-muted', n === i ? 'bg-leaf-soft font-semibold text-primary' : 'text-muted-foreground')}>{x.kind === 'chapter' ? 'Start of this part' : x.name}</button></li>)}</ul></li> })}</ol>
          </>}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Ctl({ label, className, ...p }: { label: string; className?: string } & React.ComponentProps<typeof Button>) {
  return <Button type="button" variant="ghost" aria-label={label} title={label} className={cn('h-11 min-w-11 shrink-0 px-0 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white disabled:text-white/60 [&_svg]:size-5', className)} {...p} />
}

/** The progress bar is the road. The van is where you are, and each stop is a chapter. */
function Route({ list, at, all, pos, name, onSeek }: { list: typeof FULL; at: number[]; all: number; pos: number; name: string; onSeek: (s: number) => void }) {
  const [hover, setHover] = useState<number | null>(null), pc = (n: number) => `${(n / all) * 100}%`
  const stops = list.map((s, n) => [s.ch, at[n]] as const).filter(([c], n) => n === 0 || list[n - 1].ch !== c)
  const tip = hover == null ? null : list[at.findLastIndex((x) => x <= hover)]
  return (
    <div className="relative mx-4 h-11">
      <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-white/20" />
      <div className="absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-leaf" style={{ width: pc(pos) }} />
      {stops.map(([c, s]) => <span key={c} className={cn('absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-[3px] border-deep', s <= pos ? 'bg-leaf' : 'bg-white')} style={{ left: pc(s) }} />)}
      <span className="pointer-events-none absolute top-1/2 grid size-8 -translate-1/2 place-items-center rounded-full bg-white text-deep" style={{ left: pc(pos) }}><Truck className="size-[18px]" /></span>
      <input type="range" min={0} max={Math.floor(all)} step={1} value={Math.floor(pos)} aria-label="Position" aria-valuetext={name} onChange={(e) => onSeek(+e.target.value)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (e.pointerType === 'mouse') setHover(Math.max(0, Math.min(all - 0.1, ((e.clientX - r.left) / r.width) * all))) }} onPointerLeave={() => setHover(null)} className="peer absolute inset-0 size-full cursor-pointer opacity-0" />
      <span className="pointer-events-none absolute top-1/2 hidden size-10 -translate-1/2 rounded-full ring-2 ring-white peer-focus-visible:block" style={{ left: pc(pos) }} />
      {tip && hover != null && <span className="pointer-events-none absolute bottom-10 z-10 -translate-x-1/2 rounded-lg bg-white px-3 py-1.5 text-sm font-medium whitespace-nowrap text-deep shadow-lg" style={{ left: `clamp(110px, ${pc(hover)}, calc(100% - 110px))` }}>{tip.kind === 'chapter' ? CHAPTERS[tip.ch].title : tip.name}</span>}
    </div>
  )
}
