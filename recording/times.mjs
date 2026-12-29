// Writes when each scene, and each caption in its clip, begins. The voice is placed with it.   node recording/times.mjs <out.json>
import { rolldown } from 'rolldown'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { pathToFileURL } from 'url'
const app = path.resolve(import.meta.dirname, '..'), tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'agri-')), 's.mjs')
const b = await rolldown({ input: path.join(app, 'src/presentation/script.ts'), resolve: { alias: { '@': path.join(app, 'src') } }, platform: 'node' })
await b.write({ file: tmp, format: 'esm' })
const { SHORT, FULL, CLIPS, starts, total } = await import(pathToFileURL(tmp).href)
const out = (l) => { const at = starts(l); return l.map((s, i) => { const p = s.kind === 'problem', a = { p: 0.4 }; if (s.clip) CLIPS[s.clip].caps.forEach(([t], k) => { a[`c${k}`] = s.clipAt + t }); if (p) { a.m = s.beats[2]; if (s.beats[4]) a.x = s.beats[4] } return { key: s.key, at: at[i], d: s.d, a } }) }
fs.writeFileSync(process.argv[2], JSON.stringify({ short: out(SHORT), full: out(FULL) }))
for (const [n, l] of [['short', SHORT], ['full', FULL]]) console.log(n, l.length, 'scenes', total(l).toFixed(2), 's')
