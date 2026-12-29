import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { Camera, ChevronRight, IndianRupee, MessageCircle, Truck, Users } from 'lucide-react'
import { leave } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { CropRow } from './bits'

export interface NeedRow { id: string; title: string; text: string; when: string; to: string; cta: string; crops: string[]; hot?: boolean }
/** What needs a person, most urgent first. A handled item leaves, and the others close the gap. */
export function NeedsYouList({ items, empty }: { items: NeedRow[]; empty: string }) {
  return (
    <ul>
      <AnimatePresence initial={false}>
        {items.map((x) => (
          <motion.li key={x.id} {...leave} className="overflow-hidden border-b last:border-0">
            <Link to={x.to} className="press focus-ring group flex items-center gap-4 px-1 py-4 hover:bg-muted/60 active:!scale-100">
              {x.crops.length ? <CropRow crops={x.crops} size="size-11" className="max-sm:hidden" /> : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-leaf-soft text-primary max-sm:hidden" aria-hidden><Icon x={x} /></span>}
              <span className="min-w-0 flex-1"><span className="block leading-snug font-semibold">{x.title}</span><span className="mt-0.5 block text-sm text-muted-foreground">{x.text}</span></span>
              <span className={cn('shrink-0 text-right text-sm max-md:hidden', x.hot ? 'font-semibold text-bad' : 'text-muted-foreground')}>{x.when}</span>
              <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary group-hover:underline max-sm:sr-only">{x.cta}<ChevronRight className="size-4" aria-hidden /></span>
            </Link>
          </motion.li>
        ))}
      </AnimatePresence>
      {!items.length && <li className="py-6 text-muted-foreground">{empty}</li>}
    </ul>
  )
}
function Icon({ x }: { x: NeedRow }) { const C = /₹|Cash|paid|pay|invoice/i.test(x.title + x.text) ? IndianRupee : /trip/i.test(x.title) ? Truck : /photo|load/i.test(x.title) ? Camera : /answer|question|message/i.test(x.title) ? MessageCircle : Users; return <C className="size-5" /> }
