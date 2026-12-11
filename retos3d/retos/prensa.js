// FORMATO «OBJETO vs PRENSA HIDRÁULICA» — genérico (objeto, material, resistencia y tiempos en el archivo de reto).
// Modelo: fuerza que crece exponencialmente; deformación de Hertz δ ∝ F^(2/3); rotura cuando la presión de contacto
// de Hertz p0 = (6·F·E*² / (π³·R²))^(1/3) supera la resistencia del material → F_rotura = σ³·π³·R² / (6·E*²).
// Fractura: Voronoi en 2 niveles (fragmentos grandes que, al ser aplastados por el pistón, se rompen en sub-fragmentos).
// TONELADAS, BAR y FRAGMENTOS salen del modelo; FRAGMENTOS = trozos que existen realmente en la simulación.
import * as THREE from 'three';
import * as E from '../engine.js';

export function breakForce({ sigma, E: Em, nu, Rm }) { const Es = Em / (1 - nu * nu); return (sigma ** 3 * Math.PI ** 3 * Rm ** 2) / (6 * Es * Es) / 9806.65; } // toneladas

export function run(cfg) {
  const { R = 1, M1 = 600, M2 = 16, tContact = 1.0, tBreak = 12, tCrushEnd = 14.4, tail = 4.6, seed = 3, materialGLSL, hudHTML, Fmax = 200, pistonD = 0.3 } = cfg;
  const Fb = cfg.Fbreak; // toneladas (calculado con breakForce en el archivo de reto)
  const st = E.makeStage(cfg.stage); const { scene, camera, renderer, key, rim } = st;
  scene.background = E.canvasTex(4, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2026'); gr.addColorStop(1, '#050506'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  // ---- prensa ----
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, metalness: 1, roughness: 0.32 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e9ec, metalness: 1, roughness: 0.12 });
  const paint = new THREE.MeshStandardMaterial({ color: cfg.paint ?? 0xd8a31a, metalness: 0.3, roughness: 0.45 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: E.marbleTex(9), roughness: 0.8, color: 0x8a8a8a }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.9; floor.receiveShadow = true; scene.add(floor);
  const anvil = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.9, 64), steel); anvil.position.y = -0.45; anvil.receiveShadow = anvil.castShadow = true; scene.add(anvil);
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 3.2), paint); base.position.set(0, -1.15, 0); scene.add(base);
  for (const sx of [-1, 1]) { const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9, 0.8), paint); col.position.set(sx * 2.75, 3.5, -0.3); col.castShadow = col.receiveShadow = true; scene.add(col); }
  const ram = new THREE.Group(); scene.add(ram);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.45, 64), steel); plate.position.y = 0.225; plate.castShadow = true; ram.add(plate);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 8, 48), chrome); rod.position.y = 0.45 + 4; ram.add(rod);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 48), paint); collar.position.y = 0.6; ram.add(collar);
  const shadow = E.blobShadow(scene, { rx: 1.1, rz: 1.1, alpha: 0.6, y: 0.003 });

  // ---- modelo de fuerza ----
  const kF = 4.2; const Fpre = (t) => (t <= tContact ? 0 : Fb * (Math.exp(kF * (t - tContact) / (tBreak - tContact)) - 1) / (Math.exp(kF) - 1));
  const squash = (F) => 1 - 0.035 * Math.pow(Math.min(F, Fb) / Fb, 2 / 3); // Hertz: δ ∝ F^(2/3) (exagerado ×visual)
  const sB = squash(Fb);
  const ramBottom = (t) => {
    if (t < tContact) { const u = E.easeOut(t / tContact); return E.lerp(6.5, 2 * R, u); }
    if (t < tBreak) return 2 * R * squash(Fpre(t));
    const u = E.win(t, tBreak, tCrushEnd); return E.lerp(2 * R * sB, 0.09, 1 - Math.pow(1 - u, 1.6));
  };
  const Fpost = (t) => { const rb = ramBottom(t); const u = E.clamp((2 * R * sB - rb) / (2 * R * sB - 0.09)); return 2 + (Fmax - 2) * Math.pow(u, 4); };
  const tLift = tCrushEnd + 0.5; const force = (t) => (t < tBreak ? Fpre(t) : t < tBreak + 0.12 ? E.lerp(Fb, 4, (t - tBreak) / 0.12) : t < tLift ? Fpost(t) : Fpost(tLift) * Math.max(0, 1 - (t - tLift) / 0.4));
  const bar = (F) => (F * 9806.65) / (Math.PI * (pistonD / 2) ** 2) / 1e5;

  // ---- Voronoi nivel 1 (Montecarlo para cajas y centroides) ----
  const rr = E.rng(seed); const seeds = [];
  while (seeds.length < M1) { const p = [rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1]; if (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 > 1) continue; const w = 0.3 + 0.7 * Math.exp(-(p[0] ** 2 + p[2] ** 2) / 0.25); if (rr() < w) seeds.push(p.map((v) => v * R)); }
  const NP = 260000; const pts = new Float32Array(NP * 3); const own = new Int32Array(NP);
  for (let i = 0; i < NP;) { const x = rr() * 2 - 1, y = rr() * 2 - 1, z = rr() * 2 - 1; if (x * x + y * y + z * z > 1) continue; pts[i * 3] = x * R; pts[i * 3 + 1] = y * R; pts[i * 3 + 2] = z * R; i++; }
  // rejilla de aceleración para vecino más cercano
  const GN = 10, cell = (2 * R) / GN, grid = Array.from({ length: GN ** 3 }, () => []);
  const gi = (v) => Math.min(GN - 1, Math.max(0, Math.floor((v + R) / cell)));
  seeds.forEach((s, i) => grid[(gi(s[0]) * GN + gi(s[1])) * GN + gi(s[2])].push(i));
  function nearest(x, y, z) {
    let best = -1, bd = 1e9; const cx = gi(x), cy = gi(y), cz = gi(z);
    for (let r = 0; r < GN; r++) {
      for (let a = cx - r; a <= cx + r; a++) for (let b = cy - r; b <= cy + r; b++) for (let c = cz - r; c <= cz + r; c++) {
        if (a < 0 || b < 0 || c < 0 || a >= GN || b >= GN || c >= GN) continue; if (Math.max(Math.abs(a - cx), Math.abs(b - cy), Math.abs(c - cz)) !== r) continue;
        for (const i of grid[(a * GN + b) * GN + c]) { const s = seeds[i]; const d = (s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2; if (d < bd) { bd = d; best = i; } }
      }
      if (best >= 0 && (r * cell) ** 2 > bd) break;
    }
    return best;
  }
  const frag = seeds.map((s) => ({ s, bmin: [1e9, 1e9, 1e9], bmax: [-1e9, -1e9, -1e9], c: [0, 0, 0], n: 0, pts: [] }));
  for (let i = 0; i < NP; i++) { const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2]; const o = nearest(x, y, z); own[i] = o; const f = frag[o]; f.n++; f.c[0] += x; f.c[1] += y; f.c[2] += z; f.pts.push(i); for (let k = 0; k < 3; k++) { const v = pts[i * 3 + k]; if (v < f.bmin[k]) f.bmin[k] = v; if (v > f.bmax[k]) f.bmax[k] = v; } }
  const bis = (a, b) => { const n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...n); n[0] /= l; n[1] /= l; n[2] /= l; return [n[0], n[1], n[2], (n[0] * (a[0] + b[0]) + n[1] * (a[1] + b[1]) + n[2] * (a[2] + b[2])) / 2]; };
  frag.forEach((f, i) => {
    if (f.n) f.c = f.c.map((v) => v / f.n); else f.c = [...f.s];
    const nb = seeds.map((s, j) => [j, (s[0] - f.s[0]) ** 2 + (s[1] - f.s[1]) ** 2 + (s[2] - f.s[2]) ** 2]).filter((a) => a[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 16);
    f.planes = nb.map(([j]) => bis(f.s, seeds[j]));
    const m = 0.06; f.bmin = f.bmin.map((v) => Math.max(-R, v - m)); f.bmax = f.bmax.map((v) => Math.min(R, v + m)); f.ext = f.bmax[1] - f.c[1]; f.lo = f.c[1] - f.bmin[1];
    f.tint = 0.92 + 0.16 * rr(); f.seed = rr();
  });
  const live = frag.filter((f) => f.n > 30);

  // ---- trayectorias tras la rotura (integración determinista a 240 Hz) ----
  const g = 30, dt = 1 / 240;
  live.forEach((f) => {
    const rxz = Math.hypot(f.c[0], f.c[2]) / R; const d = rxz > 1e-3 ? [f.c[0] / (rxz * R), f.c[2] / (rxz * R)] : [1, 0];
    const sp = (rxz < 0.4 ? 0.3 + rxz * 2 : 2.2 + 7 * rxz) * (0.6 + 0.8 * rr());
    let p = [0, 0, 0], v = [d[0] * sp, (rr() * 1.4 + (f.c[1] < 0 ? 0.6 : -0.3)) * (rxz < 0.4 ? 0.2 : 1), d[1] * sp];
    const w = [(rr() - 0.5) * 14, (rr() - 0.5) * 10, (rr() - 0.5) * 14].map((x) => x * Math.min(1, sp / 3));
    const tr = []; let ang = [0, 0, 0]; let landT = null, bounces = 0;
    for (let s = 0; s <= (tCrushEnd + tail - tBreak) / dt + 2; s++) {
      if (s % 4 === 0) tr.push([...p, ...ang]);
      v[1] -= g * dt; p = p.map((x, k) => x + v[k] * dt); ang = ang.map((a, k) => a + w[k] * dt);
      const wx = f.c[0] + p[0], wz = f.c[2] + p[2]; const onAnvil = Math.hypot(wx, wz) < 1.75; const gy = (onAnvil ? 0 : -0.9) - R + f.lo * 0.7;
      if (f.c[1] + p[1] < gy) { p[1] = gy - f.c[1]; if (v[1] < -1.5 && bounces < 2) { v[1] = -v[1] * 0.28; bounces++; if (landT === null) landT = s * dt; E.EVENTS.push({ t: +(tBreak + s * dt).toFixed(4), type: 'frag', g: Math.min(0.35, 0.05 + 0.04 * Math.abs(v[1])) }); } else v[1] = 0; v[0] *= 0.9; v[2] *= 0.9; w.forEach((x, k) => (w[k] *= 0.85)); }
    }
    f.tr = tr; f.dir = d;
  });
  const trAt = (f, t) => { const u = Math.max(0, t - tBreak) / (4 * dt); const i = Math.min(f.tr.length - 2, Math.floor(u)), k = Math.min(1, u - i); const a = f.tr[i], b = f.tr[i + 1]; return a.map((x, j) => x + (b[j] - x) * k); };
  // ¿cuándo aplasta el pistón cada fragmento? (si sigue bajo el plato)
  live.forEach((f) => {
    f.tc = null;
    for (let t = tBreak; t <= tCrushEnd; t += 1 / 120) { const p = trAt(f, t); const wx = f.c[0] + p[0], wz = f.c[2] + p[2]; if (Math.hypot(wx, wz) > 1.45) continue; const top = R + f.c[1] + p[1] + f.ext * 0.8; if (ramBottom(t) <= top) { f.tc = t; break; } }
    if (f.tc !== null) E.EVENTS.push({ t: +f.tc.toFixed(4), type: 'crack', g: 0.18 });
  });
  // sub-fragmentos (nivel 2) de los que se aplastan
  live.forEach((f) => {
    if (f.tc === null) return;
    const ps = f.pts; const ss = []; for (let k = 0; k < M2 && k < ps.length; k++) { const i = ps[Math.floor(rr() * ps.length)]; ss.push([pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]]); }
    const subs = ss.map((s) => ({ s, bmin: [1e9, 1e9, 1e9], bmax: [-1e9, -1e9, -1e9], n: 0, c: [0, 0, 0] }));
    for (const i of ps) { let b = 0, bd = 1e9; for (let k = 0; k < ss.length; k++) { const d = (ss[k][0] - pts[i * 3]) ** 2 + (ss[k][1] - pts[i * 3 + 1]) ** 2 + (ss[k][2] - pts[i * 3 + 2]) ** 2; if (d < bd) { bd = d; b = k; } } const sb = subs[b]; sb.n++; for (let k = 0; k < 3; k++) { const v = pts[i * 3 + k]; sb.c[k] += v; if (v < sb.bmin[k]) sb.bmin[k] = v; if (v > sb.bmax[k]) sb.bmax[k] = v; } }
    f.subs = subs.filter((s) => s.n > 2).map((s, k, arr) => ({ ...s, c: s.c.map((v) => v / s.n), bmin: s.bmin.map((v, a) => Math.max(f.bmin[a], v - 0.05)), bmax: s.bmax.map((v, a) => Math.min(f.bmax[a], v + 0.05)), planes: [...f.planes, ...arr.filter((o) => o !== s).map((o) => bis(s.s, o.s))].slice(0, 32), tint: f.tint * (0.95 + 0.1 * rr()), seed: rr(), sp: 0.3 + rr() * 1.2 }));
  });
  const crushed = live.filter((f) => f.tc !== null).sort((a, b) => a.tc - b.tc);
  const fragCount = (t) => { if (t < tBreak) return 1; let n = live.length; for (const f of crushed) if (f.tc <= t) n += f.subs.length - 1; return n; };
  window.MODEL = { Fb, frags: live.length, final: fragCount(1e9), crushed: crushed.length };
  console.log('rotura', Fb.toFixed(1), 't; fragmentos', live.length, '→', window.MODEL.final);

  // ---- trozos ----
  const pieces = new E.Pieces(scene, { radii: [R, R, R], materialGLSL, maxPieces: 6000, gap: 0 });
  pieces.mesh.position.y = R; pieces.uniforms.uKey.value.copy(key.position).normalize(); pieces.uniforms.uRim.value.copy(rim.position).normalize();
  let ck = null; let inst = [];
  function build(t) {
    const nc = t < tBreak - 0.9 ? -1 : crushed.filter((f) => f.tc <= t).length; if (nc === ck) return; ck = nc;
    if (nc < 0) { pieces.set([{ planes: [], bmin: [-R, -R, -R], bmax: [R, R, R], seed: 0.5 }]); inst = [{ whole: true }]; return; }
    const list = []; inst = [];
    for (const f of live) {
      if (f.tc !== null && f.tc <= t) { for (const s of f.subs) { list.push({ planes: s.planes, bmin: s.bmin, bmax: s.bmax, seed: s.seed, tint: s.tint }); inst.push({ f, s }); } }
      else { list.push({ planes: f.planes, bmin: f.bmin, bmax: f.bmax, seed: f.seed, tint: f.tint }); inst.push({ f }); }
    }
    pieces.set(list);
  }

  // ---- polvo ----
  const dustN = 1400; const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: cfg.dust ?? 0xb9a7c9, roughness: 0.7 }), dustN); dust.frustumCulled = false; scene.add(dust);
  const dr = E.rng(seed + 5); const dustP = Array.from({ length: dustN }, () => { const a = dr() * Math.PI * 2, el = (dr() - 0.3) * 0.9; const sp = 2 + dr() * 9; return { p: [Math.cos(a) * 0.9, 0.9 + (dr() - 0.5) * 1.2, Math.sin(a) * 0.9], v: [Math.cos(a) * sp, el * sp * 0.6, Math.sin(a) * sp], s: 0.008 + dr() * 0.03, d: dr() * 0.08, rot: dr() * 6 }; });

  // ---- HUD ----
  E.hud(typeof hudHTML === 'function' ? hudHTML(window.MODEL) : hudHTML);
  const elT = E.$('tons'), elF = E.$('frags'), elB = E.$('bar'), barf = E.$('barf'), fin = E.$('fin');
  // eventos de sonido
  E.EVENTS.push({ t: 0, t1: tCrushEnd + 0.4, type: 'press', f0: 60, f1: 150 }); E.EVENTS.push({ t: tLift, t1: tLift + 1.3, type: 'press', f0: 120, f1: 80, g: 0.6 });
  const cr = E.rng(seed + 11); for (let t = tBreak - 1.4; t < tBreak; t += 0.02 + 0.2 * Math.pow((tBreak - t) / 1.4, 2) * cr()) E.EVENTS.push({ t: +t.toFixed(4), type: 'crack', g: 0.12 + 0.35 * (1 - (tBreak - t) / 1.4) });
  E.EVENTS.push({ t: tBreak, type: 'burst', g: 0.75 });
  E.EVENTS.sort((a, b) => a.t - b.t);
  const DUR = tCrushEnd + tail;

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(), S = new THREE.Matrix4(), tmp = new THREE.Object3D();
  function update(t) {
    const F = force(t), rb = ramBottom(Math.min(t, tCrushEnd)); ram.position.y = rb + 1.7 * E.smooth(E.win(t, tLift, tLift + 1.2));
    build(t);
    const s = t < tBreak ? squash(Math.max(0, F)) : sB; const sx = 1 / Math.sqrt(s);
    // deformación (aplastado respecto a la base de la bola)
    S.makeTranslation(0, -R, 0).multiply(new THREE.Matrix4().makeScale(sx, s, sx)).multiply(new THREE.Matrix4().makeTranslation(0, R, 0));
    pieces.uniforms.uGap.value = t < tBreak - 0.9 ? 0 : t < tBreak ? 0.012 * E.smooth(E.win(t, tBreak - 0.9, tBreak)) : 0.012;
    for (let i = 0; i < inst.length; i++) {
      const it = inst[i]; if (it.whole) { pieces.setMatrix(i, S); continue; }
      const f = it.f; const tr = trAt(f, t); const tf = f.tc !== null ? Math.min(t, f.tc) : t; const P = f.tc !== null && t > f.tc ? trAt(f, f.tc) : tr;
      eul.set(P[3], P[4], P[5]); q.setFromEuler(eul);
      m4.makeRotationFromQuaternion(q); const c = new THREE.Vector3(...f.c), rc = c.clone().applyQuaternion(q);
      m4.setPosition(c.x - rc.x + P[0], c.y - rc.y + P[1], c.z - rc.z + P[2]);
      if (it.s) { // sub-fragmento aplastado: se aplana contra el yunque y resbala hacia fuera
        const age = t - f.tc; const top = R + f.c[1] + P[1] + f.ext; const fy = E.clamp((rb - 0.0) / Math.max(0.05, top), 0.06, 1);
        const sc = it.s.c; const dx = sc[0] - f.c[0], dz = sc[2] - f.c[2]; const dl = Math.hypot(dx, dz) || 1;
        const slide = it.s.sp * (1 - Math.exp(-age * 3)) * (1 - fy) * 0.9;
        const flat = new THREE.Matrix4().makeTranslation(0, -R, 0).multiply(new THREE.Matrix4().makeScale(1, fy, 1)).multiply(new THREE.Matrix4().makeTranslation(0, R, 0));
        const mv = new THREE.Matrix4().makeTranslation((dx / dl) * slide + f.dir[0] * slide * 0.5, 0, (dz / dl) * slide + f.dir[1] * slide * 0.5);
        m4.premultiply(flat).premultiply(mv);
      }
      m4.multiply(S); pieces.setMatrix(i, m4);
    }
    pieces.commit();
    shadow.material.opacity = 0.6 * (1 - E.win(t, tBreak, tBreak + 0.4));
    // polvo
    let di = 0; const ad = t - tBreak;
    if (ad > 0 && ad < 2.5) for (const d of dustP) { const a = ad - d.d; if (a <= 0) continue; const y = d.p[1] + d.v[1] * a - 0.5 * g * 0.5 * a * a; if (y < -0.9) continue; const fade = 1 - a / 2.5; tmp.position.set(d.p[0] + d.v[0] * a * Math.exp(-a * 0.8), Math.max(y, Math.hypot(d.p[0] + d.v[0] * a, d.p[2] + d.v[2] * a) < 1.75 ? 0.01 : -0.89), d.p[2] + d.v[2] * a * Math.exp(-a * 0.8)); tmp.rotation.set(d.rot + a * 5, d.rot * 2 + a * 3, 0); tmp.scale.setScalar(d.s * fade); tmp.updateMatrix(); dust.setMatrixAt(di++, tmp.matrix); }
    dust.count = di; dust.instanceMatrix.needsUpdate = true;
    // HUD
    elT.textContent = F < 10 ? F.toFixed(1).replace('.', ',') : E.fmtN(F);
    elB.textContent = `${E.fmtN(bar(F))} bar`;
    elF.textContent = E.fmtN(fragCount(t)); barf.style.width = (100 * Math.min(1, F / Fmax)).toFixed(2) + '%';
    const fu = E.easeOut(E.win(t, tCrushEnd + 1.6, tCrushEnd + 2.1)); fin.style.opacity = fu; fin.style.transform = `scale(${0.8 + 0.2 * fu})`;
    const fl = E.$('flash'); if (fl) fl.style.opacity = t > tBreak && t < tBreak + 0.25 ? 0.35 * (1 - (t - tBreak) / 0.25) : 0;
  }
  E.start({ dur: DUR, renderer, scene, camera, update });
}
