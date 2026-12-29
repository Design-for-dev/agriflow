import { Link } from 'react-router'
import { ChevronRight, Truck } from 'lucide-react'
import { BUYER_NAME, CENTRES, CENTRE_IDS, type CentreId } from '@/data/story'
import { and, clock, day, dayLong, inr, kg, low, sum } from '@/lib/format'
import { useApp } from '@/store/store'
import { buyerOf, deliveryTrips, ledger, orderKg } from '@/store/derive'
import { CropImage, Money, Page, Section, TextLink } from '@/components/agri/bits'
import { NeedsYouList } from '@/components/agri/needs'
import { PHOTO } from '@/data/images'
import { cn } from '@/lib/utils'
import { coopNeeds } from './needs'

const FARMS: Record<CentreId, [number, number]> = { n: [6, 6], g: [3, 3], e: [4, 4], s: [3, 5], p: [5, 5] }
export default function Home() {
  const d = useApp(), needs = coopNeeds(d), big = needs.find((x) => x.big), rest = needs.filter((x) => x !== big)
  const L = ledger(d), week = L.days.filter((x) => x.day >= d.day && x.day <= d.day + 4), inn = sum(week.map((x) => x.inn)), out = sum(week.map((x) => x.pay))
  const drops = d.day === 13 ? [{ who: BUYER_NAME, what: 'Cauliflower, 120 kg', at: '9:10 am', done: true, crop: 'Cauliflower' }, { who: 'Hilltop Stores', what: 'Onions, 80 kg', at: '11:30 am', done: false, crop: 'Onions' }, { who: 'Valley Grocers', what: 'Cabbage, 40 kg', at: '2:30 pm', done: false, crop: 'Cabbage' }]
    : deliveryTrips(d, d.day).flatMap((t) => t.drops.map((x) => ({ who: buyerOf(d.orders[x.order]), what: and(x.items.map((i) => `${low(i.crop)}, ${kg(i.kg)}`)).replace(/^./, (c) => c.toUpperCase()), at: clock(x.at), done: !!d.orders[x.order].received, crop: x.items[0].crop as string })))
  return (
    <Page>
      <p className="text-muted-foreground">{dayLong(d.day)}</p>
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.015em]">Good morning, Meera</h1>
      {big && (
        <Link to={big.to} className="press focus-ring group relative mt-5 grid overflow-hidden rounded-2xl bg-deep text-deep-foreground sm:grid-cols-[1fr_minmax(0,42%)]">
          <div className="relative z-10 p-6 md:p-7"><p className="text-sm text-deep-foreground/80">{big.when}</p><h2 className="mt-1 text-2xl leading-tight font-semibold">{big.title}</h2><p className="mt-2 max-w-md text-deep-foreground/85">{big.text}</p><span className="mt-5 inline-flex h-11 items-center rounded-lg bg-white px-4 font-semibold text-deep">{big.cta}</span></div>
          <div className="relative max-sm:h-24"><div className="absolute inset-0 grid grid-cols-4 gap-0.5 sm:grid-cols-2">{big.crops.slice(0, 4).map((c, i, a) => <CropImage key={c} crop={c} alt="" w={300} className={cn('size-full min-h-0 rounded-none', a.length === 1 && 'col-span-4 sm:col-span-2 sm:row-span-2', a.length === 3 && !i && 'sm:col-span-2')} />)}{!big.crops.length && <img src={PHOTO.crates(500, 320)} alt="" className="col-span-4 size-full object-cover sm:col-span-2" />}</div></div>
        </Link>
      )}
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Section title={big ? 'Also needs you' : 'Needs you'}><NeedsYouList items={rest} empty="Nothing needs you right now. New orders and problems show up here first." /></Section>
        <div className="flex flex-col gap-10">
          <Section title="Today’s deliveries" action={<TextLink to="/co-op/orders" className="text-sm">All orders</TextLink>}>
            {drops.length ? <ul className="flex flex-col gap-3.5">{drops.map((x) => <li key={x.who + x.what} className="flex items-center gap-3"><CropImage crop={x.crop} alt="" className="size-10" w={96} /><div className="min-w-0 flex-1 leading-tight"><p className="font-medium">{x.who}</p><p className="truncate text-sm text-muted-foreground">{x.what}</p></div><span className={cn('text-sm', x.done ? 'font-semibold text-ok' : 'text-muted-foreground')}>{x.done ? 'Delivered' : x.at}</span></li>)}</ul> : <p className="text-muted-foreground">No deliveries today.</p>}
          </Section>
          <Section title="Money this week" action={<TextLink to="/co-op/money" className="text-sm">See money</TextLink>}>
            <Bars inn={inn} out={out} />
          </Section>
        </div>
      </div>
      <Section title="Centres today" className="mt-10">
        <ul className="divide-y">
          {CENTRE_IDS.map((c) => { const [a, b] = d.day === 13 ? FARMS[c] : [FARMS[c][1], FARMS[c][1]]; const wait = c === 'n' ? 'See what is waiting' : c === 's' && d.day === 13 ? '1 thing waiting' : 'Nothing waiting'
            return <li key={c} className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_9rem] items-center gap-4 py-3.5 max-sm:grid-cols-[1fr_auto]"><span><span className="block font-semibold">{CENTRES[c].name}</span><span className="text-sm text-muted-foreground">{CENTRES[c].manager}</span></span><span className="max-sm:hidden"><span className="flex items-center gap-2 text-sm"><Truck className="size-4 text-muted-foreground" aria-hidden />{a} of {b} farms collected</span><span className="mt-1.5 block h-1.5 w-40 overflow-hidden rounded-full bg-muted"><span className="block h-full bg-chart-2" style={{ width: `${(a / b) * 100}%` }} /></span></span><span className="text-right text-sm"><span className="block font-medium">{kg(CENTRES[c].free)} free</span><span className="text-muted-foreground">{c === 'n' ? 'this week' : wait}</span></span></li> })}
        </ul>
      </Section>
      {d.day < 18 && <Section title="Harvest news" className="mt-10" action={<TextLink to="/co-op/harvests" className="text-sm">See harvests</TextLink>}>
        <ul className="grid gap-4 sm:grid-cols-2">{[['Potatoes', 'Sinnar has 110 kg fewer potatoes next week, after rain'], ['Beans', 'Ozar’s beans will be a week late']].map(([c, t]) => <li key={c}><Link to="/co-op/harvests" className="press focus-ring flex items-center gap-3.5 rounded-xl hover:bg-muted/60"><CropImage crop={c} alt="" className="size-16 rounded-xl" /><span className="flex-1 font-medium">{t}</span><ChevronRight className="size-4 text-muted-foreground" /></Link></li>)}</ul>
      </Section>}
    </Page>
  )
}
export function Bars({ inn, out }: { inn: number; out: number }) {
  const top = Math.max(inn, out, 1)
  return <div className="flex flex-col gap-3">{([['Coming in', inn, 'bg-primary'], ['To pay farmers', out, 'bg-chart-3']] as const).map(([t, n, c]) => <div key={t}><div className="flex justify-between text-sm"><span className="text-muted-foreground">{t}</span><Money n={n} className="font-semibold" /></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"><div className={cn('h-full origin-left rounded-full transition-transform duration-(--dur-slow) ease-out', c)} style={{ transform: `scaleX(${n / top})` }} /></div></div>)}</div>
}
export { day, inr, orderKg }
