"""Writes src/presentation/clips.ts from public/clips/*.json. Run it from the app folder after recording."""
import json, glob
o = {}
for f in sorted(glob.glob('public/clips/*.json')):
    d = json.load(open(f))
    o[f.split('/')[-1][:-5]] = {'d': d['d'], **({'phone': True} if d['phone'] else {}), 'caps': [[round(c['t'], 2), c['text']] for c in d['caps']]}
s = "/** Length and captions of every recorded clip. Written by recording/manifest.py. */\nexport interface Clip { d: number; phone?: boolean; caps: [number, string][] }\nexport const CLIPS: Record<string, Clip> = {\n"
for k, v in o.items():
    s += f"  {k}: {json.dumps(v, ensure_ascii=False)},\n"
open('src/presentation/clips.ts', 'w').write(s + "}\n")
