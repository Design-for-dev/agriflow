import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { CROPS } from '@/data/story'
import { clock, day, inr, kg, low } from '@/lib/format'
import { swap } from '@/lib/motion'
import { decideQuestion, useApp } from '@/store/store'
import type { Data, Question } from '@/store/types'
import { good } from '@/store/derive'
import { Choice, DoneMark, Face, Fold, KgStepper, Nothing, Page, PageHead, Section, Segments } from '@/components/agri/bits'
import { PhotoStrip } from '@/components/agri/photo'

const loadOf = (d: Data, q: Question) => (q.about === '1031' ? d.loads.find((l) => l.id === 'L10') : d.loads.find((l) => l.order === q.about && l.farm === q.farmer))
export default function Disputes() {
  const d = useApp(), all = [...d.questions].reverse(), [id, set] = useState(''), cur = all.find((q) => q.id === id) ?? all.find((q) => !q.status) ?? all[0]
  if (!cur) return <Page><PageHead title="Disputes" /><Nothing>No farmer has a question about a weight.</Nothing></Page>
  return <Page><PageHead title={`${cur.farmer} says their weight is wrong`} sub={`Order ${cur.about}, tomatoes. The buyer isn’t affected`} />{all.length > 1 && <Segments label="Disputes" className="mb-7" value={cur.id} onChange={set} items={all.map((q) => ({ id: q.id, label: `${q.farmer}, order ${q.about}` }))} />}<One key={cur.id} q={cur} /></Page>
}
function One({ q }: { q: Question }) {
  const d = useApp(), l = loadOf(d, q)!, L = q.about === '1031', inv = q.was ?? good(l), say = L ? 52 : inv + 3, rate = CROPS[l.crop].farm, back = L ? 47.5 : inv + l.bad - 0.5
  const [c, setC] = useState<'' | 'keep' | 'change' | 'meera'>(''), [n, setN] = useState(say), [why, setWhy] = useState('')
  const READY = c === 'keep' ? ['Both scales and the photos show the same weight.', `The four crates were not full. Both scales show ${kg(inv)}.`].slice(0, L ? 2 : 1) : c === 'change' ? ['One crate was not on the scale photo.', 'The scale at the farm was not set to zero.'] : c === 'meera' ? ['The photos do not settle it.'] : []
  const send = () => { decideQuestion(q.id, c as 'keep', why.trim(), n); toast.success(c === 'meera' ? 'Sent to Meera, with the photos and weights' : `${q.farmer} has your answer`, { description: c === 'meera' ? `${q.farmer} can see that Meera is deciding.` : 'With the photos and your reason.' }) }
  const rows: [string, string, string][] = [[clock(l.at), 'Weighed at the farm by ' + l.by, kg(inv + l.bad)], [clock(l.at + 2), `${q.farmer} ${L ? 'confirmed the weight' : 'said it was wrong'}`, L ? kg(inv) : ''], ['10:10 am', 'Weighed again at Mhasrul centre', `${back} kg`]]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-10">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-5 rounded-2xl bg-leaf-soft p-5">
          <div className="flex items-center gap-4"><Face name={q.farmer} className="size-14" /><div><p className="text-sm text-muted-foreground">{q.farmer} says</p><p className="text-2xl leading-tight font-semibold">{L ? kg(say) : 'More than this'}</p></div></div>
          <div><p className="text-sm text-muted-foreground">The invoice says</p><p className="text-2xl leading-tight font-semibold">{kg(inv)}</p></div>
          {L && <p className="basis-full text-muted-foreground">“I filled four crates of 13 kg.”</p>}
        </div>
        <Section title="Photos and weights">
          <PhotoStrip shots={[{ kind: 'scale', crop: l.crop, kg: inv + l.bad, label: 'Farm scale', time: `${l.by}, ${day(l.day)}, ${clock(l.at)}` }, { kind: 'load', crop: l.crop, label: L ? 'Four crates, not full' : 'The load', time: `${l.by}, ${day(l.day)}, ${clock(l.at + 1)}` }, { kind: 'scale', crop: l.crop, kg: back, label: 'Centre scale', time: `Mhasrul centre, ${day(l.day)}, 10:10 am` }]} />
          <ul className="mt-4 divide-y border-t">{rows.map((r) => <li key={r[1]} className="grid grid-cols-[76px_minmax(0,1fr)_auto] gap-3 py-3"><span className="text-muted-foreground">{r[0]}</span><span>{r[1]}</span><span className="font-semibold">{r[2]}</span></li>)}</ul>
        </Section>
      </div>
      <aside className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+24px)]">
        <h2 className="text-lg font-semibold">{q.status ? 'Your decision' : 'Decide by 5 pm'}</h2>
        <AnimatePresence mode="popLayout" initial={false}>
          {q.status ? <motion.div key="done" {...swap} className="mt-3">
            {q.status === 'meera' && !q.meera ? <><DoneMark>Meera is deciding</DoneMark><p className="text-muted-foreground">{kg(inv)} is not in question, so {q.farmer} is still paid for it on time.</p></> : <>
              <DoneMark>{q.was ? `Changed to ${kg(good(l))}` : `Kept at ${kg(good(l))}`}</DoneMark>
              <p className="mt-1">“{q.reason}”</p>
              <p className="mt-5 text-sm font-medium text-muted-foreground">{q.farmer}’s bill</p>
              {q.was && <><p className="mt-1 flex justify-between text-muted-foreground line-through"><span>{kg(q.was)} of {low(l.crop)}</span><span>{inr(q.was * rate)}</span></p><ArrowDown className="my-1 size-4 text-muted-foreground" aria-label="changed to" /></>}
              <p className="mt-1 flex justify-between text-lg font-semibold"><span>{kg(good(l))} of {low(l.crop)}</span><span>{inr(good(l) * rate)}</span></p>
              {q.was && <p className="mt-1 text-sm text-ok">{inr((good(l) - q.was) * rate)} more for {q.farmer}</p>}</>}
          </motion.div> : <motion.div key="open" {...swap} className="mt-1">
            <p className="text-sm text-muted-foreground">{kg(inv)} is not in question, so it is paid on time.</p>
            <div role="radiogroup" aria-label="Your decision" className="mt-4 flex flex-col gap-3">
              <Choice on={c === 'keep'} onPick={() => { setC('keep'); setWhy('') }} title={`Keep ${kg(inv)}`} note="The photos and both weights agree" />
              <Choice on={c === 'change'} onPick={() => { setC('change'); setWhy('') }} title={L ? `Change to ${kg(say)}` : 'Change the weight'} note={`The co-op pays ${q.farmer} ${inr((n - inv) * rate)} more`} />
              <Choice on={c === 'meera'} onPick={() => { setC('meera'); setWhy('') }} title="Ask Meera to decide" note="Only if the photos don’t settle it" />
            </div>
            <Fold open={c === 'change'} className="pt-4"><KgStepper label="new weight" value={n} min={inv + 1} max={inv + 15} step={1} onChange={setN} /></Fold>
            <Fold open={!!c} className="pt-4"><label className="text-sm font-medium" htmlFor="why">Reason, which {c === 'meera' ? 'Meera' : q.farmer} sees</label><Textarea id="why" value={why} onChange={(e) => setWhy(e.target.value)} className="mt-2" /><div className="mt-2 flex flex-col items-start gap-1.5">{READY.filter((r) => r !== why).map((r) => <button key={r} type="button" onClick={() => setWhy(r)} className="press focus-ring min-h-9 rounded-lg bg-muted px-3 py-1.5 text-left text-sm hover:bg-accent">{r}</button>)}</div></Fold>
            <Button className="mt-4 w-full" disabled={!c || !why.trim()} onClick={send}>{c === 'meera' ? 'Send to Meera' : 'Send decision'}</Button>
          </motion.div>}
        </AnimatePresence>
      </aside>
    </div>
  )
}
