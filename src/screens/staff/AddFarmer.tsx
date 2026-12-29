import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpen, Camera, Check, Smartphone, Phone, Volume2, Pause } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Crop } from '@/data/story'
import { low } from '@/lib/format'
import { base } from '@/lib/motion'
import { speak, stopSpeaking, usePlaying } from '@/lib/speak'
import { addFarmer, addPlanting, useApp } from '@/store/store'
import { CropImage, KgStepper } from '@/components/agri/bits'
import { PhotoSlot } from '@/components/agri/photo'
import { StaffPage } from './index'
import { cn } from '@/lib/utils'

const CROP: [Crop, string, string][] = [['Tomatoes', 'टोमॅटो', 'टमाटर'], ['Carrots', 'गाजर', 'गाजर'], ['Onions', 'कांदे', 'प्याज़'], ['Okra', 'भेंडी', 'भिंडी']]
const WHEN: [string, string, string, string, number, number][] = [['1 to 2 weeks', 'in 1 to 2 weeks', '1 ते 2 आठवड्यांत', '1 से 2 हफ़्ते में', 7, 14], ['3 to 5 weeks', 'in 3 to 5 weeks', '3 ते 5 आठवड्यांत', '3 से 5 हफ़्ते में', 21, 35], ['6 to 8 weeks', 'in 6 to 8 weeks', '6 ते 8 आठवड्यांत', '6 से 8 हफ़्ते में', 42, 56]]
const Pick = ({ on, onClick, children, className }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) => <button type="button" aria-pressed={on} onClick={onClick} className={cn('press focus-ring flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 px-3 text-base font-semibold', on && 'border-primary bg-leaf-soft text-accent-foreground', className)}>{children}</button>
const Ask = ({ t, children }: { t: string; children: React.ReactNode }) => <div><p className="mb-2 font-semibold">{t}</p>{children}</div>

export default function AddFarmer() {
  const d = useApp(), playing = usePlaying()
  const [n, setN] = useState(1), [name, setName] = useState(''), [village, setVillage] = useState(''), [phone, setPhone] = useState(''), [app, setApp] = useState(true), [lang, setLang] = useState<0 | 1 | 2>(1), [bank, setBank] = useState(false)
  const [c, setC] = useState(0), [amt, setAmt] = useState(120), [w, setW] = useState(1), [field, setField] = useState(false)
  const crop = CROP[c], when = WHEN[w], nm = name.trim() || 'The farmer'
  const text = [`${nm}, you have about ${amt} kg of ${low(crop[0])}, ready to harvest ${when[1]}. Is that right?`, `${nm}, तुमच्याकडे सुमारे ${amt} किलो ${crop[1]} आहेत. काढणी ${when[2]} होईल. बरोबर आहे का?`, `${nm}, आपके पास करीब ${amt} किलो ${crop[2]} है। कटाई ${when[3]} होगी। क्या यह सही है?`]
  const save = () => { stopSpeaking(); addFarmer({ name: nm, village, crops: [crop[0]], phone: app ? 'app' : 'basic' }); addPlanting({ farm: nm, crop: crop[0], from: d.day + when[4], to: d.day + when[5], kg: amt, planted: String(d.day) }); setN(4) }
  const again = () => { setN(1); setName(''); setVillage(''); setPhone(''); setBank(false); setField(false); setC(0); setAmt(120); setW(1) }
  const on = playing === 'add'
  return (
    <StaffPage title="Add a farm" sub={n < 4 ? `Step ${n} of 3` : 'Saved'} tabs={n === 1 || n === 4} footer={n === 4 ? undefined : n === 3 ? <div className="flex gap-2"><Button size="xl" variant="outline" onClick={() => setN(2)}>Change</Button><Button size="xl" className="min-w-0 flex-1 px-4" onClick={save}><Check /><span className="line-clamp-2 min-w-0 text-left leading-tight whitespace-normal">{nm} agrees, save</span></Button></div> : <div className="flex gap-2">{n > 1 && <Button size="xl" variant="outline" onClick={() => setN(n - 1)}>Back</Button>}<Button size="xl" className="flex-1" disabled={n === 1 && !name.trim()} onClick={() => setN(n + 1)}>Next</Button></div>}>
      {n < 4 && <div className="mb-5 flex gap-1.5" aria-hidden>{[1, 2, 3].map((i) => <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full origin-left bg-primary transition-transform duration-(--dur-slow) ease-out" style={{ transform: `scaleX(${i <= n ? 1 : 0})` }} /></span>)}</div>}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={n} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={base} className="flex flex-col gap-6">
          {n === 1 && <>
            <Ask t="Who is the farmer?"><div className="flex flex-col gap-3"><Input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className="h-14 text-base" /><Input aria-label="Village" placeholder="Village" value={village} onChange={(e) => setVillage(e.target.value)} className="h-14 text-base" /><Input aria-label="Phone number" placeholder="Phone number" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-14 text-base" /></div></Ask>
            <Ask t="Which phone do they use?"><div className="grid grid-cols-2 gap-3"><Pick on={app} onClick={() => setApp(true)}><Smartphone className="size-5" />With the app</Pick><Pick on={!app} onClick={() => setApp(false)}><Phone className="size-5" />Basic phone</Pick></div><p className="mt-2 text-sm text-muted-foreground">{app ? 'Questions come in the app. If they don’t answer, the phone rings.' : 'They get every question as a phone call.'}</p></Ask>
            <Ask t="Which language do they speak?"><div className="grid grid-cols-3 gap-2">{(['English', 'मराठी', 'हिंदी'] as const).map((x, i) => <Pick key={x} on={lang === i} onClick={() => setLang(i as 0 | 1 | 2)}>{x}</Pick>)}</div></Ask>
            <button type="button" aria-pressed={bank} onClick={() => setBank(!bank)} className={cn('press focus-ring flex min-h-14 items-center gap-3 rounded-xl border-2 border-dashed px-4 text-left font-semibold', bank && 'border-solid border-ok bg-ok-soft text-ok')}>{bank ? <Check className="size-6" /> : <BookOpen className="size-6 text-primary" />}{bank ? 'Bank passbook photo added' : 'Photo of the bank passbook'}{!bank && <Camera className="ml-auto size-5 text-muted-foreground" />}</button>
          </>}
          {n === 2 && <>
            <Ask t={`What does ${nm} grow?`}><div className="grid grid-cols-2 gap-3">{CROP.map((x, i) => <button key={x[0]} type="button" aria-pressed={c === i} onClick={() => setC(i)} className={cn('press focus-ring relative overflow-hidden rounded-xl border-2 text-left', c === i && 'border-primary')}><CropImage crop={x[0]} alt="" className="aspect-[5/3] size-auto w-full rounded-none" w={320} h={192} /><span className="block px-3 py-2.5 font-semibold">{x[0]}</span>{c === i && <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-primary text-white"><Check className="size-4" strokeWidth={3} /></span>}</button>)}</div></Ask>
            <Ask t="About how much?"><KgStepper size="xl" label="expected amount" value={amt} min={10} step={10} onChange={setAmt} /></Ask>
            <Ask t="Ready to harvest in"><div className="grid grid-cols-3 gap-2">{WHEN.map((x, i) => <Pick key={x[0]} on={w === i} onClick={() => setW(i)} className="text-[15px]">{x[0]}</Pick>)}</div></Ask>
            <Ask t="The field"><PhotoSlot className="w-1/2" shot={{ kind: 'load', crop: crop[0], label: 'Photo of the field' }} taken={field} onTake={() => setField(true)} onClear={() => setField(false)} /></Ask>
          </>}
          {n === 3 && <>
            <p className="text-lg font-semibold">Play it for {nm}</p>
            <button type="button" onClick={() => (on ? stopSpeaking() : speak('add', text[lang], lang))} className="press focus-ring flex items-start gap-4 rounded-2xl bg-leaf-soft p-5 text-left"><span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-white">{on ? <Pause className="size-7" /> : <Volume2 className="size-7" />}</span><span><span lang={['en', 'mr', 'hi'][lang]} className="block text-lg leading-snug font-semibold">{text[lang]}</span>{lang > 0 && <span className="mt-2 block text-sm text-muted-foreground">{text[0]}</span>}</span></button>
            <div className="flex items-center gap-4"><CropImage crop={crop[0]} className="size-20 rounded-xl" w={200} /><div><p className="text-lg font-semibold">{amt} kg of {low(crop[0])}</p><p className="text-muted-foreground">Ready {when[1]}</p></div></div>
          </>}
          {n === 4 && <div className="flex flex-col items-center gap-3 pt-10 text-center"><motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={base} className="grid size-20 place-items-center rounded-full bg-ok text-white"><Check className="size-10" strokeWidth={3} /></motion.span><h2 className="text-xl font-semibold">{nm} is added</h2><p className="text-muted-foreground">{amt} kg of {low(crop[0])} is in the harvest calendar. {nm} is asked about a week before pickup, {app ? 'in the app' : 'by phone call'}.</p><Button size="xl" variant="outline" className="mt-3 w-full" onClick={again}>Add another farm</Button></div>}
        </motion.div>
      </AnimatePresence>
    </StaffPage>
  )
}
