export const inr = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
export const kg = (n: number) => n.toLocaleString('en-IN') + ' kg'
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MOL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** Days are counted from 1 Jan 2027, so 22 is Fri 22 Jan and 36 is Fri 5 Feb. */
export const asDate = (d: number) => new Date(2027, 0, d)
export const fromDate = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5) + 1
export const day = (d: number) => { const t = asDate(d); return `${WD[t.getDay()]} ${t.getDate()} ${MO[t.getMonth()]}` }
export const dayLong = (d: number) => { const t = asDate(d); return `${WDL[t.getDay()]} ${t.getDate()} ${MOL[t.getMonth()]}` }
export const dayShort = (d: number) => { const t = asDate(d); return `${t.getDate()} ${MO[t.getMonth()]}` }
export const weekday = (d: number) => WD[asDate(d).getDay()]
/** Harvests are always a range. */
export const range = (a: number, b: number) => {
  const x = asDate(a), y = asDate(b)
  return x.getMonth() === y.getMonth() ? `${x.getDate()} to ${y.getDate()} ${MO[y.getMonth()]}` : `${dayShort(a)} to ${dayShort(b)}`
}
export const rel = (d: number, today: number) => (d === today ? 'Today' : d === today + 1 ? 'Tomorrow' : d === today - 1 ? 'Yesterday' : day(d))
export const clock = (m: number) => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}` }
export const and = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1])
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
/** One sentence from a list of checks: “White, firm, no brown spots”. */
export const list = (a: string[]) => a.map((x, i) => (i ? low(x) : x)).join(', ')
export const low = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s)
/** FreshMart Grocers’ contract, A.Mart’s contract. */
export const own = (s: string) => s + (s.endsWith('s') ? '’' : '’s')
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const sum = (a: Iterable<number>) => { let t = 0; for (const x of a) t += x; return t }
