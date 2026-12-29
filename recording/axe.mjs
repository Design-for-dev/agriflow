import { chromium } from 'playwright'; import { ALL } from './pages.mjs'; import fs from 'fs'
const src = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8'), b = await chromium.launch({ channel: 'chrome' }), all = {}
async function run(list) { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto('http://localhost:5199/'); await p.evaluate(src)
  for (const x of list) { await p.goto('http://localhost:5199/#' + x); await p.waitForTimeout(900)
    const r = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'], resultTypes: ['violations'] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, h: v.nodes.slice(0, 2).map((n) => n.html.slice(0, 150) + ' :: ' + (n.any[0]?.message ?? '').slice(0, 140)) })))
    r.forEach((v) => { (all[v.id] ??= []).push(`${x} (${v.n}) ${v.h[0]}`) }) } await c.close() }
const n = 5; await Promise.all(Array.from({ length: n }, (_, i) => run(ALL.filter((_, j) => j % n === i))))
for (const [k, v] of Object.entries(all)) console.log(`\n## ${k}: ${v.length} pages\n` + v.slice(0, 9).join('\n')); if (!Object.keys(all).length) console.log('axe clean'); await b.close()
