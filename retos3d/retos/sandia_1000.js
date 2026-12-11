// SANDÍA vs 1.000 CORTES
import { run } from './cortes.js';
import { fmtN } from '../engine.js';

export const SANDIA_GLSL = `
void mat(vec3 p, vec3 n, float surf, float seed, out vec3 alb, out float rough, out float spec){
  vec3 q = p / uRad; float r = length(q);
  if (surf > 0.5) {
    float ang = atan(q.x, q.y);
    float w = fbm(p * 2.2) * 2.6 + fbm(p * 7.0) * 0.6;
    float st = sin(ang * 8.0 + w);
    float m = smoothstep(-0.35, 0.35, st);
    vec3 dark = vec3(0.025, 0.11, 0.025), light = vec3(0.22, 0.40, 0.11);
    alb = mix(light, dark, m) * (0.8 + 0.4 * fbm(p * 22.0));
    alb = mix(alb, vec3(0.62, 0.56, 0.22), smoothstep(-0.78, -0.97, q.y) * 0.85);
    rough = 0.32; spec = 0.55;
  } else {
    float gr = fbm(p * 30.0);
    if (r > 0.968) { alb = vec3(0.05, 0.2, 0.05); rough = 0.5; spec = 0.2; }
    else if (r > 0.905) { alb = mix(vec3(0.80, 0.86, 0.62), vec3(0.62, 0.8, 0.45), smoothstep(0.93, 0.968, r)); rough = 0.4; spec = 0.35; }
    else if (r > 0.855) { alb = mix(vec3(0.92, 0.42, 0.40), vec3(0.85, 0.82, 0.62), smoothstep(0.855, 0.905, r)); rough = 0.3; spec = 0.6; }
    else { alb = vec3(0.80, 0.06, 0.09) * (0.72 + 0.5 * gr); rough = 0.22; spec = 0.9; }
    // pepitas: una por celda de una rejilla 3D, solo en el anillo interior
    vec3 cs = p * 5.5; vec3 ci = floor(cs); vec3 f = fract(cs);
    vec3 sp = vec3(hash(ci), hash(ci + 7.1), hash(ci + 3.3)) * 0.5 + 0.25;
    vec3 dd = (f - sp) / vec3(0.09, 0.15, 0.09);
    float rs = length((ci + sp) / 5.5 / uRad);
    if (dot(dd, dd) < 1.0 && rs > 0.35 && rs < 0.78 && hash(ci + 1.7) > 0.35) { alb = vec3(0.03, 0.02, 0.015); rough = 0.15; spec = 1.0; }
  }
}`;

run({
  N: 1000, R: [0.98, 0.9, 1.22], order: ['x', 'z', 'y'], V: 31,
  t0: 1.2, tEnd: 17.2, r0: 0.85, hold: 0.7, collapseDur: 2.3, tail: 2.6,
  stage: { camPos: [2.6, 3.4, 6.9], target: [0, 0.55, 0], fov: 35, keyDir: [3, 7, 4] },
  board: { w: 4.2, d: 3.4 },
  materialGLSL: SANDIA_GLSL, juice: 0xb3101c,
  hudHTML: (M) => `
    <div class="title">SANDÍA<span>vs</span><b>1.000</b> CORTES</div>
    <div class="row"><div class="box"><div class="lab">CUTS</div><div class="num" id="cuts">0</div></div>
    <div class="box"><div class="lab r">CUBES</div><div class="num" id="cubes">1</div></div></div>
    <div class="bar"><div id="barf"></div></div><div class="rate" id="rate"></div>
    <div class="fin" id="fin"><div class="big">${fmtN(M.final)}</div><div class="sm">cubos de sandía con 1.000 cortes</div><div class="q">¿Qué cortamos ahora? 👇</div></div>`,
});
