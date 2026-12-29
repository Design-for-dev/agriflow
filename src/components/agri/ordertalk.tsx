import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { CENTRES, CENTRE_IDS, type CentreId, type Role } from '@/data/story'
import { buyerSays, centreSays, coopSays, everyoneSays, markRead, useApp } from '@/store/store'
import { buyerOf, isBegun, planOf } from '@/store/derive'
import type { Data, Msg, Order } from '@/store/types'
import { clock, rel } from '@/lib/format'
import { quick } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Face, Segments } from './bits'
import { Details } from './panels'
import { Conversation } from './talk'

const ME: Partial<Record<Role, Msg['from']>> = { buyer: 'buyer', coop: 'coop', centre: 'n', staff: 'arun' }
const NAMES = { coop: 'Meera, co-op', arun: 'Arun, van', ...Object.fromEntries(CENTRE_IDS.map((c) => [c, `${CENTRES[c].manager}, ${CENTRES[c].name} centre`])) } as Partial<Record<Msg['from'], string>>

/** The demo opens on this day. Older messages were read before it began. */
const START_DAY = 13

interface Chat { id: string; label: string; msgs: Msg[]; to: string; send: (t: string) => void; empty: string; foot?: string; top?: ReactNode }

/** Every conversation this person has about one order: the shared one first, then the private ones. */
function chatsOf(d: Data, o: Order, role: Role): Chat[] {
  const me = ME[role]!, B = buyerOf(o), id = o.id
  // A centre joins when it gets its job, not while the co-op is still choosing
  const centres: CentreId[] = o.kind === 'choose' && !isBegun(o) ? [] : [...new Set([o.plan.c, ...CENTRE_IDS.filter((c) => o.toCentre[c]?.length)])]
  const on = [[B, 'buyer'], ['Meera', 'coop'], ...centres.map((c) => [CENTRES[c].manager, c]), ['Arun', 'arun']].filter(([, k]) => k !== me)
  const all: Chat = { id: 'all', label: 'Everyone', msgs: o.all, to: 'everyone', send: (t) => everyoneSays(id, me, t), empty: 'News about this order shows up here for everyone.', top: <div className="mb-4 flex items-center gap-2.5"><span className="flex -space-x-2" aria-hidden>{on.map(([n, k]) => <Face key={k} name={n} className="size-8 border-2 border-background text-xs" />)}</span><p className="min-w-0 text-sm text-muted-foreground">{on.map(([n]) => n).join(', ')} and you</p></div> }
  if (role === 'buyer') return [all, { id: 'coop', label: 'Only Meera', msgs: o.toBuyer, to: 'Meera', send: (t) => buyerSays(id, t), empty: 'Write to Meera, the co-op manager, any time.' }]
  if (role === 'centre') return [all, { id: 'coop', label: 'Only Meera', msgs: o.toCentre.n ?? [], to: 'Meera', send: (t) => centreSays(id, t), empty: 'Write to Meera, the co-op manager, any time.' }]
  const p = planOf(d, id), cs = CENTRE_IDS.filter((c) => c === o.plan.c || o.toCentre[c]?.length || (isBegun(o) && p.jobs.some((j) => j.centre === c))).sort((a, b) => Number(b === o.plan.c) - Number(a === o.plan.c))
  return [all, { id: 'buyer', label: `Only ${B}`, msgs: o.toBuyer, to: B, send: (t) => coopSays(id, 'buyer', t), empty: 'No messages yet.', foot: 'Only the buyer sees these. The centres don’t.' },
    ...cs.map((c): Chat => ({ id: c, label: `Only ${CENTRES[c].manager}`, msgs: o.toCentre[c] ?? [], to: CENTRES[c].manager, send: (t) => coopSays(id, c, t), empty: 'No messages yet.', foot: `Only ${CENTRES[c].name} centre sees these. The buyer doesn’t.` }))]
}
/** Messages from others that this person has not opened yet. An answer of your own means you have read what came before. */
function fresh(d: Data, key: string, msgs: Msg[], me: Msg['from']) {
  const from = Math.max(d.read?.[key] ?? 0, msgs.findLastIndex((m) => m.from === me) + 1)
  return msgs.slice(from).filter((m) => m.day >= START_DAY).length
}

/** The messages of an order, one tap away at the top of its page. It counts what is new, and shows the latest one on hover. */
export function Messages({ id, role }: { id: string; role: Role }) {
  const d = useApp(), o = d.orders[id], me = ME[role]!, chats = chatsOf(d, o, role), key = (c: Chat) => `${role}:${id}:${c.id}`
  const news = chats.map((c) => fresh(d, key(c), c.msgs, me)), n = news.reduce((a, b) => a + b, 0)
  const [open, setOpen] = useState(false), [peek, setPeek] = useState(false), [at, setAt] = useState('all'), quiet = useRef(false)
  const c = chats.find((x) => x.id === at) ?? chats[0], names = { ...NAMES, buyer: buyerOf(o) }
  // The newest unread one if there is any, else simply the newest
  const newest = (l: { m: Msg; x: Chat }[]) => l.sort((a, b) => a.m.day - b.m.day || a.m.at - b.m.at).at(-1), tails = chats.map((x, i) => ({ m: news[i] ? x.msgs.findLast((m) => m.from !== me)! : x.msgs.at(-1)!, x, isNew: news[i] > 0 })).filter((t) => t.m)
  const last = newest(n ? tails.filter((t) => t.isNew) : tails), who = last && (last.m.from === me ? 'You' : (names[last.m.from] ?? '').split(',')[0])
  // What is on screen counts as read, also when it arrives while the panel is open
  useEffect(() => { if (open) markRead(key(c), c.msgs.length) }, [open, c.id, c.msgs.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const show = () => { quiet.current = true; setPeek(false); setAt((news[0] ? chats[0] : chats.find((_, i) => news[i]) ?? c).id); setOpen(true) }
  return (
    <>
      <HoverCard open={peek && !!last && !open} onOpenChange={(v) => setPeek(v && !quiet.current)} openDelay={120} closeDelay={80}>
        <HoverCardTrigger asChild>
          <Button variant="outline" className={cn(role === 'coop' && 'max-sm:px-3')} onClick={show} onPointerEnter={() => { quiet.current = false }} onBlur={() => { quiet.current = false }} aria-haspopup="dialog" aria-label={n ? `Messages, ${n} new` : 'Messages'}>
            <MessageCircle /><span className={cn(role === 'coop' && 'max-sm:hidden')}>Messages</span>
            <AnimatePresence initial={false}>{n > 0 && <motion.span key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={quick} className="grid h-5.5 min-w-5.5 place-items-center rounded-full bg-bad px-1.5 text-xs font-semibold text-white">{n}</motion.span>}</AnimatePresence>
          </Button>
        </HoverCardTrigger>
        {last && <HoverCardContent align="end">
          <div className="flex gap-3"><Face name={last.m.from === me ? { buyer: buyerOf(o), coop: 'Meera', centre: CENTRES.n.manager, staff: 'Arun' }[role as string]! : who!} className="size-9 text-xs" />
            <div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-3"><b className="font-semibold">{who}</b><span className="shrink-0 text-xs text-muted-foreground">{rel(last.m.day, d.day)}, {clock(last.m.at)}</span></p>
              <p className="mt-0.5 line-clamp-3 leading-snug">{last.m.text}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">{last.x.id === 'all' ? 'To everyone' : who === 'You' ? `Only to ${last.x.to}` : 'Only to you'}{n > 1 && `. ${n} new messages`}</p></div></div>
        </HoverCardContent>}
      </HoverCard>
      <Details open={open} onClose={() => setOpen(false)} title="Messages" sub={role === 'buyer' ? `Order ${id}` : `Order ${id}, ${buyerOf(o)}`}>
        <div className="flex h-full min-h-0 flex-col max-md:h-[62dvh]">
          <Segments label="Messages with" value={c.id} onChange={setAt} className="mb-4 shrink-0" items={chats.map((x, i) => ({ id: x.id, label: x.label, n: news[i] || undefined }))} />
          {c.top}
          <Conversation key={c.id} msgs={c.msgs} me={[me]} names={names} today={d.day} label={c.to} onSend={c.send} empty={c.empty} className="min-h-0 flex-1" max="min-h-0 flex-1" />
          {c.foot && <p className="mt-2.5 text-sm text-muted-foreground">{c.foot}</p>}
        </div>
      </Details>
    </>
  )
}
