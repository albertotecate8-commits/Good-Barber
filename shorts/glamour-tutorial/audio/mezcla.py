"""Mezcla del tutorial de Glamour Studio: música (musica.py), efectos de Mixkit en cada toque del dedo
y, si existe voz/colocacion.json, la voz en off (la música baja cuando habla). -14 LUFS.
Uso: python3 mezcla.py [carpeta_de_voz] [salida.wav]   (por defecto: voz  mezcla.wav)"""
import json, os, subprocess, sys
import numpy as np

SR, DUR = 48000, 55.0
VOZ = sys.argv[1] if len(sys.argv) > 1 else "voz"
SALIDA = sys.argv[2] if len(sys.argv) > 2 else "mezcla.wav"


def leer(p):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)


def poner(dst, src, t0, g=1.0):
    i = int(round(t0 * SR)); n = min(len(src), len(dst) - i)
    if n > 0 and i >= 0: dst[i:i + n] += src[:n] * g


def leer_voz(p, objetivo=-18.0):
    """Cada frase se iguala a -18 LUFS (las de ElevenLabs llegan a ~-41) para que se oiga encima de la música."""
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", p, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])
    x = leer(p) * 10 ** ((objetivo - I) / 20)
    return x / max(1.0, np.abs(x).max() / 0.89)  # sin pasar de -1 dBFS


mus = leer("musica.wav")[: int(DUR * SR)]
voz = np.zeros_like(mus)
if os.path.exists(f"{VOZ}/colocacion.json"):
    for l in json.load(open(f"{VOZ}/colocacion.json")):
        poner(voz, leer_voz(f"{VOZ}/{l['archivo']}"), l["inicio"])
act = (np.convolve(np.abs(voz[:, 0]), np.ones(2400) / 2400, mode="same") > 0.004).astype(np.float32)
k = int(0.3 * SR); act = np.clip(np.convolve(act, np.ones(k) / k, mode="same") * 1.6, 0, 1)
duck = (1 - 0.65 * act)[:, None]
FX = {k: leer(f"sfx/{f}") for k, f in {"pop": "sfx-02-pop-largo.wav", "whoosh": "sfx-03-whoosh-aire.wav", "ding": "sfx-08-tono-notificacion.wav", "swipe": "sfx-07-swipe-rapido.wav"}.items()}
PICO = {k: np.argmax(np.abs(v).max(1)) / SR for k, v in FX.items()}
TOQUES = [3.6, 5.35, 7.3, 12.6, 15.25, 16.25, 17.25, 23.0, 25.4, 27.0, 28.4, 33.2, 34.0, 34.9, 38.0, 43.0, 44.6, 47.5]
EVENTOS = [(0.3, "ding", 0.25), (2.7, "swipe", 0.3), (8.1, "swipe", 0.3), (12.95, "whoosh", 0.35), (22.1, "swipe", 0.25), (32.1, "swipe", 0.25),
           (38.25, "whoosh", 0.35), (39.05, "ding", 0.5), (43.25, "whoosh", 0.3), (44.95, "swipe", 0.3), (51.9, "whoosh", 0.35), (52.1, "ding", 0.3)] + [(t, "pop", 0.32) for t in TOQUES]
sfx = np.zeros_like(mus)
for t, kk, g in EVENTOS:
    poner(sfx, FX[kk] / max(1e-6, np.abs(FX[kk]).max()), t - PICO[kk], g)
mix = mus * 0.6 * duck + voz * 1.0 + sfx * 0.3
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "/tmp/gl_mix.wav"], input=mix.astype(np.float32).tobytes(), check=True)


def medir(f):
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1]), r


I, _ = medir("/tmp/gl_mix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/gl_mix.wav", "-af", f"volume={-14.0 - I:.2f}dB,alimiter=limit=0.87:level=disabled", SALIDA], check=True)
I, r = medir(SALIDA)
print("\n".join(l for l in r.splitlines()[-12:] if "I:" in l or "Peak" in l))
