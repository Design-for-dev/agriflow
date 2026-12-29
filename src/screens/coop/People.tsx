import { useState } from 'react'
import { Check, EyeOff, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BUYERS, CENTRES, CENTRE_IDS } from '@/data/story'
import { invite, useApp } from '@/store/store'
import { Choice, Face, Page, PageHead, Section, Segments } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'

const ROLES: Record<string, { can: string[]; not: string[] }> = {
  'Centre manager': { can: ['Their own centre’s farms and harvests', 'Order requests, shortages and pickups', 'Rejected produce and weight questions'], not: ['Other centres', 'What the buyer pays', 'Payments and loans'] },
  'Collection staff': { can: ['Their trips and stops', 'Quality checks and weighing', 'Adding farms and crop checks'], not: ['Prices and payments', 'Loans', 'Weight questions'] },
  Buyer: { can: ['Crops on offer', 'Their own orders and invoices', 'Their quality checks'], not: ['What farmers are paid', 'Other buyers’ orders', 'Loans'] },
  'Co-op manager': { can: ['Every centre, order and harvest', 'Payments and loans', 'Price questions, and any a centre can’t settle', 'People'], not: [] },
}
export function RoleSees({ role }: { role: string }) {
  const r = ROLES[role]; if (!r) return null
  return <div className="flex flex-col gap-5"><div><h3 className="font-semibold">They can see</h3><ul className="mt-2 flex flex-col gap-2">{r.can.map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-0.5 size-4.5 shrink-0 text-ok" aria-hidden />{x}</li>)}</ul></div>{r.not.length > 0 && <div><h3 className="font-semibold">Hidden from them</h3><ul className="mt-2 flex flex-col gap-2 text-muted-foreground">{r.not.map((x) => <li key={x} className="flex gap-2.5"><EyeOff className="mt-0.5 size-4.5 shrink-0" aria-hidden />{x}</li>)}</ul></div>}</div>
}
const T = { all: 'Everyone', 'Centre manager': 'Centre managers', 'Collection staff': 'Collection staff', Buyer: 'Buyers' } as const
export default function People() {
  const d = useApp(), [t, setT] = useState<keyof typeof T>('all'), [who, setWho] = useState<{ name: string; role: string; where: string; invited?: boolean } | null>(null), [add, setAdd] = useState(false)
  const all = [{ name: 'Meera', role: 'Co-op manager', where: 'All centres', me: true }, ...d.people.map((p) => ({ ...p, me: false })), { name: BUYERS.amart.name, role: 'Buyer', where: '', me: false }, { name: BUYERS.fresh.name, role: 'Buyer', where: '', me: false }] as { name: string; role: string; where: string; invited?: boolean; me: boolean }[], list = all.filter((p) => t === 'all' || p.role === t)
  return (
    <Page className="max-w-[860px]">
      <PageHead title="People"><Button onClick={() => setAdd(true)}><Plus />Invite someone</Button></PageHead>
      <Segments label="Show" value={t} onChange={setT} items={(Object.keys(T) as (keyof typeof T)[]).map((id) => ({ id, label: T[id], n: id === 'all' ? all.length : all.filter((p) => p.role === id).length }))} className="mb-2" />
      <ul className="divide-y">{list.map((p) => <li key={p.name + p.role}><button type="button" onClick={() => setWho(p)} className="press focus-ring flex w-full items-center gap-4 py-3.5 text-left hover:bg-muted/60 active:!scale-100"><Face name={p.name} className="size-11" /><span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}{p.me && <span className="font-normal text-muted-foreground"> (you)</span>}</span><span className="block text-sm text-muted-foreground">{p.role}{p.where && `, ${p.where}`}</span></span>{p.invited && <span className="text-sm font-medium text-warn">Invited</span>}</button></li>)}</ul>
      <p className="mt-5 text-sm text-muted-foreground">Farmers aren’t on this list. Collection staff add them when they visit the farm.</p>
      <Details open={!!who} onClose={() => setWho(null)} title={who?.name} sub={who && `${who.role}${who.where ? `, ${who.where}` : ''}`}>{who && <RoleSees role={who.role} />}</Details>
      <Invite open={add} onClose={() => setAdd(false)} />
    </Page>
  )
}
function Invite({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [role, setRole] = useState('Centre manager'), [c, setC] = useState<string>('Mhasrul'), linked = role === 'Centre manager' || role === 'Collection staff', ok = name.trim() && phone.replace(/\D/g, '').length >= 6
  const send = () => { invite(name.trim(), role, linked ? c : role === 'Buyer' ? '' : 'All centres'); toast.success(`${name.trim()} has been invited`, { description: 'They get a link by text message.' }); setName(''); setPhone(''); onClose() }
  return (
    <Details open={open} onClose={onClose} title="Invite someone" footer={<Button className="w-full" disabled={!ok} onClick={send}>Send invitation</Button>}>
      <div className="flex flex-col gap-6">
        <div><label htmlFor="p-name" className="mb-2 block font-semibold">Name</label><Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" autoComplete="off" /></div>
        <div><label htmlFor="p-phone" className="mb-2 block font-semibold">Phone number</label><Input id="p-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" autoComplete="off" /></div>
        <Section title={<span className="text-base">Role</span>}><div role="radiogroup" aria-label="Role" className="flex flex-col gap-2">{Object.keys(ROLES).map((r) => <Choice key={r} on={r === role} onPick={() => setRole(r)} title={r} className="p-3" />)}</div></Section>
        {linked && <div><p className="mb-2 font-semibold">Centre</p><div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Centre">{CENTRE_IDS.map((k) => { const n = CENTRES[k].name; return <Button key={k} type="button" role="radio" aria-checked={n === c} variant={n === c ? 'default' : 'outline'} onClick={() => setC(n)}>{n}</Button> })}</div></div>}
        <div className="border-t pt-5"><RoleSees role={role} /></div>
      </div>
    </Details>
  )
}
