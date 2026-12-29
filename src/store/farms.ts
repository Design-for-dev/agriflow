import { CROPS, FARM_CAN, FARMERS, WEEK_START, type Crop, type Farmer } from '@/data/story'
import { FREE_NOW, HARVESTS, type Harvest } from '@/data/farms'
import { sum } from '@/lib/format'
import type { Data } from './types'
import { farmUsed, freeAt, supply, weekOf } from './derive'

/** A crop check is saved as “answer, kilos”: 1 on time, 2 a week early, 3 a week late, 4 lost. */
export const checkOf = (d: Data, key?: string) => { const v = key ? d.crops[key] : ''; if (!v) return undefined; const [w, kg] = v.split(',').map(Number); return { w, kg: w === 4 ? 0 : kg, move: [0, 0, -7, 7, 0][w] } }
export type Row = Harvest & { sure: boolean; isNew?: boolean; lost?: boolean }
export function harvestRows(d: Data): Row[] {
  const known = HARVESTS.map((h): Row => { const c = checkOf(d, h.key); return c ? { ...h, from: h.from + c.move, to: h.to + c.move, kg: c.kg, checked: d.day, sure: true, lost: c.w === 4 } : { ...h, sure: !!h.checked } })
  return [...known, ...d.planting.map((p): Row => ({ key: `new-${p.farm}-${p.crop}-${p.planted}`, farm: p.farm, crop: p.crop as Crop, planted: Number(p.planted), from: p.from, to: p.to, kg: p.kg, sure: false, isNew: true }))]
}
/** Kilos Mhasrul expects per week, after the crop checks. */
export function expectAt(d: Data, crop: Crop, w: number) {
  const base = Math.max(0, Math.round((supply('n', crop, w) + moved(d, crop, w)) / 5) * 5)
  if (crop !== 'Carrots' || w < 3) return base
  const c = checkOf(d, 'harish')
  return c ? Math.round(c.kg / 2) : base
}
/** Kilos a farm’s answer adds to a week, or takes away. */
function moved(d: Data, crop: Crop, w: number) {
  const a = WEEK_START[w], b = a + 6, days = (from: number, to: number) => Math.max(0, Math.min(b, to) - Math.max(a, from) + 1) / (to - from + 1)
  return sum(HARVESTS.filter((h) => h.crop === crop && h.key !== 'harish' && d.crops[h.key]).map((h) => { const c = checkOf(d, h.key)!; return c.kg * days(h.from + c.move, h.to + c.move) - h.kg * days(h.from, h.to) }))
}
export const cropsOf = (d: Data, farm: string) => harvestRows(d).filter((r) => r.farm === farm)
/** Farms still to ask come first, then the newest answers. */
export const surveyFarms = (d: Data) => farmNames(d).map((farm) => ({ farm, crops: cropsOf(d, farm), done: d.survey[farm] as Data['survey'][string] | undefined })).sort((a, b) => (b.done?.day ?? 99) - (a.done?.day ?? 99))
export const toAsk = (d: Data) => surveyFarms(d).filter((x) => !x.done).map((x) => x.farm)
export interface Stock { crop: Crop; ready: number; free: number; farms: { farm: Farmer; kg: number; note: string }[] }
export function stockOf(d: Data): Stock[] {
  const w = weekOf(d.day)
  if (w > 0) return (Object.keys(CROPS) as Crop[]).filter((c) => supply('n', c, w)).map((crop) => ({ crop, ready: expectAt(d, crop, w), free: freeAt(d, 'n', crop, w), farms: (FARM_CAN[crop] ?? []).filter(([, f]) => f.to >= d.day).map(([farm, f]) => ({ farm, kg: Math.max(0, f.can - farmUsed(d, farm, crop, w, '')), note: f.view })).filter((x) => x.kg > 0) }))
  return (Object.keys(FREE_NOW) as Crop[]).map((crop) => {
    const farms = FREE_NOW[crop]!.map(([farm, kg, note]) => ({ farm, note, kg: Math.max(0, kg - sum(Object.values(d.orders).flatMap((o) => o.farms.filter((f) => f.farm === farm && f.crop === crop && f.called && f.ans === 'yes').map((f) => f.kg)))) })).filter((x) => x.kg > 0)
    return { crop, ready: supply('n', crop, 0), free: sum(farms.map((f) => f.kg)), farms }
  })
}
export const farmNames = (d: Data) => [...FARMERS, ...d.farmsAdded.map((f) => f.name)]
