#!/usr/bin/env python3
"""Genera noticias/guiones/resultados_29n.json con las cifras del escrutinio (editar DATOS y ejecutar).
Fuente: escrutinio provisional del Ministerio del Interior (vía directos de prensa). 2023: PP 137, PSOE 121, Vox 33, Sumar 31."""
import json
import os

DATOS = dict(
    escrutado="90",            # % escrutado (texto)
    hora="22:55",
    pp=132, upn=2, psoe=115, vox=53, fa=11,
    otros=[("ERC", 11), ("BILDU", 7), ("JUNTS", 5), ("ADELANTE", 4), ("PNV", 3), ("COMPROMÍS", 3), ("CC", 2), ("BNG", 2)],
    participacion=None,        # % final si se conoce, p. ej. "77,9"
    fuente="Interior, escrutinio provisional",
)


def guion(d):
    der = d["pp"] + d["upn"] + d["vox"]
    otros = sum(n for _, n in d["otros"])
    falta = 176 - der
    if der == 176:
        gancho, sub2 = "176", "Justo la mayoría absoluta. Ni un escaño de margen"
        l1 = [{"text": "Ciento setenta y seis.", "tono": "remate"},
              {"text": "PP, Vox y UPN suman la mayoría absoluta… por un solo escaño.", "tono": "energia"}]
        cartel = "NI UNO DE MARGEN"
    elif der > 176:
        gancho, sub2 = str(der), f"Mayoría absoluta con {der - 176} de margen"
        l1 = [{"text": f"{der} escaños.", "tono": "remate"},
              {"text": f"PP, Vox y UPN tienen mayoría absoluta, con {der - 176} de margen.", "tono": "energia"}]
        cartel = "MAYORÍA ABSOLUTA"
    else:
        gancho, sub2 = str(der), f"Se quedan a {falta} de la mayoría absoluta"
        l1 = [{"text": f"{der} escaños.", "tono": "remate"},
              {"text": f"PP, Vox y UPN se quedan a {falta} de la mayoría absoluta.", "tono": "energia"}]
        cartel = f"A {falta} DE LA MAYORÍA"
    esc = [
        dict(tipo="titular", texto=gancho, color="#FFD400", sub=f"PP + VOX + UPN\n{sub2}", lineas=l1,
             golpe=gancho if der != 176 else "Ciento", segundo="escaño" if der == 176 else "mayoría", texto2=cartel,
             fuente=f"{d['fuente']} · {d['escrutado']} % escrutado"),
        dict(tipo="hemiciclo", titulo="ASÍ QUEDA EL CONGRESO",
             partidos=[dict(label="F. AMPLIO", escanos=d["fa"], color="FRENTE AMPLIO"), dict(label="OTROS", escanos=otros, color="OTROS"),
                       dict(label="PSOE", escanos=d["psoe"], color="PSOE"), dict(label="PP+UPN", escanos=d["pp"] + d["upn"], color="PP"),
                       dict(label="VOX", escanos=d["vox"], color="VOX")],
             lineas=[{"text": f"El PP gana con {d['pp']} diputados. El PSOE se queda en {d['psoe']}.", "tono": "normal"},
                     {"text": f"Vox, {d['vox']}. Y la línea de 176… " + ("la pasan de largo." if der > 178 else "está justo ahí."), "tono": "intriga"}],
             fuente=f"{d['fuente']} · {d['escrutado']} % escrutado"),
        dict(tipo="barras", titulo="ESCAÑOS: 2023 → HOY", sufijo="", max=140,
             items=[dict(label=f"PP  (2023: 137)", valor=d["pp"], color="PP"), dict(label=f"PSOE  (2023: 121)", valor=d["psoe"], color="PSOE"),
                    dict(label=f"VOX  (2023: 33)", valor=d["vox"], color="VOX"), dict(label="F. AMPLIO  (Sumar 2023: 31)", valor=d["fa"], color="FRENTE AMPLIO")],
             lineas=[{"text": f"Comparado con 2023: Vox sube {d['vox'] - 33} escaños. El PSOE pierde {121 - d['psoe']}.", "tono": "sorpresa"},
                     {"text": f"Y el PP… {'baja' if d['pp'] < 137 else 'sube'} respecto a 2023, pero gana.", "tono": "normal"}],
             fuente="Interior · resultados de 2023 (PP 137, PSOE 121, Vox 33, Sumar 31)"),
        dict(tipo="lista", titulo="¿Y AHORA QUÉ?",
             items=[dict(texto="Se constituyen las nuevas Cortes", color="#FFD400"),
                    dict(texto="El Rey abre la ronda de consultas", color="#1D84CE"),
                    dict(texto="Investidura: 176 en la 1.ª votación", color="#FF2D3D")],
             lineas=[{"text": "¿Y ahora qué? Se forman las Cortes, el Rey consulta a los partidos… y llega la investidura.", "tono": "normal"},
                     {"text": "En la primera votación hacen falta 176.", "tono": "remate"}],
             fuente="Constitución, art. 99"),
        dict(tipo="cierre", pregunta="¿GOBIERNO PP-VOX?", cta="SÍGUEME PARA MÁS",
             lineas=[{"text": "Y Sánchez ya ha llamado a Feijóo para felicitarle.", "tono": "remate"},
                     {"text": "¿Gobierno de PP y Vox? Te leo en comentarios.", "tono": "energia"}]),
    ]
    return dict(slug="resultados_29n", titulo="PP + Vox: " + gancho, etiqueta="EN DIRECTO", antetitulo=f"{d['escrutado']} % ESCRUTADO",
                escenas=esc, portada_t=1.6, musica=0.55, hype=True, voz="gpMzl7dbkfC9dIxAqQZT")


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resultados_29n.json")
    json.dump(guion(DATOS), open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(out)
