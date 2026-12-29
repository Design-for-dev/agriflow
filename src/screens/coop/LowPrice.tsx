import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { CENTRES, CROPS } from '@/data/story'
import { inr, kg, low, rel } from '@/lib/format'
import { swap } from '@/lib/motion'
import { decideLot, undoLot, useApp } from '@/store/store'
import type { Lot } from '@/store/types'
import { DoneMark, Face, KgStepper, Money, Nothing, Page, PageHead, Pair, Section, Segments } from '@/components/agri/bits'
import { PhotoStrip } from '@/components/agri/photo'

/** A centre asks to sell good produce that did not pass a buyer's checks. */
export default function LowPrice() {
  const d = useApp(), [id, set] = useState(''), all = d.lots.filter((l) => l.status === 'asked' || (l.load && l.day === d.day)), cur = all.find((l) => l.id === id) ?? all.find((l) => l.status === 'asked') ?? all[0]
  if (!cur) return <Page><PageHead back={{ to: '/co-op', label: 'Overview' }} title="Lower price" /><Nothing action={<Button variant="outline" asChild><Link to="/co-op">Back to overview</Link></Button>}>No centre is asking to list anything right now.</Nothing></Page>
  return <Page>{all.length > 1 && <Segments label="Requests" className="mb-4" value={cur.id} onChange={set} items={all.map((l) => ({ id: l.id, label: `${l.crop}, ${kg(l.kg)}` }))} />}<One key={cur.id} l={cur} /></Page>
}
function One({ l }: { l: Lot }) {
  const d = useApp(), C = CENTRES[l.centre], x = CROPS[l.crop], half = Math.round(x.farm / 2), load = d.loads.find((y) => y.id === l.load), who = l.farm ?? 'The farmer', whole = load?.bad ?? l.kg
  const [p, setP] = useState(Math.max(half, l.price)), [n, setN] = useState(l.kg), done = l.status !== 'asked', price = done ? l.price : p, amt = done ? l.kg : n
  return (
    <>
      <PageHead back={{ to: '/co-op', label: 'Overview' }} title={`${C.name} asks to list ${kg(l.kg)} of ${low(l.crop)} at a lower price`} sub={l.order ? `It did not pass the check at ${who}’s farm, so it never went into order ${l.order}` : `It did not pass the check at ${who}’s farm`} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <PhotoStrip shots={[{ kind: 'fail', crop: l.crop, label: l.flaw || load?.why || '', time: `${load?.by ?? 'Nisha'}, at the farm` }, { kind: 'load', crop: l.crop, label: 'Fresh inside', time: `${C.manager}, at the centre` }, { kind: 'scale', crop: l.crop, kg: whole, label: `Scale shows ${kg(whole)}`, time: `${C.manager}, at the centre` }]} />
          <div className="mt-7 flex gap-3.5"><Face name={C.manager} className="size-11" /><div><p className="rounded-2xl rounded-tl-md bg-muted px-4 py-3">{l.why || 'It is fresh and good to eat.'}</p><p className="mt-1 px-1 text-sm text-muted-foreground">{C.manager}, {rel(l.day, d.day).toLowerCase()}</p></div></div>
          <p className="mt-6">{who} has already agreed to sell it at the lower price.</p>
          <Section title="If it all sells" className="mt-9"><div className="max-w-md divide-y"><Pair k={`Buyers pay, ${inr(price)} a kg`} v={<Money n={price * amt} />} /><Pair k={`${who} gets, ${inr(half)} a kg`} v={<span className="inline-flex">−<Money n={half * amt} /></span>} /><Pair k="Co-op keeps" v={<Money n={(price - half) * amt} />} strong /></div><p className="mt-3 text-sm text-muted-foreground">Farmers get half their usual price for second quality. If some is left unsold, the co-op loses the money, not {who}. Example figures.</p></Section>
        </div>
        <aside className="h-fit rounded-2xl border p-5 lg:sticky lg:top-[calc(var(--demo-h)+24px)]"><AnimatePresence mode="popLayout" initial={false}>{done
          ? <motion.div key="d" {...swap}>{l.status === 'listed' ? <><DoneMark>Listed for buyers</DoneMark><p className="mt-1">{kg(l.left)} of second quality {low(l.crop)} at {inr(l.price)} a kg.</p></> : <><h2 className="text-lg font-semibold">Not listed</h2><p className="mt-1">{who} can take it back. {C.manager} has been told.</p></>}{l.left === l.kg && <Button variant="outline" className="mt-4" onClick={() => undoLot(l.id)}>Undo</Button>}</motion.div>
          : <motion.div key="o" {...swap}>
            <h2 className="text-lg font-semibold">List it for buyers?</h2>
            <p className="mt-4 mb-2 font-medium">Price a kg</p><KgStepper unit="₹" label="Price a kg" step={1} min={half} max={x.price - 1} value={p} onChange={setP} /><p className="mt-1.5 text-sm text-muted-foreground">First quality is {inr(x.price)}</p>
            <p className="mt-5 mb-2 font-medium">How much to list</p><KgStepper label="How much to list" step={1} min={1} max={l.kg} value={n} onChange={setN} />{n < l.kg && <p className="mt-1.5 text-sm text-muted-foreground">{who} takes back {kg(l.kg - n)}</p>}
            <div className="mt-6 flex flex-col gap-2"><Button onClick={() => decideLot(l.id, true, p, n)}>Approve and list</Button><Button variant="outline" onClick={() => decideLot(l.id, false)}>Don’t list it</Button></div>
          </motion.div>}</AnimatePresence></aside>
      </div>
    </>
  )
}
