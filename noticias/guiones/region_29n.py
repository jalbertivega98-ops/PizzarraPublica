#!/usr/bin/env python3
"""Vídeo de resultados del 29N por comunidad. Uso: python3 noticias/guiones/region_29n.py cataluna|madrid
Edita DATOS[region]["partidos"] (escaños de hoy) y "escrutado" con el escrutinio de Interior.
2023 (Congreso): Cataluña 48 = PSC 19, ERC 7, Junts 7, Sumar 7, PP 6, Vox 2 · Madrid 37 = PP 16, PSOE 10, Sumar 6, Vox 5."""
import json
import os
import sys

DATOS = {
    "cataluna": dict(nombre="Cataluña", total=48, centro=[1.6, 41.75], zoom=3.4, escrutado="90",
                     provincias=["Barcelona", "Tarragona", "Lérida", "Gerona"],
                     # (etiqueta, escaños hoy, color, escaños 2023 o None)
                     partidos=[("PSC", 15, "PSOE", 19), ("PP", 9, "PP", 6), ("ERC", 11, "#F2B400", 7), ("JUNTS", 5, "#20C0B0", 7),
                               ("VOX", 5, "VOX", 2), ("F. AMPLIO", 3, "FRENTE AMPLIO", 7)]),
    "madrid": dict(nombre="Madrid", total=38, linea_mapa="Y ojo: Madrid reparte este año un escaño más, 38.", centro=[-3.7, 40.5], zoom=6.5, escrutado="90",
                   provincias=["Madrid"],
                   partidos=[("PP", 17, "PP", 16), ("PSOE", 10, "PSOE", 10), ("VOX", 6, "VOX", 5), ("F. AMPLIO", 5, "FRENTE AMPLIO", 6)]),
}


def guion(r, d):
    ps = [p for p in d["partidos"] if p[1] > 0]
    ps.sort(key=lambda p: -p[1])
    gan, n = ps[0][0], ps[0][1]
    deltas = [(p[0], p[1] - p[3]) for p in ps if p[3] is not None and p[0] != "F. AMPLIO"]
    salto = max(deltas, key=lambda x: (abs(x[1]), x[1] > 0, x[0] != gan))  # empate → la subida
    art = "el " if gan not in ("VOX",) else ""
    art = "" if gan in ("JUNTS", "ERC", "VOX") else "el "
    verbo = "gana " + art + gan.title().replace("Psc", "PSC").replace("Psoe", "PSOE").replace("Pp", "PP").replace("Erc", "ERC")
    nom_salto = salto[0].replace("F. AMPLIO", "Frente Amplio")
    s = f"+{salto[1]}" if salto[1] > 0 else str(salto[1])
    f = f"Interior, escrutinio provisional · {d['escrutado']} % escrutado"
    esc = [
        dict(tipo="titular", texto=f"{gan} {n}", color=ps[0][2] if ps[0][2].startswith("#") else ps[0][2], sub=f"{d['nombre'].upper()} · {d['total']} ESCAÑOS\n{verbo} con {n} diputados",
             golpe=str(n), segundo=nom_salto.split()[0], texto2=f"{nom_salto.upper()} {s}", fuente=f,
             lineas=[{"text": f"{d['nombre']}: {verbo}, con {n} de los {d['total']} diputados.", "tono": "energia"},
                     {"text": (f"Y el gran cambio es {'' if nom_salto in ('ERC', 'JUNTS', 'VOX') else 'el '}{nom_salto.title().replace('Psc','PSC').replace('Psoe','PSOE').replace('Pp','PP').replace('Erc','ERC')}: {'sube' if salto[1] > 0 else 'pierde'} {abs(salto[1])} respecto a 2023."
                              if abs(salto[1]) > 1 else f"Y {nom_salto.title()} {'gana' if salto[1] > 0 else 'pierde'} un escaño respecto a 2023."), "tono": "sorpresa"}]),
        dict(tipo="mapa", titulo=f"{d['nombre'].upper()} HA VOTADO", resalta=d["provincias"], centro=d["centro"], zoom=d["zoom"], fuente=f,
             etiquetas=[dict(pos=[d["centro"][0], d["centro"][1] + 0.15 * 6.5 / d["zoom"]], texto=f"{gan} {n}")],
             lineas=[{"text": d.get("linea_mapa") or f"Así queda el reparto de sus {d['total']} escaños.", "tono": "normal"}]),
        dict(tipo="barras", titulo="ESCAÑOS: HOY (2023)", max=max(p[1] for p in ps) * 1.15,
             items=[dict(label=f"{p[0]}  ({('Sumar ' if p[0] == 'F. AMPLIO' else '') + str(p[3]) if p[3] is not None else '—'})", valor=p[1], color=p[2]) for p in ps[:6]], fuente=f,
             lineas=[{"text": ". ".join(f"{p[0].title().replace('Psc','PSC').replace('Psoe','PSOE').replace('Pp','PP').replace('Erc','ERC').replace('F. Amplio','Frente Amplio')} {p[1]}" for p in ps[:5]) + ".", "tono": "normal"}]),
        dict(tipo="cierre", pregunta="¿TE LO ESPERABAS?", cta="SÍGUEME PARA MÁS",
             lineas=[{"text": f"¿Te esperabas este resultado en {d['nombre']}? Te leo en comentarios.", "tono": "energia"}]),
    ]
    return dict(slug=f"resultados_{r}", titulo=f"29N en {d['nombre']}", etiqueta="RESULTADOS", antetitulo=f"{d['escrutado']} % ESCRUTADO",
                escenas=esc, portada_t=1.6, musica=0.55, hype=True, voz="gpMzl7dbkfC9dIxAqQZT")


if __name__ == "__main__":
    r = sys.argv[1]
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), f"resultados_{r}.json")
    json.dump(guion(r, DATOS[r]), open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(out)
