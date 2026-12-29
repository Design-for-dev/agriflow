import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { CROPS, type Crop } from '@/data/story'
import { baseRule } from '@/data/start'
import { low } from '@/lib/format'
import { setRule, useApp } from '@/store/store'
import type { Rule } from '@/store/types'
import { CropImage, Nothing, Page, PageHead } from '@/components/agri/bits'
import { Confirm, Details } from '@/components/agri/panels'
import { checksOf } from './shop'
import { cn } from '@/lib/utils'

const shrink = (file: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onerror = no; r.onload = () => { const i = new Image(); i.onload = () => { const k = Math.min(1, 480 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.7)) }; i.onerror = no; i.src = String(r.result) }; r.readAsDataURL(file) })
/** One editor for a crop's checks, for every order or only this one. */
export function RuleEditor({ crop, rule, onChange }: { crop: Crop; rule: Rule; onChange: (r: Rule) => void }) {
  const C = CROPS[crop], [t, set] = useState(''), chip = (on: boolean) => cn('press focus-ring min-h-11 rounded-xl border border-input px-3.5 text-sm font-medium', on && 'border-primary bg-leaf-soft font-semibold text-accent-foreground ring-1 ring-primary')
  const add = () => { const x = t.trim(); if (!x) return; const known = C.checks.find((c) => c.toLowerCase() === x.toLowerCase()); onChange(known ? { ...rule, on: [...new Set([...rule.on, known])] } : { ...rule, own: [...new Set([...rule.own, x])] }); set('') }
  return (
    <div className="flex flex-col gap-6">
      <fieldset><legend className="mb-1 font-semibold">Checks</legend>
        {C.checks.map((c) => <label key={c} className="flex min-h-11 cursor-pointer items-center gap-3"><Checkbox checked={rule.on.includes(c)} onCheckedChange={(v) => onChange({ ...rule, on: v ? C.checks.filter((x) => x === c || rule.on.includes(x)) : rule.on.filter((x) => x !== c) })} />{c}</label>)}
        {rule.own.map((c) => <div key={c} className="flex min-h-11 items-center gap-3"><Checkbox checked onCheckedChange={() => onChange({ ...rule, own: rule.own.filter((x) => x !== c) })} aria-label={c} /><span className="flex-1">{c}</span><Button variant="ghost" size="icon-sm" aria-label={`Remove ${c}`} onClick={() => onChange({ ...rule, own: rule.own.filter((x) => x !== c) })}><X /></Button></div>)}
        <form className="mt-1.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); add() }}><Input value={t} onChange={(e) => set(e.target.value)} placeholder="Add your own check" aria-label="Add your own check" className="h-11" maxLength={40} /><Button type="submit" variant="outline" disabled={!t.trim()}>Add</Button></form>
      </fieldset>
      <fieldset><legend className="mb-2 font-semibold">Size</legend><div className="flex flex-wrap gap-2">{C.sizes.map((x) => <button key={x} type="button" role="radio" aria-checked={rule.size === x} onClick={() => onChange({ ...rule, size: x })} className={chip(rule.size === x)}>{x}</button>)}</div></fieldset>
      <fieldset><legend className="mb-2 font-semibold">Small marks you accept</legend><div className="flex flex-wrap gap-2">{([[0, 'None'], [3, 'Up to 3%'], [5, 'Up to 5%'], [10, 'Up to 10%']] as const).map(([v, x]) => <button key={v} type="button" role="radio" aria-checked={rule.tol === v} onClick={() => onChange({ ...rule, tol: v })} className={chip(rule.tol === v)}>{x}</button>)}</div></fieldset>
      <fieldset><legend className="mb-1 font-semibold">Photos of what you want</legend><p className="mb-2 text-sm text-muted-foreground">Optional. The team at the farm sees them.</p><div className="flex flex-wrap gap-2">{rule.photos.map((p, i) => <span key={i} className="relative"><img src={p} alt={`Your example ${i + 1}`} className="size-20 rounded-xl object-cover" /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange({ ...rule, photos: rule.photos.filter((_, j) => j !== i) })} className="press focus-ring absolute -top-2 -right-2 grid size-7 place-items-center rounded-full border bg-card after:absolute after:-inset-2"><X className="size-3.5" /></button></span>)}
        {rule.photos.length < 4 && <label className="press focus-within:ring-3 focus-within:ring-ring/50 grid size-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-input text-primary"><Plus className="size-5" /><span className="sr-only">Add a photo</span><input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) shrink(f).then((p) => onChange({ ...rule, photos: [...rule.photos, p] })).catch(() => toast.error('This photo can’t be opened. Try another one.')) }} /></label>}</div></fieldset>
    </div>
  )
}
export default function Quality() {
  const d = useApp(), mine = Object.keys(d.rules) as Crop[], [ed, setEd] = useState<Crop | null>(null), [draft, setD] = useState<Rule | null>(null), [pick, setPick] = useState(false), [gone, setGone] = useState<Crop | null>(null)
  const open = (c: Crop) => { setD(structuredClone(d.rules[c] ?? baseRule(c))); setEd(c); setPick(false) }
  const rest = (Object.keys(CROPS) as Crop[]).filter((c) => !d.rules[c]), bad = !!draft && !checksOf(draft).length
  return (
    <Page>
      <PageHead title="Quality checks" sub="They fill in by themselves on every new order.">{rest.length > 0 && <Button onClick={() => setPick(true)}><Plus />Add an item</Button>}</PageHead>
      {mine.length ? <ul className="divide-y border-y">{mine.map((c) => { const r = d.rules[c]!; return (
        <li key={c} className="grid items-center gap-x-6 gap-y-3 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]"><CropImage crop={c} alt="" className="size-20 rounded-2xl max-sm:hidden" w={220} />
          <div><h2 className="text-lg font-semibold">{c}</h2><ul className="mt-1.5 flex flex-wrap gap-1.5">{checksOf(r).map((x) => <li key={x} className="rounded-lg bg-accent px-2.5 py-1 text-sm font-medium text-accent-foreground">{x}</li>)}</ul><p className="mt-2 text-muted-foreground">{r.size}, {r.tol ? `up to ${r.tol}% small marks` : 'no small marks'}{r.photos.length ? `, ${r.photos.length} of your photos` : ''}</p></div>
          <div className="flex gap-2"><Button variant="outline" onClick={() => open(c)} aria-label={`Edit the checks for ${low(c)}`}>Edit</Button></div></li>) })}</ul> : <Nothing action={<Button onClick={() => setPick(true)}>Add an item</Button>}>No checks yet. Without your own, the co-op uses its usual checks.</Nothing>}
      <p className="mt-4 text-sm text-muted-foreground">Orders you have already placed keep the checks they had.</p>
      <Details open={pick} onClose={() => setPick(false)} title="Which item?"><ul className="grid grid-cols-2 gap-3 pt-1">{rest.map((c) => <li key={c}><button type="button" onClick={() => open(c)} className="press focus-ring w-full rounded-2xl text-left"><CropImage crop={c} alt="" className="aspect-[4/3] size-auto w-full rounded-2xl" w={320} h={240} /><span className="mt-1.5 block font-semibold">{c}</span></button></li>)}</ul></Details>
      <Details open={!!ed} onClose={() => setEd(null)} title={ed ?? ''} sub="For every new order" footer={<><Button disabled={bad} onClick={() => { setRule(ed!, draft); toast.success('Checks saved'); setEd(null) }}>Save</Button>{ed && d.rules[ed] && <Button variant="destructive" onClick={() => { setGone(ed); setEd(null) }}>Remove this item</Button>}</>}>{ed && draft && <><RuleEditor crop={ed} rule={draft} onChange={setD} />{bad && <p role="alert" className="mt-3 text-sm font-medium text-bad">Keep at least one check.</p>}</>}</Details>
      <Confirm open={!!gone} onClose={() => setGone(null)} danger title={`Remove your checks for ${low(gone ?? '')}?`} yes="Remove" no="Keep them" onYes={() => { setRule(gone!, null); toast('Your checks were removed') }}>New orders will use the co-op’s usual checks.</Confirm>
    </Page>
  )
}
