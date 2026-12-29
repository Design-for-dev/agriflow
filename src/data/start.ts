import { CROPS, LENDERS, PLACES, type BuyerId, type CentreId, type Crop } from './story'
import { newPlan } from '@/lib/planner'
import type { Data, FarmLine, Line, Load, Order, Rule } from '@/store/types'

export const baseRule = (c: Crop): Rule => ({ on: CROPS[c].checks.slice(0, CROPS[c].on), own: [], size: CROPS[c].sizes[0], tol: 5, photos: [] })
export const line = (crop: Crop, kg: number, rule: Rule = baseRule(crop)): Line => ({
  crop, kg, price: CROPS[crop].price, farm: CROPS[crop].farm, checks: rule.on, size: rule.size, tol: rule.tol, photos: rule.photos,
})
export const blankOrder = (id: string, buyer: BuyerId, centre: CentreId, deliver: number, lines: Line[], placed: number, placedAt: number, more: Partial<Order> = {}): Order => ({
  id, buyer, centre, kind: 'asked', lines, asked: deliver, deliver, placed, placedAt, place: 0, note: '', plan: newPlan(centre),
  started: { day: placed + 1, at: 600 }, accepted: { day: placed + 1, at: 640 }, farms: [], check2: false, collected: null, left: null, arrived: null,
  arrival: {}, received: null, signed: '', rejects: [], farmsPaid: null, buyerPaid: null, toBuyer: [], toCentre: {}, ...more,
})
const f = (farm: FarmLine['farm'], crop: Crop, kg: number, ans: FarmLine['ans'] = 'yes', more: Partial<FarmLine> = {}): FarmLine => ({ farm, crop, kg, ans, told: true, ...more })
const load = (id: string, order: string | null, farm: Load['farm'], crop: Crop, kg: number, day: number, at: number, by: Load['by'], more: Partial<Load> = {}): Load => ({
  id, order, farm, crop, day, at, by, weighed: kg, bad: 0, why: '', answers: Object.fromEntries(baseRule(crop).on.map((c) => [c, 'y' as const])), ok: 'yes', keep: '', check: 'ok', lot: '', ...more,
})

export function fresh(): Data {
  const O: Order[] = [
    blankOrder('1042', 'green', 'n', 15, [line('Tomatoes', 100)], 6, 1010, {
      kind: 'fix', check2: true, note: 'Please keep the tomatoes firm, like last time.',
      farms: [
        f('Suresh', 'Tomatoes', 40), f('Lakshmi', 'Tomatoes', 30), f('Ravi', 'Tomatoes', 30, 'no', { note: 'Not ready' }),
        f('Anita', 'Tomatoes', 20, '', { backup: true, told: false }), f('Mohan', 'Tomatoes', 25, '', { backup: true, told: false }), f('Joseph', 'Tomatoes', 35, '', { backup: true, told: false }),
      ],
      toBuyer: [{ from: 'buyer', text: 'Please keep the tomatoes firm, like last time.', day: 11, at: 970 }],
      toCentre: { n: [{ from: 'n', text: 'Ravi has no tomatoes ready. I will call my backup farms for 30 kg.', day: 13, at: 485 }] },
    }),
    blankOrder('1036', 'fresh', 'n', 13, [line('Cauliflower', 120)], 4, 900, {
      kind: 'done', check2: true, collected: 12, left: 440, arrived: 550, transportPaid: 400,
      farms: [f('Deepa', 'Cauliflower', 70), f('Kiran', 'Cauliflower', 50)],
      arrival: { Cauliflower: { state: 'bad', kg: 8, why: 'Brown spots', photo: true } }, received: { day: 13, at: 580 }, signed: 'FreshMart Grocers',
      rejects: [{ crop: 'Cauliflower', kg: 8, why: 'Brown spots', at: 580, day: 13, staff: { agrees: true, kg: 8, cause: 'Crates stacked too high', at: 590 } }],
      toBuyer: [{ from: 'buyer', text: 'We rejected 8 kg of the cauliflower. It has brown spots. Photos are attached.', day: 13, at: 580 }],
    }),
    blankOrder('1055', 'hill', 's', 21, [line('Potatoes', 200)], 8, 690, {
      kind: 'fix', toCentre: { s: [{ from: 's', text: 'The rain damaged part of the potato crop. We can send 140 kg, not 250 kg.', day: 13, at: 510 }] },
    }),
    blankOrder('1056', 'valley', 'e', 23, [line('Beans', 30)], 9, 640, {
      kind: 'fix', toCentre: { e: [{ from: 'e', text: 'The beans need another week. They will be ready between 25 and 31 Jan.', day: 12, at: 1040 }] },
    }),
    blankOrder('1051', 'city', 'n', 19, [line('Onions', 200)], 8, 600, {
      farms: [
        f('Suresh', 'Onions', 90), f('Anita', 'Onions', 70), f('Mohan', 'Onions', 60),
        f('Joseph', 'Onions', 50, 'no', { note: 'Ready 20 to 24 Jan, too late' }), f('Farida', 'Onions', 0, 'no', { note: 'Nothing ready' }), f('Vijay', 'Onions', 0, '', { note: 'No reply yet' }),
      ],
      toCentre: { n: [{ from: 'coop', text: '200 kg of onions for CityFresh, for Tue 19 Jan.', day: 8, at: 675 }, { from: 'n', text: '5 of 6 farms have replied. There is more than enough.', day: 13, at: 520 }] },
    }),
    blankOrder('1053', 'valley', 's', 20, [line('Green chillies', 25)], 11, 700),
    blankOrder('1045', 'valley', 'n', 15, [line('Okra', 60)], 6, 720, { check2: true, farms: [f('Kiran', 'Okra', 60)] }),
    blankOrder('1047', 'fresh', 'n', 16, [line('Potatoes', 300)], 7, 925, {
      pick: 14,
      check2: true, farms: [f('Harish', 'Potatoes', 160), f('Salma', 'Potatoes', 140)],
      toBuyer: [{ from: 'buyer', text: 'Please pack the potatoes in 25 kg bags.', day: 7, at: 925 }, { from: 'coop', text: 'Yes, we will use 25 kg bags.', day: 7, at: 940 }],
    }),
    blankOrder('1048', 'city', 'n', 16, [line('Cauliflower', 60)], 7, 660, { pick: 14, check2: true, farms: [f('Deepa', 'Cauliflower', 60)] }),
    blankOrder('1049', 'city', 'n', 16, [line('Cabbage', 150)], 7, 665, { pick: 14, check2: true, farms: [f('George', 'Cabbage', 72), f('George', 'Cabbage', 78)] }),
    blankOrder('1052', 'fresh', 'e', 21, [line('Carrots', 90)], 9, 760, { check2: false }),
    blankOrder('1031', 'city', 'n', 11, [line('Tomatoes', 180)], 2, 640, {
      kind: 'done', check2: true, collected: 10, left: 440, arrived: 520, transportPaid: 600,
      farms: [f('Joseph', 'Tomatoes', 72), f('Lakshmi', 'Tomatoes', 48), f('Anita', 'Tomatoes', 60)],
      arrival: { Tomatoes: { state: 'ok', kg: 0, why: '', photo: false } }, received: { day: 11, at: 530 }, signed: 'CityFresh Stores',
      toBuyer: [{ from: 'buyer', text: 'All 180 kg received and accepted. Thank you.', day: 11, at: 530 }],
      toCentre: { n: [{ from: 'n', text: 'Lakshmi says one weight is wrong. I am checking the photos from the pickup, and will answer them today.', day: 12, at: 960 }] },
    }),
  ]
  return {
    v: 3, day: 13, clock: 555, run: 'r' + Math.random().toString(36).slice(2, 8),
    orders: Object.fromEntries(O.map((o) => [o.id, o])),
    loads: [
      load('L1', '1049', 'George', 'Cabbage', 78, 13, 545, 'Nisha', { weighed: 78, bad: 6, why: 'Yellow leaves', answers: { Tight: 'y', 'No yellow leaves': 'n' }, keep: 'sell', check: '', note: 'Outer leaves are yellow. Fresh and tight inside.' }),
      load('L2', null, 'Salma', 'Okra', 40, 13, 500, 'Nisha', { check: '' }),
      load('L3', null, 'Harish', 'Potatoes', 100, 13, 430, 'Arun'),
      load('L4', null, 'Anita', 'Onions', 80, 13, 455, 'Arun'),
      load('L5', null, 'Joseph', 'Onions', 60, 13, 480, 'Arun'),
      load('L6', null, 'Kiran', 'Okra', 60, 13, 440, 'Nisha'),
      load('L7', '1036', 'Deepa', 'Cauliflower', 70, 12, 960, 'Arun'), load('L8', '1036', 'Kiran', 'Cauliflower', 50, 12, 985, 'Arun'),
      load('L9', '1031', 'Joseph', 'Tomatoes', 72, 10, 430, 'Arun'), load('L10', '1031', 'Lakshmi', 'Tomatoes', 48, 10, 455, 'Arun'), load('L11', '1031', 'Anita', 'Tomatoes', 60, 10, 480, 'Arun'),
    ],
    lots: [{ id: 'S1', crop: 'Carrots', kg: 15, left: 15, price: 16, flaw: 'Split', why: 'They are fresh and sweet, but split along one side. Checked at Ozar centre.', centre: 'e', status: 'listed', day: 12 }],
    lows: [],
    cart: { qty: { Cauliflower: 120, Potatoes: 300, Carrots: 40, 'Green chillies': 25 }, low: {}, deliver: 22, place: 0, note: 'This is our first order. Please deliver before 9 am, at the back gate.', over: {} },
    rules: Object.fromEntries((['Cauliflower', 'Potatoes', 'Carrots', 'Green chillies'] as Crop[]).map((c) => [c, baseRule(c)])),
    places: PLACES.map((p) => ({ ...p })),
    trips: {}, trouble: {}, ideas: { early: '', monday: '' }, tiles: {},
    chat: { items: [], queue: [], kg: 40, upto: 0, plans: {}, flags: [], beans: false },
    lang: 0, voice: true, replies: {},
    questions: [{ id: 'q1031', farmer: 'Lakshmi', about: '1031', status: '', reason: '', day: 12 }],
    splits: { '1051': { q: [90, 70, 40], ok: false } },
    cash: { cityLate: false, fresh: '', lateFarm: false },
    loans: [
      { id: 'l1', lender: LENDERS[0], amount: 500000, left: 300000, rate: 12, against: 'CityFresh Stores’ contracts', start: -150, due: 'Paid back by June 2027', monthly: 50000 },
      { id: 'l2', lender: LENDERS[1], amount: 200000, left: 150000, rate: 15, against: 'FreshMart Grocers’ contracts', start: -60, due: 'Paid back by April 2027', monthly: 0 },
    ],
    people: [
      { name: 'Farah', role: 'Centre manager', where: 'Mhasrul' }, { name: 'Imran', role: 'Centre manager', where: 'Girnare' }, { name: 'Dev', role: 'Centre manager', where: 'Ozar' },
      { name: 'Priya', role: 'Centre manager', where: 'Sinnar' }, { name: 'Sunita', role: 'Centre manager', where: 'Niphad' },
      { name: 'Arun', role: 'Collection staff', where: 'Mhasrul' }, { name: 'Nisha', role: 'Collection staff', where: 'Mhasrul' }, { name: 'Omar', role: 'Collection staff', where: 'Ozar', invited: true },
    ],
    planting: [], crops: {}, invoiceQ: {}, wants: [], farmsAdded: [], signedIn: {}, seen: {}, filled: [], guide: '', call: '',
  }
}
