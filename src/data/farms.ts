import { fromDate } from '@/lib/format'
import type { Crop, Farmer } from './story'

/** When each farm near Mhasrul centre planted, and when it will be ready. Days count from 1 January 2027. */
export interface Harvest { farm: string; crop: Crop; planted: number; from: number; to: number; kg: number; checked?: number; checkBy?: number; key?: string }
const at = (d: number, m: number, y = 2026) => fromDate(new Date(y, m - 1, d))
const h = (crop: Crop, farm: Farmer, planted: number, from: number, to: number, kg: number, more: Partial<Harvest>): Harvest => ({ crop, farm, planted, from, to, kg, ...more })
export const HARVESTS: Harvest[] = [
  h('Cauliflower', 'Lakshmi', at(15, 10), 4, 16, 150, { checked: at(10, 12) }), h('Cauliflower', 'Mohan', at(20, 10), 8, 20, 190, { checked: at(14, 12) }), h('Cauliflower', 'Deepa', at(25, 10), 14, 26, 160, { checked: at(18, 12) }),
  h('Cauliflower', 'Kiran', at(2, 11), 18, 30, 140, { checked: at(22, 12) }), h('Cauliflower', 'George', at(12, 11), 28, 40, 200, { checked: 5 }), h('Cauliflower', 'Fatima', at(28, 11), 46, 57, 180, {}),
  h('Tomatoes', 'Anita', at(10, 10), 4, 24, 120, { checked: at(9, 12) }), h('Tomatoes', 'Suresh', at(12, 10), 4, 37, 240, { checked: at(14, 12) }), h('Tomatoes', 'Mohan', at(25, 10), 10, 33, 150, { checked: at(17, 12) }), h('Tomatoes', 'Vijay', at(18, 11), 39, 58, 180, { checkBy: 18, key: 'vijay' }),
  h('Carrots', 'Suresh', at(10, 10), 4, 24, 50, { checked: at(14, 12) }), h('Carrots', 'Harish', at(12, 11), 36, 50, 160, { checkBy: 15, key: 'harish' }),
  h('Green chillies', 'Salma', at(5, 10), 4, 44, 60, { checked: at(7, 12) }),
]
/** Days from planting to the first and last harvest. */
export const GROWS: Partial<Record<Crop, [number, number]>> = { Cauliflower: [80, 92], Tomatoes: [80, 102], Carrots: [85, 99], 'Green chillies': [90, 130] }

/** What farms still have free in the week of 11 January, by farm. Tomatoes add up to 80 kg, and so on. */
export const FREE_NOW: Partial<Record<Crop, [Farmer, number, string][]>> = {
  Tomatoes: [['Anita', 20, 'Updated today'], ['Mohan', 25, 'Updated today'], ['Joseph', 35, 'Updated yesterday']],
  Onions: [['Vijay', 90, 'Updated today'], ['Harish', 70, 'Updated yesterday'], ['George', 50, 'Updated yesterday']],
  Potatoes: [['George', 80, 'Updated yesterday'], ['Mohan', 70, 'Updated today']],
  Cauliflower: [],
  Okra: [['Salma', 40, 'Updated today'], ['Kiran', 20, 'Updated today']],
  Carrots: [['Suresh', 50, 'Updated yesterday']],
  'Green chillies': [['Salma', 10, 'Updated today']],
}
