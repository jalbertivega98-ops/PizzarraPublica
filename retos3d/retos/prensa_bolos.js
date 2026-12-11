// BOLA DE BOLOS vs PRENSA HIDRÁULICA
import { run, breakForce } from './prensa.js';
import { fmtN } from '../engine.js';

// bola de 21,8 cm (R = 0,109 m), cubierta de poliéster E ≈ 2,5 GPa, ν = 0,35; resistencia de contacto supuesta 0,6 GPa
const Fbreak = breakForce({ sigma: 0.6e9, E: 2.5e9, nu: 0.35, Rm: 0.109 });

const GLSL = `
void mat(vec3 p, vec3 n, float surf, float seed, out vec3 alb, out float rough, out float spec){
  float r = length(p / uRad);
  vec3 q = p * 1.6; float sw = fbm(q + vec3(fbm(q * 1.7) * 2.5, fbm(q * 1.3 + 4.0) * 2.5, 0.0));
  vec3 purple = vec3(0.24, 0.05, 0.42), blue = vec3(0.03, 0.10, 0.45), pink = vec3(0.75, 0.25, 0.6);
  vec3 cover = mix(blue, purple, smoothstep(0.35, 0.65, sw)); cover = mix(cover, pink, smoothstep(0.62, 0.8, sw) * 0.7);
  if (surf > 0.5) { alb = cover; rough = 0.12; spec = 0.9;
    // 3 agujeros para los dedos (discos oscuros)
    vec3 u = normalize(p);
    vec3 h1 = normalize(vec3(-0.12, 0.85, 0.55)), h2 = normalize(vec3(0.12, 0.85, 0.55)), h3 = normalize(vec3(0.0, 0.62, 0.82));
    float dh = min(min(length(u - h1), length(u - h2)), length(u - h3) * 0.85);
    if (dh < 0.085) { alb = vec3(0.01); rough = 0.6; spec = 0.05; } else if (dh < 0.1) { alb *= 0.45; }
  } else {
    vec3 cq = p / vec3(0.36, 0.52, 0.36);
    if (r > 0.9) { alb = cover * 0.9; rough = 0.5; spec = 0.2; }
    else if (dot(cq, cq) < 1.0) { alb = vec3(0.85, 0.42, 0.08) * (0.8 + 0.3 * fbm(p * 20.0)); rough = 0.5; spec = 0.25; }
    else { alb = vec3(0.70, 0.66, 0.58) * (0.75 + 0.35 * fbm(p * 26.0)); rough = 0.7; spec = 0.1; }
  }
}`;

run({
  R: 1, M1: 600, M2: 16, Fbreak, Fmax: 400, tContact: 1.0, tBreak: 11.5, tCrushEnd: 14.2, tail: 5.0, seed: 4,
  stage: { camPos: [0, 2.2, 8.4], target: [0, 1.45, 0], fov: 36, keyDir: [3, 7, 5], shadowBox: 5 },
  materialGLSL: GLSL, dust: 0x8f7aa8,
  hudHTML: (M) => `
    <div class="flash" id="flash" style="position:absolute;inset:0;background:#fff;opacity:0"></div>
    <div class="title" style="font-size:84px;top:120px">BOLA DE BOLOS<br><span style="vertical-align:0">vs</span><b>PRENSA</b> HIDRÁULICA</div>
    <div class="row" style="top:340px"><div class="box"><div class="lab">TONELADAS</div><div class="num" id="tons">0</div></div>
    <div class="box"><div class="lab r">FRAGMENTOS</div><div class="num" id="frags">1</div></div></div>
    <div class="bar" style="top:560px"><div id="barf"></div></div><div class="rate" id="bar" style="top:590px"></div>
    <div class="fin" id="fin" style="top:700px"><div class="big" style="font-size:92px">EXPLOTÓ A ${fmtN(M.Fb)} t</div><div class="sm">${fmtN(M.final)} fragmentos al final</div><div class="q">¿Qué aplastamos ahora? 👇</div></div>`,
});
