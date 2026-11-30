#!/usr/bin/env python3
"""3 vídeos del día después del 29N (30/11/2026). Fuentes: Infobae (resultado definitivo, encuestas/CIS, participación 79,52 %),
OKDiario (Podemos 0,31 %, Montero deja la política), Mundiario (calendario: Cortes 23 dic, investidura), El Español (participación +13 puntos)."""
import json, os
V = dict(hype=True, voz="gpMzl7dbkfC9dIxAqQZT", musica=0.55, portada_t=1.6)
F_RES = "Interior, escrutinio definitivo (vía Infobae)"
G = {}
G["perdedores_29n"] = dict(slug="perdedores_29n", titulo="Los grandes perdedores del 29N", etiqueta="LOS PERDEDORES", antetitulo="RESULTADO FINAL", escenas=[
    dict(tipo="titular", texto="0", color="#7B3FA0", sub="PODEMOS\nNi un solo diputado", golpe="Cero", segundo="setenta", texto2="EN 2016 TENÍA 71",
         fuente="Interior · Podemos 0,31 % (vía OKDiario)",
         lineas=[{"text": "Con los resultados ya cerrados, ya podemos saber quiénes son los grandes perdedores del 29 de noviembre.", "tono": "energia"},
                 {"text": "Número uno: Podemos. Cero diputados.", "tono": "remate"},
                 {"text": "En 2016 tenía 71. E Irene Montero deja la política.", "tono": "sorpresa"}]),
    dict(tipo="versus", titulo="FRENTE AMPLIO SE HUNDE", a=dict(label="Sumar 2023", valor=31, color="SUMAR"), b=dict(label="F. Amplio 2026", valor=11, color="#9B0058"),
         diferencia="−20 ESCAÑOS", fuente=F_RES,
         lineas=[{"text": "Número dos: Frente Amplio. Sumar tenía 31 diputados. Ahora, 11.", "tono": "sorpresa"}]),
    dict(tipo="versus", titulo="PEDRO SÁNCHEZ", a=dict(label="PSOE 2023", valor=121, color="PSOE"), b=dict(label="PSOE 2026", valor=116, color="#8E1712"),
         diferencia="ADIÓS A LA MONCLOA", fuente=F_RES,
         lineas=[{"text": "Y número tres: Pedro Sánchez. Pierde 5 escaños… y la Moncloa, después de 8 años.", "tono": "remate"}]),
    dict(tipo="cierre", pregunta="¿QUIÉN HA PERDIDO MÁS?", cta="SÍGUEME PARA MÁS",
         lineas=[{"text": "¿Quién ha perdido más: Podemos, Frente Amplio o Sánchez? Te leo en comentarios.", "tono": "energia"}]),
], **V)
G["participacion_record_29n"] = dict(slug="participacion_record_29n", titulo="Récord de participación el 29N", etiqueta="RÉCORD", antetitulo="29N", escenas=[
    dict(tipo="contador", valor=79.52, decimales=2, sufijo=" %", color="#FFD400", tam=240, label="votó el 29N", nota="LA MÁS ALTA DEL SIGLO",
         fuente="Interior · participación 79,52 % (vía Infobae)",
         lineas=[{"text": "Con los resultados ya cerrados, ya podemos saber que el 29 de noviembre votó casi el 80 % de España.", "tono": "energia"},
                 {"text": "Es la participación más alta de este siglo.", "tono": "remate"}]),
    dict(tipo="versus", titulo="PARTICIPACIÓN", a=dict(label="2023", valor=66.6, decimales=1, color="#9AA3AE"), b=dict(label="2026", valor=79.5, decimales=1, color="#FFD400"),
         sufijo=" %", diferencia="+13 PUNTOS", fuente="Interior (vía El Español): 2023 66,6 % · 2026 79,5 %",
         lineas=[{"text": "Son 13 puntos más que en 2023.", "tono": "sorpresa"},
                 {"text": "Solo la de 1982 la supera: el año de la mayoría de Felipe González.", "tono": "normal"}]),
    dict(tipo="lista", titulo="Y EL CIS DE TEZANOS DECÍA…", items=[dict(texto="PSOE: de 134 a 143 escaños", color="PSOE"), dict(texto="PP: de 98 a 106 escaños", color="PP"),
         dict(texto="REALIDAD: PP 132 · PSOE 116", color="#FFD400")], fuente="CIS, macroencuesta del 12/11 · resultado definitivo (vía Infobae)",
         lineas=[{"text": "Y el gran fallo: el CIS de Tezanos daba ganador al PSOE, con hasta 143 escaños.", "tono": "sorpresa"},
                 {"text": "Resultado real: PP 132. PSOE 116.", "tono": "remate"}]),
    dict(tipo="cierre", pregunta="¿FUISTE A VOTAR?", cta="SÍGUEME PARA MÁS",
         lineas=[{"text": "¿Y tú, fuiste a votar? Te leo en comentarios.", "tono": "energia"}]),
], **V)
G["y_ahora_que_29n"] = dict(slug="y_ahora_que_29n", titulo="¿Y ahora qué pasa tras el 29N?", etiqueta="¿Y AHORA QUÉ?", antetitulo="TRAS EL 29N", escenas=[
    dict(tipo="titular", texto="23 DIC", color="#FFD400", sub="NUEVAS CORTES\nArranca la legislatura", golpe="veintitrés", segundo="Rey", texto2="Y LUEGO, INVESTIDURA",
         fuente="Moncloa (vía Mundiario): Cortes el 23/12 a las 10:00",
         lineas=[{"text": "Con los resultados ya cerrados, ya podemos saber qué pasa ahora. Apunta esta fecha: 23 de diciembre.", "tono": "energia"},
                 {"text": "Se forman las nuevas Cortes. Luego, el Rey consulta a los partidos… y llega la investidura de Feijóo.", "tono": "normal"}]),
    dict(tipo="hemiciclo", titulo="LA INVESTIDURA", partidos=[dict(label="RESTO", escanos=164, color="OTROS"), dict(label="PP+UPN", escanos=134, color="PP"), dict(label="VOX", escanos=52, color="VOX")],
         fuente=F_RES,
         lineas=[{"text": "En la primera votación necesita 176. PP, Vox y UPN suman 186.", "tono": "remate"}]),
    dict(tipo="titular", texto="VOX", color="VOX", sub="AL GOBIERNO\nPor primera vez desde la Transición", golpe="Vox", segundo="primera", texto2="HISTÓRICO",
         fuente="Infobae, 30/11",
         lineas=[{"text": "Y lo que más cambia: Vox puede entrar en un Gobierno por primera vez desde la Transición.", "tono": "sorpresa"}]),
    dict(tipo="titular", texto="EN FUNCIONES", color="PSOE", tam=190, sub="PEDRO SÁNCHEZ\nNo dimite… de momento", golpe="funciones", segundo="dimitido", texto2="¿HASTA MAYO?",
         fuente="Ley 50/1997 · Infobae, 30/11",
         lineas=[{"text": "¿Y Sánchez? Sigue en funciones hasta el nuevo Gobierno. No ha dimitido, y en el PSOE creen que aguantará hasta mayo.", "tono": "intriga"}]),
    dict(tipo="cierre", pregunta="¿QUÉ CAMBIARÍAS PRIMERO?", cta="SÍGUEME PARA MÁS",
         lineas=[{"text": "¿Qué es lo primero que debería cambiar el nuevo Gobierno? Te leo en comentarios.", "tono": "energia"}]),
], **V)
for k, g in G.items():
    json.dump(g, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), k + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(k)
