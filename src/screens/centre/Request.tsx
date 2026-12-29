import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Check, MessageCircle, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CROPS, FARM_LANG, type Crop, type Farmer } from '@/data/story'
import { and, clock, day, kg, list, low, plural, range, rel, sum } from '@/lib/format'
import { acceptJob, addFarm, centreSays, farmAnswers, now, suggestFarms, tellMeera, useApp, type Choice } from '@/store/store'
import { buyerOf, collectDay, farmsFor, good, jobHere, linesFor, loadFor, needHere, orderKg, shareReady, shorts, statusOf, stepsOf, waiting } from '@/store/derive'
import { CropImage, DoneMark, Face, HarvestRange, KgStepper, Note, Page, PageHead, Roll, Section, StatusBadge } from '@/components/agri/bits'
import { OrderTimeline } from '@/components/agri/timeline'
import { Talks } from '@/components/agri/ordertalk'
import { Conversation } from '@/components/agri/talk'
import { Details } from '@/components/agri/panels'
import type { FarmLine, Order } from '@/store/types'
import { cn } from '@/lib/utils'

const farmerIsOpen = () => { try { return Date.now() - Number(localStorage.getItem('agriflow-suresh') ?? 0) < 4000 } catch { return false } }
/** In the demo, farms answer after a few seconds. George always needs a call. */
const WAIT: Partial<Record<Farmer, number>> = { Deepa: 1500, Kiran: 2600, Harish: 4000, Suresh: 5500, Salma: 7500, Anita: 3000, Mohan: 3600 }
export default function Request() {
  const { id = '' } = useParams(), d = useApp(), o = d.orders[id]
  const waits = o ? waiting(o).map((f) => f.farm + '|' + f.crop).join(',') : ''
  useEffect(() => {
    if (!waits || id === '1051') return
    const t = waits.split(',').map((k) => { const [farm, crop] = k.split('|') as [Farmer, Crop]; return farm === 'George' ? undefined : setInterval(() => { const f = now().orders[id]?.farms.find((x) => x.farm === farm && x.crop === crop); if (!f || f.ans) return; if (farm === 'Suresh' && farmerIsOpen()) return; farmAnswers(id, farm, crop, 'yes') }, WAIT[farm] ?? 3200) })
    return () => t.forEach((x) => clearInterval(x))
  }, [waits, id])
  if (!o || !o.accepted && !needHere(d, o).length) return <Navigate to="/centre/requests" replace />
  const st = statusOf(d, id, 'centre'), tl = stepsOf(d, id, 'centre'), need = needHere(d, o), job = jobHere(d, o)
  return (
    <Page>
      <PageHead back={{ to: '/centre/requests', label: 'Order requests' }} title={buyerOf(o)} badge={<StatusBadge tone={st.tone}>{st.label}</StatusBadge>} sub={`Order ${id}, ${kg(sum(need.map((x) => x.kg)) || orderKg(o))}, collect ${day(collectDay(o))}, deliver ${day(o.deliver)}`} />
      {o.accepted && <OrderTimeline steps={tl.steps} at={tl.at} className="mb-7 rounded-xl bg-sidebar px-2 pt-4 pb-4 max-sm:px-4" />}
      {!o.accepted ? <Choose id={id} /> : <Answers id={id} />}
      <div className="mt-11 grid gap-x-12 gap-y-9 lg:grid-cols-2">
        <Section title="Quality checks" sub={`Set by ${buyerOf(o)}. Up to ${o.lines[0].tol}% small defects is fine.`}><ul className="divide-y">{o.lines.map((l) => <li key={l.crop} className="flex items-center gap-3.5 py-3"><CropImage crop={l.crop} alt="" /><div><p className="font-semibold">{l.crop}</p><p className="text-sm text-muted-foreground">{list(l.checks)}. {l.size}.</p></div></li>)}</ul></Section>
        <Section title="Messages"><Talks id={id} role="centre" other="Only Meera" count={o.toCentre.n?.length ?? 0}><Conversation msgs={o.toCentre.n ?? []} me={['n']} names={{ coop: 'Meera' }} today={d.day} label="Meera" onSend={(t) => centreSays(id, t)} /></Talks>{job?.receive.map((r) => <p key={r.crop} className="mt-3 text-sm text-muted-foreground">Ozar centre brings {kg(r.kg)} of {low(r.crop)} to you on {day(job.pickup)}.</p>)}</Section>
      </div>
    </Page>
  )
}

function Choose({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], need = needHere(d, o), job = jobHere(d, o)
  const first = useMemo(() => suggestFarms(d, id), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [list, set] = useState<Choice[]>(first)
  const get = (f: Farmer, c: Crop) => list.find((x) => x.farm === f && x.crop === c)
  const put = (f: Farmer, c: Crop, n: number, backup = false) => set((l) => [...l.filter((x) => !(x.farm === f && x.crop === c)), ...(n ? [{ farm: f, crop: c, kg: n, backup }] : [])])
  const total = (c: Crop) => sum(list.filter((x) => x.crop === c && !x.backup).map((x) => x.kg)), missing = need.filter((x) => total(x.crop) < x.kg), asked = list.filter((x) => !x.backup)
  const send = () => { acceptJob(id, list); toast.success(`${plural(new Set(asked.map((x) => x.farm)).size, 'farm')} asked`, { description: 'Answers show up here. Backups have not been told.' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <>
      <h2 className="text-xl font-semibold">Choose which farms to ask</h2>
      <p className="mt-0.5 mb-5 max-w-2xl text-muted-foreground">These farms can be ready by {day(collectDay(o))}. The ticked ones are suggested, with 10% extra in case some falls short.</p>
      <div className="flex flex-col gap-8">
        {need.map(({ crop, kg: want }) => {
          const ex = Math.ceil(want / 10), t = total(crop), rate = CROPS[crop].short, farms = farmsFor(d, o, crop), bk = list.find((x) => x.crop === crop && x.backup)
          return (
            <section key={crop} aria-label={crop}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b pb-3"><CropImage crop={crop} alt="" className="size-12" /><div className="min-w-0 flex-1"><h3 className="text-lg leading-tight font-semibold">{crop}</h3><p className="text-sm text-muted-foreground">{kg(want)} ordered, plus {kg(ex)} extra</p></div><p className={cn('font-semibold', t >= want + ex ? 'text-ok' : t >= want ? 'text-warn' : 'text-bad')}><Roll text={t >= want ? `${kg(t)} chosen` : `${kg(want - t)} still needed`} />{t >= want && t < want + ex && <span className="font-medium">, {t - want ? `only ${kg(t - want)}` : 'no'} extra</span>}</p></div>
              <ul className="divide-y">
                {farms.map((f) => {
                  const c = get(f.farm, crop), on = !!c && !c.backup, isB = !!c?.backup
                  return (
                    <li key={f.farm} className={cn('grid items-center gap-x-4 gap-y-2 py-3 transition-opacity duration-(--dur-quick) md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.1fr)_150px]', !c && 'opacity-75')}>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3.5"><input type="checkbox" checked={on} onChange={() => put(f.farm, crop, on ? 0 : Math.max(5, Math.min(f.can, Math.max(want + ex - t, 0) || f.can)))} className="peer sr-only" aria-label={`Ask ${f.farm} for ${low(crop)}`} /><span className={cn('press grid size-6 shrink-0 place-items-center rounded-md border-2 border-input peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50', on && 'border-primary bg-primary text-white')}>{on && <Check className="size-4" strokeWidth={3} />}</span><Face name={f.farm} /><span className="min-w-0"><span className="block font-semibold">{f.farm}</span><span className="block text-sm text-muted-foreground">{f.view}</span></span></label>
                      <div className="text-sm max-md:pl-[4.5rem]"><p className="mb-1.5">Ready {range(f.from, f.to)}</p><HarvestRange from={f.from} to={f.to} today={collectDay(o)} className="max-w-44" /></div>
                      <div className="text-sm text-muted-foreground max-md:pl-[4.5rem]"><p>{f.passed}% passed checks</p><p>Gave in full {f.full} of 10 times</p></div>
                      <div className="flex justify-end max-md:justify-start max-md:pl-[4.5rem]">{on ? <KgStepper value={c.kg} min={5} max={f.can} label={`Ask ${f.farm} for`} onChange={(n) => put(f.farm, crop, n)} /> : isB ? <button type="button" onClick={() => put(f.farm, crop, 0)} className="press focus-ring h-11 rounded-lg bg-warn-soft px-3 text-sm font-semibold text-warn">Backup, {kg(f.can)}</button> : rate > 10 && !bk ? <Button variant="outline" size="sm" onClick={() => put(f.farm, crop, f.can, true)}>Keep as backup</Button> : <span className="text-sm text-muted-foreground">Can give {kg(f.can)}</span>}</div>
                    </li>
                  )
                })}
              </ul>
              {rate > 10 && <p className="pt-1 text-sm text-muted-foreground">{crop} usually fall {rate}% short. {bk ? `${bk.farm} is your backup, and is not told unless something is short.` : crop === 'Green chillies' ? `No other farm here grows them.${job?.receive.length ? ' Ozar centre brings the rest.' : job?.later.length ? ' The rest comes from the next harvests.' : ''}` : 'Keep a backup.'}</p>}
            </section>
          )
        })}
        {job?.receive.map((r) => <Note key={r.crop}>Ozar centre brings the other {kg(r.kg)} of {low(r.crop)} to you by {day(job.pickup)}.</Note>)}
      </div>
      <div className="sticky bottom-0 z-10 -mx-5 mt-8 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 px-5 py-3.5 md:-mx-8 md:px-8"><p className={cn('font-semibold', missing.length && 'text-bad')}>{missing.length ? `Choose more farms for ${and(missing.map((x) => low(x.crop)))}.` : `${plural(new Set(asked.map((x) => x.farm)).size, 'farm')}, ${kg(sum(asked.map((x) => x.kg)))}`}{!missing.length && list.some((x) => x.backup) && <span className="block text-sm font-normal text-muted-foreground">{and(list.filter((x) => x.backup).map((x) => x.farm))} is marked as a backup, and not told.</span>}</p><Button size="lg" disabled={!!missing.length} onClick={send}>Accept and ask farms</Button></div>
    </>
  )
}

const SAID: Record<string, { t: string; c: string }> = { yes: { t: 'Said yes', c: 'text-ok' }, no: { t: 'Said no', c: 'text-bad' }, '': { t: 'No answer yet', c: 'text-muted-foreground' } }
function Answers({ id }: { id: string }) {
  const d = useApp(), o = d.orders[id], s = shorts(d, o), w = waiting(o), yes = linesFor(o).filter((f) => f.ans === 'yes').length, [call, setCall] = useState<FarmLine | null>(null), [talk, setTalk] = useState<FarmLine | null>(null)
  const share = shareReady(d, o), collected = o.collected != null
  const backups = o.farms.filter((f) => f.backup && !f.called)
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-semibold">{collected ? 'Collected' : share ? 'The farms have answered' : s.length ? `${and(s.map((x) => `${x.crop} are ${kg(x.kg)} short`))}` : w.length ? `${yes} of ${yes + w.length} farms have said yes` : 'Every farm said yes'}</h2><p className="mt-0.5 text-muted-foreground">{collected ? 'The weights below are what passed the checks.' : share ? 'There is more than enough. Choose how much each farm gives.' : s.length ? 'Call a backup farm. They have not been told yet.' : w.length ? `Waiting for ${and(w.map((f) => f.farm))}.` : d.day > o.deliver - 3 ? 'Every farm was asked again two days before pickup.' : `Farms are asked again on ${day(o.deliver - 3)}, two days before pickup.`}</p></div>
        {share ? <Button asChild><Link to={`/centre/requests/${id}/share`}>Share out {kg(orderKg(o))}</Link></Button> : id === '1042' && s.length ? <Button asChild><Link to="/centre/requests/1042/short">Call backup farms</Link></Button> : !collected && !w.length && !s.length ? <Button variant="outline" asChild><Link to="/centre/trips">See trips</Link></Button> : null}
      </div>
      <ul className="divide-y border-y">
        {o.farms.filter((f) => !f.backup || f.called).map((f, i) => {
          const l = loadFor(d, id, f), late = f.farm === 'George' && !f.ans && f.told, S = share && f.ans === 'yes' ? { t: 'Can give', c: 'text-ok' } : SAID[f.ans]
          return (
            <li key={f.farm + f.crop + i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 py-3.5 sm:grid-cols-[auto_minmax(0,1fr)_120px_190px_auto]">
              <Face name={f.farm} /><span><span className="block font-semibold">{f.farm}</span><span className="text-sm text-muted-foreground">{f.crop}{f.called ? ', added as a backup' : ''}</span></span>
              <span className="text-right font-medium sm:text-left">{l ? kg(good(l)) : f.kg ? kg(f.kg) : 'None'}</span>
              <span className={cn('text-sm font-semibold max-sm:col-start-2', S.c)}><span className="flex items-center gap-1.5">{f.ans === 'yes' && <Check className="size-4" strokeWidth={3} />}{l ? 'Collected' : S.t}</span><span className="block font-normal text-muted-foreground">{l?.bad ? `${kg(l.bad)} ${low(l.why)}, kept apart` : f.note ?? (late ? 'Often answers late' : f.answeredAt && f.answeredAt > 60 ? `Today, ${clock(f.answeredAt)}` : '')}</span></span>
              <span className="flex gap-1 max-sm:col-start-3">{f.told && !collected && <Button variant="ghost" size="icon" aria-label={`Messages with ${f.farm}`} onClick={() => setTalk(f)}><MessageCircle /></Button>}{!f.ans && !collected && f.note !== 'No reply yet' && <Button variant={late ? 'default' : 'outline'} onClick={() => setCall(f)}><Phone />Call</Button>}</span>
            </li>
          )
        })}
      </ul>
      {backups.length > 0 && !collected && (
        <Section title="Backups" sub="Marked here only. They hear about it when you call." className="mt-7"><ul className="divide-y">{backups.map((f) => <li key={f.farm + f.crop} className="flex items-center gap-3.5 py-3"><Face name={f.farm} /><span className="flex-1"><span className="block font-semibold">{f.farm}</span><span className="text-sm text-muted-foreground">Up to {kg(f.kg)} of {low(f.crop)}</span></span>{f.ans === 'no' ? <span className="text-sm font-semibold text-bad">Said no</span> : s.some((x) => x.crop === f.crop) ? <Button onClick={() => setCall(f)}><Phone />Call {f.farm}</Button> : <span className="text-sm text-muted-foreground">Not needed so far</span>}</li>)}</ul></Section>
      )}
      {s.length > 0 && id !== '1042' && !backups.some((b) => s.some((x) => x.crop === b.crop) && b.ans !== 'no') && !collected && <div className="mt-5">{o.toldCoop ? <DoneMark>Meera knows, and decides what to do</DoneMark> : <Button variant="outline" onClick={() => tellMeera(id, `${and(s.map((x) => `${x.crop} are ${kg(x.kg)} short`))} for order ${id}. No other farm here can help. Please decide what to do.`)}>Tell Meera nobody else can help</Button>}</div>}
      <CallSheet f={call} o={o} onClose={() => setCall(null)} />
      <FarmTalk f={talk} o={o} onClose={() => setTalk(null)} onCall={(f) => { setTalk(null); setCall(f) }} />
    </>
  )
}

/** Calling a farm: who they are, what to ask, and one tap to write down the answer. */
export function CallSheet({ f, o, onClose, max, onDone }: { f: FarmLine | null; o: Order; onClose: () => void; max?: number; onDone?: (ans: 'yes' | 'no', n: number) => void }) {
  const d = useApp(), miss = f ? shorts(d, o).find((x) => x.crop === f.crop)?.kg ?? 0 : 0, top = f ? (f.backup ? Math.min(f.kg, max ?? (miss || f.kg)) : f.kg) : 0
  const [n, set] = useState<number | null>(null), v = Math.min(n ?? top, f?.kg ?? 0)
  const done = (ans: 'yes' | 'no') => { if (!f) return; if (f.backup) addFarm(o.id, f.farm, f.crop, ans === 'yes' ? v : f.kg, ans); else farmAnswers(o.id, f.farm, f.crop, ans, ans === 'yes' ? v : undefined); onDone?.(ans, v); set(null); onClose(); if (!onDone) toast.success(ans === 'yes' ? `${f.farm} gives ${kg(v)}` : `${f.farm} can’t help this time`) }
  return (
    <Details open={!!f} onClose={() => { set(null); onClose() }} title={f ? `Calling ${f.farm}` : ''} sub={f ? `Speaks ${FARM_LANG[f.farm] ?? 'Marathi'}` : ''} footer={f && <><Button size="lg" onClick={() => done('yes')}>Yes, {kg(v)}</Button><Button size="lg" variant="outline" onClick={() => done('no')}>They said no</Button></>}>
      {f && <div className="flex flex-col items-center pt-4 text-center"><span className="relative"><span className="absolute inset-0 animate-ping rounded-full bg-leaf/20 [animation-duration:1.8s]" aria-hidden /><Face name={f.farm} className="relative size-24" /></span><p className="mt-5 text-xl leading-snug font-semibold text-balance">“Can you give {kg(top)} of {low(f.crop)}? {collectDay(o) === d.day ? 'Pickup is today.' : `Pickup is ${rel(collectDay(o), d.day) === 'Tomorrow' ? 'tomorrow' : `on ${day(collectDay(o))}`}.`}”</p><p className="mt-2 text-muted-foreground">You pay {`₹${CROPS[f.crop].farm}`} a kg. The market pays ₹{CROPS[f.crop].market} today.</p><div className="mt-7 flex flex-col items-center gap-2"><span className="text-sm font-semibold">They can give</span><KgStepper size="lg" value={v} min={5} max={f.kg} label={`${f.farm} gives`} onChange={set} /></div></div>}
    </Details>
  )
}
function FarmTalk({ f, o, onClose, onCall }: { f: FarmLine | null; o: Order; onClose: () => void; onCall: (f: FarmLine) => void }) {
  const [more, set] = useState<string[]>([]), d = useApp(), at = f?.asked ?? o.accepted?.at ?? 560, on = o.accepted?.day ?? d.day
  const msgs = f ? [{ from: 'n' as const, text: `Can you give ${kg(f.kg)} of ${low(f.crop)}? Pickup is on ${day(collectDay(o))}.`, day: on, at }, ...(f.ans ? [{ from: 'system' as const, text: f.ans === 'yes' ? `Yes, I can give ${kg(f.kg)}.` : 'Sorry, I can’t give any this time.', day: on, at: f.answeredAt && f.answeredAt > 60 ? f.answeredAt : at + 30 }] : []), ...more.map((t) => ({ from: 'n' as const, text: t, day: d.day, at: d.clock }))] : []
  return (
    <Details open={!!f} onClose={() => { set([]); onClose() }} title={f?.farm} sub={f ? `You read English. ${f.farm} hears ${FARM_LANG[f.farm] ?? 'Marathi'}.` : ''} footer={f && !f.ans ? <Button variant="outline" onClick={() => onCall(f)}><Phone />Call {f.farm}</Button> : undefined}>
      {f && <><Conversation msgs={msgs} me={['n']} names={{ system: f.farm }} today={d.day} label={f.farm} onSend={(t) => set([...more, t])} max="max-h-96" />{!f.ans && <div className="mt-3 flex flex-col gap-2">{['Can you confirm by 6 pm today?', 'If you can’t give it all, how much can you give?'].filter((t) => !more.includes(t)).map((t) => <Button key={t} variant="secondary" className="h-auto min-h-11 justify-start py-2 text-left whitespace-normal" onClick={() => set([...more, t])}>{t}</Button>)}</div>}</>}
    </Details>
  )
}
