/**
 * One set of made-up story data for the whole prototype.
 * Totals are always worked out from these numbers, never typed twice.
 */

/** Change the grocery chain's name here and it changes everywhere. */
export const BUYER_NAME = 'XYZ'

export type Role = 'coop' | 'centre' | 'staff' | 'farmer' | 'buyer'
export type CentreId = 'n' | 'g' | 'e' | 's' | 'p'
export type Crop =
  | 'Tomatoes' | 'Onions' | 'Potatoes' | 'Cauliflower' | 'Carrots' | 'Green chillies' | 'Cabbage' | 'Beans' | 'Okra'

export const CENTRES: Record<CentreId, { name: string; manager: string; x: number; y: number; free: number }> = {
  n: { name: 'Mhasrul', manager: 'Farah', x: 250, y: 97, free: 500 },
  g: { name: 'Girnare', manager: 'Imran', x: 128, y: 175, free: 380 },
  e: { name: 'Ozar', manager: 'Dev', x: 562, y: 88, free: 340 },
  s: { name: 'Sinnar', manager: 'Priya', x: 630, y: 370, free: 620 },
  p: { name: 'Niphad', manager: 'Sunita', x: 775, y: 185, free: 760 },
}
export const CENTRE_IDS = Object.keys(CENTRES) as CentreId[]

export interface CropInfo {
  /** Buyer pays, farmer gets, today's market price, share that usually falls short */
  price: number; farm: number; market: number; short: number
  /** All the checks a buyer can tick. The first `on` are ticked at the start. */
  checks: string[]; on: number; sizes: string[]
}
export const CROPS: Record<Crop, CropInfo> = {
  Tomatoes: { price: 32, farm: 22, market: 20, short: 14, checks: ['Firm', 'Evenly red', 'No cracks', 'Stalks removed'], on: 3, sizes: ['Any size', 'Medium', 'Large'] },
  Onions: { price: 24, farm: 17, market: 16, short: 4, checks: ['Dry skin', 'No sprouting', 'No soft spots'], on: 2, sizes: ['45 to 65 mm', 'Over 65 mm', 'Any size'] },
  Potatoes: { price: 26, farm: 18, market: 17, short: 12, checks: ['No green skin', 'No sprouting', 'No cuts', 'Clean and dry'], on: 2, sizes: ['Medium, 45 to 65 mm', 'Large, over 65 mm', 'Any size'] },
  Carrots: { price: 28, farm: 20, market: 18, short: 8, checks: ['Firm', 'Not split', 'Even orange colour', 'Tops removed'], on: 2, sizes: ['Medium, 15 to 20 cm', 'Long, over 20 cm', 'Any size'] },
  Cauliflower: { price: 30, farm: 21, market: 19, short: 9, checks: ['White', 'Firm', 'No brown spots', 'Leaves trimmed'], on: 3, sizes: ['Medium, 0.5 to 1 kg', 'Large, over 1 kg', 'Any size'] },
  Cabbage: { price: 18, farm: 12, market: 11, short: 7, checks: ['Tight', 'No yellow leaves', 'No holes'], on: 2, sizes: ['Medium', 'Large', 'Any size'] },
  Beans: { price: 48, farm: 35, market: 32, short: 10, checks: ['Crisp', 'No spots', 'Bright green'], on: 2, sizes: ['Medium', 'Large', 'Any size'] },
  Okra: { price: 40, farm: 28, market: 26, short: 11, checks: ['Tender', 'Under 10 cm', 'No black marks'], on: 2, sizes: ['Medium', 'Large', 'Any size'] },
  'Green chillies': { price: 60, farm: 42, market: 39, short: 15, checks: ['Fresh', 'With stems on', 'Even green colour', 'No damage'], on: 2, sizes: ['Under 8 cm', '8 to 12 cm', 'Any size'] },
}
export const CROP_LIST = Object.keys(CROPS) as Crop[]
/** The plain word for a check that did not pass. */
export const FAIL_WHY: Record<string, string> = {
  Firm: 'Soft', 'Evenly red': 'Not ripe', 'No cracks': 'Cracked', 'Stalks removed': 'Stalks left on', 'Dry skin': 'Wet skin', 'No sprouting': 'Sprouting', 'No soft spots': 'Soft spots', 'No green skin': 'Green skin', 'No cuts': 'Cuts', 'Clean and dry': 'Dirty or wet',
  'Not split': 'Split', 'Even orange colour': 'Uneven colour', 'Tops removed': 'Tops left on', White: 'Not white', 'No brown spots': 'Brown spots', 'Leaves trimmed': 'Leaves not trimmed', Tight: 'Loose', 'No yellow leaves': 'Yellow leaves', 'No holes': 'Holes', Crisp: 'Not crisp', 'No spots': 'Spots', 'Bright green': 'Wrong colour',
  Tender: 'Tough', 'Under 10 cm': 'Too long', 'No black marks': 'Black marks', Fresh: 'Not fresh', 'With stems on': 'No stems', 'Even green colour': 'Uneven colour', 'No damage': 'Damaged',
}
/** What the checks are called when something fails. */
export const FAILS: Record<Crop, string[]> = {
  Tomatoes: ['Cracked', 'Too soft', 'Not ripe'], Onions: ['Sprouting', 'Soft spots', 'Wet skin'], Potatoes: ['Green skin', 'Sprouting', 'Cuts'],
  Carrots: ['Split', 'Soft', 'Wrong size'], Cauliflower: ['Brown spots', 'Soft', 'Wrong size'], Cabbage: ['Yellow leaves', 'Holes', 'Loose'],
  Beans: ['Spots', 'Not crisp', 'Wrong colour'], Okra: ['Black marks', 'Too long', 'Tough'], 'Green chillies': ['Not fresh', 'No stems', 'Damaged'],
}
/** Second-quality prices. Farmers get half their usual price. */
export const LOW_PRICE: Partial<Record<Crop, number>> = { Cauliflower: 18, Cabbage: 10, Carrots: 16, Tomatoes: 18, Potatoes: 14, Onions: 13, Beans: 26, Okra: 22, 'Green chillies': 32 }

/** Share that usually falls short is a little higher at some centres. */
export const CENTRE_SHORT: Record<CentreId, number> = { n: 0, g: 2, e: 1, s: 3, p: 2 }

/** Kilos each centre expects, per crop, for five weeks from 11 Jan. After what other orders have set aside. */
export const WEEK_START = [11, 18, 25, 32, 39]
export const SUPPLY: Record<CentreId, Partial<Record<Crop, number[]>>> = {
  n: { Tomatoes: [620, 540, 300, 0, 0], Onions: [900, 900, 850, 600, 400], Potatoes: [1200, 400, 0, 0, 0], Cauliflower: [340, 420, 380, 200, 0], Okra: [180, 0, 0, 160, 240], Carrots: [50, 50, 0, 80, 80], 'Green chillies': [10, 10, 10, 10, 10] },
  e: { Carrots: [90, 180, 160, 120, 60], Beans: [0, 0, 140, 140, 120], 'Green chillies': [20, 20, 20, 15, 0] },
  s: { Potatoes: [250, 140, 120, 0, 0], Onions: [400, 450, 450, 300, 200], Cabbage: [260, 260, 180, 0, 0], 'Green chillies': [65, 65, 60, 60, 50] },
  g: { Tomatoes: [300, 320, 260, 150, 0], Cauliflower: [80, 90, 120, 100, 60], Carrots: [40, 60, 60, 40, 0], Cabbage: [180, 200, 200, 120, 0] },
  p: { Onions: [600, 650, 700, 600, 500], Tomatoes: [200, 220, 180, 0, 0], Cauliflower: [90, 100, 140, 80, 0] },
}

export type BuyerId = 'xyz' | 'green' | 'fresh' | 'hill' | 'valley' | 'city'
export interface Buyer {
  name: string; x: number; y: number
  dist: Record<CentreId, { km: number; min: string }>
  /** Facts the co-op manager sees. Never a score. */
  type: string; size: string; paysOnTime: string; rejected: string; owes: number; late: number; since: string
}
const near = (n: [number, string], g: [number, string], e: [number, string], s: [number, string], p: [number, string]) =>
  Object.fromEntries((['n', 'g', 'e', 's', 'p'] as const).map((k, i) => [k, { km: [n, g, e, s, p][i][0], min: [n, g, e, s, p][i][1] }])) as Buyer['dist']

export const BUYERS: Record<BuyerId, Buyer> = {
  xyz: { name: BUYER_NAME, x: 330, y: 150, dist: near([8, '25 minutes'], [17, '40 minutes'], [20, '45 minutes'], [31, '1 hour 10 minutes'], [37, '1 hour 25 minutes']), type: 'New', size: '485 kg in this order', paysOnTime: 'No record yet', rejected: 'No record yet', owes: 0, late: 0, since: 'First order' },
  city: { name: 'CityFresh Stores', x: 365, y: 34, dist: near([8, '25 minutes'], [20, '45 minutes'], [20, '45 minutes'], [37, '1 hour 25 minutes'], [39, '1 hour 30 minutes']), type: 'Regular', size: '3,200 kg a month', paysOnTime: '17 of 18 orders', rejected: '2 of 78 orders', owes: 215760, late: 0, since: '18 months' },
  fresh: { name: 'FreshMart Grocers', x: 672, y: 150, dist: near([35, '1 hour 20 minutes'], [45, '1 hour 40 minutes'], [11, '30 minutes'], [19, '45 minutes'], [9, '25 minutes']), type: 'Regular', size: '2,400 kg a month', paysOnTime: '15 of 24 orders', rejected: '6 of 104 orders', owes: 103360, late: 40000, since: '2 years' },
  hill: { name: 'Hilltop Stores', x: 500, y: 345, dist: near([29, '1 hour 5 minutes'], [34, '1 hour 15 minutes'], [22, '50 minutes'], [11, '30 minutes'], [27, '1 hour']), type: 'Regular', size: '800 kg a month', paysOnTime: '8 of 8 orders', rejected: '1 of 34 orders', owes: 17600, late: 0, since: '8 months' },
  valley: { name: 'Valley Grocers', x: 760, y: 330, dist: near([47, '1 hour 45 minutes'], [54, '2 hours'], [26, '1 hour'], [11, '30 minutes'], [12, '30 minutes']), type: 'Regular', size: '250 kg a month', paysOnTime: '14 of 14 orders', rejected: 'None', owes: 2400, late: 0, since: '1 year' },
  green: { name: 'Green Lane Foods', x: 420, y: 150, dist: near([11, '30 minutes'], [22, '50 minutes'], [15, '35 minutes'], [30, '1 hour 10 minutes'], [33, '1 hour 15 minutes']), type: 'Now and then', size: '100 kg in this order', paysOnTime: '5 of 5 orders', rejected: 'None', owes: 0, late: 0, since: '5 orders' },
}
export const transport = (b: BuyerId, c: CentreId) => 60 + 10 * BUYERS[b].dist[c].km

/** People at Mhasrul who sell to the co-op. */
export interface FarmFact { can: number; from: number; to: number; passed: number; full: number; answers: string; view: string; good?: boolean }
export const FARMERS = ['Suresh', 'Lakshmi', 'Ravi', 'Anita', 'Mohan', 'Joseph', 'Deepa', 'Kiran', 'Harish', 'George', 'Salma', 'Vijay', 'Fatima', 'Farida'] as const
export type Farmer = (typeof FARMERS)[number]
export const FARM_LANG: Partial<Record<Farmer, 'Marathi' | 'Hindi'>> = { Harish: 'Hindi', George: 'Hindi', Salma: 'Hindi', Fatima: 'Hindi', Farida: 'Hindi' }

/** Which farms can give what for a pickup in the week of 18 Jan, and their record. Example figures. */
export const FARM_CAN: Partial<Record<Crop, [Farmer, FarmFact][]>> = {
  Cauliflower: [
    ['Deepa', { can: 80, from: 14, to: 26, passed: 96, full: 10, answers: 'Same day', view: 'Very reliable', good: true }],
    ['Kiran', { can: 60, from: 18, to: 30, passed: 91, full: 9, answers: 'Same day', view: 'Reliable', good: true }],
    ['Fatima', { can: 70, from: 19, to: 31, passed: 88, full: 8, answers: 'Next day', view: 'Good, but slow to answer' }],
  ],
  Potatoes: [
    ['Harish', { can: 180, from: 10, to: 31, passed: 94, full: 9, answers: 'Same day', view: 'Reliable', good: true }],
    ['George', { can: 150, from: 15, to: 36, passed: 95, full: 7, answers: 'Often late', view: 'Good quality, but sometimes gives less' }],
    ['Mohan', { can: 70, from: 12, to: 28, passed: 82, full: 9, answers: 'Same day', view: 'Gives in full, but more fails the checks' }],
  ],
  Carrots: [['Suresh', { can: 50, from: 4, to: 24, passed: 93, full: 9, answers: 'Same day', view: 'Reliable. The only farm with carrots', good: true }]],
  'Green chillies': [['Salma', { can: 10, from: 4, to: 44, passed: 90, full: 8, answers: 'Next day', view: 'The only farm with green chillies' }]],
  Tomatoes: [
    ['Suresh', { can: 100, from: 4, to: 37, passed: 93, full: 9, answers: 'Same day', view: 'Reliable', good: true }],
    ['Lakshmi', { can: 90, from: 12, to: 24, passed: 92, full: 10, answers: 'By phone, same day', view: 'Very reliable', good: true }],
    ['Anita', { can: 80, from: 4, to: 24, passed: 90, full: 9, answers: 'Same day', view: 'Reliable', good: true }],
    ['Mohan', { can: 90, from: 10, to: 33, passed: 82, full: 9, answers: 'Same day', view: 'Gives in full, but more fails the checks' }],
    ['Joseph', { can: 100, from: 13, to: 25, passed: 91, full: 8, answers: 'Next day', view: 'Reliable, but far away' }],
    ['Ravi', { can: 60, from: 20, to: 30, passed: 86, full: 6, answers: 'Often late', view: 'Has said no at the last minute' }],
  ],
  Onions: [
    ['Suresh', { can: 180, from: 16, to: 30, passed: 94, full: 10, answers: 'Same day', view: 'Always gives in full', good: true }],
    ['Anita', { can: 200, from: 14, to: 31, passed: 92, full: 9, answers: 'Same day', view: 'Reliable', good: true }],
    ['Mohan', { can: 160, from: 17, to: 30, passed: 80, full: 8, answers: 'Same day', view: 'New to onions' }],
    ['Joseph', { can: 180, from: 20, to: 34, passed: 90, full: 8, answers: 'Next day', view: 'Reliable, but far away' }],
    ['Vijay', { can: 180, from: 18, to: 36, passed: 89, full: 7, answers: 'Often late', view: 'Good, but slow to answer' }],
  ],
  Okra: [['Kiran', { can: 60, from: 12, to: 22, passed: 91, full: 9, answers: 'Same day', view: 'Reliable', good: true }], ['Salma', { can: 40, from: 32, to: 44, passed: 90, full: 8, answers: 'Next day', view: 'Reliable', good: true }]],
}

/** Order in which the van visits farms, so near farms go together. */
export const ROUTE: Farmer[] = ['Suresh', 'Lakshmi', 'Kiran', 'Deepa', 'Anita', 'Mohan', 'Harish', 'Salma', 'George', 'Joseph', 'Vijay', 'Fatima', 'Farida', 'Ravi']

/** Money the co-op expects in and out. Everything on 13 Jan. */
export const CASH_NOW = 180000
export interface CashRow { id: string; day: number; what: string; who?: BuyerId; in?: number; out?: number; loan?: number }
export const CASH: CashRow[] = [
  { id: 'fresh-late', day: 14, what: 'FreshMart Grocers pays, 13 days late', who: 'fresh', in: 40000 },
  { id: 'farm14', day: 14, what: 'Pay farmers', out: 65000 },
  { id: 'small15', day: 15, what: 'Hilltop Stores and Valley Grocers pay', in: 20000 },
  { id: 'farm15', day: 15, what: 'Pay farmers', out: 90000 },
  { id: 'farm18', day: 18, what: 'Pay farmers', out: 110000 },
  { id: 'city20', day: 20, what: 'CityFresh Stores pays', who: 'city', in: 210000 },
  { id: 'farm20', day: 20, what: 'Pay farmers', out: 40000 },
  { id: 'fresh22', day: 22, what: 'FreshMart Grocers pays', who: 'fresh', in: 60000 },
  { id: 'farm22', day: 22, what: 'Pay farmers', out: 30000 },
  { id: 'loan22', day: 22, what: 'Loan payment', loan: 50000 },
]

export const PLACES = [
  { name: 'Main store', address: '14 Orchard Road, Sample Nagar, Nashik', pin: '422000', phone: '' },
  { name: 'Warehouse', address: 'Shed 3, Example Industrial Estate, Nashik', pin: '422000', phone: '' },
]
export const COOP_NAME = 'Nashik Growers Co-op'
export const LENDERS = ['Example Rural Bank', 'Sample Farm Finance']

/** What is expected for the buyer's catalogue, by week. */
export const CATALOGUE: { crop: Crop; group: 'ev' | 'gr'; cat: string; a: number[] }[] = [
  { crop: 'Tomatoes', group: 'ev', cat: 'tom', a: [700, 500, 100, 0] },
  { crop: 'Onions', group: 'ev', cat: 'oni', a: [1300, 1500, 1100, 800] },
  { crop: 'Potatoes', group: 'ev', cat: 'oni', a: [320, 90, 0, 0] },
  { crop: 'Carrots', group: 'ev', cat: 'car', a: [120, 160, 180, 100] },
  { crop: 'Cauliflower', group: 'ev', cat: 'cab', a: [440, 480, 280, 40] },
  { crop: 'Cabbage', group: 'gr', cat: 'cab', a: [340, 280, 90, 0] },
  { crop: 'Beans', group: 'gr', cat: 'bea', a: [0, 100, 100, 90] },
  { crop: 'Okra', group: 'gr', cat: 'bea', a: [0, 0, 120, 180] },
  { crop: 'Green chillies', group: 'gr', cat: 'chi', a: [50, 60, 60, 45] },
]
export const CATALOGUE_WEEKS = ['20 to 24 Jan', '25 to 31 Jan', '1 to 7 Feb', '8 to 13 Feb']
export const FIRST_DAY = 20
export const LAST_DAY = 44
