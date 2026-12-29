import { useNavigate } from 'react-router'
import { Phone, Play, Smartphone, Laptop } from 'lucide-react'
import { motion } from 'motion/react'
import { FACE, PHOTO } from '@/data/images'
import { Mark } from '@/components/agri/shell'
import { Pic, TextLink } from '@/components/agri/bits'
import { GUIDE, ROLES } from '@/components/agri/demo'
import { enter, goTo, now, setGuide, useApp } from '@/store/store'
import { page } from '@/lib/motion'
import { Button } from '@/components/ui/button'

const DOES: Record<string, string> = { coop: 'Takes orders, picks centres, watches the money', centre: 'Asks farms, solves shortages, checks quality', staff: 'Checks, weighs and photographs every load', farmer: 'Answers by voice, sees harvests and payments', buyer: 'Orders ahead, checks deliveries, signs and pays' }
export default function Landing() {
  const go = useNavigate(), d = useApp()
  const visit = (r: (typeof ROLES)[number], path = r.path) => { enter(r.id); void go(path) }
  const story = (g: 'a' | 'b') => { setGuide(g); const s = GUIDE[g].steps.find((x) => !x.done(now())) ?? GUIDE[g].steps[0]; if (s.day && now().day < s.day) goTo(s.day); enter(s.role); void go(s.path) }
  return (
    <motion.main id="main" variants={page} initial="from" animate="to" className="mx-auto max-w-[1240px] px-5 pb-16 md:px-8">
      <header className="flex items-center justify-between py-5"><span className="flex items-center gap-2.5 text-xl font-semibold tracking-tight"><Mark />AgriFlow</span><TextLink to="/presentation" className="inline-flex min-h-11 items-center gap-2"><Play className="size-4 fill-current" />Watch the walkthrough</TextLink></header>
      <section className="relative isolate overflow-hidden rounded-3xl bg-deep text-white">
        <Pic eager src={PHOTO.fields(1600, 760)} alt="Vegetable fields seen from above" className="absolute! inset-0 -z-10 size-full rounded-none" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-deep via-deep/80 to-deep/10" />
        <div className="max-w-xl px-6 pt-14 pb-12 md:px-12 md:pt-24 md:pb-20"><h1 className="text-[34px] leading-[1.08] font-semibold tracking-[-0.025em] text-balance md:text-[52px]">One order everyone can trust, from field to shop</h1><p className="mt-4 text-lg leading-relaxed text-white/90">Farmers, a co-op and grocery buyers share the same order. When supply changes, everyone who needs to know finds out in time.</p>
          <div className="mt-7 flex flex-wrap gap-3">{(['a', 'b'] as const).map((g, i) => <Button key={g} size="lg" onClick={() => story(g)} className={i ? 'border-white/60 bg-transparent text-white hover:bg-white/15' : 'bg-white text-deep hover:bg-leaf-soft'}>{g === 'a' ? 'Follow a new order' : 'See a shortage solved'}</Button>)}</div></div>
      </section>
      <h2 className="mt-11 mb-4 text-2xl font-semibold tracking-tight">Or choose who to view as</h2>
      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {ROLES.map((r) => (
          <li key={r.id} className="flex flex-col">
            <button type="button" onClick={() => visit(r)} className="press focus-ring group flex flex-1 flex-col rounded-2xl text-left">
              <span className="relative block w-full overflow-hidden rounded-2xl"><Pic eager src={r.id === 'buyer' ? PHOTO.shelves(420, 460) : FACE[r.face](420, 460)} alt="" className="aspect-[10/11] w-full max-sm:aspect-[16/10]" /></span>
              <span className="mt-3 flex items-center gap-2 text-lg leading-tight font-semibold group-hover:text-primary">{r.who}</span>
              <span className="text-[15px] font-medium text-muted-foreground">{r.what}</span>
              <span className="mt-1.5 text-sm">{DOES[r.id]}</span>
              <span className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">{['staff', 'farmer'].includes(r.id) ? <><Smartphone className="size-3.5" />Phone</> : <><Laptop className="size-3.5" />Laptop</>}</span>
            </button>
            {r.id === 'farmer' && <button type="button" onClick={() => { enter('farmer'); void go('/farmer/call') }} className="press focus-ring mt-1 inline-flex min-h-11 w-fit items-center gap-2 rounded text-sm font-semibold text-primary hover:underline"><Phone className="size-4" />Lakshmi has a basic phone</button>}
          </li>
        ))}
      </ul>
      <footer className="mt-14 flex flex-wrap justify-between gap-x-8 gap-y-3 border-t pt-5 text-sm text-muted-foreground"><p className="max-w-2xl">A design prototype. The people, companies, prices and amounts are made up, and nothing has been tested with real users yet. Photos are from Unsplash.</p><p>{d.day > 13 ? 'Your story is saved in this browser.' : 'The story starts on Wed 13 January 2027.'}</p></footer>
    </motion.main>
  )
}
