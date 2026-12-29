import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CalendarDays } from 'lucide-react'
import type { Crop } from '@/data/story'
import { GROWS } from '@/data/farms'
import { asDate, day, dayShort, fromDate, low, range } from '@/lib/format'
import { addPlanting, useApp } from '@/store/store'
import { farmNames } from '@/store/farms'
import { CropImage, KgStepper, Page, PageHead } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

export default function Planting() {
  const d = useApp(), go = useNavigate(), [q] = useSearchParams(), asked = q.get('farm') ?? '', names = farmNames(d)
  const [farm, setFarm] = useState<string>(asked), [crop, setCrop] = useState<Crop>('Cauliflower'), [on, setOn] = useState(d.day - 2), [acres, setAcres] = useState('0.25'), [n, setN] = useState(160), [cal, setCal] = useState(false)
  const g = GROWS[crop]!, from = on + g[0], to = on + g[1]
  const save = () => { addPlanting({ farm, crop, from, to, kg: n, planted: String(on) }); toast.success(`${farm}’s ${low(crop)} are in the calendar`, { description: `First guess: ready ${range(from, to)}.` }); void go(asked ? `/centre/survey/${asked}` : `/centre/calendar?crop=${encodeURIComponent(crop)}`) }
  return (
    <Page className="max-w-[920px]">
      <PageHead title="Record a planting" back={asked ? { to: `/centre/survey/${asked}`, label: `${asked}’s crops` } : { to: '/centre/calendar', label: 'Harvest calendar' }} />
      <div className="grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_280px]">
        <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); if (farm) save() }}>
          <div className="grid gap-2"><Label htmlFor="farm">Farmer</Label><Select value={farm} onValueChange={setFarm}><SelectTrigger id="farm" className="h-11 w-full sm:w-72"><SelectValue placeholder="Choose a farmer" /></SelectTrigger><SelectContent>{names.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
          <fieldset><legend className="mb-2 text-sm font-medium">Crop</legend><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{(Object.keys(GROWS) as Crop[]).map((c) => <button key={c} type="button" aria-pressed={crop === c} onClick={() => setCrop(c)} className={cn('press focus-ring overflow-hidden rounded-xl border text-left hover:border-ring', crop === c && 'border-primary ring-1 ring-primary')}><CropImage crop={c} alt="" className="aspect-[4/3] size-auto w-full rounded-none" w={300} h={225} /><span className="block px-3 py-2 text-sm font-semibold">{c}</span></button>)}</div></fieldset>
          <div className="flex flex-wrap gap-x-6 gap-y-6">
            <div className="grid gap-2"><Label id="pl">Date planted</Label><Popover open={cal} onOpenChange={setCal}><PopoverTrigger asChild><Button type="button" variant="outline" aria-labelledby="pl" className="w-44 justify-start font-medium"><CalendarDays />{day(on)}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={asDate(on)} defaultMonth={asDate(on)} disabled={{ after: asDate(d.day) }} onSelect={(x) => { if (x) { setOn(fromDate(x)); setCal(false) } }} /></PopoverContent></Popover></div>
            <div className="grid gap-2"><Label htmlFor="ac">Land, in acres</Label><Input id="ac" inputMode="decimal" value={acres} onChange={(e) => setAcres(e.target.value.replace(/[^\d.]/g, ''))} className="h-11 w-32" /></div>
            <div className="grid gap-2"><Label>Expected amount</Label><KgStepper label="expected amount" value={n} min={10} step={10} onChange={setN} /></div>
          </div>
        </form>
        <aside className="h-fit rounded-2xl bg-leaf-soft p-5">
          <p className="text-sm text-muted-foreground">First guess</p>
          <p className="mt-1 text-xl leading-tight font-semibold">Ready {range(from, to)}</p>
          <p className="mt-1">About {n} kg of {low(crop)}</p>
          <p className="mt-4 border-t border-primary/15 pt-4 text-sm">Check the crop between {dayShort(from - 28)} and {dayShort(from - 21)}. That check corrects this guess.</p>
          <Button className="mt-5 w-full" disabled={!farm} onClick={save}>Save planting</Button>
          {!farm && <p className="mt-2 text-center text-sm text-muted-foreground">Choose a farmer to save.</p>}
        </aside>
      </div>
    </Page>
  )
}
