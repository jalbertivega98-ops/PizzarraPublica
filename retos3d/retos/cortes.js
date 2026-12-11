// FORMATO «OBJETO vs N CORTES» — genérico: cambia objeto/material/N/tiempos desde un archivo de reto.
// Modelo matemático: los cortes son planos alineados (x, z vertical; y horizontal) que se alternan.
// Tras cada corte, CUBES = nº exacto de celdas de la rejilla que tocan el objeto (elipsoide).
// Visualmente se dibujan los primeros V cortes de cada eje (V configurable); el resto solo existe en el modelo
// (a partir de cierto punto los trozos miden menos de un píxel, así que no se pueden ver de todos modos).
import * as THREE from 'three';
import * as E from '../engine.js';

const AX = { x: 0, y: 1, z: 2 };

function bfsOrder(G) { // orden de corte que divide siempre el hueco más grande → refinamiento uniforme
  const out = [], q = [[0, G]];
  for (let h = 0; h < q.length; h++) { const [lo, hi] = q[h]; if (hi - lo < 2) continue; const m = (lo + hi) >> 1; out.push(m); q.push([lo, m], [m, hi]); }
  return out;
}
function countIn(sorted, a, b) { // nº de valores en (a,b)
  const lb = (v) => { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= v) lo = m + 1; else hi = m; } return lo; };
  const ub = (v) => { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; } return lo; };
  return Math.max(0, ub(b) - lb(a));
}
function insertSorted(arr, v) { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; } arr.splice(lo, 0, v); }

// nº exacto de celdas (de la rejilla definida por los cortes) que tocan el elipsoide
function countCells(cx, cy, cz, R) {
  const bx = [-R[0], ...cx, R[0]], bz = [-R[2], ...cz, R[2]];
  let n = 0;
  for (let i = 0; i + 1 < bx.length; i++) {
    const mx = bx[i] <= 0 && bx[i + 1] >= 0 ? 0 : Math.min(Math.abs(bx[i]), Math.abs(bx[i + 1])); const qx = (mx / R[0]) ** 2; if (qx > 1) continue;
    for (let k = 0; k + 1 < bz.length; k++) {
      const mz = bz[k] <= 0 && bz[k + 1] >= 0 ? 0 : Math.min(Math.abs(bz[k]), Math.abs(bz[k + 1])); const rem = 1 - qx - (mz / R[2]) ** 2; if (rem < 0) continue;
      const h = R[1] * Math.sqrt(rem); n += 1 + countIn(cy, -h, h);
    }
  }
  return n;
}

export function run(cfg) {
  const { N = 1000, R = [1, 1, 1], order = ['x', 'z', 'y'], V = 31, t0 = 1.3, tEnd = 17.6, r0 = 0.9, hold = 0.6, collapseDur = 2.2, tail = 2.6, materialGLSL, hudHTML, seed = 1 } = cfg;
  const st = E.makeStage(cfg.stage);
  const { scene, camera, renderer, key, rim } = st;
  E.counter(scene); E.board(scene, cfg.board);
  const shadow = E.blobShadow(scene, { rx: R[0] * 0.95, rz: R[2] * 0.9, alpha: 0.5 });
  const shadowPile = E.blobShadow(scene, { rx: 1.7, rz: 1.5, alpha: 0 });
  const knife = E.makeKnife(cfg.knife); scene.add(knife.main); knife.ghosts.forEach((g) => scene.add(g));

  // ---- modelo de cortes ----
  const nAx = [0, 0, 0]; const seq = [];
  for (let i = 0; i < N; i++) nAx[AX[order[i % order.length]]]++;
  const pos = [0, 1, 2].map((a) => bfsOrder(nAx[a] + 1).map((k) => -R[a] + (2 * R[a] * k) / (nAx[a] + 1)));
  const used = [0, 0, 0];
  for (let i = 0; i < N; i++) { const a = AX[order[i % order.length]]; seq.push({ a, p: pos[a][used[a]++] }); }
  // tiempos: ritmo exponencial r(t) = r0·e^{k(t-t0)} con N cortes justo en tEnd
  let lo = 0.001, hi = 5; const F = (k) => (r0 / k) * (Math.exp(k * (tEnd - t0)) - 1) - N;
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (F(m) > 0) hi = m; else lo = m; }
  const K = (lo + hi) / 2; const T = seq.map((_, i) => t0 + Math.log(1 + ((i + 1) * K) / r0) / K);
  const rateAt = (t) => (t < t0 ? 0 : r0 * Math.exp(K * (t - t0)));
  // CUBES tras cada corte (exacto)
  const cubes = new Float64Array(N + 1); cubes[0] = 1; const cur = [[], [], []];
  for (let i = 0; i < N; i++) { insertSorted(cur[seq[i].a], seq[i].p); cubes[i + 1] = countCells(cur[0], cur[1], cur[2], R); }
  window.MODEL = { N, final: cubes[N], K, rateEnd: rateAt(tEnd) };
  console.log('modelo', N, 'cortes → cubos', cubes[N], 'k', K.toFixed(3), 'ritmo final', rateAt(tEnd).toFixed(0), '/s');
  const nDone = (t) => { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; if (T[m] <= t) a = m + 1; else b = m; } return a; };

  // ---- trozos visibles ----
  const pieces = new E.Pieces(scene, { radii: R, materialGLSL, maxPieces: 1.2 * (V + 1) ** 3 | 0, gap: cfg.gap ?? 0.005 });
  pieces.mesh.position.y = R[1];
  pieces.uniforms.uKey.value.copy(key.position).normalize(); pieces.uniforms.uRim.value.copy(rim.position).normalize();
  let cacheKey = ''; let cells = [];
  function buildVisible(c) {
    const vis = [0, 1, 2].map((a) => { let n = 0; for (let i = 0; i < c; i++) if (seq[i].a === a) n++; return Math.min(n, V); });
    const k = vis.join(','); if (k === cacheKey) return; cacheKey = k;
    const cutsA = [0, 1, 2].map((a) => pos[a].slice(0, vis[a]).sort((p, q) => p - q));
    const B = [0, 1, 2].map((a) => [-R[a], ...cutsA[a], R[a]]);
    cells = []; const list = []; const rr = E.rng(seed + 7);
    for (let i = 0; i + 1 < B[0].length; i++) for (let j = 0; j + 1 < B[1].length; j++) for (let l = 0; l + 1 < B[2].length; l++) {
      const bmin = [B[0][i], B[1][j], B[2][l]], bmax = [B[0][i + 1], B[1][j + 1], B[2][l + 1]];
      if (!E.boxHitsEllipsoid(bmin, bmax, R)) continue;
      const planes = [];
      if (i > 0) planes.push([-1, 0, 0, -bmin[0]]); if (i + 2 < B[0].length) planes.push([1, 0, 0, bmax[0]]);
      if (j > 0) planes.push([0, -1, 0, -bmin[1]]); if (j + 2 < B[1].length) planes.push([0, 1, 0, bmax[1]]);
      if (l > 0) planes.push([0, 0, -1, -bmin[2]]); if (l + 2 < B[2].length) planes.push([0, 0, 1, bmax[2]]);
      // caja ajustada al elipsoide para no gastar fragmentos
      const bm = bmin.map((v, a) => Math.max(v, -R[a])), bM = bmax.map((v, a) => Math.min(v, R[a]));
      const s = rr(); list.push({ planes, bmin: bm, bmax: bM, seed: s, tint: 0.94 + 0.12 * rr() });
      cells.push({ c: [(bm[0] + bM[0]) / 2, (bm[1] + bM[1]) / 2, (bm[2] + bM[2]) / 2], s: [bM[0] - bm[0], bM[1] - bm[1], bM[2] - bm[2]], seed: s });
    }
    pieces.set(list); pile = null;
  }

  // ---- montón final (mapa de alturas + relajación tipo arena) ----
  let pile = null;
  function buildPile() {
    const rr = E.rng(seed + 99); const cs = (2 * R[0]) / (V + 1); const G = 160, off = G / 2; const Hm = new Float32Array(G * G);
    const jit = cells.map(() => rr() * R[1] * 1.2); const idx = cells.map((_, i) => i).sort((a, b) => cells[a].c[1] + jit[a] - cells[b].c[1] - jit[b]);
    const out = new Array(cells.length);
    for (const i of idx) {
      const c = cells[i]; const yb = c.c[1] + R[1]; // altura sobre la tabla
      const spread = 1 + 0.3 * (yb / (2 * R[1])) + 0.15 * rr();
      let gx = Math.round((c.c[0] * spread + (rr() - 0.5) * cs) / cs) + off, gz = Math.round((c.c[2] * spread + (rr() - 0.5) * cs) / cs) + off;
      for (let it = 0; it < 40; it++) { // rueda hacia el vecino más bajo si el desnivel supera ~1 cubo
        let best = null, bh = Hm[gx * G + gz] - cs * 1.05;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const h = Hm[(gx + dx) * G + gz + dz]; if (h < bh) { bh = h; best = [dx, dz]; } }
        if (!best) break; gx += best[0]; gz += best[1];
      }
      const h = Hm[gx * G + gz]; const sy = c.s[1];
      out[i] = { x: (gx - off) * cs + (rr() - 0.5) * cs * 0.25, z: (gz - off) * cs + (rr() - 0.5) * cs * 0.25, y: h + sy / 2 - R[1], yaw: (rr() - 0.5) * 0.9, tilt: (rr() - 0.5) * 0.25, delay: 0.25 * rr() + 0.35 * (1 - Math.hypot(c.c[0] / R[0], c.c[2] / R[2]) / 1.4) * (1 - yb / (2 * R[1])) };
      Hm[gx * G + gz] += Math.max(sy, cs) * 0.92;
    }
    pile = out;
  }

  // ---- gotas de zumo ----
  const dropN = 1600; const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: cfg.juice ?? 0xb0101a, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.9 }), dropN);
  drops.frustumCulled = false; scene.add(drops);

  // ---- cuchillo: poses ----
  const Q = { 0: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)), 2: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)) };
  Q[1] = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  const top = 2 * R[1] + 0.3;
  function poseStart(c) { const { a, p } = seq[c]; if (a === 0) return [new THREE.Vector3(p, top, 0), Q[0]]; if (a === 2) return [new THREE.Vector3(0.15, top, p), Q[2]]; return [new THREE.Vector3(R[0] + 0.12, p + R[1], -0.1), Q[1]]; }
  function poseEnd(c) { const { a, p } = seq[c]; if (a === 0) return [new THREE.Vector3(p, 0.006, 0), Q[0]]; if (a === 2) return [new THREE.Vector3(0.15, 0.006, p), Q[2]]; return [new THREE.Vector3(-R[0] - 0.15, p + R[1], -0.1), Q[1]]; }
  const rest = [new THREE.Vector3(1.6, top + 0.4, 0.3), Q[2]];
  function knifePose(t, obj) {
    let c = nDone(t); // corte en curso = c
    let pA, qA, pB, qB, pC, qC, u;
    if (c >= N) { // se retira tras el último corte
      const [pe, qe] = poseEnd(N - 1); u = E.smooth(E.win(t, T[N - 1], T[N - 1] + 0.5));
      obj.position.lerpVectors(pe, new THREE.Vector3(2.6, top + 1.6, 0.8), u); obj.quaternion.slerpQuaternions(qe, Q[2], u); return;
    }
    const ta = c === 0 ? t0 - 0.9 : T[c - 1]; u = E.clamp((t - ta) / (T[c] - ta));
    [pA, qA] = c === 0 ? rest : poseEnd(c - 1); [pB, qB] = poseStart(c); [pC, qC] = poseEnd(c);
    const split = 0.42;
    if (u < split) { const v = E.smooth(u / split); obj.position.lerpVectors(pA, pB, v); obj.position.y += Math.sin(v * Math.PI) * 0.25; obj.quaternion.slerpQuaternions(qA, qB, v); }
    else { const v = Math.pow((u - split) / (1 - split), 1.7); obj.position.lerpVectors(pB, pC, v); obj.quaternion.copy(qB); }
  }

  // ---- HUD ----
  E.hud(typeof hudHTML === 'function' ? hudHTML(window.MODEL) : hudHTML);
  const elC = E.$('cuts'), elB = E.$('cubes'), bar = E.$('barf'), rateEl = E.$('rate'), fin = E.$('fin');

  // ---- eventos de sonido ----
  for (let i = 0; i < N; i++) E.EVENTS.push({ t: +T[i].toFixed(4), type: 'cut', axis: seq[i].a, rate: +rateAt(T[i]).toFixed(2) });
  const tC = tEnd + hold; // inicio del derrumbe
  const DUR = tC + collapseDur + tail;

  // precalcular montón y eventos de caída con la rejilla visual final
  buildVisible(N); buildPile();
  const g = 30; // gravedad en unidades de escena
  const fallInfo = cells.map((c, i) => { const p = pile[i]; const dy = Math.max(0.0, c.c[1] - p.y); const tf = Math.max(0.22, Math.sqrt((2 * dy) / g)); return { t1: tC + p.delay, tf }; });
  fallInfo.forEach((f) => E.EVENTS.push({ t: +(f.t1 + f.tf).toFixed(4), type: 'land' }));
  E.EVENTS.push({ t: tC, type: 'collapse' });
  E.EVENTS.sort((a, b) => a.t - b.t);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qT = new THREE.Quaternion(), v3 = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), eul = new THREE.Euler();
  const tmpObj = new THREE.Object3D();

  function update(t) {
    const c = nDone(t);
    buildVisible(c);
    if (t >= tC && !pile) buildPile();
    // trozos
    for (let i = 0; i < cells.length; i++) {
      const ce = cells[i];
      if (t < tC) { const e = 0.004 * Math.min(1, c / 30); pieces.setMatrix(i, m4.makeTranslation(ce.c[0] * e, 0, ce.c[2] * e)); continue; }
      const p = pile[i], f = fallInfo[i]; const u = E.clamp((t - f.t1) / f.tf);
      // posición: caída con gravedad en y, deslizamiento en xz; pequeño rebote al aterrizar
      const x = E.lerp(0, p.x - ce.c[0], E.smooth(u)), z = E.lerp(0, p.z - ce.c[2], E.smooth(u));
      let y = E.lerp(0, p.y - ce.c[1], u * u);
      const tb = t - (f.t1 + f.tf); if (tb > 0 && tb < 0.22) y += Math.sin((tb / 0.22) * Math.PI) * 0.06 * Math.min(1, f.tf * 2);
      // rotación alrededor del centro del trozo
      const ru = E.smooth(u); eul.set(p.tilt * ru + Math.sin(u * Math.PI) * (ce.seed - 0.5) * 1.6, p.yaw * ru, Math.sin(u * Math.PI) * (0.5 - ce.seed) * 1.2); q.setFromEuler(eul);
      m4.makeRotationFromQuaternion(q); const cc = v3.set(...ce.c); const rc = cc.clone().applyQuaternion(q);
      m4.setPosition(cc.x - rc.x + x, cc.y - rc.y + y, cc.z - rc.z + z); pieces.setMatrix(i, m4);
    }
    pieces.commit();
    const cu = E.smooth(E.win(t, tC, tC + collapseDur * 0.8)); shadow.material.opacity = 0.5 * (1 - cu); shadowPile.material.opacity = 0.4 * cu;
    // cuchillo + fantasmas (desenfoque de movimiento cuando hay varios cortes por fotograma)
    knifePose(t, knife.main); knife.main.visible = t < T[N - 1] + 0.6;
    const r = rateAt(t), fr = 1 / 30; const nG = t < tEnd && r > 9 ? knife.ghosts.length : 0;
    knife.ghosts.forEach((gk, k) => { gk.visible = k < nG; if (k < nG) knifePose(t - ((k + 1) * fr) / (nG + 1), gk); });
    // zumo
    let di = 0; const cmin = nDone(t - 0.7);
    const per = Math.max(1, Math.min(8, Math.floor(dropN / Math.max(1, c - cmin) / 1.0)));
    for (let i = cmin; i < c && di < dropN; i++) {
      const s = seq[i], age = t - T[i], rr = E.rng(i * 7 + 3);
      for (let k = 0; k < per && di < dropN; k++) {
        const an = rr() * Math.PI * 2, sp = 0.6 + rr() * 1.4; let P, Vv;
        const u1 = Math.cos(an) * 0.95, u2 = Math.abs(Math.sin(an)) * 0.95;
        if (s.a === 1) { const rad = Math.sqrt(Math.max(0, 1 - (s.p / R[1]) ** 2)); P = [-R[0] * rad * 0.9, s.p + R[1], u1 * R[2] * rad]; Vv = [-sp, 0.8 + rr(), (rr() - 0.5) * 1.5]; }
        else { const rad = Math.sqrt(Math.max(0, 1 - (s.p / R[s.a]) ** 2)); const o = s.a === 0 ? 2 : 0; P = [0, 0, 0]; P[s.a] = s.p; P[o] = u1 * R[o] * rad; P[1] = R[1] + u2 * R[1] * rad; Vv = [0, 0.6 + rr() * 1.2, 0]; Vv[o] = u1 * sp; Vv[s.a] = (rr() - 0.5) * 1.2; }
        const y = P[1] + Vv[1] * age - 0.5 * g * age * age; if (y < 0.005) continue;
        const sz = 0.008 + rr() * 0.016; tmpObj.position.set(P[0] + Vv[0] * age, y, P[2] + Vv[2] * age); tmpObj.scale.setScalar(sz * (1 - age / 0.9)); tmpObj.updateMatrix(); drops.setMatrixAt(di++, tmpObj.matrix);
      }
    }
    drops.count = di; drops.instanceMatrix.needsUpdate = true;
    // HUD
    const shownCubes = cubes[c];
    elC.textContent = E.fmtN(c); elB.textContent = E.fmtN(shownCubes); bar.style.width = ((100 * c) / N).toFixed(2) + '%';
    rateEl.textContent = t > t0 && t < tEnd + 0.1 ? `⚡ ${r < 10 ? r.toFixed(1).replace('.', ',') : E.fmtN(r)} cortes/seg` : '';
    rateEl.style.opacity = t > t0 && t < tEnd + 0.1 ? 1 : 0;
    const fu = E.easeOut(E.win(t, tC + collapseDur * 0.55, tC + collapseDur * 0.55 + 0.45));
    fin.style.opacity = fu; fin.style.transform = `scale(${0.8 + 0.2 * fu})`;
    if (cfg.onUpdate) cfg.onUpdate(t, { c, cubes: shownCubes });
  }
  E.start({ dur: DUR, renderer, scene, camera, update });
  return { pieces, MODEL: window.MODEL };
}
