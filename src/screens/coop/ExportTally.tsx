import { useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { day, inr, plural, sum } from '@/lib/format'
import { makeXlsx, saveFile } from '@/lib/excel'
import { KIND, entryRows, tallyXml, type Entry } from '@/lib/tally'
import { useApp } from '@/store/store'
import { Choice, Nothing } from '@/components/agri/bits'
import { Details } from '@/components/agri/panels'
import { entriesOf } from './accounts'
import { cn } from '@/lib/utils'

const KINDS = ['Sales', 'Purchase', 'Receipt'] as const
/** Sends invoices and payments to the accounts, so nobody types them twice. */
export function ExportTally({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useApp(), all = entriesOf(d), [off, setOff] = useState<Entry['kind'][]>([]), [as, setAs] = useState<'tally' | 'excel'>('tally'), list = all.filter((e) => !off.includes(e.kind))
  const save = () => {
    const name = `agriflow-january${as === 'tally' ? '.xml' : '.xlsx'}`
    saveFile(as === 'tally' ? new Blob([tallyXml(list)], { type: 'application/xml' }) : makeXlsx(entryRows(list), [12, 12, 14, 22, 34, 18]), name)
    toast.success(`${plural(list.length, 'entry', 'entries')} saved`, { description: as === 'tally' ? `Open Tally, choose Import, and pick ${name}.` : name }); onClose()
  }
  return (
    <Details open={open} onClose={onClose} wide title="Export to your accounts" sub={`Everything up to ${day(d.day)}`} footer={<Button className="w-full" disabled={!list.length} onClick={save}><Download />{as === 'tally' ? 'Download for Tally' : 'Download for Excel'}</Button>}>
      <div role="radiogroup" aria-label="File type" className="grid gap-2.5 sm:grid-cols-2"><Choice on={as === 'tally'} onPick={() => setAs('tally')} title="Tally" note="Goes straight into your books" /><Choice on={as === 'excel'} onPick={() => setAs('excel')} title="Excel" note="One row for each entry" /></div>
      <h3 className="mt-7 mb-2.5 font-semibold">What to include</h3>
      <div className="flex flex-wrap gap-2">{KINDS.map((k) => { const on = !off.includes(k), n = all.filter((e) => e.kind === k).length; return <button key={k} type="button" aria-pressed={on} onClick={() => setOff(on ? [...off, k] : off.filter((x) => x !== k))} className={cn('press focus-ring min-h-11 rounded-xl border border-input px-3.5 text-sm font-medium', on && 'border-primary bg-leaf-soft font-semibold text-accent-foreground')}>{KIND[k]}<span className="ml-1.5 opacity-75">{n}</span></button> })}</div>
      {list.length ? <ul className="mt-5 divide-y border-y">{list.map((e) => <li key={e.id} className="flex items-baseline justify-between gap-4 py-3"><span className="min-w-0"><span className="block font-medium">{e.who}</span><span className="block text-sm text-muted-foreground">{e.what}, {day(e.day)}</span></span><span className={cn('shrink-0 font-semibold', e.kind === 'Receipt' && 'text-ok')}>{e.kind === 'Purchase' ? '−' : ''}{inr(e.amount)}</span></li>)}</ul> : <Nothing className="mt-5">Choose at least one kind.</Nothing>}
      {list.length > 0 && <p className="mt-3 text-sm text-muted-foreground">{plural(list.length, 'entry', 'entries')}, {inr(sum(list.filter((e) => e.kind === 'Sales').map((e) => e.amount)))} in invoices. Example figures.</p>}
    </Details>
  )
}
