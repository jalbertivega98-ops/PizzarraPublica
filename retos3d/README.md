# Motor RETOS 3D — «X vs 1.000 cortes», prensa hidráulica, fragmentación…

Vídeos verticales 9:16 de física «oddly satisfying», sin narración, 15–30 s, cámara fija, contadores calculados por código.
Coste por vídeo: **0 €** (Three.js + Chromium sin GPU + Python/numpy + ffmpeg, todo en el contenedor).

## Cómo se genera un vídeo

```bash
cd retos3d && npm i
node render.cjs sandia_1000 --snap 2,9,19 --out /tmp/prueba     # fotogramas sueltos para revisar
SS=1.25 ./par.sh sandia_1000 out/sandia_1000 4                  # render completo (4 procesos) → frames + mudo.mp4
python3 sonido.py out/sandia_1000/timeline.json out/sandia_1000/audio.wav
ffmpeg -i out/sandia_1000/mudo.mp4 -i out/sandia_1000/audio.wav -c:v copy -c:a aac -b:a 192k -shortest final.mp4
python3 portada.py <fotograma> portada.png "SANDÍA" "vs 1.000 CORTES" "19.831.396" "cubos 🍉"
```

Un reto nuevo = un archivo en `retos/` de ~40 líneas que llama a un **formato** (`cortes.js`, `prensa.js`) con:
objeto (forma + material GLSL), número de cortes / fuerza, tiempos, cámara y textos del HUD.
Ejemplos: `retos/sandia_1000.js`, `retos/prensa_bolos.js`.

## Tecnología elegida y por qué

| Opción | Veredicto |
|---|---|
| **Three.js headless (elegido)** | Ya lo usan `terror/` y `pizzaville/`; render determinista `renderAt(t)` → fotogramas → ffmpeg. Gratis, ~0,8–4 s por fotograma en CPU (SwiftShader). |
| Blender + Python (bpy, Cycles/EEVEE) | Calidad máxima, pero sin GPU en el contenedor: Cycles en CPU ≈ 1–2 h por vídeo con miles de trozos, y EEVEE necesita GPU. Útil más adelante si se renderiza en el PC de joel. |
| Motores de física (Rapier, Bullet, pymunk) | Para 20.000 trozos en colisión son lentos y caóticos (ya vimos que las uniones de pymunk «explotaban» en `sims/escaleras`). Aquí la física es **analítica y determinista** (gravedad, rebotes, montón por mapa de alturas), que se ve igual de bien y es reproducible. |
| IA generativa de vídeo | De pago por generación y no puede garantizar que los contadores cuadren. Descartado. |

**Truco principal — trozos trazados por rayos con instancias.** Cada trozo es «sólido ∩ poliedro convexo». Un solo
`InstancedMesh` dibuja una caja por trozo y el shader calcula por píxel la intersección exacta del rayo con el
elipsoide y los planos de corte (guardados en una textura de datos). Resultado: corteza curva real, caras de corte
planas con el interior correcto (pulpa, pepitas, núcleo de la bola), sin generar mallas, para decenas de miles de trozos.

**Millones de cubos sin dibujar millones.** El contador sale del modelo exacto (celdas de la rejilla que tocan el
objeto, contadas analíticamente tras cada corte). En pantalla se dibujan los primeros 31 cortes de cada eje (~17.000
cubos); a partir de ahí cada trozo real mide menos de un píxel, así que el resultado visual es idéntico.

## Modelos matemáticos de los contadores

- **Cortes**: ritmo exponencial r(t) = r₀·e^{k(t−t₀)} con k resuelto para que el corte N caiga justo en `tEnd`
  (sandía: 0,85 → 383 cortes/s). Cortes alternos en x, z (verticales) e y (horizontal), cada eje en orden de bisección.
- **CUBES**: nº exacto de celdas que intersecan el elipsoide (test exacto caja–elipsoide). 1.000 cortes → 19.831.396.
- **Prensa**: fuerza exponencial; aplastamiento de Hertz δ ∝ F^{2/3}; rotura cuando la presión de contacto de Hertz
  p₀ = (6F·E*²/(π³R²))^{1/3} supera la resistencia → F_rotura = σ³π³R²/(6E*²). Bola de 21,8 cm, E = 2,5 GPa, ν = 0,35,
  σ = 0,6 GPa (supuesto) → **167 t**. BAR = F / área del pistón (Ø 30 cm). FRAGMENTOS = trozos que existen en la simulación
  (Voronoi de 2 niveles: 600 grandes; los que pilla el pistón se rompen en 16 cada uno → 3.797).

## Sonido

`sonido.py` sintetiza todo a partir de `timeline.json` (sin bancos de sonidos, sin licencias, sin golpes de dibujos):
cuchillo + crujido + zumo + golpe en la tabla por cada corte (se funden en un zumbido cuando hay cientos por segundo),
tic de cada cubo al caer, crujidos de la grieta, estallido, zumbido hidráulico.

## Variantes del sistema (para que no todos los vídeos sean iguales)

Formato **cortes** (`cortes.js`, ya hecho): sandía, piña, tarta, queso, jabón, bloque de gelatina, iceberg, planeta Tierra
(capas: corteza, manto, núcleo), pizza, aguacate (hueso = núcleo), cebolla (capas), huevo… con 1.000 / 10.000 / 1.000.000
cortes (con 1 M el modelo da ~1,9·10¹⁶ cubos, unos 19.000 billones).
- Variantes de mecánica: cuchillo → láser, hilo de queso, sierra, katana; cortes solo verticales (bastones) o radiales (gajos).
- Final alternativo: los cubos caen por un embudo, forman el número final, o se apilan en una torre más alta que un edificio.

Formato **prensa** (`prensa.js`, ya hecho): bola de bolos, bola de billar, piña, diamante, cubo de Rubik, bola de cristal,
Nokia indestructible (genérico, sin marca), lingote, «¿aguanta 1.000 t?». Escala creciente: 1 t → 10 t → 100 t → 1.000 t.

Formatos nuevos sobre el mismo motor de trozos:
1. **Fragmentación en millones de cubos**: el objeto se subdivide por niveles (8 → 64 → 512…) con contador ×8.
2. **Filtros cada vez más pequeños**: los trozos pasan por rejillas de 10 cm, 5 cm, 1 cm, 1 mm; el contador sube en cada filtro.
3. **Multiplicación exponencial**: 1 objeto → 2 → 4 … → 2³⁰; cámara que se aleja para dar escala (cubos instanciados).
4. **Reacciones en cadena**: dominós / bolas que se rompen y rompen otras (física analítica + Voronoi).
5. **Trituradora de rodillos**, **martillo pilón cada vez más rápido**, **caída desde alturas crecientes** (1 m → 10 km).
6. **Resultados inesperados**: el objeto «gana» (la prensa se rompe), o el último corte revela algo dentro.
7. **«¿Cuántos cortes aguanta?»** (pregunta en pantalla + comentarios eligen el siguiente objeto).
