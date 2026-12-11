// MOTOR RETOS 3D — simulaciones «X vs 1000 cortes», prensa, fragmentación…
// Determinista: window.renderAt(t) dibuja el fotograma del segundo t (mismo patrón que terror/ y pizzaville/).
// Idea clave: cada trozo es «sólido ∩ poliedro convexo» trazado por rayos en el shader de fragmentos.
// Un solo InstancedMesh dibuja miles de trozos con geometría EXACTA (corteza curva, caras de corte planas),
// sin mallas por trozo: cada instancia lleva un índice a sus planos en una textura de datos.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const W = 1080, H = 1920;
export const SS = +(new URLSearchParams(location.search).get('ss') || 1.5); // supersampling

// ---------- utilidades ----------
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const win = (t, a, b) => clamp((t - a) / (b - a));
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x) => Math.pow(clamp(x), 2.2);
export const fmt = (n) => Math.round(n).toLocaleString('es-ES').replace(/,/g, '.').replace(/ /g, '.');
// en es-ES los números de 4 cifras no llevan punto: forzamos agrupación siempre
export function fmtN(n) { const s = String(Math.round(n)); return s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

// ---------- texturas procedurales ----------
export function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function woodTex(seed = 3, base = [150, 98, 58]) {
  const r = rng(seed);
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 420; k++) {
      const y = r() * h, a = 0.04 + r() * 0.12, dk = r() < 0.5;
      g.strokeStyle = dk ? `rgba(70,35,10,${a})` : `rgba(230,180,120,${a * 0.6})`; g.lineWidth = 1 + r() * 4;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.004 + k) * 6 + (r() - 0.5) * 3); g.stroke();
    }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(60,30,10,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 30 + r() * 120, 1); }
    // marcas de cuchillo
    for (let k = 0; k < 160; k++) { g.strokeStyle = `rgba(255,235,210,${0.05 + r() * 0.08})`; g.lineWidth = 1; const x = r() * w, y = r() * h, l = 20 + r() * 90, an = r() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
  });
}
export function marbleTex(seed = 5, dark = true) {
  const r = rng(seed);
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = dark ? '#1b1d21' : '#d9d6d0'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = dark ? `rgba(200,200,210,${0.03 + r() * 0.08})` : `rgba(60,60,70,${0.03 + r() * 0.1})`; g.lineWidth = 0.5 + r() * 3;
      let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 40; s++) { x += (r() - 0.3) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke();
    }
    for (let k = 0; k < 6000; k++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, [3, 3]);
}

// ---------- escena de estudio ----------
export function makeStage({ bg = ['#2a2d33', '#07080a'], camPos = [0, 3, 6.5], target = [0, 0.6, 0], fov = 36, keyDir = [3, 6, 4], keyInt = 2.6, shadowBox = 4 } = {}) {
  const canvas = document.getElementById('c');
  canvas.width = W * SS; canvas.height = H * SS;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = canvasTex(4, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.05, 100); camera.position.set(...camPos); camera.lookAt(...target);
  const key = new THREE.DirectionalLight(0xfff1e0, keyInt); key.position.set(...keyDir); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -shadowBox, right: shadowBox, top: shadowBox, bottom: -shadowBox, near: 0.5, far: 30 }); key.shadow.bias = -0.0005; key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd4ff, 1.1); rim.position.set(-4, 3, -5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xdde6ff, 0x2a1e14, 0.5));
  return { renderer, scene, camera, key, rim };
}

export function counter(scene, { w = 7, d = 5, y = 0, seed = 5 } = {}) {
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), new THREE.MeshStandardMaterial({ map: marbleTex(seed), roughness: 0.35, metalness: 0 }));
  top.position.y = y - 0.15; top.receiveShadow = true; scene.add(top); return top;
}
export function board(scene, { w = 3.6, d = 2.8, h = 0.14 } = {}) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, 0.04), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.62 }));
  m.position.y = -h / 2; m.receiveShadow = true; m.castShadow = true; scene.add(m); return m;
}
// sombra de contacto suave (los trozos trazados por rayos no proyectan sombra real)
export function blobShadow(scene, { rx = 1, rz = 1, y = 0.002, alpha = 0.55 } = {}) {
  const tex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, [1, 1], false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: alpha, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.scale.set(rx, rz, 1); m.renderOrder = 1; scene.add(m); return m;
}

// ---------- cuchillo de chef (perfil extruido) ----------
export function makeKnife({ L = 2.3, Hb = 0.42, ghosts = 4 } = {}) {
  const s = new THREE.Shape();
  // hoja: filo abajo (y=0), lomo arriba, punta en +x
  s.moveTo(0, 0); s.lineTo(L * 0.72, 0); s.quadraticCurveTo(L * 0.93, 0.02, L, Hb * 0.62); s.lineTo(L * 0.78, Hb * 0.92); s.lineTo(0, Hb); s.lineTo(0, 0);
  const blade = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 16 });
  blade.translate(0, 0, -0.009);
  const hs = new THREE.Shape(); const HL = 0.95;
  hs.moveTo(0, Hb * 0.28); hs.lineTo(-HL * 0.9, Hb * 0.34); hs.quadraticCurveTo(-HL, Hb * 0.5, -HL * 0.9, Hb * 0.8); hs.lineTo(0, Hb * 0.9); hs.lineTo(0, Hb * 0.28);
  const handle = new THREE.ExtrudeGeometry(hs, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 12 });
  handle.translate(0, 0, -0.035);
  const bm = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.18 });
  const hm = new THREE.MeshStandardMaterial({ color: 0x17120e, metalness: 0.1, roughness: 0.45 });
  const make = (opacity) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(blade, opacity < 1 ? bm.clone() : bm), h = new THREE.Mesh(handle, opacity < 1 ? hm.clone() : hm);
    if (opacity < 1) for (const m of [b, h]) { m.material.transparent = true; m.material.opacity = opacity; m.material.depthWrite = false; }
    b.castShadow = h.castShadow = opacity === 1; g.add(b, h);
    for (const x of [-0.25, -0.5, -0.75]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xb8b8b8, metalness: 1, roughness: 0.3, transparent: opacity < 1, opacity })); r.rotation.x = Math.PI / 2; r.position.set(x, Hb * 0.59, 0); g.add(r); }
    // pivote: centro del filo (para colocar el corte)
    const p = new THREE.Group(); g.position.x = -L * 0.45; p.add(g); return p;
  };
  const main = make(1); const gh = []; for (let i = 0; i < ghosts; i++) gh.push(make(0.28));
  return { main, ghosts: gh, L, Hb };
}

// ---------- SISTEMA DE TROZOS (sólido ∩ poliedro convexo, por rayos) ----------
// solid: { type: 'ellipsoid', r: [a,b,c] }  (coordenadas locales del objeto)
// cada trozo: { planes: [[nx,ny,nz,d],...] (dentro si n·p <= d), bmin:[..], bmax:[..], seed }
// materialGLSL define: void mat(vec3 p, vec3 n, float surf, float seed, out vec3 alb, out float rough, out float spec)
export class Pieces {
  constructor(scene, { radii, materialGLSL, maxPieces = 70000, maxPlanes = 1 << 21, gap = 0.004 }) {
    this.max = maxPieces; this.TW = 2048; const TH = Math.ceil(maxPlanes / this.TW);
    this.planeData = new Float32Array(this.TW * TH * 4);
    this.planeTex = new THREE.DataTexture(this.planeData, this.TW, TH, THREE.RGBAFormat, THREE.FloatType);
    this.planeTex.needsUpdate = true;
    const geo = new THREE.InstancedBufferGeometry(); const box = new THREE.BoxGeometry(1, 1, 1);
    geo.index = box.index; geo.setAttribute('position', box.attributes.position);
    this.aPlane = new THREE.InstancedBufferAttribute(new Float32Array(maxPieces * 2), 2);
    this.aBMin = new THREE.InstancedBufferAttribute(new Float32Array(maxPieces * 3), 3);
    this.aBMax = new THREE.InstancedBufferAttribute(new Float32Array(maxPieces * 3), 3);
    this.aSeed = new THREE.InstancedBufferAttribute(new Float32Array(maxPieces), 1);
    this.aTint = new THREE.InstancedBufferAttribute(new Float32Array(maxPieces), 1);
    geo.setAttribute('aPlane', this.aPlane); geo.setAttribute('aBMin', this.aBMin); geo.setAttribute('aBMax', this.aBMax); geo.setAttribute('aSeed', this.aSeed); geo.setAttribute('aTint', this.aTint);
    this.uniforms = {
      uPlanes: { value: this.planeTex }, uTW: { value: this.TW }, uRad: { value: new THREE.Vector3(...radii) }, uGap: { value: gap },
      uKey: { value: new THREE.Vector3(3, 6, 4).normalize() }, uKeyCol: { value: new THREE.Color(1, 0.95, 0.88).multiplyScalar(1.9) },
      uRim: { value: new THREE.Vector3(-4, 3, -5).normalize() }, uRimCol: { value: new THREE.Color(0.75, 0.85, 1).multiplyScalar(1.0) },
      uSky: { value: new THREE.Color(0.42, 0.46, 0.55) }, uGround: { value: new THREE.Color(0.18, 0.13, 0.09) },
      uFloorY: { value: -1e9 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide,
      vertexShader: `
        attribute vec2 aPlane; attribute vec3 aBMin; attribute vec3 aBMax; attribute float aSeed; attribute float aTint;
        varying vec3 vLocal; flat varying vec3 vCamL; flat varying vec2 vPl; flat varying mat4 vM; flat varying mat3 vN; flat varying float vSeed; flat varying float vTint;
        void main(){
          vec3 p = mix(aBMin - 0.003, aBMax + 0.003, position + 0.5);
          mat4 M = modelMatrix * instanceMatrix; vM = M; vN = transpose(inverse(mat3(M)));
          vLocal = p; vCamL = (inverse(M) * vec4(cameraPosition, 1.0)).xyz; vPl = aPlane; vSeed = aSeed; vTint = aTint;
          gl_Position = projectionMatrix * viewMatrix * M * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform mat4 projectionMatrix; uniform sampler2D uPlanes; uniform float uTW; uniform vec3 uRad; uniform float uGap;
        uniform vec3 uKey; uniform vec3 uKeyCol; uniform vec3 uRim; uniform vec3 uRimCol; uniform vec3 uSky; uniform vec3 uGround;
        varying vec3 vLocal; flat varying vec3 vCamL; flat varying vec2 vPl; flat varying mat4 vM; flat varying mat3 vN; flat varying float vSeed; flat varying float vTint;
        float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
          return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float a = 0.5, s = 0.0; for(int i = 0; i < 5; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
        ${materialGLSL}
        void main(){
          vec3 ro = vCamL, rd = normalize(vLocal - vCamL);
          vec3 o = ro / uRad, d = rd / uRad; float a = dot(d,d), b = dot(o,d), c = dot(o,o) - 1.0, h = b*b - a*c;
          if (h < 0.0) discard; h = sqrt(h);
          float tn = (-b - h) / a, tf = (-b + h) / a; vec3 nn = (ro + rd * tn) / (uRad * uRad); float surf = 1.0;
          int off = int(vPl.x), cnt = int(vPl.y);
          for (int k = 0; k < 32; k++) { if (k >= cnt) break; int id = off + k;
            vec4 pl = texelFetch(uPlanes, ivec2(id % int(uTW), id / int(uTW)), 0);
            float dn = dot(pl.xyz, rd), dist = pl.w - uGap - dot(pl.xyz, ro);
            if (abs(dn) < 1e-7) { if (dist < 0.0) discard; continue; }
            float t = dist / dn;
            if (dn > 0.0) tf = min(tf, t); else if (t > tn) { tn = t; nn = pl.xyz; surf = 0.0; }
          }
          if (tn > tf || tn < 0.0) discard;
          vec3 p = ro + rd * tn;
          vec4 wp = vM * vec4(p, 1.0); vec4 cp = projectionMatrix * viewMatrix * wp;
          gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
          vec3 N = normalize(vN * nn), V = normalize(cameraPosition - wp.xyz);
          vec3 alb; float rough, spec; mat(p, normalize(nn), surf, vSeed, alb, rough, spec);
          alb *= vTint;
          float dk = max(dot(N, uKey), 0.0), dr = max(dot(N, uRim), 0.0);
          vec3 amb = mix(uGround, uSky, N.y * 0.5 + 0.5);
          float sh = 2.0 / max(rough * rough, 0.002);
          float sk = pow(max(dot(N, normalize(uKey + V)), 0.0), sh) * spec * min((sh + 2.0) / 8.0, 3.0);
          float sr = pow(max(dot(N, normalize(uRim + V)), 0.0), sh) * spec * min((sh + 2.0) / 8.0, 3.0);
          float fr = pow(1.0 - max(dot(N, V), 0.0), 5.0);
          // oclusión aproximada: zonas bajas y caras interiores algo más oscuras
          float ao = mix(0.7, 1.0, smoothstep(-1.0, 0.4, p.y / uRad.y));
          vec3 col = alb * (uKeyCol * dk + uRimCol * dr * 0.6 + amb * ao) + uKeyCol * sk + uRimCol * sr * 0.6 + fr * spec * 0.5 * uSky;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxPieces); this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.geo = geo; scene.add(this.mesh); this.n = 0; this.np = 0;
  }
  // define el conjunto de trozos (solo cuando cambia la topología)
  set(list) {
    let np = 0; const pd = this.planeData;
    for (let i = 0; i < list.length; i++) {
      const pc = list[i]; this.aPlane.array[i * 2] = np; this.aPlane.array[i * 2 + 1] = pc.planes.length;
      for (const pl of pc.planes) { pd.set(pl, np * 4); np++; }
      this.aBMin.array.set(pc.bmin, i * 3); this.aBMax.array.set(pc.bmax, i * 3); this.aSeed.array[i] = pc.seed ?? (i * 0.6180339 % 1); this.aTint.array[i] = pc.tint ?? 1;
    }
    this.n = list.length; this.np = np; this.mesh.count = list.length;
    for (const a of [this.aPlane, this.aBMin, this.aBMax, this.aSeed, this.aTint]) { a.needsUpdate = true; a.clearUpdateRanges?.(); }
    this.planeTex.needsUpdate = true;
  }
  setMatrix(i, m) { this.mesh.setMatrixAt(i, m); }
  commit() { this.mesh.instanceMatrix.needsUpdate = true; }
}

// trozo-celda (caja alineada) → 6 planos
export function boxPiece(bmin, bmax, seed) {
  return { planes: [[1, 0, 0, bmax[0]], [-1, 0, 0, -bmin[0]], [0, 1, 0, bmax[1]], [0, -1, 0, -bmin[1]], [0, 0, 1, bmax[2]], [0, 0, -1, -bmin[2]]], bmin, bmax, seed };
}
// ¿la caja toca el elipsoide? (exacto: en espacio escalado el elipsoide es una esfera)
export function boxHitsEllipsoid(bmin, bmax, R) {
  let s = 0; for (let k = 0; k < 3; k++) { const c = clamp(0, bmin[k], bmax[k]) / R[k]; s += c * c; } return s <= 1;
}

// HUD: contadores y textos (HTML encima del canvas)
export function hud(html) { document.getElementById('ov').innerHTML = html; }
export const $ = (id) => document.getElementById(id);

// registro de eventos de sonido
export const EVENTS = []; window.EVENTS = EVENTS;
export function start({ dur, renderer, scene, camera, update }) {
  window.DUR = dur;
  window.renderAt = (t) => { update(t); renderer.render(scene, camera); };
  window.ready = true;
}
