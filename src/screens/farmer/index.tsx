import { useEffect, useState, Suspense } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { Check, Globe, MessageCircle, Phone, PhoneOff, Play, Sprout, Volume2, Wallet } from 'lucide-react'
import { PhoneSheet, PhoneShell } from '@/components/agri/shell'
import { Face } from '@/components/agri/bits'
import { Switch } from '@/components/ui/switch'
import { FX } from '@/data/farmer'
import { base } from '@/lib/motion'
import { speak, stopSpeaking, usePlaying } from '@/lib/speak'
import { setLang, setVoice, useApp } from '@/store/store'
import { cn } from '@/lib/utils'

export const LANG = ['English', 'मराठी', 'हिंदी'], TAGS = ['en', 'mr', 'hi']
export const useWords = () => { const l = useApp((d) => d.lang); return { l, L: (k: string) => FX[k]?.[l] ?? '' } }
/** Every message can be heard. */
export function PlayButton({ id, text, className, big }: { id: string; text: string; className?: string; big?: boolean }) {
  const on = usePlaying() === id, l = useApp((d) => d.lang)
  return <button type="button" aria-label={`Play: ${text}`} onClick={() => (on ? stopSpeaking() : speak(id, text, l))} className={cn('press focus-ring grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white', big && 'size-14', on && 'hearing', className)}>{on ? <Volume2 className={big ? 'size-7' : 'size-6'} /> : <Play className={cn('ml-0.5 fill-current', big ? 'size-7' : 'size-6')} />}</button>
}
export function LangSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { l } = useWords(), voice = useApp((d) => d.voice)
  return (
    <PhoneSheet open={open} onClose={onClose} title={['Language', 'भाषा', 'भाषा'][l]}>
      <div role="radiogroup" className="flex flex-col gap-2.5">{LANG.map((n, i) => <button key={n} type="button" role="radio" lang={TAGS[i]} aria-checked={l === i} onClick={() => { setLang(i as 0 | 1 | 2); stopSpeaking() }} className={cn('press focus-ring flex h-16 items-center justify-between rounded-2xl border-2 border-input px-5 text-xl font-semibold', l === i && 'border-primary bg-leaf-soft')}>{n}{l === i && <Check className="size-6 text-primary" strokeWidth={3} />}</button>)}</div>
      <label className="mt-4 flex min-h-16 items-center justify-between gap-4 text-lg font-medium"><span className="flex items-center gap-3"><Volume2 className="size-6 text-primary" />{['Read messages aloud', 'संदेश वाचून दाखवा', 'संदेश पढ़कर सुनाएँ'][l]}</span><Switch checked={voice} onCheckedChange={(v) => { setVoice(v); if (!v) stopSpeaking() }} className="scale-125" /></label>
      <button type="button" onClick={onClose} className="press focus-ring mt-3 h-14 w-full rounded-2xl bg-primary text-lg font-semibold text-white">{['Done', 'झाले', 'ठीक है'][l]}</button>
    </PhoneSheet>
  )
}
const TABS = [['/farmer', 'tc', MessageCircle], ['/farmer/products', 'tp', Sprout], ['/farmer/payments', 'tm', Wallet]] as const
export default function FarmerShell() {
  const { l, L } = useWords(), go = useNavigate(), { pathname } = useLocation(), [lang, setL] = useState(false), [call, setCall] = useState(false)
  useEffect(() => stopSpeaking, [pathname])
  // Tells the centre's tab that somebody is holding this phone, so it waits for a real answer
  useEffect(() => { const t = () => { try { localStorage.setItem('agriflow-suresh', String(Date.now())) } catch { /* private mode */ } }; t(); const i = setInterval(t, 1500); return () => { clearInterval(i); try { localStorage.removeItem('agriflow-suresh') } catch { /* private mode */ } } }, [])
  return (
    <PhoneShell label="Farmer app" bg="bg-chat">
      <div lang={TAGS[l]} className="flex min-h-0 flex-1 flex-col">
        <header className="shrink-0 bg-deep text-deep-foreground">
          <div className="flex h-[68px] items-center gap-2.5 px-3 pt-1">
            <Face name="Farah" className="size-11" />
            <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-[17px] font-semibold">{L('name')}</p><p className="truncate text-[13px] opacity-80">{L('sub')}</p></div>
            <button type="button" onClick={() => setL(true)} aria-label={`Language: ${LANG[l]}`} className="press focus-ring flex h-11 items-center gap-1.5 rounded-full border border-white/40 px-3 text-[15px] font-semibold hover:bg-white/10"><Globe className="size-[18px]" />{LANG[l]}</button>
            <button type="button" onClick={() => { stopSpeaking(); setCall(true) }} aria-label={L('call')} className="press focus-ring grid size-12 place-items-center rounded-full hover:bg-white/10"><Phone className="size-6" /></button>
          </div>
          <nav className="grid grid-cols-3" aria-label="Main">
            {TABS.map(([to, k, I]) => { const on = pathname === to || (to !== '/farmer' && pathname.startsWith(to)); return <button key={to} type="button" aria-current={on ? 'page' : undefined} onClick={() => void go(to)} className={cn('press focus-ring relative flex h-14 items-center justify-center gap-2 text-[15px] font-semibold opacity-75', on && 'opacity-100')}><I className="size-[21px]" />{L(k)}{on && <motion.span layoutId="farm-tab" transition={base} className="absolute inset-x-3 bottom-0 h-1 rounded-t-full bg-white" />}</button> })}
          </nav>
        </header>
        <Suspense fallback={<div className="min-h-[60vh]" />}><Outlet /></Suspense>
      </div>
      <LangSheet open={lang} onClose={() => setL(false)} />
      {call && <Ringing onEnd={() => setCall(false)} />}
    </PhoneShell>
  )
}
function Ringing({ onEnd }: { onEnd: () => void }) {
  const { L, l } = useWords()
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="dialog" aria-label={L('call')} className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-deep px-8 text-center text-deep-foreground">
      <span className="hearing rounded-full"><Face name="Farah" className="size-32" /></span>
      <p className="text-2xl font-semibold">{L('call')}</p>
      <button type="button" autoFocus onClick={onEnd} aria-label={['End the call', 'फोन बंद करा', 'फ़ोन काटें'][l]} className="press focus-ring mt-10 grid size-20 place-items-center rounded-full bg-bad text-white"><PhoneOff className="size-9" /></button>
    </motion.div>
  )
}
