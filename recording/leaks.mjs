// Who can see what: read every page of a role, before and after the stories have moved on
import { chromium } from 'playwright'; import { PAGES } from './pages.mjs'
const base = process.argv[2] ?? 'http://localhost:5199/', b = await chromium.launch({ channel: 'chrome' }), out = []
const price = [32, 24, 26, 28, 30, 18, 48, 40, 60]
async function scan(role, day) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto(base + '#/' + (role === 'coop' ? 'co-op' : role)); await p.waitForTimeout(700)
  if (day) { await p.locator('button[aria-label^="Story day"]').click(); await p.waitForTimeout(250); await p.locator(`[data-slot=popover-content] button:has-text("${day}")`).click(); await p.waitForTimeout(500) }
  for (const x of PAGES[role]) { await p.goto(base + '#' + x); await p.waitForTimeout(600)
    const t = await p.evaluate(() => [...document.querySelectorAll('#root *')].filter((e) => !e.closest('[aria-label="Prototype controls"],[data-sonner-toaster]') && !e.children.length).map((e) => e.textContent).join(' ¦ '))
    const hit = (re, why) => { const m = [...new Set([...t.matchAll(re)].map((m) => t.slice(Math.max(0, m.index - 45), m.index + 45).replace(/\n/g, ' ')))]; if (m.length) out.push(`${role} ${day ?? 'day 1'} ${x}: ${why}: ${m.slice(0, 3).join('  ||  ')}`) }
    if (role === 'staff') hit(/₹/g, 'price shown to staff')
    if (role === 'centre') { hit(/(buyer pays|co-op keeps|margin|loan|profit|contract)/gi, 'money word shown to centre'); hit(new RegExp(`₹(${price.join('|')}) a kg`, 'g'), 'maybe a buyer price') }
    if (role === 'farmer') { hit(/(buyer pays|co-op keeps|margin|loan|profit)/gi, 'money word shown to farmer'); hit(/(XYZ|Green Lane|CityFresh|FreshMart|Hilltop|Valley Grocers)/g, 'buyer name shown to farmer') }
    if (role === 'buyer') { hit(/(farmers? (is|are|gets?) paid|co-op keeps|margin|loan|profit)/gi, 'co-op money shown to buyer'); hit(/(Suresh|Lakshmi|Ravi|Anita|Mohan|Deepa|Kiran|George|Harish|Joseph|Farah)/g, 'person at the centre shown to buyer'); hit(/(FreshMart|CityFresh|Hilltop|Valley Grocers|Green Lane)/g, 'another buyer shown') }
  }
  await c.close()
}
const jobs = ['staff', 'centre', 'farmer', 'buyer'].flatMap((r) => [[r], [r, 'Thu 21 Jan'], [r, 'Fri 5 Feb']]); const n = 4
await Promise.all(Array.from({ length: n }, async (_, i) => { for (const [r, d] of jobs.filter((_, j) => j % n === i)) await scan(r, d).catch((e) => out.push(r + ' ' + d + ' ' + e.message.slice(0, 150))) })); console.log(out.join('\n') || 'nothing leaks'); await b.close()
