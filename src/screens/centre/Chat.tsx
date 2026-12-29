import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, Mic, Pause, Play, Send, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PHOTO } from '@/data/images'
import { clock, rel } from '@/lib/format'
import { arrive } from '@/lib/motion'
import { speak, stopSpeaking, usePlaying } from '@/lib/speak'
import { replyFarmer, useApp } from '@/store/store'
import type { Data } from '@/store/types'
import { moveLast } from '@/store/derive'
import { Face, Page, PageHead, Pic, Segments, TextLink } from '@/components/agri/bits'
import { ReplyChoice } from '@/components/agri/talk'
import { cn } from '@/lib/utils'

type L = 1 | 2
interface Said { me?: boolean; day: number; at: number; how: string; text: string; own?: string; photo?: boolean; voice?: boolean }
interface Ready { text: string; free?: [string, string, string]; late?: boolean; pass?: boolean }
interface Farm { id: string; name: string; lang: L; basic?: boolean; about: (d: Data) => { title: string; text: string; to?: string; cta?: string }; said: Said[]; ready: Ready[] }
const LANG = { 1: 'Marathi', 2: 'Hindi' }
const FARMS: Farm[] = [
  { id: 'suresh', name: 'Suresh', lang: 1, about: (d) => ({ title: `Pickup ${rel(14, d.day).toLowerCase().replace(/^\w{3} /, (x) => x[0].toUpperCase() + x.slice(1))}, ${moveLast(d) ? 'about 9:30 am' : '7:00 am'}`, text: 'Tomatoes, 40 kg, for order 1042', to: '/centre/trips', cta: 'Open trips' }),
    said: [{ day: 13, at: 545, how: 'Voice message', voice: true, text: 'Can the van come after 8 tomorrow? I have to water the field in the morning.', own: 'उद्या गाडी आठनंतर येऊ शकते का? सकाळी मला शेताला पाणी द्यायचं आहे.' }],
    ready: [
      { text: 'Yes. Arun can come last, at about 9:30 am. Please keep the crates ready.', late: true, free: ['Yes. Arun can come last, at about 9:30 am. Please keep the crates ready.', 'हो. अरुण शेवटी, साधारण साडेनऊ वाजता येतील. क्रेट तयार ठेवा.', 'हाँ। अरुण सबसे आखिर में, करीब साढ़े नौ बजे आएँगे। क्रेट तैयार रखिए।'] },
      { text: 'Sorry, the van has to come at 7:00 am. Please keep the crates ready the evening before.', late: false, free: ['Sorry, the van has to come at 7:00 am. Please keep the crates ready the evening before.', 'माफ करा, गाडी सकाळी 7 वाजताच येईल. क्रेट आदल्या संध्याकाळीच तयार ठेवा.', 'माफ़ कीजिए, गाड़ी सुबह 7 बजे ही आएगी। क्रेट एक शाम पहले तैयार रखिए।'] },
    ] },
  { id: 'harish', name: 'Harish', lang: 2, about: (d) => ({ title: 'Carrots, 160 kg, ready 5 to 19 Feb', text: d.crops.harish ? 'You checked this crop' : 'Crop check due by Fri 15 Jan', to: '/centre/crops/harish', cta: d.crops.harish ? 'See check' : 'Check crop' }),
    said: [{ day: 13, at: 500, how: 'Something is wrong: carrots', photo: true, voice: true, text: 'The carrot leaves are turning yellow.', own: 'गाजर के पत्ते पीले हो रहे हैं।' }],
    ready: [{ text: 'Thank you for telling us early. Nisha will visit on Friday 15 January to look at the crop.' }, { text: 'How much of the field looks like this? Please send one more photo.' }] },
  { id: 'george', name: 'George', lang: 2, about: () => ({ title: 'A question about money', text: 'Meera looks after payments' }),
    said: [{ day: 12, at: 1060, how: 'Voice message', voice: true, text: 'When will my money come?', own: 'मेरे पैसे कब आएँगे?' }],
    ready: [{ text: 'Meera looks after payments. I have asked Meera to answer you here.', pass: true }] },
  { id: 'lakshmi', name: 'Lakshmi', lang: 1, basic: true, about: (d) => ({ title: `Pickup ${rel(14, d.day)}, 7:40 am`, text: 'Tomatoes, 30 kg, for order 1042', to: '/centre/trips', cta: 'Open trips' }),
    said: [{ day: 12, at: 1082, how: 'Pressed 3 on the call to reach you', voice: true, text: 'Which day is the van coming?', own: 'गाडी कोणत्या दिवशी येणार आहे?' }, { me: true, day: 12, at: 1083, how: 'Told on the call', text: 'The van comes on Thursday, at about 7:40 am.' }], ready: [] },
  { id: 'anita', name: 'Anita', lang: 1, about: () => ({ title: 'Onions, 70 kg offered', text: 'For order 1051', to: '/centre/requests/1051', cta: 'Open order' }),
    said: [{ day: 11, at: 970, how: 'Voice message', voice: true, text: 'Can I keep the onions in the shed until pickup?', own: 'गाडी येईपर्यंत कांदे शेडमध्ये ठेवू का?' }, { me: true, day: 11, at: 985, how: 'Heard in Marathi', text: 'Yes, keep them dry and in the shade.' }], ready: [] },
]

export default function Chat() {
  const d = useApp(), [q, setQ] = useSearchParams()
  const said = (f: Farm): Said[] => [...f.said, ...(d.replies[f.id] ?? []).map((r): Said => ({ me: true, day: r.day, at: r.at, how: r.note, text: r.text, voice: r.voice }))]
  const wait = (f: Farm) => f.ready.length > 0 && !d.replies[f.id]?.length && !(f.id === 'suresh' && d.day > 13)
  const [tab, setTab] = useState<'wait' | 'all'>(() => (FARMS.some(wait) ? 'wait' : 'all'))
  const [first] = useState(() => (FARMS.find(wait) ?? FARMS[0]).id), id = q.get('with') ?? first, cur = FARMS.find((f) => f.id === id) ?? FARMS[0], open = q.has('with')
  const n = FARMS.filter(wait).length, shown = FARMS.filter((f) => tab === 'all' || wait(f) || f.id === cur.id)
  useEffect(() => stopSpeaking, [id])
  return (
    <Page>
      <div className={cn(open && 'max-md:hidden')}><PageHead title="Farmer chat" /></div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 md:grid-cols-[290px_minmax(0,1fr)]">
        <div className={cn(open && 'max-md:hidden')}>
          <Segments label="Messages" value={tab} onChange={setTab} items={[{ id: 'wait', label: 'Waiting', n }, { id: 'all', label: 'All', n: FARMS.length }]} />
          <ul className="mt-3 flex flex-col gap-0.5">{shown.map((f) => { const l = said(f).at(-1)!, w = wait(f); return <li key={f.id}><button type="button" aria-current={f.id === cur.id} onClick={() => setQ({ with: f.id }, { replace: open })} className={cn('press focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-muted', f.id === cur.id && 'md:bg-accent md:hover:bg-accent')}>
            <Face name={f.name} className="size-11" />
            <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="font-semibold">{f.name}</span><span className="shrink-0 text-xs text-muted-foreground">{l.day === d.day ? clock(l.at) : rel(l.day, d.day)}</span></span><span className={cn('block truncate text-sm', w ? 'font-medium' : 'text-muted-foreground')}>{l.me ? 'You: ' : ''}{l.text}</span></span>
            {w && <span className="size-2.5 shrink-0 rounded-full bg-primary"><span className="sr-only">Needs an answer</span></span>}
          </button></li> })}</ul>
          {tab === 'wait' && !n && <p className="mt-2 px-3 text-sm text-muted-foreground">Everyone has an answer.</p>}
        </div>
        <Thread key={cur.id} f={cur} said={said(cur)} wait={wait(cur)} onBack={() => setQ({})} className={cn(!open && 'max-md:hidden')} />
      </div>
    </Page>
  )
}

function Thread({ f, said, wait, onBack, className }: { f: Farm; said: Said[]; wait: boolean; onBack: () => void; className?: string }) {
  const d = useApp(), a = f.about(d), playing = usePlaying(), [t, set] = useState(''), [rec, setRec] = useState(0), timer = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])
  const heard = f.basic ? `AgriFlow calls ${f.name} and reads this out in ${LANG[f.lang]}` : `${f.name} can hear this in ${LANG[f.lang]}`
  const say = (r: Ready) => replyFarmer(f.id, r.text, r.pass ? 'Passed to Meera' : heard, { free: r.free, late: r.late })
  const record = () => { setRec(1); timer.current = setInterval(() => setRec((x) => x + 1), 1000) }
  const stop = () => { clearInterval(timer.current); replyFarmer(f.id, `Voice message, 0:${String(rec).padStart(2, '0')}`, heard, { voice: true }); setRec(0) }
  return (
    <section aria-label={`Chat with ${f.name}`} className={cn('min-w-0', className)}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-3 border-b pb-4">
        <button type="button" aria-label="All messages" onClick={onBack} className="press focus-ring -ml-2 grid size-11 place-items-center rounded-full hover:bg-muted md:hidden"><ChevronLeft className="size-6" /></button>
        <Face name={f.name} className="size-12" />
        <div className="min-w-0 flex-1"><h2 className="text-lg leading-tight font-semibold">{f.name}</h2><p className="text-sm text-muted-foreground">{LANG[f.lang]}, {f.basic ? 'basic phone' : 'AgriFlow chat'}</p></div>
        <div className="text-sm max-sm:w-full sm:text-right"><p className="font-medium">{a.title}</p><p className="text-muted-foreground">{a.text}{a.to && <>. <TextLink to={a.to}>{a.cta}</TextLink></>}</p></div>
      </header>
      <div className="flex flex-col gap-4 py-6" aria-live="polite">
        <AnimatePresence initial={false}>
          {said.map((m, i) => { const key = f.id + i, on = playing === key; return (
            <motion.div key={i} variants={arrive} initial="from" animate="to" className={cn('w-fit max-w-[min(460px,90%)]', m.me && 'self-end')}>
              <div className={cn('rounded-2xl rounded-tl-md bg-muted p-3.5', m.me && 'rounded-tl-2xl rounded-tr-md bg-accent')}>
                {m.photo && <Pic src={PHOTO.rows(720, 420)} alt="Harish’s photo of the carrot field" className="mb-3 aspect-[12/7] w-full min-w-64 rounded-xl" />}
                <div className="flex gap-3">
                  {m.own && <button type="button" onClick={() => (on ? stopSpeaking() : speak(key, m.own!, f.lang))} aria-label={on ? 'Stop' : `Play in ${LANG[f.lang]}`} className="press focus-ring grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">{on ? <Pause className="size-5" /> : <Play className="size-5 translate-x-px" />}</button>}
                  {m.me && m.voice && <Mic className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />}
                  <div className="min-w-0"><p className="leading-snug">{m.text}</p>{m.own && <p lang={f.lang === 1 ? 'mr' : 'hi'} className="mt-1.5 text-sm text-muted-foreground">{m.own}</p>}</div>
                </div>
              </div>
              <p className={cn('mt-1.5 px-1 text-xs text-muted-foreground', m.me && 'text-right')}>{m.how}, {rel(m.day, d.day).toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun) (\d+) (\w)/, (_, x, y, z) => x[0].toUpperCase() + x.slice(1) + ' ' + y + ' ' + z.toUpperCase())} {clock(m.at)}</p>
            </motion.div>
          ) })}
        </AnimatePresence>
      </div>
      {wait && <ReplyChoice items={f.ready.map((r, i) => ({ key: String(i), text: r.text, button: r.pass ? 'Pass to Meera' : 'Send', onSend: () => say(r) }))} />}
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) { replyFarmer(f.id, t.trim(), heard); set('') } }}>
        {rec ? <p className="flex h-12 flex-1 items-center gap-3 rounded-lg bg-bad-soft px-4 font-medium text-bad" role="status"><span className="size-2.5 animate-pulse rounded-full bg-bad" />Recording, 0:{String(rec).padStart(2, '0')}</p>
          : <Input value={t} onChange={(e) => set(e.target.value)} placeholder={`Write in English. ${f.name} hears it in ${LANG[f.lang]}`} aria-label={`Write to ${f.name}`} className="h-12 flex-1" />}
        {t.trim() ? <Button type="submit" size="icon" className="size-12" aria-label="Send"><Send /></Button> : <Button type="button" size="icon" variant={rec ? 'danger' : 'outline'} className="size-12" onClick={rec ? stop : record} aria-label={rec ? 'Stop and send' : 'Record an answer'}>{rec ? <Square /> : <Mic />}</Button>}
      </form>
    </section>
  )
}
