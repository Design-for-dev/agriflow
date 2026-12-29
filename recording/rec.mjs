// Drives the real prototype and records it: visible pointer, zoom, captions
import { chromium } from 'playwright'; import fs from 'fs'; import { execFileSync } from 'child_process'
const BASE = 'http://localhost:5198/', S = 1.5
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
export const wait = (n) => new Promise((r) => setTimeout(r, n))
let browser
export const start = async () => (browser ??= await chromium.launch({ channel: 'chrome', args: ['--disable-features=CalculateNativeWinOcclusion', '--autoplay-policy=no-user-gesture-required'] }))
export const stop = async () => { await browser?.close(); browser = undefined }
import crypto from 'crypto'
const pics = async (ctx) => ctx.route(/images\.unsplash\.com/, async (r) => { const u = r.request().url(), f = 'cache/' + crypto.createHash('md5').update(u).digest('hex'); try { if (!fs.existsSync(f + '.t')) { const x = await fetch(u); if (!x.ok) throw new Error(x.status); const body = Buffer.from(await x.arrayBuffer()); fs.writeFileSync(f, body); fs.writeFileSync(f + '.t', x.headers.get('content-type') ?? 'image/jpeg') } await r.fulfill({ body: fs.readFileSync(f), contentType: fs.readFileSync(f + '.t', 'utf8') }) } catch (e) { console.log('pic', u.slice(28, 60), e.message.slice(0, 80)); await r.continue().catch(() => {}) } })
const POINTER = (phone) => { const d = document.createElement('div'); d.id = 'ptr'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform;transform:translate(-80px,-80px)'
  d.innerHTML = phone ? '<div class="dot" style="width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:99px;background:rgba(30,40,34,.28);border:2px solid rgba(255,255,255,.9);box-shadow:0 1px 6px rgba(0,0,0,.35);transition:transform .14s"></div>' : '<div class="dot" style="position:absolute;width:46px;height:46px;margin:-21px 0 0 -20px;border-radius:99px;background:rgba(38,118,66,.32);transform:scale(0);transition:transform .16s"></div><svg width="28" height="34" viewBox="0 0 28 34" style="position:relative;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))"><path d="M3 2l0 23.5 6.2-5.6 4.3 10 4.4-1.9-4.3-9.8 8.4-.6z" fill="#16231b" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>'
  document.documentElement.append(d); const s = document.createElement('style'); s.textContent = '[aria-label="Prototype controls"]{display:none!important}:root{--demo-h:0px!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}*{cursor:none!important}'; document.head.append(s)
  window.__ptr = (x, y) => { d.style.transform = `translate(${x}px,${y}px)` }; window.__press = (on) => { d.querySelector('.dot').style.transform = phone ? (on ? 'scale(.74)' : 'scale(1)') : (on ? 'scale(1)' : 'scale(0)') } }
export async function clip(name, { phone = false, state = 'fresh', path, w, h, at, prep } = {}) {
  await start(); const W = w ?? (phone ? 390 : 1280), H = h ?? (phone ? 704 : 800), K = phone ? 2 : S
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: K, ...(phone ? { hasTouch: true } : {}) }), p = await ctx.newPage(); p.setDefaultTimeout(6000); await pics(ctx)
  await p.goto(BASE, { waitUntil: 'commit' }); if (state !== 'fresh') { const d = JSON.parse(fs.readFileSync(`state/${state}.json`)); await p.evaluate((d) => { for (const k in d) localStorage.setItem(k, d[k]) }, d) } else await p.evaluate(() => localStorage.clear())
  const dir = `frames/${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
  const put = async (st) => { const d = st === 'fresh' ? {} : JSON.parse(fs.readFileSync(`state/${st}.json`)); await p.evaluate((d) => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]) }, d) }
  const load = async (x) => { await p.goto('about:blank'); await p.goto(BASE + '#' + x, { waitUntil: 'load' }); await p.evaluate(POINTER, phone); await p.waitForTimeout(900); await p.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete && i.getBoundingClientRect().top < innerHeight * 2).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3500) })))); await p.waitForTimeout(350) }
  await load(path); if (prep) await prep(p)
  const cdp = await ctx.newCDPSession(p), frames = [], zooms = [], caps = []; let on = false, t0 = 0, lost = 0, off = 0, k = 0, cur = at ?? [W * 0.62, H * 0.7]
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (!on) return; const file = `${dir}/${String(k++).padStart(5, '0')}.jpg`; fs.writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push([file, f.metadata.timestamp * 1000 - lost]) })
  const now = () => (Date.now() - t0 - lost) / 1000
  const cast = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: W * K, maxHeight: H * K, everyNthFrame: 1 })
  await p.evaluate(([x, y]) => window.__ptr(x, y), cur); t0 = Date.now(); on = true; await cast(); await wait(60)
  const C = {
    p, wait, now, ctx,
    loc: (t, n = 0) => (typeof t !== 'string' ? t : /^(css=|\[|main|#|\.)/.test(t) ? p.locator(t).nth(n) : p.locator(`button:has-text("${t}"):visible, a:has-text("${t}"):visible, label:has-text("${t}"):visible, [role=radio]:has-text("${t}"):visible, [role=menuitem]:has-text("${t}"):visible`).nth(n)),
    say: (text) => { caps.push({ t: Math.max(0, +(now() - 0.05).toFixed(2)), text }) },
    hold: (ms) => wait(ms),
    move: async (x, y, ms) => { const [a, b] = cur, dist = Math.hypot(x - a, y - b), T = ms ?? Math.min(850, 260 + dist * 0.75), s = Date.now(); let q = 0; while (q < 1) { q = Math.min(1, (Date.now() - s) / T); const e = ease(q), X = a + (x - a) * e, Y = b + (y - b) * e - Math.sin(q * Math.PI) * dist * 0.04; cur = [X, Y]; await p.evaluate(([x, y]) => window.__ptr(x, y), cur); if (!phone) await p.mouse.move(X, Y); await wait(6) } },
    see: async (l, pad = 0.5) => { const y = await l.evaluate((e, pad) => { const r = e.getBoundingClientRect(); let q = e.parentElement; while (q && !(/(auto|scroll)/.test(getComputedStyle(q).overflowY) && q.scrollHeight > q.clientHeight + 4)) q = q.parentElement; const box = q ? q.getBoundingClientRect() : { top: 0, height: innerHeight }; if (r.top > box.top + 70 && r.bottom < box.top + box.height - 90) return 0; const by = r.top + r.height / 2 - box.top - box.height * pad, T = Math.min(900, 350 + Math.abs(by) * 0.6), o = q ?? document.scrollingElement, from = o.scrollTop, s = performance.now(); return new Promise((done) => { const f = (n) => { const x = Math.min(1, (n - s) / T), e = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; o.scrollTop = from + by * e; x < 1 ? requestAnimationFrame(f) : done(1) }; requestAnimationFrame(f) }) }, pad); if (y) await wait(180) },
    to: async (t, n = 0) => { const l = C.loc(t, n); await l.waitFor({ state: 'visible' }); await C.see(l); const r = await l.boundingBox(); await C.move(r.x + Math.min(r.width / 2, r.width - 18), r.y + r.height * 0.56); return l },
    tap: async (t, n = 0, { after = 550, pre = 160 } = {}) => { const l = await C.to(t, n); await wait(pre); await p.evaluate(() => window.__press(true)); await wait(110); if (phone) await l.click({ force: true }); else { await p.mouse.down(); await wait(50); await p.mouse.up() } await wait(90); await p.evaluate(() => window.__press(false)).catch(() => {}); await wait(after) },
    type: async (t, text, n = 0) => { await C.tap(t, n, { after: 150 }); for (const ch of text) { await p.keyboard.type(ch); await wait(45 + Math.random() * 40) } await wait(250) },
    scroll: async (by, ms = 900) => { await p.evaluate(([by, T]) => new Promise((done) => { const m = [...document.querySelectorAll('*')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > innerHeight * 0.4 && e.closest(innerWidth > 800 ? '[role=dialog]' : 'main,[role=dialog]')) ?? document.scrollingElement, from = m.scrollTop, s = performance.now(); const f = (n) => { const x = Math.min(1, (n - s) / T), e = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; m.scrollTop = from + by * e; x < 1 ? requestAnimationFrame(f) : done(1) }; requestAnimationFrame(f) }), [by, ms]); await wait(120) },
    zoom: async (t, s = 1.5, n = 0) => { let x, y; if (Array.isArray(t)) [x, y] = t; else { const r = await C.loc(t, n).boundingBox(); x = (r.x + r.width / 2) / W; y = (r.y + r.height / 2) / H } zooms.push({ t: now(), x, y, s }); await wait(750) },
    out: async () => { zooms.push({ t: now(), x: 0.5, y: 0.5, s: 1 }); await wait(700) },
    cut: async (f) => { const s = Date.now(); await wait(60); on = false; await cdp.send('Page.stopScreencast'); if (typeof f === 'string') await load(f); else if (Array.isArray(f)) { await p.goto(BASE, { waitUntil: 'commit' }); await wait(300); await put(f[0]); await load(f[1]); if (f[2]) await f[2](p) } else await f(p, load); await p.evaluate(([x, y]) => window.__ptr?.(x, y), cur); await wait(120); lost += Date.now() - s; on = true; await cast(); await wait(60) },
    end: async (tail = 900) => { await wait(tail); on = false; const D = +now().toFixed(2); await cdp.send('Page.stopScreencast').catch(() => {}); await ctx.close(); bake(name, dir, frames, t0, D, zooms, W * K, H * K); return { d: D, w: W, h: H, phone, caps, frames: frames.length } },
  }
  return C
}
function bake(name, dir, frames, t0, D, zooms, w, h) {
  const F = frames.map(([f, t]) => [f, Math.max(0, (t - t0) / 1000)]); F[0][1] = 0
  fs.writeFileSync(`${dir}/list.txt`, F.map(([f, t], i) => `file '${f.split('/').pop()}'\nduration ${Math.max(0.001, (F[i + 1]?.[1] ?? D) - t).toFixed(4)}`).join('\n') + `\nfile '${F.at(-1)[0].split('/').pop()}'\n`)
  const lerp = (key, dflt) => { let e = String(dflt), prev = dflt; for (const z of zooms) { const v = key === 's' ? z.s : z[key], T = 0.75, q = `clip((in_time-${z.t.toFixed(3)})/${T},0,1)`, m = `(if(lt(${q},0.5),4*pow(${q},3),1-pow(-2*${q}+2,3)/2))`; e = `(${e}+(${(v - prev).toFixed(4)})*${m})`; prev = v } return e }
  const Z = lerp('s', 1), X = lerp('x', 0.5), Y = lerp('y', 0.5), ow = w >= 1000 ? 1600 : w, oh = Math.round((ow * h) / w / 2) * 2
  const vf = zooms.length ? `fps=30,zoompan=z='${Z}':x='clip(iw*${X}-iw/zoom/2,0,iw-iw/zoom)':y='clip(ih*${Y}-ih/zoom/2,0,ih-ih/zoom)':d=1:fps=30:s=${ow}x${oh}` : `fps=30,scale=${ow}:${oh}:flags=lanczos`
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-vf', vf, '-t', String(D), '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-g', '30', `out/${name}.mp4`])
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `out/${name}.mp4`, '-frames:v', '1', '-q:v', '4', `out/${name}.jpg`])
}
