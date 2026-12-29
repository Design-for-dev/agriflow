import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Mic, Send, type LucideIcon } from 'lucide-react'
import { FN, FX, QS, locDay, say } from '@/data/farmer'
import { PhoneSheet } from '@/components/agri/shell'
import { KgStepper } from '@/components/agri/bits'
import { arrive } from '@/lib/motion'
import { speak, stopSpeaking } from '@/lib/speak'
import { clock, inr } from '@/lib/format'
import { chatAnswer, chatAsk, chatKg, chatNext, chatOpen, useApp } from '@/store/store'
import { openQuestion, tomatoLoad } from '@/store/chat'
import type { ChatItem, Data } from '@/store/types'
import { Card, ICONS } from './cards'
import { PlayButton, useWords } from './index'
import { cn } from '@/lib/utils'

const text = (i: ChatItem, l: 0 | 1 | 2): string => {
  if (i.t === 'day') return locDay(i.d, l)
  if (i.t === 'me') { const r = FN[i.n]?.[1][i.j]; return r ? String(r[1 + l]).replace(/\{kg\}/g, String(i.v.kg)).replace(/\{s\}/g, String(i.v.s ?? 33)) : '' }
  if (i.t === 'ask') return i.free?.[l] ?? (QS.find((q) => q[0] === i.q)?.[1 + l] as string) ?? ''
  return i.free?.[l] ?? say(i.n, l, i.v)
}
const VOICE = ['voice2', 'voice4', 'voiceP', 'issV']
/** Where a question leads, from what is really true now. */
export function askTarget(d: Data, q: string): [string, Record<string, string | number>] {
  const load = tomatoLoad(d), paid = d.day >= 18
  if (q === 'money') return [paid ? (d.cash.lateFarm ? 'q_m3' : 'q_m2') : load ? 'q_m1' : 'q_m0', {}]
  if (q === 'van') {
    if (d.day <= 14 && !load) return [d.tiles['suresh-late'] ? 'q_van9' : 'q_van', {}]
    const o = Object.values(d.orders).find((x) => x.collected == null && x.accepted && x.farms.some((f) => f.farm === 'Suresh' && f.ans === 'yes'))
    return o ? ['q_vanx', { day: o.pick ?? o.deliver - 1 }] : ['q_vanno', {}]
  }
  return [q === 'sell' ? 'q_sell' : 'q_else', {}]
}
interface Choice { t: string; icon?: LucideIcon; tone?: string; onPick: () => void }
const TONE: Record<string, string> = { yes: 'border-primary bg-primary text-white', no: 'border-bad bg-bad text-white', undo: 'min-h-11 border-transparent bg-transparent text-base text-muted-foreground' }
/** The answers sit side by side, so the question above stays in view. With three long ones, the icon goes on top of the words. */
function Answers({ items, className }: { items: Choice[]; className?: string }) {
  const tall = items.length > 2 && items.some((x) => x.t.length > 5)
  return <div className={cn('grid auto-cols-fr grid-flow-col gap-2', className)}>{items.map(({ t, icon: I, tone = '', onPick }, j) => <button key={j} type="button" onClick={onPick} className={cn('press focus-ring flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-2xl border-2 border-input bg-card px-2.5 py-1.5 text-left text-lg leading-tight font-semibold', tall && 'flex-col gap-1 px-1.5 text-center text-base leading-tight', TONE[tone])}>{I && <I className="size-6 shrink-0" strokeWidth={2.6} />}{t}</button>)}</div>
}
export function AskBar({ onAnswer }: { onAnswer?: boolean }) {
  const d = useApp(), { l, L } = useWords(), [open, set] = useState(false), [mic, setMic] = useState(false)
  const q = onAnswer ? openQuestion(d.chat.items) : undefined, R = q ? FN[q.n][1] : [], real = R.length > 0 && R[0][0] !== 'undo' && !VOICE.includes(q!.n)
  const ask = (k: string) => { const [to, v] = askTarget(d, k); set(false); setMic(false); chatAsk(k, to, v); if (!onAnswer) location.hash = '#/farmer' }
  const qs = QS.map((x) => <button key={x[0]} type="button" onClick={() => ask(x[0])} className="press focus-ring min-h-14 w-full rounded-2xl border-2 border-input bg-card px-4 py-3 text-left text-[17px] font-semibold">{x[1 + l]}</button>)
  return (
    <>
      <div className="flex items-center gap-2.5">
        <button type="button" onClick={() => set(true)} className="press focus-ring h-14 flex-1 rounded-full border border-input bg-card px-5 text-left text-[17px] font-medium text-muted-foreground">{L('ask')}</button>
        <button type="button" aria-label={L('ans')} onClick={() => { stopSpeaking(); setMic(true) }} className="press focus-ring grid size-14 shrink-0 place-items-center rounded-full bg-primary text-white"><Mic className="size-7" /></button>
      </div>
      <PhoneSheet open={open} onClose={() => set(false)} title={L('ask')}><div className="flex flex-col gap-2.5">{qs}</div></PhoneSheet>
      <PhoneSheet open={mic} onClose={() => setMic(false)} title={L('lis')}>
        <div className="mb-4 flex h-16 items-center justify-center gap-1.5 rounded-2xl bg-leaf-soft" aria-hidden>{Array.from({ length: 17 }, (_, i) => <span key={i} className="wave h-10 w-1.5 rounded-full bg-primary" style={{ animationDelay: `${(i * 137) % 700}ms` }} />)}</div>
        <div className="flex flex-col gap-2.5">{real && <Answers items={R.map((_, j) => ({ t: `“${text({ t: 'me', n: q!.n, j, v: { ...q!.v, kg: FN[q!.n][2] ? d.chat.kg : q!.v.kg ?? 40 }, d: 0, at: 0 }, l)}”`, onPick: () => { setMic(false); chatAnswer(j, true) } }))} />}{real && <p className="pt-2 text-muted-foreground">{L('ora')}</p>}{qs}</div>
      </PhoneSheet>
    </>
  )
}
export default function FarmerChat() {
  const d = useApp(), { l } = useWords(), box = useRef<HTMLDivElement>(null), first = useRef(true), seen = useRef(-1)
  const items = d.chat.items, queue = d.chat.queue, q = queue.length ? undefined : openQuestion(items), R = q ? FN[q.n][1] : [], step = q ? FN[q.n][2] : null, voice = !!q && VOICE.includes(q.n)
  useEffect(() => { if (!d.chat.opened || !d.chat.items.length) chatOpen() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // New messages arrive one by one, with a short pause for typing
  const head = queue[0]
  useEffect(() => { if (!head) return; const t = setTimeout(chatNext, head.t === 'bot' ? (head.n === 'pho' ? 1400 : 950) : 450); return () => clearTimeout(t) }, [head, queue.length])
  // The newest message is read from its top, so its picture, kilos and price are never under the header
  useEffect(() => { const e = box.current; if (!e) return; const go = () => e.scrollTo({ top: ((e.lastElementChild as HTMLElement | null)?.offsetTop ?? 0) - 12, behavior: first.current ? 'instant' : 'smooth' }); go(); const t = setTimeout(() => { go(); first.current = false }, 260); return () => clearTimeout(t) }, [items.length, queue.length, R.length, l])
  // Reads each new message aloud, if the person wants that
  const run = d.run
  useEffect(() => { seen.current = -1 }, [run])
  useEffect(() => { if (seen.current < 0) { seen.current = items.length; return } const last = items[items.length - 1]; if (items.length > seen.current && last?.t === 'bot' && d.voice) speak('m' + (items.length - 1), text(last, l), l); seen.current = items.length }, [items.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const kgText = (t: string) => t.replace(/\{kg\}/g, String(d.chat.kg)).replace(/\{s\}/g, String(q?.v.s ?? 33)), price = Number(q?.v.p ?? 22), hi = step ? Math.min(step.hi, Number(q?.v.ask ?? 40) - 1) : 0
  return (
    <>
      <div ref={box} className="scroll-quiet relative flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-3" aria-live="polite">
        {items.map((i, k) => {
          const t = text(i, l)
          if (i.t === 'day') return <p key={k} className="mx-auto my-1 rounded-full bg-card px-3.5 py-1 text-sm font-medium text-muted-foreground shadow-xs">{t}</p>
          if (i.t === 'me' || i.t === 'ask') { const I = i.t === 'me' ? ICONS[FN[i.n][1][i.j]?.[0]] : undefined; return <motion.div key={k} variants={arrive} initial={first.current ? false : 'from'} animate="to" className="max-w-[84%] self-end rounded-2xl rounded-tr-md bg-bubble px-4 py-3"><p className="flex items-center gap-2.5 text-[17px] leading-snug font-medium">{(i.voice ? Mic : I) && (() => { const J = i.voice ? Mic : I!; return <J className="size-5 shrink-0 text-primary" /> })()}{t}</p><p className="mt-0.5 text-right text-xs text-muted-foreground">{clock(i.at)}</p></motion.div> }
          return (
            <motion.div key={k} variants={arrive} initial={first.current ? false : 'from'} animate="to" className="w-[92%] rounded-2xl rounded-tl-md bg-card p-3 shadow-xs">
              {FN[i.n]?.[0] && <div className="mb-3"><Card kind={FN[i.n][0]} v={{ ...i.v, ...(i.n.startsWith('tom9') ? { nine: 1 } : {}) }} l={l} /></div>}
              <div className="flex items-start gap-3"><PlayButton id={'m' + k} text={t} /><div className="min-w-0 flex-1">{i.who && <p className="text-sm font-semibold text-primary">{i.who === 'Farah' ? FX.far[l] : i.who}</p>}<p className="flow-root text-[17px] leading-snug">{t}<span className="float-right mt-1.5 ml-3 text-xs text-muted-foreground">{clock(i.at)}</span></p></div></div>
            </motion.div>
          )
        })}
        {head?.t === 'bot' && <div className="flex w-fit gap-1.5 rounded-2xl rounded-tl-md bg-card px-4 py-4 shadow-xs" aria-label="Writing">{[0, 1, 2].map((n) => <span key={n} className="typing-dot size-2 rounded-full bg-muted-foreground" style={{ animationDelay: `${n * 140}ms` }} />)}</div>}
      </div>
      <div className="shrink-0 border-t bg-background px-3 pt-3 pb-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {R.length > 0 && (
            <motion.div key={q!.n + items.length} variants={arrive} initial="from" animate="to" className="mb-3 flex flex-col gap-2.5">
              {step && <div className="flex items-center justify-center gap-4"><KgStepper size="xl" value={d.chat.kg} min={step.lo} max={hi} label={['Your kilos', 'तुमचे किलो', 'आपके किलो'][l]} unit={FX.kg[l]} onChange={chatKg} />{!!step.m && <p className="leading-tight font-semibold"><span className="block text-muted-foreground">× ₹{price}</span><span className="block text-xl text-primary">{inr(d.chat.kg * price)}</span></p>}</div>}
              <div className="flex gap-2">
                {voice && <div className="flex h-14 min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-leaf-soft" aria-hidden>{Array.from({ length: 15 }, (_, i) => <span key={i} className="wave h-8 w-1.5 shrink-0 rounded-full bg-primary" style={{ animationDelay: `${(i * 137) % 700}ms` }} />)}</div>}
                <Answers className={voice ? 'w-36' : 'flex-1'} items={R.map((r, j) => ({ t: kgText(String(r[1 + l])), icon: voice ? Send : ICONS[r[0]], tone: r[0] === 'undo' && R.length === 1 ? 'undo' : r[5] ?? '', onPick: () => { stopSpeaking(); chatAnswer(j) } }))} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AskBar onAnswer />
      </div>
    </>
  )
}
