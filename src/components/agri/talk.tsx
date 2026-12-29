import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { arrive } from '@/lib/motion'
import { clock, rel } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Msg } from '@/store/types'
import { Face } from './bits'

/** One look for every conversation. Your own messages sit on the right. */
export function Conversation({ msgs, me, names, today, empty, onSend, label, className, max = 'max-h-72' }: {
  msgs: Msg[]; me: Msg['from'][]; names: Partial<Record<string, string>>; today: number; empty?: string; onSend?: (t: string) => void; label?: string; className?: string; max?: string
}) {
  const [t, set] = useState(''), box = useRef<HTMLDivElement>(null), first = useRef(true)
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: first.current ? 'instant' : 'smooth' }); first.current = false }, [msgs.length])
  const send = () => { if (t.trim()) { onSend?.(t.trim()); set('') } }
  return (
    <div className={cn('flex flex-col', className)}>
      <div ref={box} className={cn('scroll-quiet flex flex-col gap-3 overflow-y-auto', max)} aria-live="polite" tabIndex={msgs.length > 2 ? 0 : -1} aria-label={label ? `Messages with ${label}` : 'Messages'}>
        {!msgs.length && <p className="py-2 text-sm text-muted-foreground">{empty ?? 'No messages yet.'}</p>}
        <AnimatePresence initial={false}>
          {msgs.map((m, i) => {
            const mine = me.includes(m.from), who = names[m.from] ?? ''
            return (
              <motion.div key={i} variants={arrive} initial="from" animate="to" className={cn('flex max-w-[92%] gap-2', mine && 'flex-row-reverse self-end')}>
                {!mine && <Face name={who.split(',')[0]} className="mt-0.5 size-7 text-xs" />}
                <div><p className={cn('rounded-2xl rounded-tl-md bg-muted px-3.5 py-2.5 leading-snug', mine && 'rounded-tl-2xl rounded-tr-md bg-accent')}>{m.text}</p><p className={cn('mt-1 px-1 text-xs text-muted-foreground', mine && 'text-right')}>{mine ? 'You' : who}, {rel(m.day, today).replace(/^(Today|Yesterday|Tomorrow)$/, (x) => x.toLowerCase())} {clock(m.at)}</p></div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      {onSend && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
          <Input value={t} onChange={(e) => set(e.target.value)} placeholder={`Write to ${label ?? 'them'}`} aria-label={`Write to ${label ?? 'them'}`} className="h-11 flex-1" />
          <Button type="submit" size="icon" variant={t.trim() ? 'default' : 'secondary'} disabled={!t.trim()} aria-label="Send"><Send /></Button>
        </form>
      )}
    </div>
  )
}

/** Ready answers, each with its own Send. Then write your own. */
export function ReplyChoice({ items, onOwn, own = 'Write your own answer', ownStart = '', className }: { items: { key: string; text: ReactNode; note?: ReactNode; onSend: () => void; button?: string }[]; onOwn?: (t: string) => void; own?: string; ownStart?: string; className?: string }) {
  const [open, setOpen] = useState(false), [t, set] = useState(ownStart)
  return (
    <div className={cn('divide-y rounded-xl border bg-card', className)}>
      {items.map((x, i) => (
        <div key={x.key} className="flex items-center gap-4 p-4"><div className="min-w-0 flex-1"><div className="leading-snug font-medium">{x.text}</div>{x.note && <div className="mt-0.5 text-sm text-muted-foreground">{x.note}</div>}</div><Button variant={i ? 'outline' : 'default'} onClick={x.onSend}>{x.button ?? 'Send'}</Button></div>
      ))}
      {onOwn && (open
        ? <div className="flex flex-col gap-2 p-4"><Textarea autoFocus value={t} onChange={(e) => set(e.target.value)} placeholder={own} aria-label={own} /><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!t.trim()} onClick={() => { onOwn(t.trim()); set(''); setOpen(false) }}>Send</Button></div></div>
        : <button type="button" onClick={() => setOpen(true)} className="press focus-ring flex h-12 w-full items-center rounded-b-xl px-4 text-left font-semibold text-primary hover:bg-muted">{own}</button>)}
    </div>
  )
}
