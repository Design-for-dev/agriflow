import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { BUYER_NAME, CROPS } from '@/data/story'
import { clock, day, inr, kg, low } from '@/lib/format'
import { swap } from '@/lib/motion'
import { answerEarly, answerInvoice, answerQuestion, forwardEarly, setTile, settleQuestion, useApp } from '@/store/store'
import type { Question } from '@/store/types'
import { good, invoicesOf } from '@/store/derive'
import { Choice, DoneMark, Face, Fold, KgStepper, Nothing, Page, PageHead, TextLink } from '@/components/agri/bits'
import { ReplyChoice } from '@/components/agri/talk'
import { PhotoStrip } from '@/components/agri/photo'

/** Questions a centre can't settle, and questions from buyers. */
export default function Questions() {
  const d = useApp(), weights = d.questions.filter((q) => q.status === 'meera' || q.meera), george = d.replies.george ?? [], passed = george.some((r) => r.note.startsWith('Passed')), told = george.find((r) => r.note.startsWith('Meera')), inv = invoicesOf(d).filter((i) => d.invoiceQ[i.id]), early = d.ideas.early && d.day < 16
  const none = !weights.length && !passed && !inv.length && !early
  return (
    <Page className="max-w-[760px]">
      <PageHead back={{ to: '/co-op', label: 'Overview' }} title="Questions for you" />
      {none ? <Nothing>No one is waiting for an answer from you.</Nothing> : <ul className="flex flex-col gap-12">
        {early && <Early />}
        {weights.map((q) => <Weight key={q.id} q={q} />)}
        {passed && <Ask who="George" from="Passed on by Farah, because it is about money" title="When will my potato money arrive?" done={told && <Told text={told.text} note="George can hear it in Hindi" />}>
          <ReplyChoice items={[{ key: 'a', text: `${inr(1440)} for your 80 kg arrives on Mon 18 Jan.`, note: 'George hears it in Hindi', onSend: () => { answerQuestion('george', `${inr(1440)} for your 80 kg arrives on Mon 18 Jan.`); toast.success('George has your answer') } }]} onOwn={(t) => { answerQuestion('george', t); toast.success('George has your answer') }} />
        </Ask>}
        {inv.map((i) => { const q = d.invoiceQ[i.id], say = (t: string) => { answerInvoice(i.id, t); toast.success(`Answer sent to ${BUYER_NAME}`) }; return <Ask key={i.id} who={BUYER_NAME} from={<>About invoice {i.id}, {day(q.day)}. {i.order && <TextLink to={`/co-op/orders/${i.order}/money`}>See the money</TextLink>}</>} title={q.text || q.about} done={q.answer && <Told text={q.answer} note={`${BUYER_NAME} can see it on the invoice`} />}>
          <ReplyChoice items={[{ key: 'a', text: 'We are checking the delivery weights. You will have an answer today.', onSend: () => say('We are checking the delivery weights. You will have an answer today.') }, { key: 'b', text: 'The invoice matches what you accepted at delivery. The weights and photos are in your order.', onSend: () => say('The invoice matches what you accepted at delivery. The weights and photos are in your order.') }]} onOwn={say} />
        </Ask> })}
      </ul>}
    </Page>
  )
}
const Told = ({ text, note }: { text: string; note: string }) => <div><DoneMark>Answered</DoneMark><p className="mt-1">“{text}”</p><p className="mt-1 text-sm text-muted-foreground">{note}</p></div>
function Ask({ who, from, title, done, children }: { who: string; from: ReactNode; title: string; done?: ReactNode; children: ReactNode }) {
  return <li className="flex gap-4"><Face name={who} className="size-11 max-sm:hidden" /><div className="min-w-0 flex-1"><h2 className="text-lg leading-snug font-semibold">{who}: “{title}”</h2><p className="mb-4 text-muted-foreground">{from}</p><AnimatePresence mode="popLayout" initial={false}><motion.div key={done ? 'd' : 'o'} {...swap}>{done || children}</motion.div></AnimatePresence></div></li>
}
function Early() {
  const d = useApp(), k = d.ideas.early, sent = d.tiles['early-asked']
  useEffect(() => { if (!sent || k !== 'asked') return; const t = setTimeout(() => answerEarly(true), 2600); return () => clearTimeout(t) }, [sent, k])
  return <Ask who="Farah" from="Both deliveries could go in one van on Fri 15 Jan, which saves a trip" title="Can FreshMart take its potatoes a day early?" done={k !== 'asked' ? <div><DoneMark>{k === 'yes' ? 'FreshMart agreed to Fri 15 Jan' : 'The potatoes stay on Sat 16 Jan'}</DoneMark><p className="mt-1">{k === 'yes' ? 'Farah’s trips have changed to one van.' : 'Farah can see your answer.'} <TextLink to="/co-op/orders/1047">Open order 1047</TextLink></p></div> : sent && <p className="rounded-xl bg-info-soft p-4 font-medium">Waiting for FreshMart to answer</p>}>
    <ReplyChoice items={[{ key: 'a', text: 'Ask FreshMart about Fri 15 Jan', note: '“Can we bring your potatoes on Fri 15 Jan, a day early? The price stays the same.”', button: 'Ask', onSend: forwardEarly }, { key: 'b', text: 'Keep Sat 16 Jan', note: 'Two vans go out, as planned', button: 'Keep', onSend: () => { answerEarly(false); setTile('early-asked', false) } }]} />
  </Ask>
}
function Weight({ q }: { q: Question }) {
  const d = useApp(), l = q.about === '1031' ? d.loads.find((x) => x.id === 'L10') : d.loads.find((x) => x.order === q.about && x.farm === q.farmer), [c, setC] = useState<'' | 'keep' | 'change'>(''), [why, setWhy] = useState('')
  const inv = l ? (q.was ?? good(l)) : 0, say = q.about === '1031' ? 52 : inv + 3, [n, setN] = useState(say)
  if (!l) return null
  const back = q.about === '1031' ? 47.5 : inv + l.bad - 0.5, rate = CROPS[l.crop].farm
  const READY = c === 'keep' ? 'Both scales and the photos show the same weight.' : 'The photos don’t show every crate, so we take your count.'
  return (
    <Ask who={q.farmer} from={`Farah passed it on, with the photos. Order ${q.about}, ${low(l.crop)}, ${day(l.day)}`} title={`I gave more than ${kg(inv)}`} done={q.meera && <div><DoneMark>{q.was ? `Changed to ${kg(good(l))}` : `Kept at ${kg(good(l))}`}</DoneMark><p className="mt-1">“{q.meera}”</p><p className="mt-1 text-sm text-muted-foreground">{q.farmer} gets {inr(good(l) * rate)}{q.was ? `, ${inr((good(l) - q.was) * rate)} more than before` : ''}. Farah can see this too.</p></div>}>
      <PhotoStrip shots={[{ kind: 'scale', crop: l.crop, kg: inv + l.bad, label: 'Farm scale', time: `${l.by}, ${clock(l.at)}` }, { kind: 'load', crop: l.crop, label: 'The load', time: `${l.by}, ${clock(l.at + 1)}` }, { kind: 'scale', crop: l.crop, kg: back, label: 'Centre scale', time: 'Mhasrul, 10:10 am' }]} />
      <div role="radiogroup" aria-label="Your decision" className="mt-5 grid gap-2.5 sm:grid-cols-2"><Choice on={c === 'keep'} onPick={() => { setC('keep'); setWhy('') }} title={`Keep ${kg(inv)}`} note={`${q.farmer} gets ${inr(inv * rate)}`} /><Choice on={c === 'change'} onPick={() => { setC('change'); setWhy('') }} title="Change the weight" note={`The co-op pays ${inr((n - inv) * rate)} more`} /></div>
      <Fold open={c === 'change'} className="pt-4"><KgStepper label="new weight" value={n} min={inv + 1} max={inv + 15} step={1} onChange={setN} /></Fold>
      <Fold open={!!c} className="pt-4"><label className="text-sm font-medium" htmlFor={'w' + q.id}>Reason, which {q.farmer} and Farah see</label><Textarea id={'w' + q.id} value={why} onChange={(e) => setWhy(e.target.value)} className="mt-2" />{why !== READY && <button type="button" onClick={() => setWhy(READY)} className="press focus-ring mt-2 min-h-9 rounded-lg bg-muted px-3 py-1.5 text-left text-sm hover:bg-accent">{READY}</button>}<Button className="mt-4 block" disabled={!why.trim()} onClick={() => { settleQuestion(q.id, c as 'keep', why.trim(), n); toast.success(`${q.farmer} has your answer`) }}>Send decision</Button></Fold>
    </Ask>
  )
}
