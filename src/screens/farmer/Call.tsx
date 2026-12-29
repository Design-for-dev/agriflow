import { useEffect, useState } from 'react'
import { Phone, PhoneOff, Volume2 } from 'lucide-react'
import { PhoneShell } from '@/components/agri/shell'
import { Face, Segments } from '@/components/agri/bits'
import { CALL, fillIn } from '@/data/farmer'
import { speak, stopSpeaking, usePlaying } from '@/lib/speak'
import { lakshmiSays, useApp } from '@/store/store'
import { good } from '@/store/derive'
import { LangSheet, LANG, TAGS } from './index'
import { cn } from '@/lib/utils'

type Stage = 'week' | 'two' | 'one' | 'after'
const START: Record<Stage, string> = { week: 'q', two: 'd2', one: 'd1', after: 'd0' }
/** What each key does, per message. '#' ends typing a number. */
const KEYS: Record<string, Record<string, string>> = { q: { 1: 'chk', 2: 'amt', 3: 'far' }, amt: {}, less: { 1: 'chk', 2: 'amt' }, chk: { 1: 'end', 3: 'far' }, d2: { 1: 'ok2', 2: 'bmt', 3: 'far' }, bmt: {}, bless: { 1: 'bend', 2: 'bmt' }, d1: { 1: 'ok1', 3: 'far' }, d0: { 1: 'ok0', 3: 'far' } }
const NEXT: Record<string, string> = { amt: 'less', bmt: 'bless' }, OVER = ['end', 'ok2', 'bend', 'ok1', 'ok0', 'far', 'miss']
/** Lakshmi has a basic phone. The co-op calls, reads the question, and Lakshmi presses a number. */
export default function LakshmiCall() {
  const d = useApp(), l = d.lang, [stage, setStage] = useState<Stage>(d.day >= 14 ? 'after' : 'one'), [at, set] = useState('ring'), [num, setNum] = useState(''), [kg, setKg] = useState(0), [lang, setLang] = useState(false), playing = usePlaying() !== ''
  const line = d.orders['1042'].farms.find((f) => f.farm === 'Lakshmi')!, load = d.loads.find((x) => x.farm === 'Lakshmi' && x.order === '1042'), ask = line.kg && line.ans !== 'no' ? line.kg : 30, k = kg || (load ? good(load) : ask)
  const text = (n: string, x = k) => { const g = n === 'd0' ? (load ? good(load) : ask) : x; return fillIn(CALL[n]?.[l] ?? '', { kg: g, ask, rest: Math.max(0, 30 - x), amt: g * 22 }) }
  useEffect(() => stopSpeaking, [])
  const go = (n: string, x?: number) => { set(n); setNum(''); if (n !== 'ring') speak('call', text(n, x), l); if (n === 'ok2') lakshmiSays(ask); if (n === 'bend') lakshmiSays(x ?? k) }
  const enter = () => { const x = Math.min(30, Math.max(0, Number(num))); if (!num) return; setKg(x); go(NEXT[at], x) }
  const press = (c: string) => {
    if (at === 'ring' || OVER.includes(at)) return
    if (NEXT[at]) { if (/\d/.test(c)) setNum((n) => (n + c).slice(0, 3)); else if (c === '#') enter(); else setNum(''); return }
    const to = KEYS[at]?.[c]; if (to) go(to)
  }
  const live = at !== 'ring' && !OVER.includes(at)
  return (
    <PhoneShell label="Basic phone" bg="bg-background">
      <div lang={TAGS[l]} className="scroll-quiet flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-3 pb-4">
        <div className="flex items-center gap-3"><Face name="Lakshmi" className="size-12" /><div className="flex-1 leading-tight"><h1 className="text-lg font-semibold">Lakshmi</h1><p className="text-sm text-muted-foreground">{['A basic phone, no app', 'साधा फोन, ॲप नाही', 'साधारण फ़ोन, ऐप नहीं'][l]}</p></div><button type="button" onClick={() => setLang(true)} className="press focus-ring h-11 rounded-full border border-input px-4 font-semibold">{LANG[l]}</button></div>
        <Segments label="Which call" className="-mx-1 mt-2.5 shrink-0" value={stage} onChange={(v) => { stopSpeaking(); setStage(v); set('ring'); setKg(0) }} items={[{ id: 'week', label: 'A week before' }, { id: 'two', label: '2 days' }, { id: 'one', label: '1 day' }, { id: 'after', label: 'After' }]} />
        <div className={cn('mt-2.5 flex min-h-28 shrink-0 gap-3 rounded-2xl p-3.5', at === 'miss' ? 'bg-warn-soft' : 'bg-leaf-soft')} aria-live="polite"><button type="button" aria-label={`Play: ${text(at)}`} onClick={() => speak('call', text(at), l)} className={cn('press focus-ring grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white', playing && 'hearing')}><Volume2 className="size-6" /></button><p className="text-[17px] leading-snug">{text(at)}</p></div>
        <div className="mx-auto mt-3 w-full max-w-[272px] shrink-0 rounded-[30px] bg-demo p-3.5 pb-4 shadow-lg">
          <div className="mb-2.5 grid h-16 place-items-center rounded-lg bg-guide text-center text-deep"><span className="text-lg leading-tight font-semibold">{at === 'ring' ? <><Phone className={cn('mx-auto mb-1 size-7', 'animate-pulse')} />{['Co-op calling', 'सहकारी संस्था', 'सहकारी संस्था'][l]}</> : NEXT[at] ? <span className="text-3xl">{num || '_'} {['kg', 'किलो', 'किलो'][l]}</span> : at === 'miss' ? ['No answer', 'उत्तर नाही', 'जवाब नहीं'][l] : live ? ['On the call', 'फोन सुरू आहे', 'बात हो रही है'][l] : at === 'far' ? ['Farah', 'फराह', 'फराह'][l] : ['Call ended', 'फोन संपला', 'कॉल ख़त्म'][l]}</span></div>
          <div className="grid grid-cols-3 gap-2">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((c) => { const lit = live && (NEXT[at] ? c !== '*' : !!KEYS[at]?.[c]); return <button key={c} type="button" disabled={!live} onClick={() => press(c)} aria-label={c === '#' ? 'Hash, done' : c === '*' ? 'Star, clear' : c} className={cn('press focus-ring h-12 rounded-xl bg-demo-2 text-2xl font-semibold text-demo-foreground/55', lit && 'bg-primary text-white')}>{c}</button> })}</div>
        </div>
        <div className="mt-auto pt-3">
          {at === 'ring' ? <div className="grid grid-cols-2 gap-3"><button type="button" onClick={() => go(START[stage])} className="press focus-ring flex h-14 items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-white"><Phone className="size-6" />{['Pick up', 'फोन घ्या', 'फ़ोन उठाएँ'][l]}</button><button type="button" onClick={() => go('miss')} className="press focus-ring flex h-14 items-center justify-center gap-2 rounded-2xl bg-bad text-lg font-semibold text-white"><PhoneOff className="size-6" />{['No answer', 'उत्तर नाही', 'जवाब नहीं'][l]}</button></div>
            : NEXT[at] ? <button type="button" disabled={!num} onClick={enter} className="press focus-ring h-14 w-full rounded-2xl bg-primary text-lg font-semibold text-white disabled:opacity-45">{num ? `${num} ${['kg', 'किलो', 'किलो'][l]}` : ['Press the number', 'आकडा दाबा', 'संख्या दबाएँ'][l]}</button>
              : OVER.includes(at) ? <button type="button" onClick={() => { stopSpeaking(); setKg(0); set('ring') }} className="press focus-ring h-14 w-full rounded-2xl border-2 border-input text-lg font-semibold">{['Hear the call again', 'फोन पुन्हा ऐका', 'कॉल फिर सुनें'][l]}</button> : <p className="text-center text-muted-foreground">{['Press a lit number', 'उजळलेला आकडा दाबा', 'चमकता नंबर दबाएँ'][l]}</p>}
        </div>
      </div>
      <LangSheet open={lang} onClose={() => setLang(false)} />
    </PhoneShell>
  )
}
