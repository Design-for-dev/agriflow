import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { HARVESTS } from '@/data/farms'
import { day, dayShort, kg, low, range } from '@/lib/format'
import { setCrop, useApp } from '@/store/store'
import { checkOf } from '@/store/farms'
import { Choice, Face, Fold, KgStepper, Page, PageHead, Section } from '@/components/agri/bits'
import { PhotoSlot } from '@/components/agri/photo'

export default function CropCheck() {
  const d = useApp(), go = useNavigate(), { k } = useParams(), h = HARVESTS.find((x) => x.key === k), was = checkOf(d, k)
  const [w, setW] = useState(was?.w ?? 1), [n, setN] = useState(was?.kg || h?.kg || 0), [photo, setPhoto] = useState(false)
  if (!h) return <Navigate to="/centre/calendar" replace />
  const move = [0, 0, -7, 7, 0][w], after = w === 4 ? 'Nothing expected' : `${range(h.from + move, h.to + move)}, ${kg(n)}`
  const save = () => { setCrop(h.key!, `${w},${n}`); toast.success('Crop check saved', { description: w === 4 ? `${h.farm}’s ${low(h.crop)} are out of the calendar.` : `Ready ${after}.` }); void go(`/centre/calendar?crop=${encodeURIComponent(h.crop)}`) }
  return (
    <Page className="max-w-[920px]">
      <PageHead title={`Check ${h.farm}’s ${low(h.crop)}`} sub={`Planted ${dayShort(h.planted)}. Check by ${day(h.checkBy!)}`} back={{ to: '/centre/calendar', label: 'Harvest calendar' }} />
      <div className="grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex flex-col gap-9">
          <Section title="When will it be ready?"><div role="radiogroup" aria-label="When will it be ready?" className="grid gap-3 sm:grid-cols-2">
            <Choice on={w === 1} onPick={() => setW(1)} title="On time" note={range(h.from, h.to)} /><Choice on={w === 2} onPick={() => setW(2)} title="A week early" note={range(h.from - 7, h.to - 7)} />
            <Choice on={w === 3} onPick={() => setW(3)} title="A week late" note={range(h.from + 7, h.to + 7)} /><Choice on={w === 4} onPick={() => setW(4)} title="The crop is lost" note="Taken out of the calendar" />
          </div></Section>
          <Fold open={w !== 4} className="flex flex-col gap-9">
            <Section title="How much will there be?"><div className="flex items-center gap-4"><KgStepper size="lg" label="expected amount" value={n} min={10} step={10} onChange={setN} />{n !== h.kg && <span className="text-sm text-muted-foreground">First guess was {kg(h.kg)}</span>}</div></Section>
            <Section title="Photo, if you visited"><PhotoSlot className="w-52" shot={{ kind: 'load', crop: h.crop, label: `${h.farm}’s ${low(h.crop)}` }} taken={photo} onTake={() => setPhoto(true)} onClear={() => setPhoto(false)} /></Section>
          </Fold>
        </div>
        <aside className="h-fit rounded-2xl bg-leaf-soft p-5 md:sticky md:top-[calc(var(--demo-h)+24px)]">
          <div className="flex items-center gap-3"><Face name={h.farm} /><p className="font-semibold">{h.farm}</p></div>
          <p className="mt-4 text-sm text-muted-foreground">First guess</p><p>{range(h.from, h.to)}, {kg(h.kg)}</p>
          <p className="mt-3 text-sm text-muted-foreground">After this check</p><p className="text-lg leading-tight font-semibold">{after}</p>
          <p className="mt-4 border-t border-primary/15 pt-4 text-sm">No order depends on these {low(h.crop)} yet.</p>
          <Button className="mt-5 w-full" onClick={save}>Save check</Button>
        </aside>
      </div>
    </Page>
  )
}
