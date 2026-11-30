#!/usr/bin/env python3
"""30/11/2026 20:00: ¿Quién sucede a Sánchez en el PSOE? Fuentes: Estrella Digital 30/11 16:51 (gestora, Comité Federal sáb. 5 dic, quinielas
Illa/García-Page/Bolaños, encuesta El Español sept.: Page 29 %, cita de Page), El Diario de Madrid 30/11 (Puente señaló a Illa), The Objective 30/11."""
import json, os
F = "Estrella Digital y El Diario de Madrid, 30/11"
g = dict(slug="sucesor_sanchez", titulo="¿Quién sucede a Sánchez?", etiqueta="ÚLTIMA HORA", antetitulo="30 NOV", hype=True, voz="gpMzl7dbkfC9dIxAqQZT",
         musica=0.45, portada_t=1.6, escenas=[
    dict(tipo="titular", texto="¿QUIÉN?", tam=270, color="PSOE", sub="SUCEDE A SÁNCHEZ\nen el PSOE", golpe="quién", segundo="sábado", texto2="SÁBADO: GESTORA", fuente=F,
         lineas=[{"text": "Sánchez se va. Y ahora la gran pregunta: ¿quién manda en el PSOE?", "tono": "energia"},
                 {"text": "El sábado se reúne el Comité Federal para nombrar una gestora.", "tono": "normal"}]),
    dict(tipo="lista", titulo="LOS QUE MÁS SUENAN", items=[dict(texto="Salvador Illa", color="PSOE"), dict(texto="Emiliano García-Page", color="#FFD400"),
         dict(texto="Félix Bolaños", color="#FFFFFF")], fuente=F,
         lineas=[{"text": "Y los nombres que más suenan para sucederle: Salvador Illa, Emiliano García-Page y Félix Bolaños.", "tono": "intriga"}]),
    dict(tipo="contador", valor=29, sufijo=" %", color="#FFD400", tam=260, label="prefería a García-Page", nota="VOTANTES DEL PSOE · ENCUESTA DE SEPTIEMBRE",
         fuente="Encuesta de El Español (septiembre), vía Estrella Digital",
         lineas=[{"text": "Ojo: en una encuesta de septiembre, García-Page era el favorito de los votantes socialistas.", "tono": "sorpresa"},
                 {"text": "Y fue quien más avisó: en diez años, dijo, no oyó a Sánchez reconocer ni un solo error.", "tono": "remate"}]),
    dict(tipo="cierre", pregunta="¿ILLA, PAGE O BOLAÑOS?", cta="SÍGUEME PARA MÁS",
         lineas=[{"text": "¿Illa, Page o Bolaños? ¿Quién debería liderar el PSOE? Te leo en comentarios.", "tono": "energia"}]),
])
json.dump(g, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sucesor_sanchez.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
