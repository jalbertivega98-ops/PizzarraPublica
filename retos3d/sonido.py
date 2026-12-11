#!/usr/bin/env python3
"""sonido.py <timeline.json> <salida.wav> — sonido 100 % sintetizado y sincronizado con los eventos del reto.
Sin música, sin golpes de dibujos animados: cuchillo, tabla, zumo, cubitos cayendo, prensa, crujidos.
Eventos: cut (axis, rate), land, collapse, press (hum continuo), crack, burst, frag (fragmento que cae)."""
import sys, json
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
tl = json.load(open(sys.argv[1])); out = sys.argv[2]
dur = tl['dur'] + 0.3; ev = tl['events']
n = int(dur * SR); L = np.zeros(n); Rr = np.zeros(n)
rng = np.random.default_rng(7)

def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def env(m, a, d):
    t = np.arange(m) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d); return e
def add(sig, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= n or i < 0: return
    m = min(len(sig), n - i); L[i:i + m] += sig[:m] * g * (1 - pan) ** 0.5; Rr[i:i + m] += sig[:m] * g * (1 + pan) ** 0.5

def chop(k):
    m = int(0.25 * SR); t = np.arange(m) / SR; w = rng.standard_normal(m); f = 1 + (rng.random() - 0.5) * 0.2
    crunch = bp(w, 1500 * f, 6500 * f) * env(m, 0.002, 0.035) * 0.5
    squish = lp(rng.standard_normal(m), 900 * f) * env(m, 0.006, 0.07) * 0.9
    knock = sum(a * np.sin(2 * np.pi * fr * f * t) * np.exp(-t / d) for fr, a, d in [(185, 0.6, 0.06), (410, 0.35, 0.035), (930, 0.15, 0.012)])
    knock = knock * np.minimum(1, t / 0.0008)
    return crunch + squish + knock * 0.7
CHOPS = [chop(k) for k in range(12)]
def tick():
    m = int(0.05 * SR); w = rng.standard_normal(m); f = 0.8 + rng.random() * 0.5
    return bp(w, 2000 * f, 7000 * f) * env(m, 0.0005, 0.006) * 0.6 + bp(rng.standard_normal(m), 350 * f, 1300 * f) * env(m, 0.002, 0.02) * 0.8
TICKS = [tick() for _ in range(16)]
def crack():
    m = int(0.12 * SR); w = rng.standard_normal(m)
    return (hp(w, 1800) * env(m, 0.0003, 0.012) + bp(w, 300, 1500) * env(m, 0.001, 0.03) * 0.6)
CRACKS = [crack() for _ in range(10)]

cuts = [e for e in ev if e['type'] == 'cut']
for e in cuts:
    r = max(e.get('rate', 1), 0.5); g = 0.55 / np.sqrt(max(1.0, r / 4))
    add(CHOPS[rng.integers(12)], e['t'], g, pan=(rng.random() - 0.5) * 0.3)
# zumbido de la máquina cuando el ritmo supera ~25 cortes/s (los golpes se funden en un rugido)
if cuts:
    t = np.arange(n) / SR; rate = np.interp(t, [c['t'] for c in cuts], [c['rate'] for c in cuts], left=0, right=0)
    tend = cuts[-1]['t']; rate[t > tend + 0.05] = 0
    lvl = np.clip((rate - 20) / 250, 0, 1) ** 0.7 * 0.22
    whir = bp(rng.standard_normal(n), 250, 2600) * lvl
    L += whir; Rr += whir
    # tensión: tono grave que sube muy suave durante los cortes
    tt = np.clip(t / tend, 0, 1); ph = np.cumsum(2 * np.pi * (48 + 40 * tt ** 2) / SR)
    dr = (np.sin(ph) + 0.4 * np.sin(2 * ph)) * 0.045 * np.clip(t / 2, 0, 1) * (t < tend + 0.3) * np.clip((tend + 0.3 - t) / 0.3, 0, 1)
    L += dr; Rr += dr

for e in ev:
    ty = e['type']
    if ty == 'land': add(TICKS[rng.integers(16)], e['t'], 0.05 + 0.05 * rng.random(), pan=(rng.random() - 0.5) * 1.2)
    elif ty == 'frag': add(TICKS[rng.integers(16)], e['t'], e.get('g', 0.12) * (0.6 + 0.6 * rng.random()), pan=(rng.random() - 0.5) * 1.2)
    elif ty == 'crack': add(CRACKS[rng.integers(10)], e['t'], e.get('g', 0.4), pan=(rng.random() - 0.5) * 0.6)
    elif ty == 'collapse':
        m = int(0.9 * SR); s = rng.standard_normal(m); tt = np.arange(m) / SR
        sw = lp(s, 1800) * np.sin(np.pi * np.clip(tt / 0.9, 0, 1)) ** 2 * 0.18; add(sw, e['t'])
    elif ty == 'burst':
        m = int(1.6 * SR); s = rng.standard_normal(m); tt = np.arange(m) / SR
        b = hp(s, 900) * env(m, 0.001, 0.08) * 0.8 + lp(s, 300) * env(m, 0.004, 0.35) * 0.9 + bp(s, 1200, 5000) * env(m, 0.0005, 0.03)
        add(b, e['t'], e.get('g', 0.6))
    elif ty == 'press':  # e: {t0, t1, f0, f1} zumbido hidráulico + crujido del acero
        t0, t1 = e['t'], e['t1']; i0, i1 = int(t0 * SR), min(n, int(t1 * SR)); m = i1 - i0
        tt = np.arange(m) / SR; u = tt / max(1e-3, t1 - t0)
        f = e.get('f0', 70) + (e.get('f1', 140) - e.get('f0', 70)) * u ** 1.5; ph = np.cumsum(2 * np.pi * f / SR)
        hum = (np.sin(ph) * 0.5 + 0.3 * np.sign(np.sin(ph)) * 0.3 + 0.15 * np.sin(3 * ph)) * 0.09
        hum = lp(hum, 900) + bp(rng.standard_normal(m), 80, 400) * 0.05
        fade = np.clip(tt / 0.3, 0, 1) * np.clip((t1 - t0 - tt) / 0.2, 0, 1) * e.get('g', 1)
        L[i0:i1] += hum * fade; Rr[i0:i1] += hum * fade

# tono de sala muy bajo (evita silencio digital)
room = lp(rng.standard_normal(n), 400) * 0.006; L += room; Rr += lp(rng.standard_normal(n), 400) * 0.006
# sala: reverberación corta (pequeña) para que suene «real»
ir_m = int(0.35 * SR); ir = rng.standard_normal(ir_m) * np.exp(-np.arange(ir_m) / SR / 0.07); ir = lp(ir, 5000); ir /= np.abs(ir).sum() / 6
from scipy.signal import fftconvolve
L = L + fftconvolve(L, ir)[:n] * 0.12; Rr = Rr + fftconvolve(Rr, ir)[:n] * 0.12
st = np.stack([L, Rr], 1); st = np.tanh(st * 1.4) / np.tanh(1.4)
st *= 0.89 / max(1e-6, np.abs(st).max())
wavfile.write(out, SR, (st * 32767).astype(np.int16)); print('ok', out, round(dur, 2), 's')
