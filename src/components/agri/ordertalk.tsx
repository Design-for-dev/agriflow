import { useState } from 'react'
import { CENTRES, CENTRE_IDS, type CentreId, type Role } from '@/data/story'
import { everyoneSays, useApp } from '@/store/store'
import { buyerOf, isBegun } from '@/store/derive'
import type { Msg } from '@/store/types'
import { Face, Segments } from './bits'
import { Conversation } from './talk'
import { cn } from '@/lib/utils'

const ME: Partial<Record<Role, Msg['from']>> = { buyer: 'buyer', coop: 'coop', centre: 'n', staff: 'arun' }
const NAMES = { coop: 'Meera, co-op', arun: 'Arun, van', ...Object.fromEntries(CENTRE_IDS.map((c) => [c, `${CENTRES[c].manager}, ${CENTRES[c].name} centre`])) }

/** The one conversation everyone on an order shares. News lands here at every step, without anyone having to ask. */
export function Everyone({ id, role, max, className }: { id: string; role: Role; max?: string; className?: string }) {
  const d = useApp(), o = d.orders[id], me = ME[role]!, B = buyerOf(o)
  // A centre joins when it gets its job, not while the co-op is still choosing
  const centres: CentreId[] = o.kind === 'choose' && !isBegun(o) ? [] : [...new Set([o.plan.c, ...CENTRE_IDS.filter((c) => o.toCentre[c]?.length)])]
  const on = [[B, 'buyer'], ['Meera', 'coop'], ...centres.map((c) => [CENTRES[c].manager, c]), ['Arun', 'arun']].filter(([, k]) => k !== me)
  return (
    <div className={className}>
      <div className="mb-3 flex items-center gap-2.5"><span className="flex -space-x-2" aria-hidden>{on.map(([n, k]) => <Face key={k} name={n} className="size-8 border-2 border-background text-xs" />)}</span><p className="min-w-0 text-sm text-muted-foreground">{on.map(([n]) => n).join(', ')} and you</p></div>
      <Conversation msgs={o.all} me={[me]} names={{ ...NAMES, buyer: B }} today={d.day} label="everyone" max={max} onSend={(t) => everyoneSays(id, me, t)} empty="News about this order shows up here for everyone." />
    </div>
  )
}
/** Everyone first, then the private conversation with one person. */
export function Talks({ id, role, other, count, children, className }: { id: string; role: Role; other: string; count: number; children: React.ReactNode; className?: string }) {
  const n = useApp((d) => d.orders[id].all.length), [w, set] = useState<'all' | 'one'>('all')
  return <div className={cn(className)}><Segments label="Messages with" value={w} onChange={set} className="mb-4" items={[{ id: 'all', label: 'Everyone', n: n || undefined }, { id: 'one', label: other, n: count || undefined }]} />{w === 'all' ? <Everyone id={id} role={role} max="max-h-96" /> : children}</div>
}
