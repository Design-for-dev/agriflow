import type { Transition, Variants } from 'motion/react'

/** The only place timings live. The same values are CSS variables in index.css. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const
export const DUR = { tap: 0.1, quick: 0.16, base: 0.22, slow: 0.32 }

export const quick: Transition = { duration: DUR.quick, ease: EASE_OUT }
export const base: Transition = { duration: DUR.base, ease: EASE_OUT }
export const slow: Transition = { duration: DUR.slow, ease: EASE_OUT }
export const move: Transition = { duration: DUR.slow, ease: EASE_IN_OUT }

/** A route drawing itself on a map. The one longer movement in the app. */
export const draw: Transition = { duration: 0.5, ease: EASE_IN_OUT }

/** Page change: content fades and rises 6 px. The menu stays still. */
export const page: Variants = { from: { opacity: 0, y: 6 }, to: { opacity: 1, y: 0, transition: base } }
/** New message or answer: rises 8 px and fades in. */
export const arrive: Variants = { from: { opacity: 0, y: 8 }, to: { opacity: 1, y: 0, transition: base } }
/** Item handled: it leaves, and the others close the gap. */
export const leave = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: 'auto' }, exit: { opacity: 0, height: 0 }, transition: base }
/** Badge word and colour cross-fade, once. */
export const swap = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: quick }
