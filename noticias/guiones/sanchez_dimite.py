#!/usr/bin/env python3
"""Última hora 30/11/2026: Pedro Sánchez dimite como secretario general del PSOE. Fuentes: Cuadernos Manchegos (comparecencia tras la
Ejecutiva Federal), RTVE vía la misma (gestora hasta después de mayo 2027), Americateve, Orain."""
import json, os
F = "Comparecencia de Pedro Sánchez, 30/11 (vía RTVE y Cuadernos Manchegos)"
g = dict(slug="sanchez_dimite", titulo="Pedro Sánchez dimite", etiqueta="ÚLTIMA HORA", antetitulo="30 NOV", hype=True, voz="gpMzl7dbkfC9dIxAqQZT",
         musica=0.45, portada_t=1.6, escenas=[
    dict(tipo="titular", texto="DIMITE", color="PSOE", sub="PEDRO SÁNCHEZ\nDeja el PSOE y su escaño", golpe="dimite", segundo="escaño", texto2="TRAS 8 AÑOS",
         fuente=F, lineas=[{"text": "Ya es oficial: Pedro Sánchez dimite.", "tono": "remate"},
                           {"text": "Un día después de perder las elecciones, deja de ser el líder del PSOE y renuncia a su escaño.", "tono": "energia"}]),
    dict(tipo="lista", titulo="LO QUE DEJA", items=[dict(texto="Secretario general del PSOE", color="PSOE"), dict(texto="Su escaño de diputado por Madrid", color="#FFFFFF"),
         dict(texto="La Internacional Socialista", color="#FFD400")], fuente=F,
         lineas=[{"text": "Deja la dirección del PSOE, su acta de diputado y la presidencia de la Internacional Socialista.", "tono": "normal"}]),
    dict(tipo="titular", texto="\"LA IZQUIERDA NO SUMA\"", tam=120, color="#FFD400", sub="PEDRO SÁNCHEZ\nHoy, tras la Ejecutiva del PSOE", fuente=F,
         lineas=[{"text": "Sus palabras: el resultado fue inequívoco, la izquierda no suma.", "tono": "intriga"},
                 {"text": "Y avisa: desde hoy es un militante más.", "tono": "normal"}]),
    dict(tipo="titular", texto="EN FUNCIONES", tam=190, color="PSOE", sub="SIGUE DE PRESIDENTE\nhasta que haya nuevo Gobierno", golpe="funciones", segundo="gestora", texto2="PSOE: GESTORA",
         fuente=F, lineas=[{"text": "Ojo: sigue como presidente en funciones hasta el nuevo Gobierno.", "tono": "sorpresa"},
                           {"text": "Y el PSOE queda en manos de una gestora hasta después de las elecciones de mayo.", "tono": "normal"}]),
    dict(tipo="cierre", pregunta="¿QUIÉN DEBE LIDERAR EL PSOE?", cta="SÍGUEME PARA MÁS",
         lineas=[{"text": "¿Quién debería liderar ahora el PSOE? Te leo en comentarios.", "tono": "energia"}]),
])
json.dump(g, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sanchez_dimite.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
