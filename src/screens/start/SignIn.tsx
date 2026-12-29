import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { ROLES } from '@/components/agri/demo'
import { Mark } from '@/components/agri/shell'
import { signIn } from '@/store/store'
import { arrive } from '@/lib/motion'

/** Demo only. Nothing is sent, and any six digits work. */
export default function SignIn() {
  const { role } = useParams(), go = useNavigate(), r = ROLES.find((x) => x.id === role) ?? ROLES[0]
  const [step, set] = useState<1 | 2>(1), [phone, setPhone] = useState('00000 00000'), [code, setCode] = useState('')
  const enterApp = () => { signIn(r.id); void go(r.path) }
  return (
    <main id="main" className="grid min-h-[calc(100svh-var(--demo-h))] place-items-center bg-sidebar px-5">
      <motion.form key={step} variants={arrive} initial="from" animate="to" onSubmit={(e) => { e.preventDefault(); if (step === 1) { set(2); setTimeout(() => setCode('135790'), 700) } else enterApp() }} className="w-full max-w-sm rounded-2xl border bg-card p-7">
        <Mark className="size-11" />
        {step === 1 ? <><h1 className="mt-5 text-2xl font-semibold">Sign in to AgriFlow</h1><label htmlFor="ph" className="mt-5 block text-sm font-semibold">Phone number</label><Input id="ph" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 h-12 text-base" /><Button type="submit" size="lg" className="mt-4 w-full" disabled={phone.replace(/\D/g, '').length < 10}>Send me a code</Button></>
          : <><h1 className="mt-5 text-2xl font-semibold">Enter the code</h1><p className="mt-1 text-muted-foreground">We sent six digits to {phone}.</p><div className="mt-5"><InputOTP maxLength={6} value={code} onChange={setCode} autoFocus aria-label="Six digit code"><InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="size-12 text-lg" />)}</InputOTPGroup></InputOTP></div><Button type="submit" size="lg" className="mt-5 w-full" disabled={code.length < 6}>Continue as {r.who}</Button><Button variant="ghost" className="mt-1 w-full" onClick={() => { set(1); setCode('') }}>Change the number</Button></>}
        <p className="mt-5 text-sm text-muted-foreground">This is a demo. No message is sent, and the code fills itself in.</p>
      </motion.form>
    </main>
  )
}
