import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { Pencil, Plus, ShoppingCart, Trash2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { TERMS, type Crop } from '@/data/story'
import { day, inr, kg, low, plural } from '@/lib/format'
import { leave } from '@/lib/motion'
import { mut, placeOrder, setCart, setRule, useApp } from '@/store/store'
import type { Place, Rule } from '@/store/types'
import { Choice, CropImage, KgStepper, Money, Note, Nothing, Page, PageHead, TextLink } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'
import { DayCalendar, ShopBar, Totals } from './index'
import { RuleEditor } from './Rules'
import { cartSum, checksOf, enough, firstDay, lowDay, ruleOf, ruleText } from './shop'

function Sum({ children, note }: { children: React.ReactNode; note?: string }) {
  const c = cartSum(useApp())
  return <aside className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+92px)]"><div className="flex justify-between py-1.5"><span className="text-muted-foreground">{plural(c.items, 'item')}</span><Money n={c.total} className="font-medium" /></div><Totals /><div className="mt-2 flex items-baseline justify-between border-t pt-3.5 text-lg font-semibold"><span>Total</span><Money n={c.total} className="text-2xl" /></div><div className="mt-4">{children}</div>{note && <p className="mt-3 text-sm text-muted-foreground">{note}</p>}</aside>
}
export default function Cart() {
  const d = useApp(), c = cartSum(d), go = useNavigate(), n = d.cart.deliver, [ed, setEd] = useState<Crop | null>(null), [draft, setD] = useState<Rule | null>(null)
  const set = (k: Crop, v: number) => setCart((x) => { x.qty[k] = v }), drop = (k: Crop) => { const was = d.cart.qty[k]!; setCart((x) => { delete x.qty[k] }); toast(`${k} removed`, { action: { label: 'Undo', onClick: () => set(k, was) } }) }
  return (
    <>
      <ShopBar />
      <Page>
        <PageHead title="Cart" back={{ to: '/buyer/order', label: 'Keep shopping' }} />
        {!c.items ? <Nothing action={<Button asChild><Link to="/buyer/order">Order produce</Link></Button>}><ShoppingCart className="mx-auto mb-2 size-7" />Your cart is empty.</Nothing> : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div>
              {c.lines.length > 0 && <><h2 className="flex items-center gap-2 border-b pb-3 font-semibold"><Truck className="size-5 text-primary" aria-hidden />Arrives {day(n)}, before 9 am</h2>
                <ul><AnimatePresence initial={false}>{c.lines.map((l) => { const over = l.kg > l.have; return (
                  <motion.li key={l.crop} {...leave} className="overflow-hidden border-b"><div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 gap-y-3 py-5 sm:grid-cols-[auto_minmax(0,1fr)_13rem_6rem]">
                    <CropImage crop={l.crop} alt="" className="size-20 rounded-2xl" w={220} />
                    <div className="min-w-0"><p className="text-lg leading-tight font-semibold">{l.crop}</p><p className="text-muted-foreground">{inr(l.price)} a kg</p><p className="mt-1.5 text-sm text-muted-foreground">{ruleText(ruleOf(d, l.crop))} <button type="button" onClick={() => { setD(structuredClone(ruleOf(d, l.crop))); setEd(l.crop) }} className="press focus-ring rounded font-semibold text-primary hover:underline">Change<span className="sr-only"> the checks for {low(l.crop)}</span></button></p></div>
                    <div className="flex items-start justify-end gap-1 max-sm:justify-start max-sm:col-span-2 max-sm:col-start-2 max-sm:row-start-2"><KgStepper value={l.kg} min={5} max={9999} step={l.kg >= 50 ? 10 : 5} label={l.crop} onChange={(v) => set(l.crop, v)} /><Button variant="ghost" size="icon" aria-label={`Remove ${low(l.crop)}`} onClick={() => drop(l.crop)}><Trash2 className="text-muted-foreground" /></Button></div>
                    <Money n={l.total} className="justify-self-end pt-2 text-lg font-semibold max-sm:col-start-3 max-sm:row-start-1 max-sm:pt-0" />
                    {over && <Note tone="warn" className="col-span-full">{l.have ? `We expect only ${kg(l.have)} on this day.` : 'Not available on this day.'} {enough(l.crop, l.kg) || 'Order less, or pick another day.'}</Note>}
                  </div></motion.li>) })}</AnimatePresence></ul></>}
              {c.low.length > 0 && <><h2 className="mt-8 flex items-center gap-2 border-b pb-3 font-semibold"><Truck className="size-5 text-primary" aria-hidden />Lower price, arrives by {day(lowDay(d))}</h2><ul className="divide-y">{c.low.map((l) => <li key={l.lot.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[auto_minmax(0,1fr)_13rem_6rem]"><CropImage crop={l.lot.crop} alt="" className="size-20 rounded-2xl" w={220} /><div><p className="text-lg leading-tight font-semibold">{l.lot.crop}, second quality</p><p className="text-muted-foreground">{inr(l.lot.price)} a kg. {l.lot.flaw}</p></div><div className="flex justify-end gap-1 max-sm:col-start-2 max-sm:justify-start"><KgStepper value={l.kg} min={1} max={l.lot.left} step={1} label={l.lot.crop} onChange={(v) => setCart((x) => { x.low[l.lot.id] = v })} /><Button variant="ghost" size="icon" aria-label={`Remove ${low(l.lot.crop)}`} onClick={() => setCart((x) => { delete x.low[l.lot.id] })}><Trash2 className="text-muted-foreground" /></Button></div><Money n={l.total} className="justify-self-end text-lg font-semibold max-sm:col-start-3 max-sm:row-start-1" /></li>)}</ul></>}
            </div>
            <Sum note="You pay only for what you accept, after delivery."><Button size="xl" className="w-full" disabled={c.over.length > 0} onClick={() => void go('/buyer/delivery')}>Continue to delivery</Button>{c.over.length > 0 && <p className="mt-2 text-sm font-medium text-bad" role="alert">Change {c.over.map((x) => low(x.crop)).join(', ')} first.</p>}</Sum>
          </div>
        )}
      </Page>
      <Details open={!!ed} onClose={() => setEd(null)} title={ed ?? ''} sub="Checks for this order" footer={<><Button disabled={!draft || !checksOf(draft).length} onClick={() => { setCart((x) => { x.over[ed!] = draft! }); setEd(null); toast.success('Checks changed for this order') }}>Use for this order</Button><Button variant="outline" disabled={!draft || !checksOf(draft).length} onClick={() => { setRule(ed!, draft); setCart((x) => { delete x.over[ed!] }); setEd(null); toast.success('Checks saved for every new order') }}>Save for every order</Button></>}>{ed && draft && <RuleEditor crop={ed} rule={draft} onChange={setD} />}</Details>
    </>
  )
}

export function Delivery() {
  const d = useApp(), c = cartSum(d), go = useNavigate(), n = d.cart.deliver, [ed, setEd] = useState<{ i: number; p: Place } | null>(null), [note, setNote] = useState(d.cart.note)
  if (!c.items) return <><ShopBar /><Page><PageHead title="Delivery" back={{ to: '/buyer/cart', label: 'Back to cart' }} /><Nothing action={<Button asChild><Link to="/buyer/order">Order produce</Link></Button>}>Your cart is empty.</Nothing></Page></>
  return (
    <>
      <ShopBar />
      <Page>
        <PageHead title="Delivery" back={{ to: '/buyer/cart', label: 'Back to cart' }} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-9">
            {c.lines.length > 0 && <section><h2 className="mb-1 text-lg font-semibold">When should it arrive?</h2><p className="text-muted-foreground">46 of our last 50 deliveries came on time.</p><div className="mt-3 flex flex-wrap items-center gap-8"><DayCalendar first={firstDay(d)} className="rounded-2xl border p-3 [--cell-size:--spacing(10)]" /><div><p className="text-3xl font-semibold tracking-tight">{day(n)}</p><p className="text-muted-foreground">In {plural(n - d.day, 'day')}, before 9 am</p></div></div>{c.over.length > 0 && <Note tone="warn" className="mt-3">There is not enough {c.over.map((x) => low(x.crop)).join(' and ')} on this day. {enough(c.over[0].crop, c.over[0].kg)} <TextLink to="/buyer/cart" className="text-warn underline">Change the cart</TextLink></Note>}</section>}
            <section><h2 className="mb-3 text-lg font-semibold">Where should we deliver?</h2><div role="radiogroup" className="grid gap-3 sm:grid-cols-2">{d.places.map((p, i) => <div key={i} className="relative"><Choice on={d.cart.place === i} onPick={() => setCart((x) => { x.place = i })} title={p.name} note={`${p.address}, ${p.pin}`} className="h-full pr-14" /><Button variant="ghost" size="icon" className="absolute top-1 right-1" aria-label={`Edit ${p.name}`} onClick={() => setEd({ i, p: { ...p } })}><Pencil /></Button></div>)}</div><Button variant="outline" className="mt-3" onClick={() => setEd({ i: -1, p: { name: '', address: '', pin: '', phone: '' } })}><Plus />Add an address</Button></section>
            <section><h2 className="mb-3 text-lg font-semibold">When would you like to pay?</h2><div role="radiogroup" aria-label="When to pay" className="grid gap-3 sm:grid-cols-2">{TERMS.filter((t) => t <= d.credit.amart).map((t) => <Choice key={t} on={d.cart.terms === t} onPick={() => setCart((x) => { x.terms = t })} title={`${t} days after delivery`} note={`By ${day(n + t)}, at the same price`} />)}</div></section>
            <section><Label htmlFor="note" className="mb-2 text-lg font-semibold">Note for the co-op</Label><Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => setCart((x) => { x.note = note })} placeholder="For example, which gate to use" className="min-h-24" maxLength={400} /></section>
          </div>
          <Sum note={`Nothing to pay today. You pay by ${day(n + d.cart.terms)}, and only for what you accept.`}><Button size="xl" className="w-full" disabled={c.over.length > 0} onClick={() => { setCart((x) => { x.note = note }); const id = placeOrder(); void go(`/buyer/placed/${id}`) }}>Place order</Button></Sum>
        </div>
      </Page>
      <AddressSheet key={ed ? ed.i : 'x'} ed={ed} onClose={() => setEd(null)} />
    </>
  )
}
function AddressSheet({ ed, onClose }: { ed: { i: number; p: Place } | null; onClose: () => void }) {
  const d = useApp(), [p, set] = useState<Place>(ed?.p ?? { name: '', address: '', pin: '', phone: '' }), [tried, setT] = useState(false)
  const err = { name: !p.name.trim() ? 'Enter a name for this place.' : d.places.some((x, i) => i !== ed?.i && x.name.toLowerCase() === p.name.trim().toLowerCase()) ? 'You already have a place with this name.' : '', address: p.address.trim() ? '' : 'Enter the full address.', pin: /^[1-9]\d{5}$/.test(p.pin) ? '' : 'Enter a 6 digit PIN code.' }
  const field = (k: 'name' | 'address' | 'pin', l: string, ph: string) => <div><Label htmlFor={'a-' + k} className="mb-1.5">{l}</Label><Input id={'a-' + k} value={p[k]} placeholder={ph} inputMode={k === 'pin' ? 'numeric' : undefined} maxLength={k === 'pin' ? 6 : 120} aria-invalid={tried && !!err[k]} aria-describedby={tried && err[k] ? `e-${k}` : undefined} onChange={(e) => set({ ...p, [k]: k === 'pin' ? e.target.value.replace(/\D/g, '') : e.target.value })} className="h-11" />{tried && err[k] && <p id={`e-${k}`} role="alert" className="mt-1 text-sm font-medium text-bad">{err[k]}</p>}</div>
  const save = () => { setT(true); if (err.name || err.address || err.pin) return; mut((s) => { const v = { ...p, name: p.name.trim(), address: p.address.trim() }; if (ed!.i < 0) { s.places.push(v); s.cart.place = s.places.length - 1 } else s.places[ed!.i] = v }, 0); toast.success('Address saved'); onClose() }
  return <Details open={!!ed} onClose={onClose} title={ed && ed.i >= 0 ? 'Edit address' : 'New address'} footer={<Button onClick={save}>Save address</Button>}><form className="flex flex-col gap-4 pt-1" onSubmit={(e) => { e.preventDefault(); save() }}>{field('name', 'Name', 'For example, Second store')}{field('address', 'Address', 'Building, street, area, city')}{field('pin', 'PIN code', '6 digits')}<button type="submit" className="sr-only">Save</button></form></Details>
}
