import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { SURVEY } from '@/data/farms'
import { and, day, low, plural } from '@/lib/format'
import { useApp } from '@/store/store'
import { surveyFarms, type Row } from '@/store/farms'
import { CropRow, Face, Page, PageHead, Section } from '@/components/agri/bits'

const crops = (r: Row[]) => [...new Set(r.filter((x) => !x.lost).map((x) => x.crop))]
/** Once a month every farm says what is planted and when it will be ready. */
export default function Survey() {
  const d = useApp(), all = surveyFarms(d), ask = all.filter((x) => !x.done), done = all.filter((x) => x.done), part = done.length / all.length
  const row = (x: (typeof all)[number]) => { const c = crops(x.crops), who = x.farm; return (
    <li key={who}><Link to={`/centre/survey/${who}`} className="press focus-ring grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 py-3.5 hover:bg-muted/60 active:!scale-100 sm:grid-cols-[auto_minmax(0,1fr)_auto_9rem_20px]">
      <Face name={who} className="size-12" /><span className="min-w-0"><span className="block font-semibold">{who}</span><span className="block truncate text-sm text-muted-foreground">{c.length ? and(c.map((k, i) => (i ? low(k) : k))) : 'Nothing planted yet'}</span></span>
      <CropRow crops={c} className="max-sm:hidden" />
      <span className="text-right text-sm">{x.done ? <><span className="block font-medium">{x.done.how}</span><span className="block text-muted-foreground">{day(x.done.day)}</span></> : <span className="inline-flex h-10 items-center rounded-lg bg-primary px-4 font-semibold text-white">Ask</span>}</span>
      <ChevronRight className="size-4 text-muted-foreground max-sm:hidden" aria-hidden />
    </Link></li>) }
  return (
    <Page className="max-w-[860px]">
      <PageHead title={`${SURVEY.month} farm survey`} sub={ask.length ? `Finish by ${day(SURVEY.by)}` : 'The next one starts on Mon 1 Feb'} back={{ to: '/centre/calendar', label: 'Harvest calendar' }} />
      <div className="rounded-2xl bg-deep p-6 text-deep-foreground"><p className="text-3xl font-semibold tracking-tight">{ask.length ? `${done.length} of ${plural(all.length, 'farm')}` : `All ${plural(all.length, 'farm')}`}</p><p className="mt-0.5 opacity-80">{ask.length ? 'have told you what is planted and when it is ready' : 'have answered, and the harvest calendar is up to date'}</p><div aria-hidden className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"><div className="h-full origin-left rounded-full bg-chart-2 transition-transform duration-(--dur-slow) ease-out" style={{ transform: `scaleX(${part})` }} /></div></div>
      {ask.length > 0 && <Section title="Still to ask" className="mt-9"><ul className="divide-y">{ask.map(row)}</ul></Section>}
      <Section title="Answered" className="mt-9"><ul className="divide-y">{done.map(row)}</ul></Section>
    </Page>
  )
}
