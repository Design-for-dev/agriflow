import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Check, ChevronLeft, ChevronRight, Mic, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { CROP_STEPS, FX, MONTHS, fillIn } from '@/data/farmer'
import type { Crop } from '@/data/story'
import { asDate, fromDate } from '@/lib/format'
import { arrive } from '@/lib/motion'
import { speak } from '@/lib/speak'
import { chatAsk, saveHarvest, useApp } from '@/store/store'
import { tomatoLoad } from '@/store/chat'
import { good } from '@/store/derive'
import type { Data } from '@/store/types'
import { CropImage, KgStepper, Pic } from '@/components/agri/bits'
import { PHOTO } from '@/data/images'
import { AskBar } from './Chat'
import { PlayButton, useWords } from './index'
import { cn } from '@/lib/utils'

const CROPS: { id: string; x: string; crop: Crop }[] = [{ id: 't', x: 'tom', crop: 'Tomatoes' }, { id: 'o', x: 'onion', crop: 'Onions' }, { id: 'c', x: 'carrot', crop: 'Carrots' }, { id: 'k', x: 'okra', crop: 'Okra' }, { id: 'b', x: 'beans', crop: 'Beans' }]
interface Row { from: number; to: number; text: [string, string, string]; kg: number; harvest: boolean; done: boolean; now: boolean }
const at = (d: number, m: number) => fromDate(new Date(m >= 9 ? 2026 : 2027, m - 1, d))
const PROMISE: [string, string, string] = ['You promised {kg} kg', 'तुम्ही {kg} किलो देण्याचे ठरवले', 'आपने {kg} किलो देना तय किया'], CUT: [string, string, string] = ['Harvest {kg} kg', '{kg} किलो काढणी', '{kg} किलो कटाई']
function rows(d: Data, id: string): Row[] {
  const base = (CROP_STEPS[id] ?? []) as [number, number, [string, string, string], string, number?, number?, number?][]
  const L = d.orders['1042'].farms.find((f) => f.farm === 'Suresh')!, load = tomatoLoad(d), plan = d.chat.plans[id]
  const out: Row[] = []
  const add = (from: number, to: number, text: Row['text'], kg: number, harvest: boolean, force?: boolean) => out.push({ from, to, text, kg, harvest, done: force ?? to < d.day, now: !force && from <= d.day && to >= d.day })
  base.forEach((r) => {
    const a = at(r[0], r[1]), b = r[4] ? at(r[4], r[5]!) : a, own = r[3] === 'h'
    if (['ask', 'cut'].includes(r[3]) && L.ans === 'no') return
    if (own && plan && id !== 'o') return
    if (id === 'o' && own) { const s = d.splits['1051']; add(a, b, r[2], s.ok ? s.q[0] : 90, true); return }
    add(a, b, r[2], id === 'c' ? 50 : r[3] === 'cut' && load ? good(load) : r[3] ? r[6] ?? L.kg : 0, !!r[4], r[3] === 'ask' ? true : undefined)
  })
  // What Suresh promised for newer orders
  Object.values(d.orders).filter((o) => Number(o.id) >= 1054).forEach((o) => o.farms.filter((f) => f.farm === 'Suresh' && f.crop === CROPS.find((c) => c.id === id)?.crop && f.ans === 'yes').forEach((f) => { add(o.accepted!.day, o.accepted!.day, PROMISE, f.kg, false, true); add(o.deliver - 3, o.deliver - 2, CUT, f.kg, true) }))
  if (plan) add(plan.a, plan.e, CUT, plan.kg, true)
  return out.sort((a, b) => (id === 'c' && a.harvest && a.from === 4 ? -1 : 0) || a.from - b.from)
}
const useDates = () => { const { l } = useWords(); const one = (n: number) => { const t = asDate(n); return `${t.getDate()} ${MONTHS[String(t.getMonth() + 1)][l]}` }; const to = [' to ', ' ते ', ' से '][l]; return (a: number, b: number) => (a === b ? one(a) : asDate(a).getMonth() === asDate(b).getMonth() ? `${asDate(a).getDate()}${to}${one(b)}` : one(a) + to + one(b)) }
function facts(d: Data, id: string) { const r = rows(d, id), h = r.filter((x) => x.harvest), next = h.find((x) => !x.done), last = h[h.length - 1]; return { r, next, last } }

export default function Products() {
  const { crop } = useParams(), d = useApp(), { l, L } = useWords(), go = useNavigate(), when = useDates()
  const list = CROPS.filter((c) => c.id !== 'b' || d.chat.beans), one = list.find((c) => c.id === crop)
  const line = (c: (typeof CROPS)[number]) => { const f = facts(d, c.id), x = f.next ?? f.last; return { lab: f.next ? L('nh') : f.last ? L('had') : c.id === 'b' ? L('wait') : L('nod'), date: x ? when(x.from, x.to) : '', kg: x ? `${x.kg} ${L('kg')}` : '' } }
  if (one) return <Detail key={one.id} c={one} />
  return (
    <>
      <motion.div variants={arrive} initial="from" animate="to" className="scroll-quiet min-h-0 flex-1 overflow-y-auto bg-background px-4 py-3">
        <ul className="divide-y">
          {list.map((c) => { const f = line(c), flag = d.chat.items.some((i) => i.t === 'bot' && i.n === 'issOk' && i.v.crop === c.crop), t = `${L(c.x)}. ${f.lab}${f.date ? `: ${f.date}, ${f.kg}` : ''}.`; return (
            <li key={c.id} className="flex items-center gap-3 py-3"><button type="button" onClick={() => void go('/farmer/products/' + c.id)} className="press focus-ring flex min-w-0 flex-1 items-center gap-3.5 rounded-xl text-left"><CropImage crop={c.crop} alt="" className="size-[76px] rounded-2xl" w={200} /><span className="min-w-0 flex-1"><span className="block text-xl font-semibold">{L(c.x)}</span><span className="block text-[15px] text-muted-foreground">{f.lab}</span>{f.date && <span className="block text-[17px] font-medium">{f.date}, {f.kg}</span>}{flag && <span className="block text-sm font-semibold text-info">{L('chkg')}</span>}</span><ChevronRight className="size-6 text-muted-foreground" /></button><PlayButton id={'p' + c.id} text={t} /></li>) })}
        </ul>
        <button type="button" onClick={() => { chatAsk('free', 'add', {}, [L('addb'), L('addb'), L('addb')]); void go('/farmer') }} className="press focus-ring mt-3 flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-input text-lg font-semibold"><Plus className="size-6 text-primary" />{L('addb')}</button>
      </motion.div>
      <div className="shrink-0 border-t bg-background px-3 pt-3 pb-4"><AskBar /></div>
    </>
  )
}
function Detail({ c }: { c: (typeof CROPS)[number] }) {
  const d = useApp(), { l, L } = useWords(), go = useNavigate(), when = useDates(), box = useRef<HTMLDivElement>(null)
  const { r, next, last } = facts(d, c.id), x = next ?? last, lab = next ? L('nh') : last ? L('had') : c.id === 'b' ? L('wait') : L('nod'), t = `${L(c.x)}. ${lab}${x ? `: ${when(x.from, x.to)}, ${x.kg} ${L('kg')}` : ''}.`
  useEffect(() => { box.current?.scrollTo(0, 0) }, [])
  const promised = c.id === 't' && !d.orders['1042'].received ? 14 : c.id === 'o' ? 17 : 0
  return (
    <>
      <motion.div ref={box} variants={arrive} initial="from" animate="to" className="scroll-quiet min-h-0 flex-1 overflow-y-auto bg-background pb-6">
        <div className="relative h-40"><Pic src={(c.id === 't' ? PHOTO.vine : c.id === 'c' ? PHOTO.rows : PHOTO.plot)(800, 400)} alt="" className="size-full rounded-none" /><button type="button" onClick={() => void go('/farmer/products')} aria-label={L('tp')} className="press focus-ring absolute top-3 left-3 grid size-12 place-items-center rounded-full bg-background text-foreground shadow-md"><ChevronLeft className="size-7" /></button></div>
        <div className="px-4">
          <div className="-mt-8 flex items-end gap-3.5"><CropImage crop={c.crop} alt="" className="relative size-20 rounded-2xl border-4 border-background" w={200} /><h1 className="pb-1 text-2xl font-semibold">{L(c.x)}</h1></div>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-leaf-soft p-3"><PlayButton id="det" text={t} /><p className="text-[17px] leading-snug">{lab}{x && <b className="block text-lg font-semibold">{when(x.from, x.to)}, {x.kg} {L('kg')}</b>}</p></div>
          {r.length > 0 && <><h2 className="mt-6 mb-2 text-lg font-semibold">{L('tl')}</h2>
            <ol>{r.map((s, i) => { const tx = fillIn(s.text[l], { kg: s.kg }); return <li key={i} className="grid grid-cols-[32px_104px_minmax(0,1fr)] items-stretch gap-3"><span className="relative flex justify-center">{i > 0 && <span className={cn('absolute top-0 h-3 w-1', s.done || s.now ? 'bg-primary' : 'bg-input')} />}{i < r.length - 1 && <span className={cn('absolute top-8 bottom-0 w-1', s.done ? 'bg-primary' : 'bg-input')} />}<span className={cn('mt-2.5 grid size-7 place-items-center rounded-full border-3 border-input bg-background', s.now && 'border-primary', s.done && 'border-primary bg-primary text-white')}>{s.done && <Check className="size-4" strokeWidth={3.5} />}</span></span><button type="button" onClick={() => speak('', `${when(s.from, s.to)}. ${tx}`, l)} className="press focus-ring col-span-2 grid min-h-12 grid-cols-subgrid items-center rounded text-left text-[17px]"><span className={s.now ? 'font-semibold' : 'font-medium'}>{when(s.from, s.to)}</span><span className={cn(s.harvest && !s.done && 'font-semibold')}>{tx}</span></button></li> })}</ol>
            <button type="button" onClick={() => { chatAsk('free', 'iss', { crop: c.crop }, [0, 1, 2].map((k) => `${FX[c.x][k]}: ${FX.wr[k]}`) as [string, string, string]); void go('/farmer') }} className="press focus-ring mt-4 flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-input text-[17px] font-semibold"><Mic className="size-6 text-primary" />{L('wr')}</button></>}
          <Planner id={c.id} after={promised} />
        </div>
      </motion.div>
      <div className="shrink-0 border-t bg-background px-3 pt-3 pb-4"><AskBar /></div>
    </>
  )
}
/** When is the next harvest, and about how many kilos. */
function Planner({ id, after }: { id: string; after: number }) {
  const d = useApp(), { l, L } = useWords(), when = useDates(), was = d.chat.plans[id] ?? { a: id === 'k' ? 91 : 0, e: id === 'k' ? 100 : 0, kg: id === 'k' ? 120 : 0 }
  const [p, set] = useState(was), from = Math.max(d.day, after + 1), [m, setM] = useState(() => asDate(Math.max(p.a, from)).getMonth()), saved = JSON.stringify(d.chat.plans[id]) === JSON.stringify(p) && !!d.chat.plans[id]
  const first = fromDate(new Date(2027, m, 1)), len = new Date(2027, m + 1, 0).getDate(), lead = (new Date(2027, m, 1).getDay() + 6) % 7
  const tap = (n: number) => { const two = !!p.a && p.a === p.e && n > p.a; set({ ...p, a: two ? p.a : n, e: n }); speak('', when(two ? p.a : n, n), l) }
  const WD = [['M', 'T', 'W', 'T', 'F', 'S', 'S'], ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'], ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र']][l]
  return (
    <section className="mt-7 border-t pt-6">
      <h2 className="text-lg leading-snug font-semibold">{after >= d.day ? L('q1b').replace('{d}', when(after, after)) : L('q1')}</h2>
      <p className="text-muted-foreground">{p.a ? <b className="text-lg font-semibold text-primary">{when(p.a, p.e)}</b> : L('hint')}</p>
      <div className="mt-3 flex items-center justify-between"><button type="button" aria-label={['Month before', 'मागील महिना', 'पिछला महीना'][l]} disabled={m <= asDate(d.day).getMonth()} onClick={() => setM(m - 1)} className="press focus-ring grid size-12 place-items-center rounded-full border disabled:opacity-35"><ChevronLeft className="size-6" /></button><span className="text-lg font-semibold">{MONTHS[String(m + 1)][l]} 2027</span><button type="button" aria-label={['Next month', 'पुढचा महिना', 'अगला महीना'][l]} disabled={m >= 11} onClick={() => setM(m + 1)} className="press focus-ring grid size-12 place-items-center rounded-full border disabled:opacity-35"><ChevronRight className="size-6" /></button></div>
      <div className="mt-2 grid grid-cols-7 gap-y-1 text-center">
        {WD.map((w, i) => <span key={i} className="py-1 text-sm text-muted-foreground">{w}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={'e' + i} />)}
        {Array.from({ length: len }, (_, i) => { const n = first + i, off = n < from, end = n === p.a || n === p.e, mid = p.a > 0 && n > p.a && n < p.e; return <button key={n} type="button" disabled={off} aria-pressed={end || mid} aria-label={when(n, n)} onClick={() => tap(n)} className={cn('press focus-ring h-12 text-[17px] font-medium disabled:text-muted-foreground/50', mid ? 'bg-accent' : 'rounded-xl', end && 'bg-primary font-semibold text-white', n === d.day && !end && 'ring-2 ring-primary ring-inset')}>{i + 1}</button> })}
      </div>
      <h2 className="mt-6 mb-2 text-lg font-semibold">{L('q2')}</h2>
      <div className="flex justify-center"><KgStepper size="xl" value={p.kg} max={9999} unit={L('kg')} label={L('q2')} onChange={(kg) => set({ ...p, kg })} /></div>
      <button type="button" disabled={!p.a || !p.kg || saved} onClick={() => { saveHarvest(id, p); speak('', FX.svd[l], l) }} className={cn('press focus-ring mt-5 flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl bg-primary text-lg font-semibold text-white disabled:opacity-45', saved && 'bg-ok-soft text-ok disabled:opacity-100')}>{saved ? <><Check className="size-6" strokeWidth={3} />{L('svd')}</> : L('save')}</button>
    </section>
  )
}
