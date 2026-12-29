import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { Phone, Plus, Sprout } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { SURVEY } from '@/data/farms'
import { day, dayShort, kg, low, plural, range } from '@/lib/format'
import { saveSurvey, useApp } from '@/store/store'
import { cropsOf, farmNames, type Row } from '@/store/farms'
import type { SurveyHow } from '@/store/types'
import { CropImage, Face, Fold, KgStepper, Nothing, Page, PageHead } from '@/components/agri/bits'
import { cn } from '@/lib/utils'

/** The same four answers as a crop check, so both are saved in one way. */
const ANS = [[1, 'As planned'], [2, 'A week early'], [3, 'A week late'], [4, 'Lost']] as const, MOVE = [0, 0, -7, 7, 0]
const PILL = 'press focus-ring min-h-11 rounded-xl border border-input bg-background px-3.5 text-sm font-medium', ON = 'border-primary bg-leaf-soft font-semibold text-accent-foreground'
export default function SurveyFarm() {
  const d = useApp(), go = useNavigate(), { farm = '' } = useParams(), rows = cropsOf(d, farm).filter((r) => !r.lost && r.to >= d.day), was = d.survey[farm]
  const [how, setHow] = useState<SurveyHow>(was?.how ?? 'By phone'), [ans, setAns] = useState<Record<string, { w: number; kg: number }>>({})
  if (!farmNames(d).includes(farm)) return <Navigate to="/centre/survey" replace />
  const of = (r: Row) => ans[r.key] ?? { w: 0, kg: r.kg }, set = (r: Row, p: Partial<{ w: number; kg: number }>) => setAns((x) => ({ ...x, [r.key]: { ...of(r), ...p } }))
  const known = rows.filter((r) => !r.isNew), left = known.filter((r) => !of(r).w).length, first = !was
  const save = () => {
    // A new answer starts from the dates on screen, so an earlier change is kept.
    const out = Object.fromEntries(known.filter((r) => of(r).w).map((r) => { const a = of(r), old = d.crops[r.key] ? Number(d.crops[r.key].split(',')[0]) : 1, w = a.w === 1 ? old : a.w === old ? old : (a.w === 2 && old === 3) || (a.w === 3 && old === 2) ? 1 : a.w; return [r.key, `${w},${a.kg}`] }))
    saveSurvey(farm, how, out); toast.success(`${farm}’s crops are in the harvest calendar`); void go('/centre/survey')
  }
  return (
    <Page className="max-w-[860px]">
      <PageHead title={`${farm}’s crops`} sub={was ? `Answered ${low(was.how)}, ${day(was.day)}` : `${SURVEY.month} farm survey`} back={{ to: '/centre/survey', label: 'All farms' }}><Face name={farm} className="size-14" /></PageHead>
      <div className="mb-8 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="How did you ask?">{([['By phone', Phone], ['On a visit', Sprout]] as const).map(([t, I]) => <button key={t} type="button" role="radio" aria-checked={how === t} onClick={() => setHow(t)} className={cn(PILL, 'flex items-center gap-2', how === t && ON)}><I className="size-4" aria-hidden />{t}</button>)}</div>
      {rows.length ? <ul className="divide-y border-y">{rows.map((r) => { const a = of(r), when = range(r.from + MOVE[a.w], r.to + MOVE[a.w]); return (
        <li key={r.key} className="py-6"><div className="flex items-start gap-4 sm:gap-5"><CropImage crop={r.crop} alt="" className="size-20 rounded-2xl max-sm:size-14" w={220} />
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><p className="text-lg font-semibold">{r.crop}</p><p className="text-sm text-muted-foreground">Planted {dayShort(r.planted)}</p></div>
            <p className={cn('text-muted-foreground', a.w > 1 && 'font-medium text-foreground')}>{a.w === 4 ? 'Nothing will be ready' : `Ready ${when}, ${kg(a.kg)}`}</p>
            {r.isNew ? <p className="mt-1 text-sm font-medium text-primary">New this month</p> : <>
              <div className="mt-3.5 flex flex-wrap gap-2" role="radiogroup" aria-label={`${r.crop}: when will it be ready?`}>{ANS.map(([w, t]) => <button key={w} type="button" role="radio" aria-checked={a.w === w} onClick={() => set(r, { w })} className={cn(PILL, a.w === w && (w === 4 ? 'border-bad bg-bad-soft font-semibold text-bad' : ON))}>{t}</button>)}</div>
              <Fold open={a.w > 0 && a.w < 4}><div className="mt-3.5 flex items-center gap-4"><span className="text-sm text-muted-foreground">How much?</span><KgStepper label={r.crop} value={a.kg} min={10} step={10} onChange={(v) => set(r, { kg: v })} /></div></Fold></>}
          </div></div></li>) })}</ul> : <Nothing>Nothing is planted here yet.</Nothing>}
      <Button variant="outline" className="mt-5" asChild><Link to={`/centre/planting?farm=${farm}`}><Plus />Add a crop planted this month</Link></Button>
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2"><Button size="lg" disabled={first ? left > 0 : left === known.length && known.length > 0} onClick={save}>Save {farm}’s answers</Button>{first && left > 0 && <p className="text-sm text-muted-foreground">{plural(left, 'crop')} left to ask about</p>}</div>
    </Page>
  )
}
