import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { kg, low } from '@/lib/format'
import { staffReject, useApp } from '@/store/store'
import { buyerOf } from '@/store/derive'
import { DoneMark, KgStepper, Note } from '@/components/agri/bits'
import { PhotoSlot, type Shot } from '@/components/agri/photo'
import { StaffPage } from './index'
import { Step, Two } from './Check'
import { cn } from '@/lib/utils'

const WHY = ['Crates stacked too high', 'Too hot in the van', 'Got wet', 'Waited too long', 'Not sure']
export default function StaffReject() {
  const { order = '' } = useParams(), d = useApp(), go = useNavigate(), o = d.orders[order], r = o?.rejects.find((x) => !x.staff) ?? o?.rejects[0]
  const [see, setSee] = useState<'y' | 'n'>(), [n, setN] = useState(r?.kg ?? 0), [ph, setPh] = useState<Record<string, boolean>>({}), [why, setWhy] = useState('')
  if (!o || !r) return <Navigate to="/staff" replace />
  if (r.staff) return (
    <StaffPage back="/staff" title={`${buyerOf(o)} rejected ${kg(r.kg)}`} sub={`${r.crop}, order ${order}`} footer={<Button size="xl" className="w-full" onClick={() => void go('/staff')}>Back to the trip</Button>}>
      <DoneMark className="text-lg">Sent to Farah</DoneMark><p className="mt-1 text-muted-foreground">Bring the {kg(r.staff.kg)} back to the centre. Keep it apart from the other produce.</p>
    </StaffPage>
  )
  const left = ['a', 'b', 'c'].filter((k) => !ph[k]).length, need = [...(see ? [] : ['your answer to step 1']), ...(left ? [`${left} ${left > 1 ? 'photos' : 'photo'}`] : []), ...(why ? [] : ['a cause'])]
  const slot = (k: string, s: Shot) => <PhotoSlot shot={s} taken={!!ph[k]} onTake={() => setPh({ ...ph, [k]: true })} onClear={() => setPh({ ...ph, [k]: false })} />
  return (
    <StaffPage back="/staff" title={`${buyerOf(o)} rejected ${kg(r.kg)}`} sub={`${r.crop}, order ${order}. They say: ${low(r.why)}`} footer={<>
      <Button size="xl" className="w-full" disabled={need.length > 0} onClick={() => staffReject(order, r.crop, { agrees: see === 'y', kg: n, cause: why, at: d.clock })}>Send to Farah</Button><p className="mt-2 text-center text-sm text-muted-foreground" aria-live="polite">{need.length ? `Still needed: ${need.join(', ')}` : 'No signal? It is saved on this phone, and sent later.'}</p></>}>
      <Step n={1} title={`Do you see ${low(r.why)}?`}><Two label="Do you see it" value={see} onPick={setSee} yes="Yes" no="No" />{see === 'n' && <Note tone="info" className="mt-3">Farah compares your photos with the buyer’s. Stay polite, and don’t argue at the door.</Note>}</Step>
      <Step n={2} title="Weigh it"><div className="flex flex-col items-center gap-1.5"><KgStepper size="xl" step={1} value={n} min={1} max={400} label="Rejected" onChange={setN} />{n !== r.kg && <span className="text-sm font-medium text-warn">{buyerOf(o)} said {kg(r.kg)}</span>}</div></Step>
      <Step n={3} title="Take photos"><div className="grid grid-cols-2 gap-3">{slot('a', { kind: 'fail', crop: r.crop, label: 'The damage' })}{slot('b', { kind: 'scale', crop: r.crop, kg: n, label: 'The scale' })}{slot('c', { kind: 'load', crop: r.crop, label: 'How it was stacked' })}</div></Step>
      <Step n={4} title="What may have caused it?"><div role="radiogroup" className="flex flex-col gap-2.5">{WHY.map((w) => <button key={w} type="button" role="radio" aria-checked={why === w} onClick={() => setWhy(w)} className={cn('press focus-ring flex h-14 items-center justify-between rounded-xl border-2 border-input px-4 text-left font-semibold', why === w && 'border-primary bg-leaf-soft')}>{w}{why === w && <Check className="size-5 text-primary" strokeWidth={3} />}</button>)}</div></Step>
    </StaffPage>
  )
}
