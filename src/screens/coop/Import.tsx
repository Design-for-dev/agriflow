import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { FileSpreadsheet, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BUYERS, BUYER_NAME, CROP_LIST, type BuyerId, type Crop } from '@/data/story'
import { and, day, fromDate, kg, low, plural } from '@/lib/format'
import { makeXlsx, readSheet, saveFile } from '@/lib/excel'
import { swap } from '@/lib/motion'
import { addOrders, useApp, type NewOrder } from '@/store/store'
import { CropImage, Face, Note, Page, PageHead } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

const HEAD = ['Buyer', 'Crop', 'Kilos', 'Delivery date']
const EXAMPLE = [HEAD, ['Hilltop Stores', 'Onions', 80, '26/01/2027'], ['Hilltop Stores', 'Cabbage', 35, '26/01/2027'], ['Valley Grocers', 'Okra', 25, '27/01/2027'], ['FreshMart Grocers', 'Potatos', 120, '28/01/2027'], [BUYER_NAME, 'Tomatoes', 90, '29/01/2027']]
interface Row { buyer?: BuyerId; crop?: Crop; kg: number; deliver: number; said: string[] }

const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
/** How many letters differ. Used only to suggest a crop or a buyer, never to choose one. */
const apart = (a: string, b: string) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, p[j] + 1, p[j - 1] + Number(a[i - 1] !== b[j - 1])); p = n } return p[b.length] }
const near = <T extends string>(s: string, all: [T, string][]) => all.map(([k, t]) => [k, apart(plain(s), plain(t))] as const).filter((x) => x[1] <= 3).sort((a, b) => a[1] - b[1])[0]?.[0]
const NAMES = (Object.keys(BUYERS) as BuyerId[]).map((b): [BuyerId, string] => [b, BUYERS[b].name]), CROPS_ = CROP_LIST.map((c): [Crop, string] => [c, c])
/** 26/01/2027, 26-1-27, 2027-01-26, or the day number Excel keeps. */
function dayOf(s: string) {
  if (/^\d{5}(\.\d+)?$/.test(s)) return fromDate(new Date(1899, 11, 30 + Math.floor(Number(s))))
  const m = s.match(/^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})$/); if (!m) return NaN
  const [a, b, c] = m.slice(1).map(Number), [y, q, x] = a > 31 ? [a, b, c] : [c < 100 ? 2000 + c : c, b, a]
  return fromDate(new Date(y, q - 1, x))
}
function parse(rows: string[][]): Row[] {
  const head = rows[0]?.map(plain) ?? [], find = (...w: string[]) => head.findIndex((h) => w.some((x) => h.includes(x))), at = [find('buyer', 'customer', 'store'), find('crop', 'item', 'product', 'produce'), find('kilo', 'kg', 'quantity', 'qty', 'weight'), find('deliver', 'date', 'day')]
  if (at.some((i) => i < 0)) throw new Error('columns')
  return rows.slice(1).map((r) => { const said = at.map((i) => r[i] ?? ''); return { said, buyer: NAMES.find((x) => plain(x[1]) === plain(said[0]))?.[0], crop: CROPS_.find((x) => plain(x[1]) === plain(said[1]))?.[0], kg: Math.round(parseFloat(said[2].replace(/,/g, '')) || 0), deliver: dayOf(said[3]) } })
}

/** Orders that buyers sent on a spreadsheet become normal orders, after a quick look. */
export default function Import() {
  const d = useApp(), go = useNavigate(), pick = useRef<HTMLInputElement>(null), [name, setName] = useState(''), [rows, setRows] = useState<Row[]>([]), [err, setErr] = useState(''), [over, setOver] = useState(false)
  const read = async (f?: File) => { if (!f) return; try { const r = parse(await readSheet(f)); if (!r.length) throw new Error('empty'); setRows(r); setName(f.name); setErr('') } catch (e) { setErr(e instanceof Error && e.message === 'columns' ? `This file needs four columns: ${and(HEAD.map(low))}.` : e instanceof Error && e.message === 'empty' ? 'This file has no orders in it.' : 'This file can’t be read. Save it as .xlsx or .csv, and try again.') } }
  const example = () => makeXlsx(EXAMPLE, [22, 14, 10, 16]), set = (i: number, p: Partial<Row>) => setRows((x) => x.map((r, k) => (k === i ? { ...r, ...p } : r)))
  const wrong = (r: Row) => !r.buyer ? 'buyer' : !r.crop ? 'crop' : r.kg < 1 ? 'kg' : !(r.deliver > d.day + 1) ? 'day' : ''
  const bad = rows.filter(wrong).length, orders = [...rows.filter((r) => !wrong(r)).reduce((m, r) => { const k = `${r.buyer}-${r.deliver}`, o = m.get(k) ?? { buyer: r.buyer!, deliver: r.deliver, items: [] }, was = o.items.find((x) => x.crop === r.crop); if (was) was.kg += r.kg; else o.items.push({ crop: r.crop!, kg: r.kg }); return m.set(k, o) }, new Map<string, NewOrder>()).values()]
  const save = () => { const ids = addOrders(orders); toast.success(`${plural(ids.length, 'order')} added`, { description: 'Next, choose a centre for each one.' }); void go('/co-op/orders') }
  return (
    <Page className="max-w-[860px]">
      <PageHead title="Import from Excel" back={{ to: '/co-op/orders', label: 'All orders' }} />
      <input ref={pick} type="file" accept=".xlsx,.csv" className="sr-only" aria-label="Choose a file" tabIndex={-1} onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
      <AnimatePresence mode="popLayout" initial={false}>
        {!name ? <motion.div key="pick" {...swap}>
          <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]) }} className={cn('flex flex-col items-center rounded-3xl bg-leaf-soft px-6 py-14 text-center transition-colors duration-(--dur-quick)', over && 'bg-accent')}>
            <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground"><FileSpreadsheet className="size-8" /></span>
            <p className="mt-5 text-xl font-semibold">Drop your order sheet here</p><p className="mt-1 text-muted-foreground">One row for each crop: {and(HEAD.map(low))}.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2"><Button size="lg" onClick={() => pick.current?.click()}><Upload />Choose a file</Button><Button size="lg" variant="outline" onClick={() => void read(new File([example()], 'orders-january.xlsx'))}>Use an example</Button></div>
          </div>
          {err && <Note tone="bad" className="mt-4">{err}</Note>}
          <Button variant="link" className="mt-3 px-0" onClick={() => saveFile(example(), 'orders-january.xlsx')}>Download the example sheet</Button>
        </motion.div> : <motion.div key="look" {...swap}>
          <div className="flex items-center gap-3.5 rounded-2xl bg-leaf-soft p-4"><FileSpreadsheet className="size-7 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{name}</p><p className="text-sm text-muted-foreground">{plural(rows.length, 'row')}, {plural(new Set(rows.map((r) => r.said[0] + r.said[3])).size, 'order')}</p></div><Button variant="ghost" size="icon" aria-label="Choose another file" onClick={() => { setName(''); setRows([]) }}><X /></Button></div>
          <ul className="mt-6 divide-y border-y">{rows.map((r, i) => { const w = wrong(r), guess = w === 'crop' ? near(r.said[1], CROPS_) : undefined, who = w === 'buyer' ? near(r.said[0], NAMES) : undefined; return (
            <li key={i} className={cn('py-3.5 transition-colors duration-(--dur-base)', w && '-mx-3 rounded-xl bg-warn-soft px-3')}>
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_6rem_7rem]">
                {r.crop ? <CropImage crop={r.crop} alt="" className="size-12" w={96} /> : <Face name={r.said[0]} className="size-12" />}
                <span className="min-w-0"><span className="block truncate font-semibold">{r.buyer ? BUYERS[r.buyer].name : r.said[0] || 'No buyer'}</span><span className="block text-sm text-muted-foreground sm:hidden">{r.crop ?? r.said[1]}, {Number.isFinite(r.deliver) ? day(r.deliver) : r.said[3]}</span></span>
                <span className={cn('max-sm:hidden', w === 'crop' && 'font-semibold text-warn')}>{r.crop ?? r.said[1]}</span><span className="text-right font-semibold sm:text-left">{r.kg ? kg(r.kg) : r.said[2]}</span><span className="text-muted-foreground max-sm:hidden">{Number.isFinite(r.deliver) ? day(r.deliver) : r.said[3]}</span>
              </div>
              {w && <div className="mt-3 flex flex-wrap items-center gap-2.5 pl-16 max-sm:pl-0"><span className="text-sm font-medium text-warn">{w === 'crop' ? `We don’t know “${r.said[1]}”.` : w === 'buyer' ? `We don’t know “${r.said[0]}”.` : w === 'kg' ? 'How many kilos?' : 'This delivery day is not possible.'}</span>
                {guess && <Button size="sm" onClick={() => set(i, { crop: guess })}>It means {low(guess)}</Button>}{who && <Button size="sm" onClick={() => set(i, { buyer: who })}>It is {BUYERS[who].name}</Button>}
                {w === 'crop' && <Select onValueChange={(v) => set(i, { crop: v as Crop })}><SelectTrigger className="h-11! w-44 bg-background" aria-label="Choose the crop"><SelectValue placeholder="Another crop" /></SelectTrigger><SelectContent>{CROP_LIST.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>}
                {w === 'buyer' && <Select onValueChange={(v) => set(i, { buyer: v as BuyerId })}><SelectTrigger className="h-11! w-52 bg-background" aria-label="Choose the buyer"><SelectValue placeholder="Another buyer" /></SelectTrigger><SelectContent>{NAMES.map(([k, t]) => <SelectItem key={k} value={k}>{t}</SelectItem>)}</SelectContent></Select>}
                <Button size="sm" variant="ghost" onClick={() => setRows((x) => x.filter((_, k) => k !== i))}>Leave it out</Button></div>}
            </li>) })}</ul>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3"><Button size="lg" disabled={!!bad || !orders.length} onClick={save}>Add {plural(orders.length, 'order')}</Button>{bad > 0 && <p className="text-sm font-medium text-warn">{plural(bad, 'row')} to fix first</p>}</div>
        </motion.div>}
      </AnimatePresence>
    </Page>
  )
}
