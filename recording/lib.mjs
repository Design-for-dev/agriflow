import { chromium } from 'playwright'
export async function open({ w = 1440, h = 900, base = 'http://localhost:5199/' } = {}) {
  const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ viewport: { width: w, height: h }, ...(w < 600 ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage(); p.setDefaultTimeout(5000)
  const errs = []; p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 300)) }); p.on('pageerror', (e) => errs.push('PAGE ' + e.message.slice(0, 400)))
  await p.goto(base, { waitUntil: 'commit' })
  const H = {
    p, errs, go: async (x) => { await p.goto(base + '#' + x); await p.waitForTimeout(350) },
    click: async (t, n = 0) => { await p.locator(`button:has-text("${t}"):visible, a:has-text("${t}"):visible, label:has-text("${t}"):visible, [role=radio]:has-text("${t}"):visible`).nth(n).click(); await p.waitForTimeout(250) },
    exact: async (t, n = 0) => { await p.locator(`button:text-is("${t}"):visible`).nth(n).click(); await p.waitForTimeout(250) },
    dialog: async (t) => { await p.waitForTimeout(350); await p.locator(`[role=dialog] button:has-text("${t}"):visible`).first().click(); await p.waitForTimeout(400) },
    day: async (t) => { await p.locator('button[aria-label^="Story day"]').click(); await p.waitForTimeout(250); await p.locator(`[data-slot=popover-content] button:has-text("${t}")`).click(); await p.waitForTimeout(500) },
    shot: async (n, full = true) => { await p.waitForTimeout(500); const o = await p.evaluate((w) => document.documentElement.scrollWidth - w, w); if (o > 1) errs.push(n + ' overflows by ' + o); await p.screenshot({ path: `out/${n}.jpg`, type: 'jpeg', quality: 72, fullPage: full }) },
    text: async () => (await p.evaluate(() => document.querySelector('main')?.innerText ?? document.body.innerText)),
    has: async (t) => { const ok = (await p.evaluate(() => document.body.innerText)).includes(t); console.log((ok ? 'ok   ' : 'MISS ') + t); return ok },
    step: async (n, f) => { try { await f() } catch (e) { errs.push('STEP ' + n + ': ' + e.message.slice(0, 260)); await p.screenshot({ path: `out/fail-${n}.jpg`, type: 'jpeg', quality: 70 }) } },
    wait: (n) => p.waitForTimeout(n), done: async () => { console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await b.close() },
  }
  return H
}
