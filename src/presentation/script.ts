import { CLIPS } from './clips'
import { P, PROBLEMS, type Side } from './problems'

/** One scene. `beats` are the seconds at which each part appears. */
export interface Scene { key: string; ch: number; kind: 'title' | 'question' | 'chart' | 'voices' | 'insights' | 'chapter' | 'story' | 'problem' | 'grid' | 'later' | 'measure' | 'business' | 'next' | 'end'; name: string; d: number; beats: number[]; clip?: string; clipAt?: number; step?: Step; pid?: string; bare?: boolean }
export interface Step { clip: string; face: string; who: string; role: string; when: string; title: string }

export const CHAPTERS: { title: string; line: string; side?: Side; ids?: string[] }[] = [
  { title: 'The question', line: '' },
  { title: 'What the research says', line: '' },
  { title: 'One order, start to end', line: 'XYZ, a grocery chain, orders 485 kg of vegetables nine days ahead.' },
  { title: 'When supply changes', line: 'Green Lane Foods is waiting for 100 kg of tomatoes. Two days before pickup, a farm isn’t ready.' },
  { title: 'Farmers', line: 'Will I be paid fairly, and soon?', side: 'farmer', ids: ['pf1', 'pf2', 'pf3', 'pf4', 'pf5', 'pf6', 'pf7', 'pf8'] },
  { title: 'The co-op', line: 'Can we keep this promise?', side: 'coop', ids: ['pc1', 'pc2', 'pc3', 'pc4', 'pc5', 'pc6', 'pc7', 'pc9', 'pc11'] },
  { title: 'Buyers', line: 'Will it arrive as ordered?', side: 'buyer', ids: ['pb1', 'pb2', 'pb3', 'pb4', 'pb5', 'pb6', 'pb7', 'pb8', 'pb12'] },
  { title: 'Where it stands', line: 'What is handled, what is only partly solved, and what is left for later.' },
  { title: 'How we would measure it', line: '' },
  { title: 'What to test next', line: '' },
  { title: 'Try it yourself', line: '' },
]

export const STORY_A: Step[] = [
  { clip: 'a1', face: 'XYZ', who: 'XYZ', role: 'Buyer', when: 'Wed 13 January', title: 'Places the order' },
  { clip: 'a2', face: 'Meera', who: 'Meera', role: 'Co-op manager', when: 'Wed 13 January', title: 'Chooses the centres' },
  { clip: 'a3', face: 'Farah', who: 'Farah', role: 'Centre manager', when: 'Wed 13 January', title: 'Asks the farms' },
  { clip: 'a4', face: 'Farah', who: 'Farah', role: 'Centre manager', when: 'Wed 13 January', title: 'Gets every yes' },
  { clip: 'a5', face: 'Arun', who: 'Arun', role: 'Collection staff', when: 'Thu 21 January', title: 'Collects and checks' },
  { clip: 'a6', face: 'XYZ', who: 'XYZ', role: 'Buyer', when: 'Fri 22 January', title: 'Checks the delivery' },
  { clip: 'a7', face: 'XYZ', who: 'XYZ', role: 'Buyer', when: 'Fri 22 January', title: 'Signs for what it accepted' },
  { clip: 'a8', face: 'Meera', who: 'Meera', role: 'Co-op manager', when: 'Fri 5 February', title: 'Sees everyone paid' },
]
export const STORY_B: Step[] = [
  { clip: 'b1', face: 'Suresh', who: 'Suresh', role: 'Farmer', when: 'Thu 7 January', title: 'Is asked a week ahead' },
  { clip: 'b2', face: 'Farah', who: 'Farah', role: 'Centre manager', when: 'Wed 13 January', title: 'Fills a gap of 30 kg' },
  { clip: 'b3', face: 'Farah', who: 'Farah', role: 'Centre manager', when: 'Wed 13 January', title: 'Approves the trip' },
  { clip: 'b4', face: 'Arun', who: 'Arun', role: 'Collection staff', when: 'Thu 14 January', title: 'Checks and weighs' },
  { clip: 'b5', face: 'Suresh', who: 'Suresh', role: 'Farmer', when: 'Thu 14 January', title: 'Agrees the weight' },
  { clip: 'b6', face: 'Meera', who: 'Farah and Meera', role: 'Centre and co-op', when: 'Thu 14 January', title: 'See the same number' },
  { clip: 'b7', face: 'Suresh', who: 'Suresh', role: 'Farmer', when: 'Mon 18 January', title: 'Gets the money' },
]

export const VOICES = [
  { face: 'XYZ', who: 'Buyer', say: 'You confirmed it, then cancelled half.' },
  { face: 'Meera', who: 'Co-op manager', say: 'I am in the middle, finding out last.' },
  { face: 'Suresh', who: 'Farmer', say: 'You asked for it, then rejected it or cut the order.' },
]
export const INSIGHTS: [string, string][] = [
  ['Farmers want certainty and quick cash more than a slightly better price', 'The farmer sees the amount and the date first'],
  ['The biggest failures happen after the order is confirmed', 'It stays a request until the farms say yes'],
  ['Trust breaks when two people hold different versions of the same event', 'One record of weight, photo and reason'],
  ['A co-op that replaces the middleman inherits the work and the risk', 'Suggested plans, and a clear owner for each loss'],
  ['High sales can hide a cash crisis', 'Cash by date, next to profit'],
  ['Having a phone is not the same as using an app', 'One chat with voice, or a phone call'],
  ['“Buyer” is several different users', 'Grocery chains first'],
]
export const MEASURES: [string, 'up' | 'down'][] = [
  ['Farmers who reply to the two-day check', 'up'],
  ['Time between a shortage report and the delivery', 'up'],
  ['Days from accepted produce to farmer payment', 'down'],
  ['Deliveries with a weight or grade question', 'down'],
  ['Share of delivered produce the buyer rejects', 'down'],
  ['Calls and messages for each order', 'down'],
]
export const BUSINESS: [string, string][] = [
  ['Fewer lost sales', 'Filling a gap of 30 kg at ₹32 a kilo saves ₹960 of sales on one order.'],
  ['Less money lost on rejected produce', '8 kg cost ₹168. Sold again at a lower price, it could bring back up to ₹144.'],
  ['Smaller loans', 'Knowing the date means borrowing only what is missing. Here, ₹25,000 for a week costs about ₹86.'],
  ['More orders with the same team', 'Suggested farms, trips and replies could mean fewer calls for each order.'],
]
export const TESTS: [string, string][] = [
  ['Farmers report a shortfall honestly, and in time', 'Ask a few farms two days before pickup. Compare the answers with what arrives.'],
  ['Buyers accept a shortage if they hear early', 'Show buyers an early question and a late cut, and ask what they would do.'],
  ['Managers trust a suggested split', 'Give managers past orders, and see what they change.'],
  ['A shared weight and photo record reduces disputes', 'Try it at one centre, and count the questions before and after.'],
  ['Members feel orders are shared unfairly today', 'Ask members how it works now, before building more.'],
]

/** Time to read some words out of the corner of an eye, in seconds. */
const read = (s: string, min = 1.8) => Math.max(min, 0.6 + s.split(/\s+/).length / 4.4)
const still = (key: string, ch: number, kind: Scene['kind'], name: string, beats: number[], d: number): Scene => ({ key, ch, kind, name, beats, d })
const chapter = (ch: number): Scene => still(`ch${ch}`, ch, 'chapter', CHAPTERS[ch].title, [0, 0.5], CHAPTERS[ch].ids ? 5.4 : 4)
const story = (ch: number, step: Step): Scene => ({ key: step.clip, ch, kind: 'story', name: `${step.who}: ${step.title.toLowerCase()}`, step, clip: step.clip, clipAt: 0.5, beats: [0], d: +(CLIPS[step.clip].d + 1.1).toFixed(2) })
export function problem(id: string, ch: number): Scene {
  const p = P[id], c = CLIPS[id], t1 = read(`${p.title} ${p.evidence}`, 2.8), t2 = t1 + 0.4 + c.d - 1.4, t3 = t2 + read(p.measure, 1.9), t4 = t3 + read(p.effect, 2.2)
  const beats = p.missing ? [0, t1, t2, t3, t4] : [0, t1, t2, t3], end = p.missing ? t4 + read(p.missing, 2.4) : t4
  return { key: id, ch, kind: 'problem', name: p.title, pid: id, clip: id, clipAt: t1 + 0.4, beats, d: +(end + 0.4).toFixed(2) }
}

const PART = PROBLEMS.filter((p) => p.status === 'part' || p.status === 'open').map((p) => p.id)
const title = still('title', 0, 'title', 'Opening', [0], 5), question = still('question', 0, 'question', 'The main question', [0, 1], 9)
const chart = still('chart', 1, 'chart', 'What growers told researchers', [0, 0.6], 11), voices = still('voices', 1, 'voices', 'One broken promise, three sides', [0, 0.5, 2.3, 4.1, 6], 10)
const insights = still('insights', 1, 'insights', 'Seven insights', INSIGHTS.map((_, i) => 0.4 + i * 1.7), 16)
const grid = still('grid', 7, 'grid', 'What AgriFlow handles', [0, 0.4], 11), later = still('later', 7, 'later', 'Left for later', [0, 0.5], 9)
const measure = still('measure', 8, 'measure', 'The main measure', [0, 2.6, 6.4], 13), business = still('business', 8, 'business', 'What it could do for the business', [0.4, 2.6, 5.2, 7.8, 10.2], 13.5)
const next = still('next', 9, 'next', 'What to test first', TESTS.map((_, i) => 0.4 + i * 2.3), 15.5), end = still('end', 10, 'end', 'Try it yourself', [0], 7)

export const FULL: Scene[] = [
  title, question, chart, voices, insights,
  chapter(2), ...STORY_A.map((s) => story(2, s)),
  chapter(3), ...STORY_B.map((s) => story(3, s)),
  ...[4, 5, 6].flatMap((ch) => [chapter(ch), ...CHAPTERS[ch].ids!.map((id) => problem(id, ch))]),
  chapter(7), grid, ...PART.map((id) => problem(id, 7)), later,
  measure, business, next, end,
]
const pick = (steps: Step[], ch: number, ...ids: string[]) => steps.filter((s) => ids.includes(s.clip)).map((s) => story(ch, s))
/** Three to four minutes: the question, the shortage from start to end, and the biggest problem on each side. */
export const SHORT: Scene[] = [
  title, question, voices,
  chapter(3), ...pick(STORY_B, 3, 'b1', 'b2', 'b4', 'b5', 'b6', 'b7'),
  problem('pf1', 4), problem('pc1', 5), problem('pb1', 6), problem('pb2', 6),
  grid, measure, business, { ...end, bare: true },
]
export const total = (l: Scene[]) => l.reduce((n, s) => n + s.d, 0)
export const starts = (l: Scene[]) => { let n = 0; return l.map((s) => { const at = n; n += s.d; return at }) }
