import { useState } from 'react'
import { Phone } from 'lucide-react'
import { kg, low, plural } from '@/lib/format'
import { useApp } from '@/store/store'
import { stockOf } from '@/store/farms'
import type { Crop } from '@/data/story'
import { CropImage, Face, Kg, Page, PageHead, TextLink } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

export default function Stock() {
  const d = useApp(), all = stockOf(d), [crop, set] = useState<Crop>(all[0]?.crop ?? 'Tomatoes'), cur = all.find((s) => s.crop === crop) ?? all[0]
  const top = Math.max(...all.map((s) => s.ready))
  return (
    <Page>
      <PageHead title="Farm stock" sub="Ready at farms this week"><TextLink to="/centre/calendar" className="text-sm">Harvest calendar</TextLink></PageHead>
      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="mb-2 flex justify-end gap-5 text-sm text-muted-foreground"><span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-chart-2" />Set aside for orders</span><span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-primary" />Free</span></p>
          <ul className="flex flex-col gap-1">{all.map((s) => <li key={s.crop}><button type="button" aria-pressed={s.crop === cur.crop} onClick={() => set(s.crop)} className={cn('press focus-ring -mx-3 grid w-[calc(100%+24px)] grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-3 py-3 text-left hover:bg-muted active:!scale-100', s.crop === cur.crop && 'bg-leaf-soft hover:bg-leaf-soft')}>
            <CropImage crop={s.crop} alt="" />
            <span className="min-w-0"><span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{s.crop}</span><span className="text-sm text-muted-foreground">{kg(s.ready)} ready</span></span><span aria-hidden className="mt-2 flex h-2.5 gap-0.5" style={{ width: `${Math.max(10, (s.ready / top) * 100)}%` }}><span className="rounded-l-full bg-chart-2 transition-[width] duration-(--dur-slow) ease-out last:rounded-r-full" style={{ width: `${((s.ready - s.free) / s.ready) * 100}%` }} />{s.free > 0 && <span className="flex-1 rounded-r-full bg-primary first:rounded-l-full" />}</span></span>
            <span className={cn('w-24 text-right font-semibold', !s.free && 'font-normal text-muted-foreground')}>{s.free ? <><Kg n={s.free} /><span className="block text-xs font-normal text-muted-foreground">free</span></> : 'None free'}</span>
          </button></li>)}</ul>
        </div>
        <aside className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+24px)]">
          <h2 className="text-lg font-semibold">{cur.free ? `Who has ${low(cur.crop)}` : `No free ${low(cur.crop)}`}</h2>
          <p className="text-sm text-muted-foreground">{cur.free ? `${kg(cur.free)} free at ${plural(cur.farms.length, 'farm')}` : 'All of it is set aside for orders.'}</p>
          {cur.farms.length > 0 && <ul className="mt-3 divide-y">{cur.farms.map((f) => <li key={f.farm} className="flex items-center gap-3 py-3"><Face name={f.farm} /><span className="min-w-0 flex-1"><span className="block font-semibold">{f.farm}</span><span className="block text-sm text-muted-foreground">{f.note}</span></span><span className="font-semibold">{kg(f.kg)}</span></li>)}</ul>}
          {cur.farms.length > 0 && <p className="mt-3 flex gap-2 border-t pt-4 text-sm text-muted-foreground"><Phone className="mt-0.5 size-4 shrink-0" aria-hidden />Farmers are asked again before an order is confirmed.</p>}
        </aside>
      </div>
    </Page>
  )
}
