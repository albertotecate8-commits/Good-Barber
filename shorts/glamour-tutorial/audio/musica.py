"""Música original para el tutorial de Glamour Studio (55 s, 110 BPM, Fa mayor): suave y alegre.
Ukulele (cuerda pulsada), glockenspiel con una melodía sencilla, bajo redondo, chasquidos y shaker suaves.
Uso: python3 musica.py → musica.wav"""
import wave
import numpy as np
from scipy.signal import lfilter

SR, DUR, BPM = 48000, 55.0, 110
B = 60 / BPM
N = int(DUR * SR)
rng = np.random.default_rng(5)


def tt(d): return np.arange(int(d * SR)) / SR
def m2f(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); return lfilter([1 - a], [1, -a], x)


L = np.zeros(N); R = np.zeros(N)
def put(x, t, g=1.0, p=0.0):
    i = int(round(t * SR)); n = min(len(x), N - i)
    if n > 0 and i >= 0: L[i:i + n] += x[:n] * g * (1 - p); R[i:i + n] += x[:n] * g * (1 + p)


def uke(m, d=0.9, v=0.4):  # Karplus-Strong: cuerda pulsada
    f = m2f(m); P = int(SR / f); n = int(d * SR)
    buf = rng.uniform(-1, 1, P); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % P]; buf[i % P] = 0.5 * (buf[i % P] + buf[(i + 1) % P]) * 0.996
    return lp(out, 4000) * np.minimum(1, (d - tt(d)) / 0.05) * v


def glock(m, v=0.25):
    t = tt(1.4); f = m2f(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    return x * np.minimum(1, t * 600) * v


def bass(m, d, v=0.35):
    t = tt(d); x = np.sin(2 * np.pi * m2f(m) * t); return x * np.minimum(1, t * 60) * np.exp(-t * 1.2) * np.minimum(1, (d - t) / 0.04) * v


def pad(ms, d, v=0.12):
    t = tt(d); x = sum(np.sin(2 * np.pi * m2f(m) * t) + 0.3 * np.sin(4 * np.pi * m2f(m) * t) for m in ms) / len(ms)
    return x * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.5) * v


def kick(v=0.45):
    t = tt(0.3); return np.sin(2 * np.pi * np.cumsum(55 + 60 * np.exp(-t * 30)) / SR) * np.exp(-t * 11) * v


def snap(v=0.22):
    t = tt(0.12); n = rng.standard_normal(len(t)); return lp(n - lp(n, 1500), 7000) * np.exp(-t * 50) * v


def shaker(v=0.06):
    t = tt(0.08); n = rng.standard_normal(len(t)); return (n - lp(n, 6000)) * np.sin(np.pi * t / 0.08) ** 2 * v


# Fa mayor: F – Dm – Bb – C (un acorde por compás de 4 tiempos)
CH = [[65, 69, 72], [62, 65, 69], [58, 62, 65], [60, 64, 67]]
ROOT = [41, 38, 34, 36]
MEL = [[77, 76, 74, 72], [74, 72, 69, 72], [70, 72, 74, 77], [76, 74, 72, None]]  # una nota por tiempo
bar_d = 4 * B
nbars = int(DUR / bar_d) + 1
for b in range(nbars):
    t0 = b * bar_d; c = CH[b % 4]
    if t0 >= DUR - 0.5: break
    put(pad(c, bar_d + 0.1), t0)
    for k in range(8):  # rasgueo de ukulele en corcheas (abajo-arriba)
        tk = t0 + k * B / 2
        if tk > DUR - 0.8: break
        for j, m in enumerate(c if k % 2 == 0 else c[::-1]):
            put(uke(m + (12 if k % 2 else 0), 0.8, 0.13 if k % 2 else 0.18), tk + j * 0.012, 1.0, -0.2 + 0.2 * j)
    if b >= 1:
        put(bass(ROOT[b % 4], bar_d * 0.95), t0)
        for k in range(4):
            tb = t0 + k * B
            if k in (0, 2): put(kick(), tb)
            if k in (1, 3): put(snap(), tb, 1.0, 0.2)
        for h in range(8): put(shaker(), t0 + h * B / 2 + B / 4, 1.0, -0.3)
    if b >= 2 and (b // 4) % 2 == 0:  # melodía de glockenspiel, en frases que entran y salen
        for k, m in enumerate(MEL[b % 4]):
            if m: put(glock(m), t0 + k * B, 1.0, 0.25)
put(pad([53, 57, 60, 65], 3.0, 0.2), DUR - 3.2)  # acorde final
x = np.stack([L, R], 1)
fi = int(0.6 * SR); x[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(1.6 * SR); x[-fo:] *= (np.linspace(1, 0, fo) ** 1.5)[:, None]
x = np.tanh(x / max(1e-6, np.abs(x).max()) * 1.1) * 0.85
with wave.open("musica.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
print("musica.wav", N / SR, "s")
