#!/usr/bin/env python3
"""«A las seis ya había votado el 68 %» (domingo 29/11/2026, 20:00, al cerrar los colegios).
Pedido por joel el 29/11 («haz un reel para las 20:00… lo mejor»). Formato «Acaba de pasar».
Fuentes (avance de participación del Ministerio del Interior, sin voto por correo, publicado por):
  El Debate 29/11/2026 18:06: 18:00 = 68,02 % con el 76 % de mesas (otras fuentes, 68,1 %); 2023 a la misma hora 53,12 %;
    18.599.166 votantes; 14:00 = 45,74 % (2023: 40,48 %); participación final de 2023: 70,40 %. Censo 38.728.356.
  OKDiario directo 29/11/2026 19:17: 18:00 por comunidades: Madrid 72,69 %, Valencia 71,20 %; mayores subidas Melilla
    +24,39 y Ceuta +21,50 puntos; cierre 20:00 (19:00 en Canarias); primeros resultados oficiales hacia las 21:00.
Redondeos en pantalla: 68 % y 53 %; «casi 15 puntos».
"""
from _mundo import *  # noqa: F401,F403

R = "espana"
MAD = P(R, -3.7, 40.4)
F = "Interior, avance 18:00 (sin voto por correo) · El Debate 29/11"
F2 = "Interior, avance 18:00 por comunidades · OKDiario 29/11"
AZUL = (28, 52, 110)

scenes = [
    # 1 · GANCHO
    dict(id="gancho", fondo="colegio", animo="tension", footnote=F, lines=[
        V("A las seis de la tarde ya había votado el 68 % de España.", "energia"),
        V("En 2023, a esa misma hora, solo el 53.", "remate", 0.15),
    ], camara=[plano(0, "medio", "piz", 0, aire=220), plano("@68", "general", [540, 900], 0.4, zoom=1.06),
               plano("@2023", "general", [540, 950], 0.5), plano("@53", "general", [540, 900], 0.4, zoom=1.1)],
       elements=[
        obj("mesa_electoral", 760, 1340, 0, 0.75, props={"texto": "MESA 1"}, entra="nada"),
        obj("urna", 760, 1020, 0, 0.55, id="urna", entra="nada", props={"llena": 0.8, "texto": "CONGRESO"}),
        quien("piz", 300, 0, 0.62, "ilusionado", entra="nada", acciones=[
            {"at": "@seis", "pose": "senala", "mira": "der"}, {"at": "@68", "take": True, "cara": "sorpresa", "mira": "camara"},
            {"at": "@2023", "pose": "piensa", "cara": "esceptica"}, {"at": "@53", "cara": "susto", "pose": "cabeza"}]),
        obj("contador", 540, 520, "@votado", 1.0, hud=True, entra="cae", sfx="kaching", dibujo=1.2, out="@2023",
            props={"valor": 68, "sufijo": " %", "ancho": 640}),
        rot("2023: 53 %", 540, 520, "@53", 110, "rojo", golpe=True),
        dict(type="efecto", efecto="lluvia", objeto="papeleta", n=6, x0=640, x1=880, at="@España", vida=1.4),
    ]),
    # 2 · LA DIFERENCIA
    dict(id="diferencia", fondo={"tipo": "plano", "color": (246, 238, 222)}, animo="curioso", trans="barrido", footnote=F, lines=[
        V("Casi quince puntos más. Más de dieciocho millones y medio de personas.", "sorpresa"),
        V("Y eso sin contar el voto por correo.", "remate", 0.15),
    ], camara=[plano(0, "general", [540, 960], 0), plano("@millones", "general", [540, 900], 0.5, zoom=1.06)],
       elements=[
        obj("barras", 540, 820, 0, 1.0, hud=True, entra="nada", dibujo=1.4, out="@millones",
            props={"sufijo": " %", "decimales": 0, "tope": 80, "barras": [
                {"texto": "2023", "valor": 53, "color": "rojo"}, {"texto": "HOY", "valor": 68, "color": "verde"}]}),
        rot("+15 PUNTOS", 540, 420, "@puntos", 110, "amarillo", golpe=True),
        obj("contador", 540, 760, "@millones", 0.95, hud=True, entra="pop", sfx="kaching", dibujo=1.2,
            props={"valor": 18.6, "decimales": 1, "sufijo": " MILLONES", "ancho": 900}),
        sello("SIN VOTO POR CORREO", "naranja", 1150, "@correo"),
    ]),
    # 3 · EL MAPA
    dict(id="mapa", fondo="mar_mapa", limites=LIM, animo="curioso", trans="papel", footnote=F2, lines=[
        V("Madrid, la que más: 72,7 %.", "normal"),
        V("Y donde más ha subido: Ceuta y Melilla, más de veinte puntos.", "sorpresa", 0.15),
    ], camara=[zoom(0, MAD, 1.0, 0), zoom("@Madrid", MAD, 2.2, 0.8), zoom("@subido", P(R, -4.5, 37.0), 1.6, 0.8),
               zoom("@veinte", P(R, -4.2, 36.2), 2.6, 0.7)],
       elements=[
        mapa(R, 0, 1.2, orden=["Madrid"], acciones=[
            {"at": "@Madrid", "props": {"resalta": ["Madrid"]}, "sfx": "pop"},
            {"at": "@Ceuta", "props": {"resalta": ["Madrid", "Ceuta", "Melilla"]}, "sfx": "pop"}]),
        rot("MADRID 72,7 %", 540, 430, "@Madrid", 90, "amarillo", golpe=True, out="@Ceuta"),
        rot("CEUTA Y MELILLA +20", 540, 430, "@Ceuta", 66, "rojo", golpe=True),
    ]),
    # 4 · ¿RÉCORD?
    dict(id="record", fondo="colegio", animo="tension", musica="corte", trans="corte", footnote=F, lines=[
        V("En 2023, al cerrar, la participación fue del 70,4 %.", "normal"),
        V("Hoy, a las seis, ya estábamos casi ahí. Y quedaban dos horas.", "remate", 0.15),
    ], camara=[plano(0, "general", [540, 1000], 0), plano("@ahí", "general", [540, 900], 0.5, zoom=1.06),
               plano("@horas", "medio", "piz", 0.4, aire=260)],
       elements=[
        etq("2023 FINAL: 70,4 %", 540, 480, "@cerrar", "blanco", 0.85, hud=True),
        etq("HOY 18:00: 68 %", 540, 640, "@seis", "verde", 0.85, hud=True),
        obj("reloj", 820, 900, "@quedaban", 0.8, entra="pop", sfx="pop", props={"velocidad": 6}),
        quien("piz", 320, 0, 0.6, "pensativo", entra="nada", acciones=[
            {"at": "@2023", "pose": "piensa"}, {"at": "@casi", "cara": "sorpresa", "take": True},
            {"at": "@horas", "pose": "senala", "cara": "ilusionado", "mira": "camara"}]),
        rot("¿RÉCORD?", 540, 1180, "@horas", 120, "amarillo", golpe=True),
    ]),
    # 5 · FINAL
    dict(id="final", fondo="calle", animo="final", trans="iris", footnote="Primeros datos oficiales, hacia las 21:00", lines=[
        V("Los colegios ya han cerrado. ¿Has votado? Dímelo en comentarios."),
        V("Y sigue a Piz: esta noche, los resultados.", "energia", 0.15),
    ], camara=[plano(0, "general", [540, 1000], 0), plano("@sigue", "medio", "piz", 0.5, aire=300)],
       elements=[
        quien("piz", 540, 0, 0.6, "ilusionado", y=1500, entra="abajo", acciones=[
            {"at": "@votado", "pose": "piensa", "mira": "camara"}, {"at": "@comentarios", "cara": "riendo", "pose": "senala"},
            {"at": "@sigue", "pose": "saluda", "cara": "riendo"}]),
        rot("¿HAS VOTADO?", 540, 420, "@votado", 120, "amarillo", golpe=True, out="@sigue-0.2"),
        rot("SIGUE A PIZ", 540, 420, "@sigue", 110, "amarillo", fx=[{"at": "@resultados", "do": "latir"}]),
        obj("papeleta", 820, 760, "@resultados", 0.7, hud=True, entra="cae", sfx="papel"),
    ]),
]

if __name__ == "__main__":
    episodio("participacion_29n", "A las seis ya había votado el 68 %", scenes,
             {"t": 3.0, "titulo": "68 % a las 18:00", "capitulo": None},
             ["Ministerio del Interior, avance de participación de las 18:00 del 29/11/2026 (sin voto por correo), "
              "publicado por El Debate (29/11, 18:06) y OKDiario (directo 29/11)",
              "2023: participación a las 18:00, 53,12 %; final, 70,40 %"],
             ("🗳️ A las 18:00 ya había votado el 68 % · En 2023, el 53 %\n"
              "📈 Casi 15 puntos más: más de 18,5 millones de personas\n"
              "✉️ Y sin contar el voto por correo\n"
              "🗺️ Madrid, la que más (72,7 %) · Ceuta y Melilla, +20 puntos\n"
              "🏁 En 2023 se cerró con el 70,4 %… ¿récord hoy?\n"
              "💬 ¿Has votado? Te leo 👇\n"
              "🔔 Sigue a Piz: esta noche, los resultados · 📚 Fuentes en comentarios"),
             "📚 Fuente: avance de participación del Ministerio del Interior a las 18:00 (sin voto por correo), vía El Debate "
             "y OKDiario 29/11. 2023: 53,12 % a las 18:00 y 70,40 % final. ¿Ves un error? Dínoslo.",
             ["#29N", "#EleccionesGenerales", "#Participación", "#YoVoto", "#España", "#pizarrapublica"],
             series_tag="ACABA DE PASAR")
