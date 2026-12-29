import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { swap } from '@/lib/motion'
import { and, clock, day, kg, low, rel } from '@/lib/format'
import { checkLoad, listLoad, returnLoad, useApp } from '@/store/store'
import type { Load } from '@/store/types'
import { buyerOf, good } from '@/store/derive'
import { baseRule } from '@/data/start'
import { CropImage, DoneMark, Fold, KgStepper, Note, Nothing, Page, PageHead, Section, StatusBadge } from '@/components/agri/bits'
import { PhotoStrip, type Shot } from '@/components/agri/photo'
import { toCheck } from './needs'
import { cn } from '@/lib/utils'

const word = (l: Load) => (l.check === 'ok' ? ['ok', 'Checked'] : l.check === 'hand' ? ['info', 'Check by hand'] : l.check === 'retake' ? ['warn', 'New photo asked'] : l.check === 'retaken' ? ['new', 'New photo in'] : ['warn', 'To check']) as ['ok' | 'info' | 'warn' | 'new', string]
export default function Quality() {
  const d = useApp(), last = Math.max(...d.loads.map((l) => l.day)), open = toCheck(d)
  const list = [...d.loads.filter((l) => l.day === last || open.includes(l) || l.lot === 'asked')].sort((a, b) => Number(open.includes(b)) - Number(open.includes(a)) || b.at - a.at)
  const [first] = useState(() => list[0]?.id), [id, set] = useState(''), cur = list.find((l) => l.id === (id || first)) ?? list[0]
  return (
    <Page>
      <PageHead title="Quality checks" sub={open.length ? `${open.length} to check` : `Every load from ${rel(last, d.day).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun).*/, day(last))} is checked`} />
      {!cur ? <Nothing>No loads yet. Photos show up here as soon as the collection team sends them.</Nothing> :
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          <ul className="no-scrollbar flex gap-2 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 lg:flex-col">{list.map((l) => { const [t, n] = word(l); return <li key={l.id} className="shrink-0"><button type="button" aria-current={l.id === cur.id} onClick={() => set(l.id)} className={cn('press focus-ring flex w-full items-center gap-3 rounded-xl border border-transparent p-2.5 text-left hover:bg-muted max-lg:w-64 max-lg:border-border', l.id === cur.id && 'border-primary bg-leaf-soft hover:bg-leaf-soft max-lg:border-primary')}><CropImage crop={l.crop} alt="" className="size-14" w={140} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l.farm}’s {low(l.crop)}</span><span className="block text-sm text-muted-foreground">{kg(good(l))}{l.order ? `, order ${l.order}` : ''}</span><StatusBadge tone={t} className="mt-1 h-6 text-xs">{n}</StatusBadge></span></button></li> })}</ul>
          <LoadCheck key={cur.id} l={cur} />
        </div>}
    </Page>
  )
}
function LoadCheck({ l }: { l: Load }) {
  const d = useApp(), o = l.order ? d.orders[l.order] : undefined, L = o?.lines.find((x) => x.crop === l.crop) ?? { ...baseRule(l.crop), checks: baseRule(l.crop).on }
  const [ask, setAsk] = useState(false), [n, setN] = useState(l.bad), [note, setNote] = useState(l.note ?? '')
  const shots: Shot[] = [{ kind: 'load', crop: l.crop, label: 'The load' }, { kind: 'scale', crop: l.crop, kg: l.weighed, label: 'The scale' }, ...(l.bad ? [{ kind: 'fail' as const, crop: l.crop, label: 'What did not pass' }] : [])]
  const todo = !l.check || l.check === 'retaken'
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex min-w-0 flex-col gap-9">
      <div>
        <h2 className="text-xl font-semibold">{l.farm}’s {low(l.crop)}, {kg(good(l))}</h2>
        <p className="text-muted-foreground">Checked at the farm by {l.by}, {rel(l.day, d.day).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun).*/, day(l.day))} at {clock(l.at)}</p>
        {l.check === 'retaken' && <Note tone="ok" className="mt-4">{l.by} sent a new photo of the scale.</Note>}
        <PhotoStrip shots={shots} className="mt-4" />
        <h3 className="mt-6 font-semibold">{o ? `What ${buyerOf(o)} asked for` : 'The co-op’s usual checks'}</h3>
        <ul className="mt-1 divide-y">{L.checks.map((c) => { const bad = l.answers[c] === 'n'; return <li key={c} className="flex items-center justify-between py-3"><span>{c}</span><span className={cn('flex items-center gap-1.5 text-sm font-semibold', bad ? 'text-bad' : 'text-ok')}>{bad ? <X className="size-4" strokeWidth={3} /> : <Check className="size-4" strokeWidth={3} />}{bad ? `${kg(l.bad)} did not pass` : 'Passed'}</span></li> })}</ul>
        <p className="border-t pt-3 text-sm text-muted-foreground">{L.size}. Up to {L.tol}% small defects is fine.{!o && ' No buyer has ordered this load yet.'}</p>
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        {todo ? <motion.div key="todo" {...swap}><Section title="Do the photos match the checks?">
          <div className="flex flex-wrap gap-2"><Button onClick={() => checkLoad(l.id, 'ok')}>Yes, they match</Button><Button variant="outline" aria-expanded={ask} onClick={() => setAsk(!ask)}>Ask for another photo</Button><Button variant="outline" onClick={() => checkLoad(l.id, 'hand')}>Check it by hand</Button></div>
          <Fold open={ask}><p className="mt-4 mb-2 text-sm text-muted-foreground">Which photo should {l.by} take again?</p><div className="flex flex-wrap gap-2">{shots.map((s) => <Button key={s.label} variant="secondary" onClick={() => { checkLoad(l.id, 'retake', `Take the photo again: ${low(s.label)}`); toast.success(`${l.by} has been asked`, { description: `Photo to take again: ${low(s.label)}.` }) }}>{s.label}</Button>)}</div></Fold>
        </Section></motion.div> : <motion.div key="done" {...swap} className="flex flex-wrap items-center gap-x-4 border-t pt-4"><DoneMark>{l.check === 'ok' ? 'The photos match' : l.check === 'hand' ? 'Kept apart to check by hand' : `${l.by} is taking a new photo`}</DoneMark><Button variant="ghost" size="sm" onClick={() => checkLoad(l.id, '')}>Undo</Button></motion.div>}
      </AnimatePresence>
      {l.bad > 0 && l.keep !== 'keep' && <Section title={`The ${kg(l.bad)} that did not pass`} sub={l.lot ? undefined : 'If it is good to eat, Meera can list it for buyers at a lower price.'}>
        <AnimatePresence mode="popLayout" initial={false}>
          {!l.lot ? <motion.div key="ask" {...swap} className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><KgStepper label="good enough to list" value={n} min={1} max={l.bad} step={1} onChange={setN} /><span className="text-sm text-muted-foreground">{n < l.bad ? `${l.farm} takes back ${kg(l.bad - n)}` : 'is good enough to list'}</span></div>
            <label className="grid gap-2 text-sm font-medium">What buyers should know<Textarea value={note} onChange={(e) => setNote(e.target.value)} className="max-w-xl text-base font-normal" /></label>
            <div className="flex flex-wrap gap-2"><Button disabled={!note.trim()} onClick={() => { listLoad(l.id, n, note.trim()); toast.success('Sent to Meera, with the photos') }}>Ask Meera to list it</Button><Button variant="outline" onClick={() => returnLoad(l.id)}>Give it all back to {l.farm}</Button></div>
          </motion.div> : <motion.div key={l.lot} {...swap}>{l.lot === 'asked' ? <div className="flex flex-wrap items-center gap-x-4"><StatusBadge tone="warn">Waiting for Meera</StatusBadge><Button variant="ghost" size="sm" onClick={() => returnLoad(l.id)}>Give it back to {l.farm} instead</Button></div> : l.lot === 'listed' ? <DoneMark>Meera listed it. Buyers can see it now</DoneMark> : <p className="text-muted-foreground">{l.lot === 'declined' ? 'Meera said no. ' : ''}It goes back to {l.farm}.</p>}</motion.div>}
        </AnimatePresence>
      </Section>}
      {l.bad > 0 && l.keep === 'keep' && <p className="text-muted-foreground">{l.farm} kept the {kg(l.bad)} that did not pass: {and([low(l.why)])}.</p>}
    </motion.div>
  )
}
