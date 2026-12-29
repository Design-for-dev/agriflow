// press every button and radio on every page from a fresh start: something must change
import { chromium } from 'playwright'; import { PAGES } from './pages.mjs'
const part = process.argv[2].split(','), list = part.flatMap((r) => PAGES[r]).filter((_, i) => i % Number(process.argv[4] ?? 1) === Number(process.argv[3] ?? 0)), b = await chromium.launch({ channel: 'chrome' }), out = []; let n = 0
const SEL = 'button:not([disabled]):not([aria-label="Prototype controls"] *), a[href]:not([aria-label="Prototype controls"] *), [role=radio]:not(button):not([disabled])'
async function run(L) {
  for (const x of L) {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(4000); await c.route(/unsplash|fonts/, (r) => r.abort()); p.on('pageerror', (e) => out.push(x + ' PAGE ' + e.message.slice(0, 200)))
    const load = async () => { await p.goto('about:blank'); await p.goto('http://localhost:5198/#' + x, { waitUntil: 'commit' }); await p.waitForFunction(() => (document.querySelector('#root')?.innerText ?? '').length > 130, null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(220) }
    await load(); await p.evaluate(() => { sessionStorage.setItem('fresh', JSON.stringify({ ...localStorage })) })
    const total = await p.locator(SEL).count()
    for (let i = 0; i < Math.min(total, 40); i++) {
      if (i) { await p.evaluate(() => { const s = JSON.parse(sessionStorage.getItem('fresh') ?? '{}'); localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]) }); await load() }
      const e = p.locator(SEL).nth(i); if (!(await e.isVisible().catch(() => false))) continue
      const name = ((await e.getAttribute('aria-label')) || (await e.innerText()) || '').trim().replace(/\n/g, ' ').slice(0, 44), on = (await e.getAttribute('aria-checked')) === 'true' || (await e.getAttribute('aria-selected')) === 'true' || (await e.getAttribute('aria-pressed')) === 'true' || (await e.getAttribute('aria-current')) === 'page'
      const snap = () => p.evaluate(() => location.hash + '|' + document.body.innerHTML.replace(/style="[^"]*"/g, '') + '|' + JSON.stringify(localStorage).length + '|' + scrollY)
      const a = await snap(); try { await e.click() } catch (er) { out.push(`${x} BLOCKED "${name}" ${er.message.split('\n').find((l) => l.includes('intercepts'))?.slice(0, 120) ?? ''}`); continue }
      await p.waitForTimeout(200); n++; const z = await snap(); if (a === z && !on) out.push(`${x} NOTHING "${name}"`)
      if (/#\/$/.test(await p.evaluate(() => location.hash)) && x !== '/' && !/AgriFlow|Sign out|Back|Not you/i.test(name)) out.push(`${x} HOME "${name}"`)
    }
    await c.close()
  }
}
const k = 3; await Promise.all(Array.from({ length: k }, (_, i) => run(list.filter((_, j) => j % k === i)))); console.log(`== ${part} pressed ${n}\n` + ([...new Set(out)].join('\n') || 'all did something')); await b.close()
