import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FAIL_WHY, type Crop, type Farmer } from '@/data/story'
import { and, kg, low } from '@/lib/format'
import { retakePhoto, sendLoad, useApp } from '@/store/store'
import { buyerOf, collectTrips } from '@/store/derive'
import { Fold, KgStepper } from '@/components/agri/bits'
import { PhotoSlot, type Shot } from '@/components/agri/photo'
import { arrive } from '@/lib/motion'
import { StaffPage } from './index'
import { cn } from '@/lib/utils'

export const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => <section className="mb-7"><h2 className="mb-3 flex items-center gap-2.5 text-lg font-semibold"><span className="grid size-7 place-items-center rounded-full bg-accent text-sm text-accent-foreground">{n}</span>{title}</h2>{children}</section>
export function Two({ value, onPick, yes, no, label }: { value?: 'y' | 'n'; onPick: (v: 'y' | 'n') => void; yes: string; no: string; label: string }) {
  return <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2.5">{([['y', yes, Check], ['n', no, X]] as const).map(([k, t, I]) => { const on = value === k; return <button key={k} type="button" role="radio" aria-checked={on} onClick={() => onPick(k)} className={cn('press focus-ring flex h-14 items-center justify-center gap-2 rounded-xl border-2 border-input bg-card font-semibold', on && (k === 'y' ? 'border-ok bg-ok-soft text-ok' : 'border-bad bg-bad-soft text-bad'))}><I className="size-5" strokeWidth={3} />{t}</button> })}</div>
}
export default function StaffCheck() {
  const { order = '', farm = '', crop = '' } = useParams(), d = useApp(), go = useNavigate(), o = d.orders[order], L = o?.lines.find((l) => l.crop === crop), F = o?.farms.find((f) => f.farm === farm && f.crop === crop)
  const [a, setA] = useState<Record<string, 'y' | 'n'>>({}), [w, setW] = useState(F?.kg ?? 0), [bad, setBad] = useState(0), [ph, setPh] = useState<Record<string, boolean>>({}), [sent, setSent] = useState(false)
  if (!o || !L || !F) return <Navigate to="/staff" replace />
  const fail = L.checks.some((c) => a[c] === 'n'), why = and(L.checks.filter((c) => a[c] === 'n').map((c, i) => (i ? low(FAIL_WHY[c] ?? c) : FAIL_WHY[c] ?? c)))
  const need = [...(L.checks.some((c) => !a[c]) ? ['answer every check'] : []), ...(fail && !bad ? ['weigh what did not pass'] : []), ...(ph.l ? [] : ['photo of the load']), ...(ph.s ? [] : ['photo of the scale']), ...(fail && !ph.f ? ['photo of what did not pass'] : [])]
  const slot = (k: string, s: Shot) => <PhotoSlot shot={s} taken={!!ph[k]} onTake={() => setPh({ ...ph, [k]: true })} onClear={() => setPh({ ...ph, [k]: false })} />
  const next = collectTrips(d, d.day).find((x) => x.who === 'Arun')?.stops.find((s) => s.items.some((i) => !i.load))
  if (sent) return (
    <StaffPage title={`${farm}’s ${low(crop)}`} footer={<Button size="xl" className="w-full" onClick={() => void go('/staff')}>{next ? (next.farm === farm ? 'Next item' : `Go to ${next.farm}`) : 'Drive to the centre'}</Button>}>
      <motion.div variants={arrive} initial="from" animate="to" className="flex flex-col items-center pt-16 text-center"><motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="grid size-24 place-items-center rounded-full bg-ok text-white"><Check className="size-12" strokeWidth={3} /></motion.span><p className="mt-5 text-2xl font-semibold">Sent to Mhasrul centre</p><p className="mt-1 text-lg">{kg(w - bad)} good{bad ? `, ${kg(bad)} kept apart` : ''}</p><p className="mt-3 max-w-xs text-muted-foreground">{farm} sees the same photos and the same weight, and can say if it is wrong.</p></motion.div>
    </StaffPage>
  )
  return (
    <StaffPage back="/staff" title={`${farm}’s ${low(crop)}`} sub={`${kg(F.kg)} for ${buyerOf(o)}, order ${order}`} footer={<>
      <Button size="xl" className="w-full" disabled={need.length > 0} onClick={() => { sendLoad({ order, farm: farm as Farmer, crop: crop as Crop, weighed: w, bad: fail ? bad : 0, why, answers: a }); setSent(true) }}>Send to Mhasrul centre</Button>
      <p className="mt-2 text-center text-sm text-muted-foreground" aria-live="polite">{need.length ? `Still needed: ${need.join(', ')}` : 'No signal? It is saved on this phone, and sent later.'}</p></>}>
      <Step n={1} title="Check a sample"><p className="-mt-1.5 mb-3 text-sm text-muted-foreground">{buyerOf(o)} set these checks. {L.size === 'Any size' ? 'Any size' : L.size}, and up to {L.tol}% small marks is fine.</p><div className="flex flex-col gap-4">{L.checks.map((c) => <div key={c}><p className="mb-1.5 font-semibold">{c}</p><Two label={c} value={a[c]} onPick={(v) => setA({ ...a, [c]: v })} yes="All good" no="Some fail" /></div>)}</div></Step>
      <Step n={2} title={`Weigh it with ${farm}`}><div className="flex flex-col items-center gap-1.5"><KgStepper size="xl" step={1} value={w} min={1} max={400} label="Weight" onChange={setW} /><span className="text-sm text-muted-foreground">Everything on the scale</span></div>
        <Fold open={fail}><div className="mt-5 flex flex-col items-center gap-1.5 rounded-2xl bg-bad-soft p-4"><p className="font-semibold text-bad">Did not pass: {low(why)}</p><KgStepper size="xl" step={1} value={bad} max={w} label="Did not pass" onChange={setBad} /><span className="text-sm text-muted-foreground">{kg(w - bad)} is good. Keep the rest apart.</span></div></Fold></Step>
      <Step n={3} title="Take photos"><div className="grid grid-cols-2 gap-3">{slot('l', { kind: 'load', crop, label: 'The load' })}{slot('s', { kind: 'scale', crop, kg: w, label: 'The scale' })}{fail && slot('f', { kind: 'fail', crop, label: 'What did not pass' })}</div></Step>
    </StaffPage>
  )
}
export function StaffPhoto() {
  const { load = '' } = useParams(), d = useApp(), go = useNavigate(), l = d.loads.find((x) => x.id === load), [ok, set] = useState(false)
  if (!l) return <Navigate to="/staff" replace />
  const scale = !/load/i.test(l.retake ?? 'scale')
  return (
    <StaffPage back="/staff" title={l.retake ?? 'Take the scale photo again'} sub={`${l.farm}’s ${low(l.crop)}, ${kg(l.weighed)}`} footer={<Button size="xl" className="w-full" disabled={!ok} onClick={() => { retakePhoto(l.id); void go('/staff') }}>Send to Farah</Button>}>
      <p className="mb-4 text-muted-foreground">{scale ? 'Hold still until the number is sharp. The whole crate and the reading should be in the photo.' : 'Take the whole load from above, in daylight.'}</p>
      <PhotoSlot shot={{ kind: scale ? 'scale' : 'load', crop: l.crop, kg: l.weighed, label: scale ? 'The scale' : 'The load' }} taken={ok} onTake={() => set(true)} onClear={() => set(false)} />
    </StaffPage>
  )
}
