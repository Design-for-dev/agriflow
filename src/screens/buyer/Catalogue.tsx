import { useState } from 'react'
import { motion } from 'motion/react'
import { ChevronRight, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CATALOGUE, CATALOGUE_WEEKS, CROPS, type Crop } from '@/data/story'
import { CROP_PHOTO } from '@/data/images'
import { day, kg, low } from '@/lib/format'
import { quick } from '@/lib/motion'
import { mut, setCart, useApp } from '@/store/store'
import { lotsListed } from '@/store/derive'
import type { Lot } from '@/store/types'
import { CropImage, DoneMark, Nothing, Page, Pic, Section } from '@/components/agri/bits'
import { PhotoStrip } from '@/components/agri/photo'
import { Details } from '@/components/agri/panels'
import { ShopBar } from './index'
import { expected, lowDay, ruleOf, ruleText, weekOfDay, when } from './shop'
import { cn } from '@/lib/utils'

const CATS: { id: string; name: string; crops: string[] }[] = [
  { id: 'oni', name: 'Onions and potatoes', crops: ['Onions', 'Potatoes'] }, { id: 'tom', name: 'Tomatoes and cucumber', crops: ['Tomatoes', 'Cucumber'] }, { id: 'car', name: 'Carrots', crops: ['Carrots'] }, { id: 'cab', name: 'Cabbage and cauliflower', crops: ['Cabbage', 'Cauliflower'] },
  { id: 'bea', name: 'Beans and okra', crops: ['Beans', 'Okra'] }, { id: 'chi', name: 'Green chillies', crops: ['Green chillies'] }, { id: 'fru', name: 'Fruits', crops: ['Watermelon', 'Mangoes'] }, { id: 'low', name: 'Lower price', crops: ['Cauliflower', 'Cabbage'] },
]
const SOON = [['Watermelon', 'Likely in March', 'fru'], ['Cucumber', 'Likely in March', 'tom'], ['Mangoes', 'Likely in May', 'fru']]
export default function Catalogue() {
  const d = useApp(), [find, setFind] = useState(''), [cat, setCat] = useState(''), [see, setSee] = useState<Crop | null>(null), [lot, setLot] = useState<Lot | null>(null), [how, setHow] = useState(false)
  const f = find.trim().toLowerCase(), hit = (n: string) => !f || n.toLowerCase().includes(f), n = d.cart.deliver
  const items = CATALOGUE.filter((c) => hit(c.crop) && (!cat || f || c.cat === cat)), lots = lotsListed(d).filter((l) => l.left > 0 && hit(l.crop + ' lower price second quality ' + l.flaw) && (!cat || f || cat === 'low')), soon = SOON.filter(([x, , c]) => hit(x) && (!cat || f || c === cat))
  const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{children}</div>
  const group = (g: 'ev' | 'gr') => items.filter((c) => c.group === g)
  return (
    <>
      <ShopBar find={find} onFind={setFind} />
      <Page>
        {!f && <div className="no-scrollbar -mx-5 mb-9 flex items-start gap-3 overflow-x-auto px-5 lg:mx-0 lg:grid lg:grid-cols-8 lg:px-0" role="group" aria-label="Kinds of produce">
          {CATS.filter((c) => c.id !== 'low' || lotsListed(d).some((l) => l.left > 0)).map((c) => { const on = cat === c.id; return <button key={c.id} type="button" aria-pressed={on} onClick={() => setCat(on ? '' : c.id)} className="press focus-ring group w-24 shrink-0 rounded-2xl pb-1 text-center lg:w-auto"><span className={cn('relative mx-auto block size-[76px] rounded-full p-1 ring-2 ring-transparent transition-shadow duration-(--dur-quick)', on && 'ring-primary')}><Pic src={CROP_PHOTO[c.crops[0]](180)} alt="" className="size-full rounded-full" />{c.crops[1] && <Pic src={CROP_PHOTO[c.crops[1]](90)} alt="" className="absolute -right-1 bottom-0 size-9 rounded-full border-2 border-background" />}</span><span className={cn('mt-2 block text-[13px] leading-tight font-medium text-balance', on && 'font-semibold text-primary')}>{c.name}</span></button> })}
        </div>}
        {!f && !cat && <button type="button" onClick={() => setHow(true)} className="press focus-ring mb-9 flex w-full items-center gap-4 rounded-2xl bg-leaf-soft px-5 py-4 text-left active:!scale-100"><span className="flex-1"><b className="font-semibold">46 of our last 50 deliveries came on time,</b> and 44 came with the full amount.</span><span className="flex shrink-0 items-center gap-1 font-semibold text-primary">How we deliver<ChevronRight className="size-4" /></span></button>}
        {group('ev').length > 0 && <Section title="Everyday vegetables" className="mb-11"><Grid>{group('ev').map((c) => <Item key={c.crop} crop={c.crop} n={n} onSee={() => setSee(c.crop)} />)}</Grid></Section>}
        {group('gr').length > 0 && <Section title="Greens, beans and chillies" className="mb-11"><Grid>{group('gr').map((c) => <Item key={c.crop} crop={c.crop} n={n} onSee={() => setSee(c.crop)} />)}</Grid></Section>}
        {lots.length > 0 && <Section title="Lower price" sub={`Good to eat, with small marks. In stock, arrives by ${day(lowDay(d))}.`} className="mb-11"><Grid>{lots.map((l) => <LowItem key={l.id} l={l} onSee={() => setLot(l)} />)}</Grid></Section>}
        {soon.length > 0 && <Section title="Coming soon" sub="Tell the co-op if you want them." className="mb-6"><Grid>{soon.map(([x, t]) => { const on = d.wants.includes(x); return <div key={x}><Pic src={CROP_PHOTO[x](400)} alt={x} className="aspect-square w-full rounded-2xl" /><p className="mt-2.5 font-semibold">{x}</p><p className="text-sm text-muted-foreground">{t}</p>{on ? <DoneMark className="text-sm">We told the co-op</DoneMark> : <Button variant="outline" size="sm" className="mt-2" onClick={() => mut((s) => { s.wants.push(x) }, 0)}>I want this</Button>}</div> })}</Grid></Section>}
        {!items.length && !lots.length && !soon.length && <Nothing action={<Button variant="outline" onClick={() => { setFind(''); setCat('') }}>Show everything</Button>}>We don’t have “{find}”. Try another word, or write to the co-op from any order.</Nothing>}
      </Page>
      <Details open={!!see} onClose={() => setSee(null)} title={see} sub={see ? `₹${CROPS[see].price} a kg` : ''}>{see && <>
        <CropImage crop={see} w={800} h={500} className="aspect-[8/5] w-full rounded-xl" />
        <h3 className="mt-5 font-semibold">What we expect from the farms</h3>
        <ul className="mt-2">{CATALOGUE.find((c) => c.crop === see)!.a.map((v, i) => { const top = Math.max(...CATALOGUE.find((c) => c.crop === see)!.a, 1), on = i === weekOfDay(n); return <li key={i} className="grid grid-cols-[7.5rem_minmax(0,1fr)_5rem] items-center gap-3 py-2"><span className={cn('text-sm', on && 'font-semibold')}>{CATALOGUE_WEEKS[i]}</span><span className="h-2.5 rounded-full bg-muted"><span className={cn('block h-full rounded-full', on ? 'bg-primary' : 'bg-chart-2')} style={{ width: `${(v / top) * 100}%` }} /></span><span className="text-right text-sm font-medium">{v ? kg(v) : 'None'}</span></li> })}</ul>
        <h3 className="mt-5 font-semibold">Your quality checks</h3><p className="text-muted-foreground">{ruleText(ruleOf(d, see))}</p>
        <p className="mt-4 text-sm text-muted-foreground">The same list is used at the farm, at the centre, and at your door.</p></>}</Details>
      <Details open={!!lot} onClose={() => setLot(null)} title={lot ? `${lot.crop}, second quality` : ''} sub={lot ? `₹${lot.price} a kg, ${kg(lot.left)} in stock` : ''}>{lot && <><PhotoStrip cols={2} shots={[{ kind: 'fail', crop: lot.crop, label: lot.flaw }, { kind: 'scale', crop: lot.crop, kg: lot.kg, label: `All ${kg(lot.kg)}` }]} /><h3 className="mt-5 font-semibold">Why it costs less</h3><p className="text-muted-foreground">{lot.why}</p><p className="mt-3 text-muted-foreground">Arrives by {day(lowDay(d))}. First quality {low(lot.crop)} is ₹{CROPS[lot.crop].price} a kg.</p></>}</Details>
      <Details open={how} onClose={() => setHow(false)} title="How we deliver" sub="Our last 50 deliveries, to all buyers. Example figures.">
        <ul className="flex flex-col gap-6 pt-2">{([[46, 50, 'came on time'], [44, 50, 'came with the full amount'], [97, 100, 'kilos in 100 passed your checks at the door']] as const).map(([a, b, t]) => <li key={t}><p><b className="text-2xl font-semibold">{a} of {b}</b> <span className="text-muted-foreground">{t}</span></p><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><motion.div initial={{ width: 0 }} animate={{ width: `${(a / b) * 100}%` }} transition={{ duration: 0.32 }} className="h-full rounded-full bg-primary" /></div></li>)}</ul>
        <p className="mt-6 text-muted-foreground">When an order was short, all 6 buyers were told the day before or earlier.</p>
      </Details>
    </>
  )
}
function Add({ on, value, max, step, min, label, onSet, onAdd, off }: { on: boolean; value: number; max: number; step: number; min: number; label: string; onSet: (n: number) => void; onAdd: () => void; off?: boolean }) {
  return (
    <span className="absolute inset-x-2 bottom-2 flex justify-end">
      {on ? <motion.span layout initial={{ opacity: 0, width: 72 }} animate={{ opacity: 1, width: '100%' }} transition={quick} className="flex h-11 items-center justify-between overflow-hidden rounded-xl bg-primary text-white shadow-md">
        <button type="button" aria-label={`Less ${label}`} onClick={() => onSet(value <= min ? 0 : Math.max(min, value - step))} className="press focus-ring grid h-11 w-10 place-items-center hover:bg-black/10"><Minus className="size-[18px]" strokeWidth={2.6} /></button>
        <label className="flex items-baseline gap-0.5 text-[15px] font-semibold"><input inputMode="numeric" aria-label={`Kilos of ${label}`} value={value} onChange={(e) => onSet(Math.min(9999, Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || min))} onFocus={(e) => e.target.select()} className="w-[4.2ch] bg-transparent text-right outline-none" />kg</label>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onSet(Math.min(max, value + step))} className="press focus-ring grid h-11 w-10 place-items-center hover:bg-black/10 disabled:opacity-40"><Plus className="size-[18px]" strokeWidth={2.6} /></button>
      </motion.span> : <button type="button" disabled={off} onClick={onAdd} aria-label={`Add ${label}`} className="press focus-ring h-11 rounded-xl border border-primary bg-card px-5 font-semibold text-primary shadow-sm disabled:border-input disabled:text-muted-foreground disabled:shadow-none">Add</button>}
    </span>
  )
}
function Item({ crop, n, onSee }: { crop: Crop; n: number; onSee: () => void }) {
  const q = useApp((d) => d.cart.qty[crop] ?? 0), have = expected(crop, n), over = q > have
  const set = (v: number) => setCart((c) => { if (v) c.qty[crop] = v; else delete c.qty[crop] })
  return (
    <div>
      <div className="relative"><button type="button" onClick={onSee} aria-label={`${crop}. See details`} className="focus-ring block w-full overflow-hidden rounded-2xl"><CropImage crop={crop} w={420} h={420} className={cn('aspect-square size-auto w-full rounded-2xl', !have && !q && 'opacity-45')} /></button><Add on={q > 0} off={!have} value={q} min={5} max={9999} step={q >= 50 ? 10 : 5} label={low(crop)} onSet={set} onAdd={() => set(Math.min(have, 50))} /></div>
      <p className="mt-2.5 leading-tight font-semibold">{crop}</p><p><b className="text-lg font-semibold">₹{CROPS[crop].price}</b><span className="text-muted-foreground"> a kg</span></p>
      <p className={cn('text-sm', over ? 'font-medium text-bad' : have ? 'text-ok' : 'text-muted-foreground')}>{over ? `Only ${kg(have)} expected on ${day(n)}` : have ? `Up to ${kg(have)} on ${day(n)}` : when(crop, n)}</p>
    </div>
  )
}
function LowItem({ l, onSee }: { l: Lot; onSee: () => void }) {
  const q = useApp((d) => d.cart.low[l.id] ?? 0), set = (v: number) => setCart((c) => { if (v) c.low[l.id] = Math.min(v, l.left); else delete c.low[l.id] })
  return (
    <div>
      <div className="relative"><button type="button" onClick={onSee} aria-label={`${l.crop}, second quality. See photos`} className="focus-ring block w-full overflow-hidden rounded-2xl"><CropImage crop={l.crop} w={420} h={420} className="aspect-square size-auto w-full rounded-2xl" /><span className="absolute top-2 left-2 rounded-md bg-warn-soft px-2 py-1 text-xs font-semibold text-warn">{l.flaw}</span></button><Add on={q > 0} value={q} min={1} max={l.left} step={1} label={`${low(l.crop)}, second quality`} onSet={set} onAdd={() => set(l.left)} /></div>
      <p className="mt-2.5 leading-tight font-semibold">{l.crop}, second quality</p><p><b className="text-lg font-semibold">₹{l.price}</b><span className="text-muted-foreground"> a kg</span></p><p className="text-sm text-ok">{kg(l.left)} in stock</p>
    </div>
  )
}
