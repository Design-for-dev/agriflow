import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { CENTRES, CENTRE_IDS, CENTRE_SHORT, CROPS, CROP_LIST, type BuyerId, type Crop } from '@/data/story'
import { BUYERS } from '@/data/story'
import { SURVEY } from '@/data/farms'
import { and, cap, kg, low, plural, sum } from '@/lib/format'
import { useApp } from '@/store/store'
import type { Data } from '@/store/types'
import { checkOf, farmNames, toAsk } from '@/store/farms'
import { CropImage, Face, Page, PageHead, Pair, Section, Segments, StatusBadge, TextLink } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'
import { hasAt, judge, planWeek, wants, weekText } from './supplyData'
import { SupplyBar } from './Supply'
import { cn } from '@/lib/utils'

/** What regular buyers take in a usual week. Example figures. */
const USUAL: Partial<Record<Crop, [BuyerId, number][]>> = {
  Onions: [['amart', 250], ['fresh', 100]], Tomatoes: [['amart', 300], ['fresh', 120]], Potatoes: [['fresh', 200], ['hill', 150], ['amart', 100]], Cauliflower: [['fresh', 80]], Carrots: [['fresh', 60]], Cabbage: [['amart', 90], ['hill', 35]], Okra: [['valley', 25]], Beans: [['valley', 20]], 'Green chillies': [['valley', 13]],
}
/** Next week uses real orders and what farms promised. Later weeks are a guess: less what usually falls short, against a usual week. */
function look(d: Data, crop: Crop, w: number, real: boolean) {
  const from = CENTRE_IDS.map((c) => ({ c, full: hasAt(d, c, crop, w), n: Math.round(real ? hasAt(d, c, crop, w) : hasAt(d, c, crop, w) * (1 - (CROPS[crop].short + CENTRE_SHORT[c]) / 100)) })).filter((x) => x.full)
  const who = real ? wants(d, crop, w).map((x) => ({ who: x.who, kg: x.kg, id: x.id })) : (USUAL[crop] ?? []).map(([b, n]) => ({ who: BUYERS[b].name, kg: n, id: '' }))
  const have = sum(from.map((x) => x.n)), want = sum(who.map((x) => x.kg))
  return { crop, w, real, from, who, have, want, ...judge(have, want) }
}
export default function Harvests() {
  const d = useApp(), w0 = planWeek(d), weeks = [0, 1, 2, 3].map((k) => w0 + k).filter((w) => w < 5), [phone, setPhone] = useState(String(weeks[Math.min(1, weeks.length - 1)])), [pick, set] = useState<[Crop, number] | null>(null)
  const real = (w: number) => w === w0 && CROP_LIST.some((c) => wants(d, c, w).length), at = (c: Crop, w: number) => look(d, c, w, real(w))
  const gone = CROP_LIST.map((c) => ({ c, first: weeks.slice(1).find((w) => at(c, w).tone === 'bad'), by: Math.max(...weeks.slice(1).map((w) => at(c, w).want - at(c, w).have), 0) })).filter((x) => x.first).sort((a, b) => b.by - a.by)
  const rows = [...CROP_LIST].sort((a, b) => Number(!gone.some((g) => g.c === a)) - Number(!gone.some((g) => g.c === b)) || gone.findIndex((g) => g.c === a) - gone.findIndex((g) => g.c === b)), cur = pick && at(...pick), carrots = checkOf(d, 'harish')
  const cell = (c: Crop, w: number, big?: boolean) => { const x = at(c, w); return <button type="button" onClick={() => set([c, w])} aria-label={`${c}, ${weekText(w)}: ${x.label}`} className={cn('press focus-ring block w-full rounded-lg px-2 py-2.5 text-left hover:bg-muted active:!scale-100', big && '-mx-2 w-[calc(100%+1rem)]')}><span className={cn('block text-[13px] leading-tight font-semibold', x.tone === 'bad' ? 'text-bad' : x.tone === 'warn' ? 'text-warn' : 'text-muted-foreground')}>{x.label}</span><SupplyBar have={x.have} want={x.want} tone={x.tone} className="mt-2 h-2" /></button> }
  return (
    <Page>
      <PageHead title="Upcoming harvests" sub="All centres, next four weeks" />
      {gone.length > 0 && <div className="mb-7 rounded-2xl bg-warn-soft p-5"><p className="text-lg leading-snug font-semibold">{gone.length} of {CROP_LIST.length} crops could run short after next week</p><p>{cap(and(gone.slice(0, 2).map((g) => `${low(g.c)} from ${weekText(g.first!)}`)))} have the biggest gaps.</p></div>}
      <p className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground"><span className="flex items-center gap-2"><span className="h-2 w-6 rounded-sm bg-chart-2" />Likely to come from farms</span><span className="flex items-center gap-2"><span className="h-4 w-[3px] rounded-full bg-foreground" />Likely to be wanted</span></p>
      <div className="max-md:hidden">
        <div className="grid grid-cols-[150px_repeat(4,minmax(0,1fr))] gap-x-3 border-b pb-2 text-sm">{[<span key="x" />, ...weeks.map((w) => <span key={w} className="px-2"><span className="block font-semibold">{weekText(w)}</span><span className="text-muted-foreground">{real(w) ? 'Orders so far' : 'A guess'}</span></span>)]}</div>
        <ul className="divide-y">{rows.map((c) => <li key={c} className="grid grid-cols-[150px_repeat(4,minmax(0,1fr))] items-center gap-x-3 py-1"><span className="flex items-center gap-3 font-medium"><CropImage crop={c} alt="" className="size-9" w={96} />{c}</span>{weeks.map((w) => <span key={w}>{cell(c, w)}</span>)}</li>)}</ul>
      </div>
      <div className="md:hidden"><Segments label="Week" value={phone} onChange={setPhone} items={weeks.map((w) => ({ id: String(w), label: weekText(w) }))} /><ul className="mt-2 divide-y">{rows.map((c) => <li key={c} className="flex items-center gap-3 py-1.5"><CropImage crop={c} alt="" className="size-11" w={96} /><span className="min-w-0 flex-1 pr-2"><span className="block font-medium">{c}</span>{cell(c, Number(phone), true)}</span></li>)}</ul></div>

      <div className="mt-11 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <Section title="Latest from the centres"><ul className="divide-y">{[
          ...(carrots ? [{ who: 'Farah', t: `Mhasrul’s carrots checked: ${carrots.kg ? `${kg(carrots.kg)}${carrots.move > 0 ? ', a week late' : carrots.move < 0 ? ', a week early' : ', on time'}` : 'lost'}`, s: 'Today', to: '' }] : []),
          { who: 'Priya', t: 'Sinnar lost 110 kg of potatoes to rain', s: 'Wed 13 Jan', to: '1055' }, { who: 'Dev', t: 'Ozar’s beans are a week late, now 25 to 31 Jan', s: 'Tue 12 Jan', to: '1056' }, { who: 'Farah', t: 'Mhasrul’s cauliflower is on time from 28 Jan', s: 'Tue 5 Jan', to: '' },
        ].map((x) => <li key={x.t} className="flex items-center gap-3.5 py-3.5"><Face name={x.who} /><span className="min-w-0 flex-1"><span className="block font-medium">{x.t}</span><span className="block text-sm text-muted-foreground">{x.who}, {x.s}</span></span>{x.to && <TextLink to={`/co-op/orders/${x.to}`} className="shrink-0 text-sm">Order {x.to}</TextLink>}</li>)}</ul></Section>
        <Section title={`${SURVEY.month} farm survey`} sub="Each centre asks every farm once a month"><ul className="divide-y">{([['Mhasrul', farmNames(d).length, farmNames(d).length - toAsk(d).length], ['Ozar', 9, 9], ['Sinnar', 11, d.day > SURVEY.by ? 11 : 9], ['Girnare', 8, 8], ['Niphad', 12, 12]] as const).map(([c, n, got]) => <li key={c} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-4 py-3.5"><span className="font-medium">{c}</span><span aria-hidden className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full origin-left rounded-full bg-chart-2 transition-transform duration-(--dur-slow) ease-out" style={{ transform: `scaleX(${got / n})` }} /></span><span className={cn('text-sm font-medium', got < n ? 'text-warn' : 'text-muted-foreground')}>{got < n ? `${got} of ${n} farms` : `All ${n} farms`}</span></li>)}</ul></Section>
      </div>
      <Details open={!!cur} onClose={() => set(null)} title={cur ? `${cur.crop}, ${weekText(cur.w)}` : ''} sub={cur && (cur.real ? 'Orders placed so far' : 'A guess, from planting dates and a usual week')} footer={cur && cur.tone !== 'done' && <Button className="w-full" asChild>{cur.real && cur.want > 0 ? <Link to="/co-op/supply">Plan supply</Link> : <Link to="/co-op/buyers">See buyers</Link>}</Button>}>
        {cur && <><StatusBadge tone={cur.tone}>{cur.label}</StatusBadge><SupplyBar have={cur.have} want={cur.want} tone={cur.tone} className="mt-4" />
          <h3 className="mt-6 mb-1 font-semibold">Where it comes from</h3>{cur.from.length ? <>{cur.from.map((x) => <Pair key={x.c} k={<>{CENTRES[x.c].name}{!cur.real && <span className="block text-sm">Farms expect {kg(x.full)}. {CROPS[cur.crop].short + CENTRE_SHORT[x.c]}% less usually arrives</span>}</>} v={kg(x.n)} />)}<Pair k="In all" v={kg(cur.have)} strong /></> : <p className="text-muted-foreground">No centre has any that week.</p>}
          <h3 className="mt-6 mb-1 font-semibold">{cur.real ? 'Who ordered it' : 'Who usually wants it'}</h3>{cur.who.length ? <>{cur.who.map((x) => <Pair key={x.who + x.id} k={x.who} v={kg(x.kg)} />)}<Pair k="In all" v={kg(cur.want)} strong /></> : <p className="text-muted-foreground">No orders yet.</p>}
          {(cur.tone === 'bad' || (cur.have > cur.want * 2 && cur.have)) && <p className="mt-6 rounded-xl bg-leaf-soft p-4">{cur.tone === 'bad' ? `Talk to these buyers early about a smaller amount or another crop, or plan to buy ${low(cur.crop)} from outside.` : `${kg(cur.have - cur.want)} has no buyer yet. Offer it to regular buyers first.`}</p>}</>}
      </Details>
    </Page>
  )
}
