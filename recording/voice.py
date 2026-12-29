"""Speaks words.json with Kokoro, the local voice model VoiceMode uses, and lines each part up with its scene and its captions.
python voice.py <short|full> times.json out.wav [voice]     times.json comes from times.mjs. Needs mlx-audio and misaki[en]. Nothing is sent online once the model is downloaded."""
import hashlib, json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
from huggingface_hub import hf_hub_download, snapshot_download
from mlx_audio.tts.utils import load_model

MODEL, RATE = 'mlx-community/Kokoro-82M-bf16', 24000
# Names the model doesn't know, written as sounds
NAMES = {'AgriFlow': 'ˈæɡɹiflˌO', 'Suresh': 'sˌuɹˈɛʃ', 'Farah': 'fˈɑɹə', 'Arun': 'əɹˈun', 'Meera': 'mˈɪɹə', 'A.Mart': 'ˈA mˌɑɹt', 'Lakshmi': 'lˈʌkʃmi'}
SPEEDS, GAP = (0.94, 0.98, 1.02, 1.06, 1.10, 1.14), 0.28

def sounds(t):
    return re.sub('|'.join(map(re.escape, NAMES)), lambda m: f'[{m[0]}](/{NAMES[m[0]]}/)', t)

def speak(model, text, voice, speed):
    a = np.concatenate([np.array(r.audio, dtype=np.float32).flatten() for r in model.generate(text=sounds(text), voice=voice, speed=speed, lang_code='b' if Path(voice).name[0] == 'b' else 'a')])
    loud = np.where(np.abs(a) > 0.01)[0]                                   # trim the silence at both ends
    a = a[max(0, loud[0] - 720): loud[-1] + 2400].copy()
    n = 240; a[:n] *= np.linspace(0, 1, n); a[-n * 4:] *= np.linspace(1, 0, n * 4)
    return a

def place(want, size, speed, room):
    """When each line starts: with its caption, or as soon as the line before it is done."""
    at, t = [], 0
    for w, n in zip(want, size):
        t = max(w, t); at.append(t); t += n * SPEEDS[0] / speed + GAP
    over = t - GAP - room
    if over > 0:                                                           # the last lines may start a little before their captions
        t = room
        for i in range(len(at) - 1, -1, -1):
            n = size[i] * SPEEDS[0] / speed; at[i] = min(at[i], t - n); t = at[i] - GAP
    return at, max((w - a for w, a in zip(want, at)), default=0), max((a - w for w, a in zip(want, at)), default=0)

if __name__ == '__main__':
    which, times, out, voice = sys.argv[1], json.load(open(sys.argv[2]))[sys.argv[1]], sys.argv[3], (sys.argv[4:] or ['af_heart'])[0]
    words, name, keep = json.load(open(Path(__file__).with_name('words.json'))), voice, Path(out).with_suffix('.parts'); keep.mkdir(exist_ok=True)
    # only the model and one voice, not all 54
    model = load_model(Path(snapshot_download(MODEL, token=False, allow_patterns=['config.json', '*.safetensors'], ignore_patterns=['voices/*'])))
    voice = hf_hub_download(MODEL, f'voices/{voice}.safetensors', token=False)
    def say(text, speed):                                                   # each line is spoken once, and kept
        f = keep / (hashlib.md5(f'{name}{speed}{sounds(text)}'.encode()).hexdigest() + '.npy')
        if not f.exists(): np.save(f, speak(model, text, voice, speed))
        return np.load(f)
    track, report = np.zeros(int((times[-1]['at'] + times[-1]['d']) * RATE) + 1, np.float32), []
    for s in times:
        lines = (which == 'short' and words.get(s['key'] + ' short')) or words.get(s['key'])
        if not lines: print(s['key'], 'NO WORDS'); continue
        want, room = [s['a'][a] if isinstance(a, str) else a for a, _ in lines], s['d'] - 0.2
        size = [len(say(t, SPEEDS[0])) / RATE for _, t in lines]
        for speed in SPEEDS:
            at, early, lag = place(want, size, speed, room)
            if early < 0.9 and lag < 1.3 and at[0] >= 0: break
        for k, (a, (_, t)) in enumerate(zip(at, lines)):
            x = say(t, speed); i = int(max(0, s['at'] + a) * RATE); x = x[: len(track) - i]; track[i: i + len(x)] += x
            report.append({'id': f"{s['key']}-{k}", 'at': round(s['at'] + a, 2), 'end': round(s['at'] + a + len(x) / RATE, 2), 'text': t})
        print(f"{s['key']:9} {s['d']:5.1f}s speed {speed:.2f} early {early:4.1f} late {lag:4.1f}", '' if early < 0.9 and lag < 1.3 and at[0] >= 0 else 'TOO LONG', flush=True)
    sf.write(out, track, RATE); json.dump(report, open(Path(__file__).with_name(f'narration-{which}.json'), 'w'), indent=1, ensure_ascii=False)
