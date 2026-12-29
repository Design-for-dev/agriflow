import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CENTRES } from '@/data/story'
import { and, clock, day, kg, low, rel } from '@/lib/format'
import { swap } from '@/lib/motion'
import { addReminder, doubtReject, suggest, undoSuggest, useApp } from '@/store/store'
import type { Order, Reject } from '@/store/types'
import { buyerOf, good, loadsOf, planOf, runsHere } from '@/store/derive'
import { Choice, DoneMark, Nothing, Page, PageHead, Section, Segments } from '@/components/agri/bits'
import { PhotoStrip } from '@/components/agri/photo'
import { cn } from '@/lib/utils'

const TIPS = ['Stack 3 crates high at most', 'Put a sheet between crates', 'Keep crates out of the sun']
export default function Rejections() {
  const d = useApp(), all = Object.values(d.orders).filter((o) => runsHere(d, o)).flatMap((o) => o.rejects.map((r) => ({ o, r, id: o.id + r.crop }))).sort((a, b) => b.r.day - a.r.day || b.r.at - a.r.at)
  const [id, set] = useState(''), cur = all.find((x) => x.id === id) ?? all.find((x) => !x.r.suggest && !x.r.decision) ?? all[0]
  if (!cur) return <Page><PageHead title="Rejections" /><Nothing>No buyer has rejected anything.</Nothing></Page>
  return <Page><PageHead title={`${buyerOf(cur.o)} rejected ${kg(cur.r.kg)} of ${low(cur.r.crop)}`} sub={`Order ${cur.o.id}, ${rel(cur.r.day, d.day).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun).*/, day(cur.r.day))} at ${clock(cur.r.at)}`} />{all.length > 1 && <Segments label="Rejections" className="mb-7" value={cur.id} onChange={set} items={all.map((x) => ({ id: x.id, label: `${buyerOf(x.o)}, ${low(x.r.crop)}` }))} />}<One key={cur.id} o={cur.o} r={cur.r} /></Page>
}
function One({ o, r }: { o: Order; r: Reject }) {
  const d = useApp(), [pick, setPick] = useState<'lower' | 'loss'>('lower'), [tip, setTip] = useState(TIPS[0]), near = CENTRES[planOf(d, o.id).near]
  const from = loadsOf(d, o.id).filter((l) => l.crop === r.crop), checks = o.lines.find((l) => l.crop === r.crop)?.checks ?? [], s = r.staff, B = buyerOf(o), sent = o.lines.find((l) => l.crop === r.crop)!.kg
  const late = s?.cause?.toLowerCase().includes('farm')
  const cols = [
    { t: 'At the farm', w: from[0] ? `${day(from[0].day)}, ${clock(from.at(-1)!.at)}` : '', shot: { kind: 'load' as const, crop: r.crop, label: 'Before loading' }, res: `Passed: ${and(checks.map(low))}`, ok: true },
    { t: `${B}’s photo`, w: `${day(r.day)}, ${clock(r.at)}`, shot: { kind: 'fail' as const, crop: r.crop, label: `The ${kg(r.kg)}` }, res: r.why, ok: false },
    ...(s ? [{ t: 'Arun’s photos', w: `${day(r.day)}, ${clock(s.at)}`, shot: { kind: 'scale' as const, crop: r.crop, kg: s.kg, label: 'Scale and crates' }, res: s.agrees ? `Same ${low(r.why)}, ${kg(s.kg)}` : 'Arun does not see it', ok: !s.agrees }] : []),
  ]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-10">
        <Section title="Compare the photos">
          <div className="grid gap-4 sm:grid-cols-3">{cols.map((c) => <div key={c.t}><p className="font-semibold">{c.t}</p><p className="mb-2 text-sm text-muted-foreground">{c.w}</p><PhotoStrip cols={1} shots={[c.shot]} /><p className={cn('mt-1 text-sm font-semibold', c.ok ? 'text-ok' : 'text-bad')}>{c.res}</p></div>)}</div>
          <p className="mt-5 rounded-xl bg-leaf-soft px-4 py-3.5 font-medium">{!s ? 'Arun’s photos are on their way.' : late ? 'Arun thinks it started at the farm. Compare the first photo before you decide.' : 'It passed at the farm, so the damage came later. The loss is the co-op’s, not the farmers’.'}</p>
        </Section>
        {s && <Section title="Stop it happening again" sub={`Arun says: ${low(s.cause)}.`}>
          <AnimatePresence mode="popLayout" initial={false}>{r.reminder ? <motion.div key="y" {...swap}><DoneMark>Arun sees this at every pickup: {low(r.reminder)}</DoneMark></motion.div> : <motion.div key="n" {...swap}><div role="radiogroup" aria-label="Reminder" className="flex flex-wrap gap-2">{TIPS.map((t) => <button key={t} role="radio" aria-checked={t === tip} type="button" onClick={() => setTip(t)} className={cn('press focus-ring min-h-11 rounded-full border px-4 text-sm font-semibold hover:border-ring', t === tip && 'border-primary bg-leaf-soft text-accent-foreground')}>{t}</button>)}</div><Button variant="outline" className="mt-4" onClick={() => addReminder(o.id, r.crop, tip)}>Remind the collection team</Button></motion.div>}</AnimatePresence>
        </Section>}
        <Section title="Where it is now"><ol className="relative flex flex-col gap-4 border-l-2 pl-5">{[[r.at, `${B} rejected ${kg(r.kg)}`, `${kg(sent - r.kg)} of ${kg(sent)} accepted, and on the invoice`], ...(s ? [[s.at, 'Arun took photos and weighed it', `${kg(s.kg)}`], [s.at + 30, `Dropped at ${near.name} centre, the nearest`, `${near.manager} weighed ${kg(s.kg)}`]] : [])].map(([at, a, b], i) => <li key={i} className="relative"><span className="absolute top-1.5 -left-[26px] size-2.5 rounded-full bg-primary ring-4 ring-background" /><p className="font-semibold">{a}</p><p className="text-sm text-muted-foreground">{clock(Number(at))}. {b}</p></li>)}</ol></Section>
      </div>
      <aside className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+24px)]">
        <h2 className="text-lg font-semibold">What should happen to the {kg(r.kg)}?</h2>
        <AnimatePresence mode="popLayout" initial={false}>
          {r.decision === 'dispute' ? <motion.p key="d" {...swap} className="mt-3 text-muted-foreground">Meera is checking the photos with {B}.</motion.p>
            : r.decision ? <motion.div key="m" {...swap} className="mt-3"><DoneMark>{r.decision === 'lower' ? 'Meera listed it at a lower price' : 'Meera recorded the loss'}</DoneMark></motion.div>
            : r.suggest ? <motion.div key="s" {...swap} className="mt-3"><DoneMark>Sent to Meera</DoneMark><p className="text-muted-foreground">You suggested to {r.suggest === 'lower' ? 'list it at a lower price' : 'record it as a loss'}. Meera decides.</p><Button variant="ghost" size="sm" className="mt-2 -ml-3" onClick={() => undoSuggest(o.id, r.crop)}>Undo</Button></motion.div>
            : <motion.div key="n" {...swap} className="mt-3"><p className="mb-4 text-sm text-muted-foreground">Meera decides and sets the price. Tell Meera what you suggest.</p><div role="radiogroup" aria-label="Your suggestion" className="flex flex-col gap-3"><Choice on={pick === 'lower'} onPick={() => setPick('lower')} title="List it at a lower price" note="It is still firm" /><Choice on={pick === 'loss'} onPick={() => setPick('loss')} title="Record it as a loss" note="It is not good enough to eat" /></div><Button className="mt-4 w-full" disabled={!s} onClick={() => { suggest(o.id, r.crop, pick); toast.success('Sent to Meera, with the photos') }}>Send to Meera</Button><Button variant="ghost" className="mt-1 w-full" onClick={() => doubtReject(o.id, r.crop)}>The photos don’t match</Button></motion.div>}
        </AnimatePresence>
      </aside>
    </div>
  )
}
