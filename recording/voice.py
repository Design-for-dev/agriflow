"""Speaks a narration file with Kokoro, the local voice model VoiceMode uses, and lines each part up with its scene.
python voice.py narration-short.json out.wav [voice]     Needs mlx-audio and misaki[en]. Nothing is sent online once the model is downloaded."""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
from huggingface_hub import hf_hub_download, snapshot_download
from mlx_audio.tts.utils import load_model

MODEL, RATE = 'mlx-community/Kokoro-82M-bf16', 24000
# Names the model doesn't know, written as sounds
NAMES = {'AgriFlow': 'ˈæɡɹiflˌO', 'Suresh': 'sˌuɹˈɛʃ', 'Farah': 'fˈɑɹə', 'Arun': 'əɹˈun', 'Meera': 'mˈɪɹə'}
SLOW, FAST = 0.94, 1.14

def sounds(t):
    return re.sub('|'.join(NAMES), lambda m: f'[{m[0]}](/{NAMES[m[0]]}/)', t)

def speak(model, text, voice, speed=1.0):
    a = np.concatenate([np.array(r.audio, dtype=np.float32).flatten() for r in model.generate(text=sounds(text), voice=voice, speed=speed, lang_code='b' if Path(voice).name[0] == 'b' else 'a')])
    loud = np.where(np.abs(a) > 0.01)[0]                                   # trim the silence at both ends
    a = a[max(0, loud[0] - 720): loud[-1] + 2400].copy()
    n = 240; a[:n] *= np.linspace(0, 1, n); a[-n * 4:] *= np.linspace(1, 0, n * 4)
    return a

if __name__ == '__main__':
    src, out, voice = sys.argv[1], sys.argv[2], (sys.argv[3:] or ['af_heart'])[0]
    parts = json.load(open(src))
    # only the model and one voice, not all 54
    model = load_model(Path(snapshot_download(MODEL, token=False, allow_patterns=['config.json', '*.safetensors'], ignore_patterns=['voices/*'])))
    voice = hf_hub_download(MODEL, f'voices/{voice}.safetensors', token=False)
    track, report = np.zeros(int((parts[-1]['end'] + 1) * RATE), np.float32), []
    for p in parts:
        room = p['end'] - p['at']; a = speak(model, p['text'], voice, SLOW); speed = SLOW
        if len(a) / RATE > room:                                          # too long for its scene: speak a little faster
            speed = min(FAST, SLOW * len(a) / RATE / room * 1.02); a = speak(model, p['text'], voice, speed)
        i = int(p['at'] * RATE); a = a[: len(track) - i]; track[i: i + len(a)] += a
        report.append({'id': p['id'], 'at': p['at'], 'stop': round(p['at'] + len(a) / RATE, 2), 'end': p['end'], 'speed': round(speed, 2)})
        print(p['id'], f"{len(a) / RATE:5.2f}s of {room:5.2f}s", f'speed {speed:.2f}', 'TOO LONG' if len(a) / RATE > room + 0.05 else '', flush=True)
    sf.write(out, track, RATE); json.dump(report, open(out.replace('.wav', '.json'), 'w'), indent=1)
