import { useState } from 'react'
import { motion } from 'motion/react'
import { ChevronDown, Mic } from 'lucide-react'
import { useNavigate } from 'react-router'
import { CROPS, type Crop } from '@/data/story'
import { FCROP, FT, FX, MONTHS, MONTHS_LONG, fillIn, locDay, locShort } from '@/data/farmer'
import { asDate, inr, sum } from '@/lib/format'
import { arrive, slow } from '@/lib/motion'
import { speak } from '@/lib/speak'
import { chatAsk, useApp } from '@/store/store'
import { good, payFarmsDay } from '@/store/derive'
import type { Data } from '@/store/types'
import { CropImage, Fold, Roll } from '@/components/agri/bits'
import { AskBar } from './Chat'
import { PlayButton, useWords } from './index'
import { cn } from '@/lib/utils'

interface Pay { id: string; crop: Crop; kg: number; a: number; day: number; paid: boolean; late?: boolean; lower?: boolean }
export function paysOf(d: Data): Pay[] {
  const old: Pay[] = [{ id: 'p1', crop: 'Tomatoes', kg: 60, a: 1320, day: 6, paid: true }, { id: 'p2', crop: 'Onions', kg: 80, a: 1360, day: 1, paid: true }, { id: 'p3', crop: 'Onions', kg: 50, a: 850, day: -5, paid: true }]
  const mine = d.loads.filter((l) => l.farm === 'Suresh' && l.order).map((l): Pay => {
    const o = d.orders[l.order!], late = o.id === '1042' && d.cash.lateFarm, day = o.id === '1042' ? (late ? 20 : 18) : payFarmsDay(o)
    return { id: l.id, crop: l.crop, kg: good(l), a: good(l) * CROPS[l.crop].farm, day, paid: d.day >= day, late }
  })
  const lots = d.lots.filter((l) => l.farm === 'Suresh' && l.status === 'listed').map((l): Pay => { const a = l.kg * Math.round(CROPS[l.crop].farm / 2), day = 18; return { id: l.id, crop: l.crop, kg: l.kg, a, day, paid: d.day >= day, lower: true } })
  return [...mine, ...lots, ...old].sort((a, b) => b.day - a.day)
}
const MO = [12, 1, 2, 3, 4, 5], TOP = 4000
export default function Payments() {
  const d = useApp(), { l, L } = useWords(), go = useNavigate(), pays = paysOf(d), monthOf = (p: Pay) => asDate(p.day).getMonth() + 1
  const [m, setM] = useState(asDate(d.day).getMonth() + 1), [open, set] = useState('')
  const got = (x: number) => sum(pays.filter((p) => p.paid && monthOf(p) === x).map((p) => p.a)), due = (x: number) => sum(pays.filter((p) => !p.paid && monthOf(p) === x).map((p) => p.a))
  const list = pays.filter((p) => monthOf(p) === m), nextDue = [...list].reverse().find((p) => !p.paid), thisM = asDate(d.day).getMonth() + 1
  const name = MONTHS_LONG[MO.indexOf(m)][l], tail = m === thisM ? ['this month', 'या महिन्यात', 'इस महीने'][l] : ['in ' + name, name + ' महिन्यात', name + ' में'][l]
  const a = l === 0 ? 'You’ve earned' : tail, b = l === 0 ? tail : ['', 'मिळाले', 'मिले'][l]
  const more = due(m) ? L('cmg').replace('{a}', inr(due(m))) + (nextDue ? `, ${locDay(nextDue.day, l)}` : '') : '', told = `${a} ${inr(got(m))} ${b}. ${more}`
  return (
    <>
      <motion.div variants={arrive} initial="from" animate="to" className="scroll-quiet min-h-0 flex-1 overflow-y-auto bg-background">
        <div className="flex items-start gap-3 px-5 pt-5"><p className="flex-1 text-[27px] leading-[1.2] font-semibold tracking-tight">{a}<br /><span className={got(m) ? 'text-primary' : 'text-muted-foreground'}><Roll text={inr(got(m))} /></span><br />{b}</p><PlayButton id="earn" text={told} big /></div>
        <p className={cn('min-h-7 px-5 pt-2 text-[17px] font-medium', nextDue?.late ? 'text-bad' : 'text-warn')}>{more}</p>
        <div className="relative mx-5 mt-5 h-44" aria-hidden>
          {[4000, 2000, 0].map((v) => <span key={v} className="absolute inset-x-0 border-t text-xs text-muted-foreground" style={{ top: `${100 - (v / TOP) * 100}%` }}><span className="absolute -top-2 left-0 bg-background pr-1.5">₹{v.toLocaleString('en-IN')}</span></span>)}
          <div className="absolute inset-y-0 right-0 left-12 grid grid-cols-6">{MO.map((x) => <div key={x} className="flex flex-col justify-end px-2">{due(x) > 0 && <motion.span initial={{ height: 0 }} animate={{ height: (due(x) / TOP) * 176 }} transition={slow} className="block rounded-t-md border-2 border-b-0 border-dashed border-chart-3" />}<motion.span initial={{ height: 0 }} animate={{ height: (got(x) / TOP) * 176 }} transition={slow} className={cn('block', !due(x) && 'rounded-t-md', x === m ? 'bg-primary' : 'bg-chart-2')} /></div>)}</div>
        </div>
        <div className="mx-5 grid grid-cols-6 pl-12" role="radiogroup" aria-label={L('mth')}>{MO.map((x) => <button key={x} type="button" role="radio" aria-checked={x === m} onClick={() => { setM(x); set(''); speak('', `${MONTHS_LONG[MO.indexOf(x)][l]}. ${inr(got(x))}`, l) }} className={cn('press focus-ring mt-1 h-11 rounded-full text-[15px] font-semibold text-muted-foreground', x === m && 'bg-foreground text-background')}>{MONTHS[String(x)][l]}</button>)}</div>
        <h2 className="mt-6 border-t-8 border-muted px-5 pt-5 text-lg font-semibold">{L('rec')}, {name}</h2>
        {list.length ? <ul className="divide-y px-5 pb-5">{list.map((p) => {
          const on = open === p.id, crop = FCROP[p.crop]![l], st = p.paid ? [`Paid ${locShort(p.day, 0)}`, `${locShort(p.day, 1)} ला मिळाले`, `${locShort(p.day, 2)} को मिले`][l] : p.late ? [`Late. Now ${locDay(p.day, 0)}`, `उशीर. आता ${locDay(p.day, 1)}`, `देर हुई। अब ${locDay(p.day, 2)}`][l] : [`Around ${locDay(p.day, 0)}`, `साधारण ${locDay(p.day, 1)}`, `लगभग ${locDay(p.day, 2)}`][l]
          const t = p.late && !p.paid ? fillIn(FT.p0l[l], { a: p.a }) : p.paid ? `${inr(p.a)}. ${st}. ${p.kg} ${L('kg')}, ${crop}.` : `${inr(p.a)}. ${st}. ${p.kg} ${L('kg')}, ${crop}.`
          return <li key={p.id}><button type="button" aria-expanded={on} onClick={() => { set(on ? '' : p.id); if (!on) speak(p.id, t, l) }} className="press focus-ring flex w-full items-center gap-3.5 py-3.5 text-left"><CropImage crop={p.crop} alt="" className="size-16 rounded-2xl" w={160} /><span className="min-w-0 flex-1"><span className="block text-[17px] leading-tight font-semibold">{crop}, {p.kg} {L('kg')}</span>{p.lower && <span className="block text-sm text-muted-foreground">{['Sold for less', 'कमी भावात विकले', 'कम भाव में बिके'][l]}</span>}<span className={cn('block text-[15px]', p.paid ? 'text-ok' : p.late ? 'text-bad' : 'text-warn')}>{st}</span></span><span className="text-xl font-semibold">{inr(p.a)}</span><ChevronDown className={cn('size-5 text-muted-foreground transition-transform duration-(--dur-quick)', on && 'rotate-180')} /></button>
            <Fold open={on}><div className="mb-4 rounded-2xl bg-leaf-soft p-4"><div className="flex items-center gap-3"><PlayButton id={p.id} text={t} /><p className="text-[17px] leading-snug">{t}</p></div><div className="mt-3 flex justify-between border-t border-input pt-3 text-[17px]"><span>{p.kg} {L('kg')} × ₹{Math.round(p.a / p.kg)}</span><b className="font-semibold">{inr(p.a)}</b></div><button type="button" onClick={() => { chatAsk('free', 'voiceP', {}, [0, 1, 2].map((k) => `${FCROP[p.crop]![k]}, ${inr(p.a)}: ${FX.wr[k]}`) as [string, string, string]); void go('/farmer') }} className="press focus-ring mt-3 flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-input bg-background text-[17px] font-semibold"><Mic className="size-6 text-primary" />{L('wr')}</button></div></Fold></li>
        })}</ul> : <p className="px-5 py-6 text-[17px] text-muted-foreground">{L('nopf')}</p>}
      </motion.div>
      <div className="shrink-0 border-t bg-background px-3 pt-3 pb-4"><AskBar /></div>
    </>
  )
}
