#!/usr/bin/env python3
"""Motor NOTICIAS (estilo vídeos de noticias virales, sin Piz).

  python3 noticias/preparar.py storyboard noticias/guiones/<slug>.json
      → escribe pipeline/storyboards/noticia_<slug>.json para que la acción «Voces ElevenLabs» (voces.yml,
        motor=elevenlabs, storyboards=storyboards/noticia_<slug>.json) genere la voz con tiempos por palabra.
  python3 noticias/preparar.py linea noticias/guiones/<slug>.json salida/
      → con las voces ya descargadas: linea de tiempo (timeline.json) + audio mezclado (audio.wav).
Luego: node noticias/render.cjs salida/
"""
import hashlib
import json
import math
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.path.join(HERE, "..", "pipeline")
CACHE = os.path.join(PIPE, "voces_elevenlabs")
MODEL = "eleven_multilingual_v2"
VOZ = "gpMzl7dbkfC9dIxAqQZT"  # Mateo (News & Digital Stories), elegida por joel el 29/11 con tono «hype»
SR = 44100
GAP_LINEA, GAP_ESCENA, COLA = 0.10, 0.22, 1.2


def key(voice, model, text, tono):
    return hashlib.sha1(f"{voice}|{model}|{text}|viva:{tono}".encode()).hexdigest()[:16]


# ---------- números en letra (la voz de ElevenLabs lee las cifras en inglés) ----------
import re
_U = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split()
_D = {3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa"}
_C = {1: "ciento", 2: "doscientos", 3: "trescientos", 4: "cuatrocientos", 5: "quinientos", 6: "seiscientos", 7: "setecientos", 8: "ochocientos", 9: "novecientos"}


def en_letra(n):
    if n < 30:
        return _U[n]
    if n < 100:
        d, u = divmod(n, 10)
        return _D[d] + ("" if u == 0 else " y " + _U[u])
    if n < 1000:
        if n == 100:
            return "cien"
        c, r = divmod(n, 100)
        return _C[c] + ("" if r == 0 else " " + en_letra(r))
    if n < 1000000:
        m, r = divmod(n, 1000)
        return ("mil" if m == 1 else en_letra(m) + " mil") + ("" if r == 0 else " " + en_letra(r))
    return str(n)


def numeros_es(texto):
    texto = re.sub(r"(\d+),(\d+)", lambda m: f"{en_letra(int(m.group(1)))} coma {en_letra(int(m.group(2)))}", texto)
    texto = re.sub(r"\+(\d+)", lambda m: "más " + en_letra(int(m.group(1))), texto)
    texto = re.sub(r"(\d+) ?%", lambda m: en_letra(int(m.group(1))) + " por ciento", texto)
    texto = re.sub(r"\d+", lambda m: en_letra(int(m.group(0))), texto)
    # apócope ante sustantivo masculino: «veintiún escaños», «treinta y un diputados»
    texto = re.sub(r"\bveintiuno (?=(escaños?|diputados?|votos?)\b)", "veintiún ", texto)
    return re.sub(r"\buno (?=(escaños?|diputados?|votos?)\b)", "un ", texto)


HYPE = None  # si el guion trae "hype": true, todas las frases usan el tono hype (remate → hype_remate)


def lineas(esc):
    ls = esc.get("lineas") or [esc["linea"]]
    ls = [dict(l) if isinstance(l, dict) else {"text": l} for l in ls]
    for l in ls:
        l["text"] = numeros_es(l["text"])
    if HYPE:
        for l in ls:
            l["tono"] = "hype_remate" if l.get("tono") == "remate" else "hype"
    return ls


def storyboard(g):
    sb = {"slug": "noticia_" + g["slug"], "estilo": "viva", "voice": {"engine": "elevenlabs", "voice_id": g.get("voz", VOZ)},
          "scenes": [{"id": f"e{i}", "lines": [{"text": l["text"], "tono": l.get("tono", "normal")} for l in lineas(e)]}
                     for i, e in enumerate(g["escenas"])]}
    p = os.path.join(PIPE, "storyboards", f"noticia_{g['slug']}.json")
    json.dump(sb, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(os.path.relpath(p, os.path.join(HERE, "..")))


def leer_mp3(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


# ---------- efectos sintetizados (sin licencias) ----------
def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def whoosh(d=0.45):
    n = int(d * SR)
    ruido = np.random.default_rng(1).standard_normal(n)
    t = np.linspace(0, 1, n)
    # barrido de filtro: media móvil de longitud decreciente
    out = np.zeros(n)
    for i, L in enumerate((40, 24, 14, 8, 4)):
        seg = slice(i * n // 5, (i + 1) * n // 5)
        out[seg] = np.convolve(ruido, np.ones(L) / L, "same")[seg]
    return out * np.sin(np.pi * t) ** 2 * 0.5


def impacto():
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    f = 120 * np.exp(-t * 9) + 45
    bombo = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    ruido = np.random.default_rng(2).standard_normal(n) * np.exp(-t * 30) * 0.35
    return (bombo + ruido) * 0.8


def tic():
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 180) * 0.18


def musica(dur, bpm=118):
    """Base tensa de informativo: bombo en negras, pulso de bajo y pad."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    beat = 60 / bpm
    out = np.zeros(n)
    k = impacto() * 0.35
    for b in np.arange(0, dur, beat):
        i = int(b * SR)
        out[i:i + len(k)] += k[: n - i]
    notas = [55.0, 55.0, 65.41, 49.0]  # La, La, Do, Sol
    for j, b in enumerate(np.arange(0, dur, beat / 2)):
        i, L = int(b * SR), int(beat / 2 * SR * 0.9)
        f = notas[(j // 8) % 4]
        tt = np.arange(min(L, n - i)) / SR
        out[i:i + len(tt)] += np.sign(np.sin(2 * np.pi * f * tt)) * np.exp(-tt * 6) * 0.05
    pad = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.2 * t)) for f in (220, 261.6, 329.6)) * 0.012
    hat = np.random.default_rng(3).standard_normal(n) * 0.0
    for b in np.arange(beat / 2, dur, beat):
        i = int(b * SR)
        L = min(int(0.04 * SR), n - i)
        hat[i:i + L] += np.random.default_rng(int(b * 100)).standard_normal(L) * np.exp(-np.arange(L) / SR * 90) * 0.05
    return out + pad + np.diff(np.concatenate([[0], hat]))


def poner(buf, x, t):
    i = int(t * SR)
    if i >= len(buf):
        return
    L = min(len(x), len(buf) - i)
    buf[i:i + L] += x[:L]


def linea_tiempo(g, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    voice = g.get("voz", VOZ)
    t = 0.35
    escenas, palabras, voces = [], [], []
    for i, e in enumerate(g["escenas"]):
        t0 = t
        for l in lineas(e):
            k = key(voice, MODEL, l["text"], l.get("tono", "normal"))
            mp3 = os.path.join(CACHE, k + ".mp3")
            if not os.path.exists(mp3):
                sys.exit(f"Falta la voz de «{l['text']}» ({k}). Lanza voces.yml con storyboards/noticia_{g['slug']}.json")
            a = leer_mp3(mp3)
            ws = json.load(open(mp3[:-4] + ".json", encoding="utf-8"))
            voces.append((t, a))
            for w in ws:
                palabras.append({"w": w["w"], "t0": round(t + w["t0"], 3), "t1": round(t + w["t1"], 3), "e": i})
            t += len(a) / SR + GAP_LINEA
            t += l.get("pausa", 0)
        t += GAP_ESCENA - GAP_LINEA
        escenas.append({**e, "t0": round(t0 - (0.25 if i else 0.35), 3), "t1": round(t, 3), "i": i})
    for j in range(len(escenas) - 1):
        escenas[j]["t1"] = escenas[j + 1]["t0"]
    dur = t + COLA
    escenas[-1]["t1"] = round(dur, 3)
    # golpes: instantes de palabra clave (campo "golpe" de la escena = palabra que dispara el impacto)
    def instante(e, palabra, n=1):
        c = 0
        for w in palabras:
            if w["e"] == e["i"] and palabra.lower() in w["w"].lower():
                c += 1
                if c == n:
                    return w["t0"]
        return None
    for e in escenas:
        for campo in ("golpe", "segundo"):
            if isinstance(e.get(campo), str):
                e[campo + "_t"] = instante(e, numeros_es(e[campo]).split()[0])
    # audio
    n = int(dur * SR)
    voz = np.zeros(n)
    for t0, a in voces:
        poner(voz, a, t0)
    fx = np.zeros(n)
    for e in escenas:
        poner(fx, whoosh(), max(0, e["t0"] - 0.15))
        if e.get("golpe_t") is not None:
            poner(fx, impacto(), e["golpe_t"])
        elif e["tipo"] in ("titular", "contador", "versus", "hemiciclo"):
            poner(fx, impacto(), e["t0"] + 0.12)
        if e["tipo"] == "contador":
            for k in range(14):
                poner(fx, tic(), e["t0"] + 0.15 + k * 0.07)
    mus = musica(dur) * float(g.get("musica", 0.55))
    # ducking de la música bajo la voz
    envv = np.convolve(np.abs(voz), np.ones(4410) / 4410, "same")
    duck = 1 - 0.55 * np.clip(envv / (envv.max() + 1e-9) * 4, 0, 1)
    fade = np.minimum(1, (dur - np.arange(n) / SR) / 0.8).clip(0, 1)
    mix = (voz * 1.0 + fx * 0.6 + mus * duck) * fade
    mix = np.tanh(mix * 1.1) * 0.92
    wav = os.path.join(out_dir, "audio.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-af", "loudnorm=I=-14:TP=-1.2", "-ar", "48000", wav], input=mix.astype(np.float32).tobytes(), check=True)
    tl = {k: v for k, v in g.items() if k != "escenas"}
    tl.update(dur=round(dur, 3), escenas=escenas, palabras=palabras)
    json.dump(tl, open(os.path.join(out_dir, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{dur:.1f} s · {len(escenas)} escenas · {len(palabras)} palabras → {out_dir}")


if __name__ == "__main__":
    modo, guion = sys.argv[1], sys.argv[2]
    g = json.load(open(guion, encoding="utf-8"))
    HYPE = g.get("hype")
    if modo == "storyboard":
        storyboard(g)
    else:
        linea_tiempo(g, sys.argv[3])
