import { fromDate } from '@/lib/format'
import type { Crop, Farmer } from './story'
import type { SurveyHow } from '@/store/types'

/** When each farm near Mhasrul centre planted, and when it will be ready. Days count from 1 January 2027. */
export interface Harvest { farm: string; crop: Crop; planted: number; from: number; to: number; kg: number; checked?: number; checkBy?: number; key: string }
const at = (d: number, m: number, y = 2026) => fromDate(new Date(y, m - 1, d))
const h = (crop: Crop, farm: Farmer, planted: number, from: number, to: number, kg: number, more: Partial<Harvest>): Harvest => ({ crop, farm, planted, from, to, kg, key: `${farm}-${crop}`, ...more })
export const HARVESTS: Harvest[] = [
  h('Cauliflower', 'Lakshmi', at(15, 10), 4, 16, 150, { checked: at(10, 12) }), h('Cauliflower', 'Mohan', at(20, 10), 8, 20, 190, { checked: at(14, 12) }), h('Cauliflower', 'Deepa', at(25, 10), 14, 26, 160, { checked: at(18, 12) }),
  h('Cauliflower', 'Kiran', at(2, 11), 18, 30, 140, { checked: at(22, 12) }), h('Cauliflower', 'George', at(12, 11), 28, 40, 200, { checked: 5 }), h('Cauliflower', 'Fatima', at(28, 11), 46, 57, 180, {}),
  h('Tomatoes', 'Anita', at(10, 10), 4, 24, 120, { checked: at(9, 12) }), h('Tomatoes', 'Suresh', at(12, 10), 4, 37, 240, { checked: at(14, 12) }), h('Tomatoes', 'Mohan', at(25, 10), 10, 33, 150, { checked: at(17, 12) }), h('Tomatoes', 'Vijay', at(18, 11), 39, 58, 180, { checkBy: 18, key: 'vijay' }),
  h('Tomatoes', 'Lakshmi', at(20, 10), 12, 24, 90, { checked: at(16, 12) }), h('Tomatoes', 'Joseph', at(22, 10), 13, 25, 100, { checked: at(17, 12) }), h('Tomatoes', 'Ravi', at(30, 10), 20, 30, 60, { checked: at(28, 12) }),
  h('Onions', 'Anita', at(25, 9), 14, 31, 200, { checked: at(15, 12) }), h('Onions', 'Suresh', at(28, 9), 16, 30, 180, { checked: at(14, 12) }), h('Onions', 'Mohan', at(1, 10), 17, 30, 160, { checked: at(17, 12) }), h('Onions', 'Vijay', at(2, 10), 18, 36, 180, { checked: at(20, 12) }), h('Onions', 'Joseph', at(4, 10), 20, 34, 180, { checked: at(17, 12) }),
  h('Potatoes', 'Harish', at(8, 10), 10, 31, 180, { checked: at(11, 12) }), h('Potatoes', 'Mohan', at(12, 10), 12, 28, 70, { checked: at(17, 12) }), h('Potatoes', 'George', at(14, 10), 15, 36, 150, { checked: 5 }),
  h('Okra', 'Kiran', at(18, 11), 12, 22, 60, { checked: at(22, 12) }), h('Okra', 'Salma', at(10, 12), 32, 44, 40, {}),
  h('Carrots', 'Suresh', at(10, 10), 4, 24, 50, { checked: at(14, 12) }), h('Carrots', 'Harish', at(12, 11), 36, 50, 160, { checkBy: 15, key: 'harish' }),
  h('Green chillies', 'Salma', at(5, 10), 4, 44, 60, { checked: at(7, 12) }),
]
/** Days from planting to the first and last harvest. */
export const GROWS: Partial<Record<Crop, [number, number]>> = { Cauliflower: [80, 92], Tomatoes: [80, 102], Carrots: [85, 99], 'Green chillies': [90, 130], Onions: [108, 125], Potatoes: [92, 112], Okra: [54, 66] }

/** The monthly survey: every farm says what is planted and when it will be ready. */
export const SURVEY = { month: 'January', by: 15, next: 'February' }
export const ANSWERED: Record<string, { day: number; how: SurveyHow }> = {
  Anita: { day: 4, how: 'In the app' }, Deepa: { day: 4, how: 'In the app' }, Kiran: { day: 4, how: 'In the app' }, Mohan: { day: 5, how: 'In the app' }, George: { day: 5, how: 'On a visit' }, Lakshmi: { day: 6, how: 'By phone' },
  Joseph: { day: 7, how: 'In the app' }, Salma: { day: 7, how: 'In the app' }, Ravi: { day: 8, how: 'By phone' }, Fatima: { day: 11, how: 'On a visit' }, Farida: { day: 11, how: 'By phone' },
}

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
