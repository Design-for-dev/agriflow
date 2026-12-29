import { useSyncExternalStore } from 'react'

const TAG = ['en-IN', 'mr-IN', 'hi-IN']
let playing = '', timer: ReturnType<typeof setTimeout> | undefined
const heard = new Set<() => void>()
const set = (id: string) => { playing = id; heard.forEach((f) => f()) }
/** Reads a message aloud with the voices on the device. The button pulses while it talks, even without sound. */
export function speak(id: string, text: string, lang: 0 | 1 | 2) {
  stopSpeaking(); set(id)
  timer = setTimeout(() => set(''), 1200 + text.length * 70)
  try {
    const say = text.replace(/₹([\d,]+)/g, ['$1 rupees', '$1 रुपये', '$1 रुपये'][lang])
    const u = new SpeechSynthesisUtterance(say); u.lang = TAG[lang]; u.rate = 0.92
    u.onend = () => { if (playing === id) { clearTimeout(timer); set('') } }
    speechSynthesis.speak(u)
  } catch { /* no voices on this device */ }
}
export function stopSpeaking() { clearTimeout(timer); if (playing) set(''); try { speechSynthesis.cancel() } catch { /* nothing to stop */ } }
export const usePlaying = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f) }, () => playing)
