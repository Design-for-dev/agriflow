// Records the walkthrough as a 1080p film, in real time, straight into ffmpeg.
// node export.mjs <out.mp4> <from> <to> [short]   scene numbers, `to` not included. Needs the built app on port 5198.
import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs'; import crypto from 'crypto'
const [out, from, to, v] = process.argv.slice(2), FPS = 30
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--disable-features=CalculateNativeWinOcclusion'] })
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } }), p = await ctx.newPage()
fs.mkdirSync('cache', { recursive: true })
await ctx.route(/images\.unsplash\.com/, async (r) => { const u = r.request().url(), f = 'cache/' + crypto.createHash('md5').update(u).digest('hex'); if (!fs.existsSync(f)) { let x; for (let i = 0; i < 8; i++) { x = await fetch(u); if (x.ok) break; await new Promise((r) => setTimeout(r, 1500 * (i + 1))) } if (!x.ok) console.log('PHOTO MISSING', x.status, u); fs.writeFileSync(f, Buffer.from(await x.arrayBuffer())) } await r.fulfill({ body: fs.readFileSync(f), contentType: 'image/jpeg' }) })
await p.goto(`http://localhost:5198/#/presentation?export=1&from=${from}&to=${to}${v ? '&v=short' : ''}`)
await p.waitForFunction(() => window.__ready); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '*{cursor:none!important}' }); await p.waitForTimeout(2500)
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1920:1080:in_range=full:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-g', '60', out], { stdio: ['pipe', 'inherit', 'inherit'] })
const cdp = await ctx.newCDPSession(p); let t0 = 0, n = 0, last = null, got = 0, seen = 0
const fill = (t) => { while (last && n / FPS < t) { ff.stdin.write(last); n++ } }
cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); const t = f.metadata.timestamp; if (t0) { fill(t - t0); got++ } last = Buffer.from(f.data, 'base64'); seen = t })
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 }); await p.waitForTimeout(300)
t0 = Date.now() / 1000; await p.evaluate(() => { window.__go = true })
await p.waitForFunction(() => window.__done, null, { timeout: 0, polling: 100 }); const end = Date.now() / 1000 - t0; fill(end); await cdp.send('Page.stopScreencast'); ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close()
console.log(out, `${end.toFixed(1)} s, ${(got / end).toFixed(1)} new frames a second`)
