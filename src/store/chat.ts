import { CROPS, type Crop } from '@/data/story'
import { FN } from '@/data/farmer'
import type { ChatItem, ChatVars, Data } from './types'
import { good, loadsOf, payFarmsDay } from './derive'

type Bot = Extract<ChatItem, { t: 'bot' }>
/** When each moment of Suresh's story happens. */
const TIMES = [540, 540, 0, 430, 440, 660]
const DAYS = [7, 12, 13, 14, 14, 18]
export const bot = (n: string, v: ChatVars, d: number, at: number, more: Partial<Bot> = {}): Bot => ({ t: 'bot', n, v, d, at, ...more })
const HARD = (n: string) => { const r = FN[n]?.[1]; return !!r?.length && r[0][0] !== 'undo' }

export const allItems = (d: Data) => [...d.chat.items, ...d.chat.queue]
/** The question on screen: the newest one that still needs an answer. */
export function openQuestion(items: ChatItem[]): Bot | undefined {
  const last = [...items].reverse().find((i): i is Bot => i.t === 'bot')
  if (last && !last.done && FN[last.n]?.[1].length) return last
  return [...items].reverse().find((i): i is Bot => i.t === 'bot' && !i.done && HARD(i.n))
}
const lineOf = (d: Data) => d.orders['1042'].farms.find((f) => f.farm === 'Suresh' && f.crop === 'Tomatoes')!
export const tomatoLoad = (d: Data) => loadsOf(d, '1042').find((l) => l.farm === 'Suresh')
export const loadVars = (d: Data): ChatVars => {
  const l = tomatoLoad(d)
  if (!l) return { w: 40, b: 0, g: 40, a: 880, s: 0 }
  return { w: l.weighed, b: l.bad, g: good(l), a: good(l) * CROPS.Tomatoes.farm, s: l.bad * 11 }
}
const add = (d: Data, ...items: ChatItem[]) => { d.chat.queue.push(...items) }
const lastDay = (d: Data) => { const x = [...allItems(d)].reverse()[0]; return x ? x.d : 0 }
const newDay = (d: Data, n: number) => { if (lastDay(d) < n) add(d, { t: 'day', d: n }) }

export function startChat(d: Data) {
  if (d.chat.items.length || d.chat.queue.length) return
  d.chat.items = [{ t: 'day', d: 7 }, bot('ask', { kg: 40, ask: 40 }, 7, 540)]
  d.chat.kg = 40; d.chat.upto = 0
}
export function flush(d: Data) { d.chat.items.push(...d.chat.queue); d.chat.queue = [] }

/** Moves the story on when the last moment is finished and the next one has really happened. */
export function flow(d: Data) {
  const items = allItems(d)
  const last = [...items].reverse().find((i): i is Bot => i.t === 'bot' && !i.n.startsWith('g_') && !i.n.startsWith('q_') && i.n !== 'free')
  if (!last) return
  const c = d.chat, kg = lineOf(d).ans === 'no' ? 0 : lineOf(d).kg
  if (c.upto === 0 && last.n === 'done') { c.upto = 1; newDay(d, 12); add(d, bot('ready', { kg, ask: kg }, 12, 540)); return }
  if (c.upto === 1 && ['yes2', 'less'].includes(last.n) && kg > 0) {
    if (lastDay(d) < 13) {
      newDay(d, 13)
      add(d, { t: 'ask', q: 'free', voice: true, d: 13, at: 545, free: ['Can the van come after 8 tomorrow? I have to water the field in the morning.', 'उद्या गाडी आठनंतर येऊ शकते का? सकाळी मला शेताला पाणी द्यायचं आहे.', 'क्या कल गाड़ी आठ बजे के बाद आ सकती है? सुबह मुझे खेत में पानी देना है।'] }, bot('q_else', {}, 13, 546))
    }
    if (d.trips['c14-1'] || d.day >= 14) { c.upto = 2; const late = !!d.tiles['suresh-late']; add(d, bot(late ? 'tom9b' : 'tom', { kg }, 13, d.day === 13 ? d.clock : 1020)) }
    return
  }
  if (c.upto === 3 && last.n === 'okb' && d.day >= 18) { c.upto = 5; newDay(d, 18); add(d, bot(d.cash.lateFarm ? 'lateP' : 'paid', loadVars(d), 18, 660)) }
}

/** Suresh answers. j is which ready answer was picked. */
export function answer(d: Data, j: number, voice = false, which?: Bot) {
  const q = which ?? openQuestion(d.chat.items)
  if (!q) return
  const reply = FN[q.n][1][j]
  const kg = FN[q.n][2] ? d.chat.kg : Number(q.v.kg ?? 40)
  if (HARD(q.n)) q.done = true
  const v: ChatVars = { ...q.v, kg }
  const at = Math.max(q.at + 2, q.at)
  d.chat.items.push({ t: 'me', n: q.n, j, v, d: q.d, at, voice: voice || reply[0] === 'mic' })
  const next = (reply[4] || '').split(',').filter(Boolean)
  const L = lineOf(d), key = `${q.n}:${next[0]}`
  if (q.n.startsWith('g_')) { generic(d, q, next[0], kg, at); return }
  // Undo goes back to the question
  if (reply[0] === 'undo') { const back = [...d.chat.items].reverse().find((i): i is Bot => i.t === 'bot' && i.n === next[0]); if (back) add(d, bot(next[0], back.v, q.d, at + 1)); if (next[0] === 'ask') { L.ans = ''; L.kg = 40 } return }
  if (next[0] === 'done') { L.ans = 'yes'; L.kg = kg; L.answeredAt = 7 }
  if (key === 'ask:no') { L.ans = 'no'; L.kg = 40 }
  if (next[0] === 'less') { L.kg = kg; L.ans = kg > 0 ? 'yes' : 'no' }
  if (['amt', 'amt2', 'g_amt'].includes(next[0])) d.chat.kg = Math.min(FN[next[0]][2]!.at, kg)
  const load = tomatoLoad(d)
  if (q.n === 'pho' || q.n === 'pho0') { if (load) load.ok = j === 0 ? 'yes' : 'wrong' }
  if (q.n === 'rest' && load) load.keep = j === 0 ? 'keep' : 'sell'
  if (next[0] === 'sent4' || next[0] === 'sentP') { if (!d.questions.some((x) => x.farmer === 'Suresh' && !x.status)) d.questions.push({ id: 'qs' + d.questions.length, farmer: 'Suresh', about: '1042', status: '', reason: '', day: d.day }) }
  if (next[0] === 'saved') d.chat.beans = true
  const lv = load ? loadVars(d) : {}
  next.forEach((n, i) => {
    let key2 = n
    if (n === 'pho' && load && !load.bad) key2 = 'pho0'
    if (n === 'rest' && load && !load.bad) key2 = 'bill'
    add(d, bot(key2, { ...v, ...lv, kg, ask: 40 }, q.d, at + 1 + i))
    if (key2 === 'bill') d.chat.upto = 3
  })
  flow(d)
}
function generic(d: Data, q: Bot, next: string, kg: number, at: number) {
  const o = d.orders[String(q.v.order)], L = o?.farms.find((f) => f.farm === 'Suresh' && f.crop === q.v.crop)
  if (next === 'g_done' && L) { L.ans = 'yes'; L.kg = kg }
  if (next === 'g_no' && L) L.ans = 'no'
  if (next === 'g_ask' && L) { L.ans = ''; L.kg = Number(q.v.ask) }
  if (next === 'g_amt') d.chat.kg = Math.max(5, Math.round(Number(q.v.ask) / 5) * 5 - 5)
  if (next === 'g_ok') { const l = d.loads.find((x) => x.id === q.v.load); if (l) l.ok = 'yes' }
  if (next === 'voiceP') { const l = d.loads.find((x) => x.id === q.v.load); if (l) l.ok = 'wrong'; d.questions.push({ id: 'qs' + d.questions.length, farmer: 'Suresh', about: o?.id ?? '', status: '', reason: '', day: d.day }) }
  add(d, bot(next, { ...q.v, kg: next === 'g_ask' ? Number(q.v.ask) : kg, a: Number(q.v.p) * kg }, q.d, at + 1))
}

/** Fills in Suresh's usual answers, so the other roles never wait for a phone nobody opened. */
export function catchUp(d: Data, stage: number) {
  startChat(d)
  for (let n = 0; n < 40; n++) {
    flush(d)
    if (d.chat.upto >= stage && !(stage >= 3 && openTomato(d))) break
    const q = openTomato(d)
    if (q) { answer(d, 0, false, q); continue }
    const before = allItems(d).length
    flow(d)
    if (allItems(d).length === before) break
  }
  flush(d)
}
const openTomato = (d: Data) => [...d.chat.items].reverse().find((i): i is Bot => i.t === 'bot' && !i.done && HARD(i.n) && !i.n.startsWith('g_') && !['add', 'hear', 'iss', 'issV', 'paid', 'lateP'].includes(i.n))
/** Arun sent the check: Suresh sees the photos and the weight. */
export function tellWeight(d: Data) {
  const l = tomatoLoad(d); if (!l) return
  // Anything still open from the days before is answered first, so the chat stays in order
  catchUp(d, 2)
  for (let n = 0; n < 12; n++) { const q = openTomato(d); if (!q) break; answer(d, 0, false, q); flush(d) }
  newDay(d, 14)
  add(d, bot('come', {}, 14, l.at - 8), bot(l.bad ? 'pho' : 'pho0', { ...loadVars(d), kg: l.weighed }, 14, l.at))
  d.chat.upto = 3
}
export function tellSuresh(d: Data, n: string, v: ChatVars, more: Partial<Bot> = {}) {
  if (!d.chat.items.length) return
  newDay(d, d.day); add(d, bot(n, v, d.day, d.clock, more))
}
export function askSuresh(d: Data, order: string, crop: Crop, kg: number) {
  startChat(d)
  const o = d.orders[order]
  catchUp(d, 1); newDay(d, d.day)
  add(d, bot('g_ask', { order, crop, kg, ask: kg, day: o.deliver - 1, p: CROPS[crop].farm, m: CROPS[crop].market }, d.day, d.clock))
}
export function tellWeightFor(d: Data, loadId: string) {
  const l = d.loads.find((x) => x.id === loadId)!, o = l.order ? d.orders[l.order] : undefined
  startChat(d); newDay(d, l.day)
  add(d, bot('g_pho', { load: l.id, order: l.order ?? '', crop: l.crop, w: l.weighed, g: good(l), b: l.bad, a: good(l) * CROPS[l.crop].farm, p: CROPS[l.crop].farm, day: o ? payFarmsDay(o) : l.day + 4 }, l.day, l.at))
}
export const CHAT_TIMES = { TIMES, DAYS }
