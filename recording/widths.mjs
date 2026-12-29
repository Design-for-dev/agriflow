// overflow, small text cut, broken pictures and console errors on every page at one width
import { chromium } from 'playwright'; import { ALL } from './pages.mjs'
const w = Number(process.argv[2]), base = process.argv[3] ?? 'http://localhost:5199/', b = await chromium.launch({ channel: 'chrome' }), out = [], phone = w < 700
async function run(list) {
  const c = await b.newContext({ viewport: { width: w, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage()
  let at = ''; p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.push(at + ' LOG ' + m.text().slice(0, 200)) }); p.on('pageerror', (e) => out.push(at + ' PAGE ' + e.message.slice(0, 200)))
  await p.goto(base)
  for (const x of list) { at = x; await p.goto(base + '#' + x); await p.waitForFunction(() => (document.querySelector('#root')?.innerText.replace(/Prototype|Home|Viewing as|Guided stories|Try a problem|Start again/g, '') ?? '').trim().length > 70, null, { timeout: 8000 }).catch(() => out.push(x + ' never loaded')); await p.waitForTimeout(500)
    const r = await p.evaluate(({ w, phone }) => { const R = []; const o = document.documentElement.scrollWidth - w; if (o > 1) R.push('overflows by ' + o + ' ' + [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > w + 1).slice(-3).map((e) => e.tagName + '.' + String(e.className).slice(0, 70)).join(' | '))
      if (document.body.innerText.trim().length < 60) R.push('almost empty')
      const seen = new Set()
      document.querySelectorAll('button,a[href],[role=radio],[role=switch],input,select').forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('[aria-label="Prototype controls"]')) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') return
        if (phone && r.height < 36 && cs.display !== 'inline') { const k = (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30); if (!seen.has(k)) { seen.add(k); R.push(`small tap ${Math.round(r.width)}x${Math.round(r.height)} "${k}"`) } } })
      document.querySelectorAll('button,h1,h2,h3').forEach((e) => { if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && e.clientWidth) R.push('cut "' + e.textContent.slice(0, 40) + '"') })
      return R }, { w, phone }); r.forEach((y) => out.push(x + ' ' + y)) }
  await c.close()
}
const n = 4, parts = Array.from({ length: n }, (_, i) => ALL.filter((_, j) => j % n === i)); await Promise.all(parts.map(run)); console.log(`== ${w}\n` + ([...new Set(out)].join('\n') || 'clean')); await b.close()
