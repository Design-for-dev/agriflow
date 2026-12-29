import { Bug, CalendarDays, Camera, Check, CheckCheck, Clock3, CloudRain, FileText, Home, Mic, Phone, Scale, Undo2, X, type LucideIcon } from 'lucide-react'
import type { Crop } from '@/data/story'
import { PHOTO } from '@/data/images'
import { FCROP, FX, locDay } from '@/data/farmer'
import { inr } from '@/lib/format'
import type { ChatVars } from '@/store/types'
import { CropImage, Pic } from '@/components/agri/bits'
import { ShotImage } from '@/components/agri/photo'
import { cn } from '@/lib/utils'

export const ICONS: Record<string, LucideIcon> = { tick: Check, cross: X, scale: Scale, phone: Phone, undo: Undo2, rain: CloudRain, bug: Bug, mic: Mic, clock: Clock3, home: Home, note: FileText, camera: Camera }
const Line = ({ k, v, big, minus }: { k: string; v: string; big?: boolean; minus?: boolean }) => <div className={cn('flex items-baseline justify-between gap-3 py-1 text-[17px]', big && 'pt-2 text-xl font-semibold')}><span className={big ? '' : 'text-muted-foreground'}>{k}</span><span className={cn('font-semibold', minus && 'text-bad', big && 'text-2xl')}>{minus && '− '}{v}</span></div>
const Fact = ({ icon: I, a, b }: { icon: LucideIcon; a: string; b?: string }) => <div className="flex items-center gap-3 rounded-xl bg-leaf-soft p-3"><I className="size-7 shrink-0 text-primary" /><div><p className="text-[17px] leading-tight font-semibold">{a}</p>{b && <p className="text-muted-foreground">{b}</p>}</div></div>
/** The picture side of a message, so it works without reading. */
export function Card({ kind, v, l }: { kind: string; v: ChatVars; l: 0 | 1 | 2 }) {
  const W = (k: string) => FX[k][l], n = (k: string) => Number(v[k] ?? 0), kg = (x: number) => `${x} ${W('kg')}`, crop = (v.crop as Crop) ?? 'Tomatoes', cn2 = FCROP[crop]?.[l] ?? crop
  const Big = ({ c = crop, h = 150 }: { c?: string; h?: number }) => <span className="block overflow-hidden rounded-xl" style={{ height: h }}><CropImage crop={c} w={640} h={320} className="size-full rounded-none" alt={cn2} /></span>
  const Price = ({ p, m }: { p: number; m: number }) => <div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-primary px-3 py-2 text-white"><p className="text-sm opacity-90">{W('we')}</p><p className="text-2xl font-semibold">₹{p}</p></div><div className="rounded-xl bg-muted px-3 py-2"><p className="text-sm text-muted-foreground">{W('mk')}</p><p className="text-2xl font-semibold">₹{m}</p></div></div>
  if (kind === 'need' || kind === 'g_need') { const g = kind === 'g_need', k = g ? n('ask') : n('kg') || 40; return <div className="flex flex-col gap-2"><div className="relative"><Big /><span className="absolute bottom-2 left-2 rounded-lg bg-deep px-2.5 py-1 text-xl font-semibold text-white">{kg(k)}</span></div><Price p={g ? n('p') : 22} m={g ? n('m') : 20} /><Fact icon={CalendarDays} a={g ? locDay(n('day'), l) : W('by')} b={g ? ['7 in the morning', 'सकाळी 7 वाजता', 'सुबह 7 बजे'][l] : undefined} /></div> }
  if (kind === 'chk') return <div className="grid grid-cols-3 gap-2">{([['g1', PHOTO.tomato, 1], ['g2', PHOTO.green, 0], ['g3', PHOTO.vine, 0]] as const).map(([k, p, ok]) => <div key={k}><span className="relative block"><Pic src={p(200)} alt="" className="aspect-square w-full rounded-xl" /><span className={cn('absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full border-2 border-white text-white', ok ? 'bg-ok' : 'bg-bad')}>{ok ? <Check className="size-5" strokeWidth={3} /> : <X className="size-5" strokeWidth={3} />}</span></span><p className="mt-1.5 text-center text-sm leading-tight font-medium">{W(k)}</p></div>)}</div>
  if (kind === 'har') return <div className="flex flex-col gap-2"><Big /><Fact icon={CalendarDays} a={W('har').replace('40', String(n('kg') || 40))} b={W('harb')} /></div>
  if (kind === 'van') return <div className="flex flex-col gap-2"><span className="block h-36 overflow-hidden rounded-xl"><Pic src={PHOTO.van(640, 300)} alt="" className="size-full rounded-none" /></span><Fact icon={Clock3} a={v.nine ? W('vt').replace(/7/, '9:30') : W('vt')} b={W('vb')} /></div>
  if (kind === 'pho') return <div className="flex flex-col gap-2"><Big h={128} /><div className="grid grid-cols-2 gap-2"><ShotImage shot={{ kind: 'scale', crop: 'Tomatoes', kg: n('w'), label: W('sc') }} className="h-24 rounded-xl" />{n('b') > 0 ? <ShotImage shot={{ kind: 'fail', crop: 'Tomatoes', label: W('crk') }} className="h-24 rounded-xl" /> : <CropImage crop="Tomatoes" className="h-24 w-full rounded-xl" w={300} h={180} alt="" />}</div><div className="divide-y">{<div className="pb-1"><Line k={W('wei')} v={kg(n('w'))} />{n('b') > 0 && <Line k={W('crk')} v={kg(n('b'))} minus />}<Line k={W('good')} v={kg(n('g'))} /></div>}<Line k={W('get')} v={inr(n('a'))} big /></div></div>
  if (kind === 'g_pho') return <div className="flex flex-col gap-2"><Big h={128} /><ShotImage shot={{ kind: 'scale', crop, kg: n('w'), label: W('sc') }} className="h-24 rounded-xl" /><div className="divide-y"><div className="pb-1"><Line k={W('wei')} v={kg(n('w'))} /><Line k={W('good')} v={kg(n('g'))} /></div><Line k={W('get')} v={inr(n('a'))} big /></div></div>
  if (kind === 'crk') return <ShotImage shot={{ kind: 'fail', crop: 'Tomatoes', label: W('crk') }} className="h-36 rounded-xl" />
  if (kind === 'bill') return <div className="rounded-xl border-2 border-dashed border-input px-3.5 py-3"><p className="flex items-center gap-2 text-lg font-semibold"><FileText className="size-5 text-primary" />{W('inv')}</p><div className="mt-1 divide-y"><div className="pb-1"><Line k={W('tom')} v={kg(n('g'))} /><Line k={W('price')} v="₹22" /></div><Line k={W('tot')} v={inr(n('a'))} big /></div></div>
  if (kind === 'pd' || kind === 'g_paid') return <div className="rounded-xl bg-primary px-4 py-5 text-center text-white"><CheckCheck className="mx-auto size-9" /><p className="mt-1 text-4xl font-semibold">{inr(n('a'))}</p><p className="mt-1">{W('inb')}</p></div>
  if (kind === 'bean') return <Big c="Beans" />
  return null
}
