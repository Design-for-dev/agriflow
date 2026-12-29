import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CROPS, WEEK_START, type Crop } from '@/data/story'
import { HARVESTS, SURVEY } from '@/data/farms'
import { day, dayShort, kg, low, plural, range } from '@/lib/format'
import { useApp } from '@/store/store'
import { expectAt, harvestRows, surveyFarms, toAsk } from '@/store/farms'
import { weekOf } from '@/store/derive'
import { CropImage, Face, Page, PageHead, Section, Segments, StatusBadge } from '@/components/agri/bits'
import { cropChecks } from './needs'
import { cn } from '@/lib/utils'

const X0 = 4, X1 = 60, TICKS = [4, 11, 18, 25, 32, 39, 46, 53], pct = (n: number) => `${((Math.min(X1, Math.max(X0, n)) - X0) / (X1 - X0)) * 100}%`
export default function Calendar() {
  const d = useApp(), go = useNavigate(), [q] = useSearchParams(), [view, setView] = useState<'farm' | 'week'>('farm')
  const rows = harvestRows(d), crops = [...new Set(rows.map((r) => r.crop))], [crop, setCrop] = useState<Crop>(() => (q.get('crop') as Crop) || 'Cauliflower')
  const all = surveyFarms(d), left = toAsk(d).length
  const due = cropChecks(d).map((k) => HARVESTS.find((h) => h.key === k)!), list = rows.filter((r) => r.crop === crop)
  return (
    <Page>
      <PageHead title="Harvest calendar"><Button onClick={() => void go('/centre/planting')}><Plus />Record a planting</Button></PageHead>
      <Link to="/centre/survey" className="press focus-ring mb-10 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-leaf-soft p-5 active:!scale-100"><span className="min-w-0 flex-1 basis-64"><span className="block text-lg leading-snug font-semibold">{SURVEY.month} farm survey</span><span className="block text-muted-foreground">{left ? `${all.length - left} of ${all.length} farms have answered` : `All ${all.length} farms have answered. The next one starts on Mon 1 Feb.`}</span><span aria-hidden className="mt-2.5 block h-2 max-w-sm overflow-hidden rounded-full bg-background"><span className="block h-full origin-left rounded-full bg-primary transition-transform duration-(--dur-slow) ease-out" style={{ transform: `scaleX(${1 - left / all.length})` }} /></span></span><span className="inline-flex h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white">{left ? `Ask ${plural(left, 'farm')}` : 'See the answers'}</span></Link>
      {due.length > 0 && !left && <Section title="Check before harvest" className="mb-10"><ul className="grid gap-4 md:grid-cols-2">{due.map((h) => <li key={h.key}><Link to={`/centre/crops/${h.key}`} className="press focus-ring flex items-center gap-4 rounded-xl border p-3 pr-4 hover:border-ring"><CropImage crop={h.crop} alt="" className="size-16" w={200} /><span className="min-w-0 flex-1"><span className="block font-semibold">{h.farm}’s {low(h.crop)}</span><span className="block text-sm text-muted-foreground">Ready {range(h.from, h.to)}, {kg(h.kg)}</span></span><StatusBadge tone={h.checkBy! - d.day <= 2 ? 'warn' : 'done'}>By {day(h.checkBy!)}</StatusBadge></Link></li>)}</ul></Section>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <Segments label="View" value={view} onChange={setView} items={[{ id: 'farm', label: 'Farm by farm' }, { id: 'week', label: 'Week by week' }]} />
        {view === 'farm' && <div className="flex gap-1" role="group" aria-label="Crop">{crops.map((c) => <button key={c} type="button" aria-pressed={c === crop} onClick={() => setCrop(c)} className={cn('press focus-ring flex h-11 items-center gap-2 rounded-lg border border-transparent px-2 text-sm font-medium hover:bg-muted', c === crop && 'border-primary bg-leaf-soft')}><CropImage crop={c} alt="" className="size-7 rounded-md" w={64} /><span className={c === crop ? 'max-lg:sr-only' : 'max-xl:sr-only'}>{c}</span></button>)}</div>}
      </div>
      {view === 'farm' ? <div className="scroll-quiet overflow-x-auto"><div className="min-w-[640px]">
        <div className="grid grid-cols-[150px_minmax(0,1fr)] items-end pt-4 pb-1 text-xs text-muted-foreground"><span>{plural(list.length, 'farm')}</span><span className="relative h-4">{TICKS.map((t) => <span key={t} className="absolute" style={{ left: pct(t) }}>{dayShort(t)}</span>)}</span></div>
        <ul className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-[150px]">{TICKS.map((t) => <span key={t} className="absolute inset-y-0 w-px bg-border/70" style={{ left: pct(t) }} />)}<span className="absolute inset-y-0 z-10 w-0.5 bg-foreground/70" style={{ left: pct(d.day) }}><span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-foreground" /></span></span>
          {list.map((h, i) => <li key={h.farm + i} className="grid h-16 grid-cols-[150px_minmax(0,1fr)] items-center">
            <span className="flex items-center gap-2.5"><Face name={h.farm} className="size-9" /><span className="min-w-0"><span className="block truncate leading-tight font-semibold">{h.farm}</span><span className={cn('block text-xs', h.lost ? 'text-bad' : h.sure ? 'text-muted-foreground' : 'text-warn')}>{h.lost ? 'Crop lost' : h.checked ? `Checked ${dayShort(h.checked)}` : 'First guess'}</span></span></span>
            <span className="relative h-10">{!h.lost && <span role="img" aria-label={`${h.farm}, ${kg(h.kg)}, ready ${range(h.from, h.to)}`} className={cn('absolute inset-y-0 flex min-w-fit origin-left flex-col justify-center rounded-lg px-3 leading-tight whitespace-nowrap transition-[left,width] duration-(--dur-slow) ease-out', h.sure ? 'bg-primary text-primary-foreground' : 'border-2 border-dashed border-primary bg-background text-accent-foreground')} style={{ left: pct(h.from), width: `calc(${pct(h.to + 1)} - ${pct(h.from)})` }}><span className="text-[13px] font-semibold">{kg(h.kg)}</span><span className="text-[11px] opacity-85">{range(h.from, h.to)}</span></span>}</span>
          </li>)}
        </ul>
        <p className="flex gap-5 border-t pt-3 text-sm text-muted-foreground"><span className="flex items-center gap-2"><span className="h-3.5 w-6 rounded bg-primary" />Checked with the farmer</span><span className="flex items-center gap-2"><span className="h-3.5 w-6 rounded border-2 border-dashed border-primary" />First guess, from the planting date</span></p>
      </div></div> : <Weeks />}
    </Page>
  )
}
function Weeks() {
  const d = useApp(), w0 = weekOf(d.day), crops = (Object.keys(CROPS) as Crop[]).filter((c) => WEEK_START.some((_, w) => expectAt(d, c, w)))
  return (
    <div className="scroll-quiet overflow-x-auto"><table className="w-full min-w-[640px] border-separate border-spacing-x-1.5 border-spacing-y-1.5">
      <thead><tr className="text-left text-xs text-muted-foreground"><th className="w-44 pt-3 font-medium">Expected from all farms</th>{WEEK_START.map((s, w) => <th key={s} className={cn('pt-3 text-center font-medium', w === w0 && 'text-foreground')}>{w === w0 ? 'This week' : range(s, s + 6)}</th>)}</tr></thead>
      <tbody>{crops.map((c) => { const v = WEEK_START.map((_, w) => expectAt(d, c, w)), top = Math.max(...v, 1); return <tr key={c}><th scope="row" className="py-0.5 text-left font-semibold"><span className="flex items-center gap-3"><CropImage crop={c} alt="" className="size-9" w={80} />{c}</span></th>{v.map((n, w) => <td key={w} className={cn('h-11 rounded-lg text-center text-sm font-semibold', !n && 'bg-muted/60 font-normal text-muted-foreground')} style={n ? { background: `color-mix(in oklab, var(--chart-2) ${22 + (n / top) * 48}%, var(--background))` } : undefined}>{n ? kg(n) : 'None'}</td>)}</tr> })}</tbody>
    </table></div>
  )
}
