// Everything 7thSense turned up with: truss, projectors, screens, servers, the drive-in, the warehouse. Plus the river and its bridges.
import * as THREE from 'three';
import { Builder, hull, canvasTex, holey, outlineMat } from './geo.js';
import { channels, drawLogo, setSpots } from './media.js';
import * as L from './layout.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = 0x120818, PAL = [0x50c8f0, 0x1ec350, 0x2369f5, 0x962d96, 0xf39200];
setSpots(L.screens);

// ---------- server artwork: two frames side by side so the lights blink. Front on the left of each, logo and lid on the right
export function serverMat(kind, mk) {
  const neon = kind === 'neon', t = canvasTex(1024, 512, (c, w, h) => {
    for (const f of [0, 1]) {
      const o = f * 512; c.fillStyle = neon ? '#04030c' : '#17191e'; c.fillRect(o, 0, 512, 512);
      for (let i = 0; i < 16; i++) { const y = i * 32; c.fillStyle = neon ? '#0a0a1c' : i % 4 === 3 ? '#23262d' : '#2c3038'; c.fillRect(o + 12, y + 3, 232, 26); c.fillStyle = '#0c0d10'; for (let k = 0; k < 9; k++) c.fillRect(o + 24 + k * 13, y + 9, 8, 14); if (neon) { c.strokeStyle = '#18d8ff'; c.lineWidth = 2; c.strokeRect(o + 12, y + 3, 232, 26); }
        for (let k = 0; k < 5; k++) { c.fillStyle = Math.sin(i * 5.1 + k * 2.7 + f * 9) > .1 ? (k % 3 ? '#1EC350' : '#50C8F0') : '#24303a'; c.fillRect(o + 160 + k * 15, y + 12, 9, 8); } }
      c.fillStyle = '#000'; c.fillRect(o + 256, 0, 256, 256); drawLogo(c, o + 256 + 54, 54, 148, '#fff', true);
      c.fillStyle = neon ? '#04030c' : '#22252b'; c.fillRect(o + 256, 256, 256, 256); drawLogo(c, o + 0, 9999, 10);
      if (!neon) { c.fillStyle = '#8b9097'; for (const [x, y] of [[0, 0], [216, 0], [0, 216], [216, 216]]) for (const q of [0, 256]) c.fillRect(o + 256 + x, q + y, 40, 40); c.fillRect(o + 256, 0, 256, 10); c.fillRect(o + 256, 246, 256, 20); c.fillStyle = '#000'; c.fillRect(o + 300, 350, 168, 68); drawLogo(c, o + 312, 371, 144); }
      else { c.strokeStyle = '#18d8ff'; c.lineWidth = 16; c.strokeRect(o + 264, 8, 240, 240); c.strokeRect(o + 264, 264, 240, 240); c.strokeRect(o + 4, 4, 248, 504); drawLogo(c, o + 312, 371, 144); }
    }
  });
  t.wrapS = THREE.RepeatWrapping; return mk({ map: t });
}
const REG = { rack: [0, 0, .25, 1], box: [0, .5, .25, 1], logo: [.25, .5, .5, 1], lid: [.25, 0, .5, .5] };
export function serverGeo(w, h, d, y0, front) { // box faces come out +z, -z, +x, -x, top
  const b = new Builder(); b.box(0, y0, 0, w, h, d, 0xffffff); const g = b.geo(), u = g.attributes.uv;
  [front, front, 'logo', 'logo', 'lid'].forEach((k, i) => { const [a, b, c, d] = REG[k]; for (let v = i * 6; v < i * 6 + 6; v++) u.setXY(v, a + u.getX(v) * (c - a), b + u.getY(v) * (d - b)); }); return g;
}

// ---------- bars: any two points, neon draws them as light
class Bars {
  constructor(neon) { this.neon = neon; this.b = new Builder(); this.seg = []; }
  bar(p, q, r = .05, c = 0xb9bdc4) {
    if (this.neon) { this.seg.push(p.x, p.y, p.z, q.x, q.y, q.z); return; }
    const d = q.clone().sub(p).normalize(), u = (Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), v = d.clone().cross(u), k = i => { const a = i / 3 * 6.283; return u.clone().multiplyScalar(Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r); };
    for (let i = 0; i < 3; i++) { const a = k(i), b = k(i + 1), P = (o, e) => o.clone().add(e).toArray(); this.b.quad(P(p, a), P(p, b), P(q, b), P(q, a), c); }
  }
  truss(p, q, s = .3, c) { // tri-lite: three chords and a zigzag
    const d = q.clone().sub(p), n = Math.max(2, Math.round(d.length() / 1.1)), D = d.clone().normalize(), u = (Math.abs(D.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(D).normalize(), v = D.clone().cross(u), C = i => { const a = i / 3 * 6.283 + .5; return u.clone().multiplyScalar(Math.cos(a) * s).addScaledVector(v, Math.sin(a) * s); };
    const at = (k, i) => p.clone().addScaledVector(d, k / n).add(C(i)); for (let i = 0; i < 3; i++) { this.bar(at(0, i), at(n, i), .055, c); for (let k = 0; k < n; k++) this.neon ? k % 2 || this.bar(at(k, i), at(k + 1, i + 1), .03, c) : this.bar(at(k, i + k % 2), at(k + 1, i + 1 - k % 2), .03, c); }
  }
}

export function dress(kind, scene, { mk, lines, flat }) {
  const neon = kind === 'neon', toon = kind === 'cartoon', live = [], beams = [], show = { live }, DK = 0x07041a;
  const vc = holey(mk({ vertexColors: true })), om = toon && holey(outlineMat(OUT, .0022)), fillM = neon && holey(new THREE.MeshBasicMaterial({ color: DK, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
  const sheet = (o = {}) => mk({ vertexColors: true, ...o });
  const add = (m, sh, par = scene) => { m.receiveShadow = true; m.castShadow = !!sh; par.add(m); return m; };
  const wire = (g, c, par = scene, ang = 20) => par.add(lines(new THREE.EdgesGeometry(g, ang).attributes.position.array, c));
  const solid = (b, c = 'cy', par = scene, mat = vc) => { const g = b.geo(); if (!g.attributes.position.count) return; if (neon) { add(new THREE.Mesh(g, fillM), 0, par); wire(g, c, par); } else { add(new THREE.Mesh(g, mat), 1, par); if (toon) par.add(new THREE.Mesh(hull(g), om)); } };
  const barsOut = (B, c = 'cy', par = scene) => { if (neon) { if (B.seg.length) par.add(lines(B.seg, c)); } else { const g = B.b.geo(); add(new THREE.Mesh(g, vc), 1, par); } };

  // ---------- river
  const waterT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = toon ? '#2fb4e8' : neon ? '#030a1c' : '#4f7078'; c.fillRect(0, 0, w, h); for (let i = 0; i < (toon ? 16 : 70); i++) { const x = (i * 83) % w, y = (i * 47) % h, l = toon ? 30 + i % 4 * 12 : 16 + i % 5 * 9; c.fillStyle = toon ? (i % 3 ? '#8fe4ff' : '#ffffff') : neon ? '#0fb8e8' : i % 2 ? '#64868c' : '#42626b'; c.fillRect(x, y, toon ? 5 : 2, l); c.fillRect(x, y - h, toon ? 5 : 2, l); } });
  { const pos = [], uv = [], idx = []; let d = 0; L.river.forEach((p, i, R) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); if (i) d += Math.hypot(p[0] - a[0], p[1] - a[1]); for (const s of [-1, 1]) { pos.push(p[0] + tz / l * 13 * s, L.WATER, p[1] - tx / l * 13 * s); uv.push(s * .8, d / 16); } if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(new THREE.Mesh(g, neon || toon ? new THREE.MeshBasicMaterial({ map: waterT, side: THREE.DoubleSide, transparent: true, opacity: .86 }) : new THREE.MeshPhongMaterial({ map: waterT, side: THREE.DoubleSide, transparent: true, opacity: .84, shininess: 60, specular: 0x2c3234 }))); }
  // ---------- bridges: fascia, parapets, piers
  const br = new Builder(), stone = toon ? 0xffd9a0 : 0xa79c88, cap = toon ? 0xff2e63 : 0xc9bfa9, bw = [];
  for (const run of L.parapets) for (let i = 0; i < run.length - 1; i++) {
    const [ax, ay, az] = run[i], [bx, by, bz] = run[i + 1], l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l * .22, nz = -(bx - ax) / l * .22, T = .95, D = 1.5;
    const P = (e, y, o) => o ? [bx + nx * e, by + y, bz + nz * e] : [ax + nx * e, ay + y, az + nz * e];
    for (const e of [-1, 1]) e > 0 ? br.quad(P(1, -D, 0), P(1, -D, 1), P(1, T, 1), P(1, T, 0), stone) : br.quad(P(-1, -D, 1), P(-1, -D, 0), P(-1, T, 0), P(-1, T, 1), stone);
    br.quad(P(1.4, T, 0), P(1.4, T, 1), P(-1.4, T, 1), P(-1.4, T, 0), cap); bw.push(...P(0, T, 0), ...P(0, T, 1), ...P(1, -D, 0), ...P(1, -D, 1)); if (i % 2 === 0) bw.push(...P(0, T, 0), ...P(1, -D, 0));
  }
  for (const b of L.bridges) for (let i = 3; i < b.pts.length - 3; i += 4) { const [x, z] = b.pts[i], g = L.terrainH(x, z), y = L.roadH(x, z); if (y - g < 1.6) continue; const q = b.pts[i + 1], a = Math.atan2(q[0] - x, q[1] - z); br.box(x, g - 1, z, 15, y - g + .6, 1.3, stone, { a }); }
  for (const b of L.bridges) for (let i = 0; i < b.pts.length - 1; i++) { const p = b.pts[i], q = b.pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l * 8.5, nz = -(q[0] - p[0]) / l * 8.5, e = (o, s) => { const x = o[0] + nx * s, z = o[1] + nz * s; return [x, L.roadH(x, z) - .3, z]; }; br.quad(e(p, 1), e(p, -1), e(q, -1), e(q, 1), stone); br.quad(e(p, -1), e(p, 1), e(q, 1), e(q, -1), stone); }
  { const g = br.geo(); if (neon) { add(new THREE.Mesh(g, fillM)); scene.add(lines(bw, 'ye')); } else add(new THREE.Mesh(g, vc), 1); }

  // ---------- concrete: the drive-in and the yard
  const conc = canvasTex(512, 512, (c, w, h) => { c.fillStyle = toon ? '#8d86a0' : '#8f8d88'; c.fillRect(0, 0, w, h); c.strokeStyle = toon ? '#766f8a' : '#7d7b76'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); c.strokeRect(0, 0, w / 2, h); c.strokeRect(0, h / 2, w, h / 2); c.strokeStyle = toon ? 'rgba(28,20,40,.28)' : 'rgba(30,28,26,.18)'; c.lineWidth = 9; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc((i * 131) % w, (i * 217) % h, 60 + i * 9, i, i + 2.4); c.stroke(); } });
  const A = L.APRON, off = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 };
  const disc = new THREE.CircleGeometry(L.DRIVEIN.r, 56); disc.rotateX(-Math.PI / 2); disc.translate(L.DRIVEIN.x, .1, L.DRIVEIN.z); { const p = disc.attributes.position, u = disc.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 14, p.getZ(i) / 14); }
  if (neon) { const f = new THREE.MeshBasicMaterial({ color: 0x05040f }); add(new THREE.Mesh(disc, f)); const g = []; for (const a of A) { add(new THREE.Mesh(flat(a.x0, a.z0, a.x1, a.z1, .1, 14), f)); for (let x = a.x0; x <= a.x1; x += 4.6) g.push(x, .17, a.z0, x, .17, a.z1); for (let z = a.z0; z <= a.z1; z += 4.6) g.push(a.x0, .17, z, a.x1, .17, z); } scene.add(lines(g, 'dim')); const r = []; for (let i = 0; i < 64; i++) for (const k of [i, i + 1]) r.push(L.DRIVEIN.x + Math.cos(k / 64 * 6.283) * L.DRIVEIN.r, .15, L.DRIVEIN.z + Math.sin(k / 64 * 6.283) * L.DRIVEIN.r); scene.add(lines(r, 'mg')); }
  else { const m = mk({ map: conc, ...off }); add(new THREE.Mesh(disc, m)); for (const a of A) add(new THREE.Mesh(flat(a.x0, a.z0, a.x1, a.z1, .1, 14), m)); }

  // painted rings: go round these
  L.stunts.filter(s => s.t === 'orbit').forEach((s, i) => { const g = new THREE.RingGeometry(6.6, 7, 48, 1); g.rotateX(-Math.PI / 2); g.translate(s.x, .13, s.z); if (neon) scene.add(lines(new THREE.EdgesGeometry(g, 5).attributes.position.array, i ? 'ye' : 'mg')); else add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: PAL[i], polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -9 }))); });
  // ---------- screens
  const glow = neon ? .72 : 1, mats = {}, mat = ch => mats[ch] ||= holey(new THREE.MeshBasicMaterial({ map: channels[ch].tex, color: new THREE.Color(glow, glow, glow), toneMapped: false }));
  const logoBack = new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 576, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); drawLogo(c, 162, 235, 700); }) });
  const liveTag = new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 80, (c, w, h) => { c.fillStyle = '#231E23'; c.fillRect(0, 0, w, h); c.fillStyle = '#1EC350'; c.beginPath(); c.arc(44, 40, 17, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '58px Barlow'; c.textBaseline = 'middle'; c.fillText('LIVE', 78, 44); }) });
  const screenY = s => (s.wall || s.big || L.inShed(s.x, s.z) ? .1 : L.terrainH(s.x, s.z)) + s.y0;
  for (const s of L.screens) {
    const g = new THREE.Group(); g.position.set(s.x, screenY(s), s.z); g.rotation.y = s.a; scene.add(g);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat(s.ch)); m.position.set(0, s.h / 2, .12); g.add(m); if (s.ch === 'live') { live.push(m); const t = new THREE.Mesh(new THREE.PlaneGeometry(s.w * .13, s.w * .04), liveTag); t.position.set(-s.w * .41, s.h - s.w * .04, .16); g.add(t); }
    const f = new Builder(), e = s.big ? .7 : .22; f.box(0, -e, 0, s.w + e * 2, e, .22, 0x1a1c20); f.box(0, s.h, 0, s.w + e * 2, e, .22, 0x1a1c20); for (const q of [-1, 1]) f.box(q * (s.w / 2 + e / 2), 0, 0, e, s.h, .22, 0x1a1c20); solid(f, 'cy', g);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), logoBack); back.rotation.y = Math.PI; back.position.set(0, s.h / 2, -.06); if (!s.wall && !L.inShed(s.x, s.z)) g.add(back);
    if (s.stand || s.big) { const B = new Bars(neon), H = s.h, k = s.big ? 5 : 2; for (let i = 0; i < k; i++) { const x = (i / (k - 1) - .5) * s.w * .86; B.truss(V(x, -s.y0 - 1, -.5), V(x, s.big ? H : H * .7, -.5), s.big ? .5 : .24); if (s.big) B.truss(V(x, -s.y0, -7), V(x, H * .75, -.9), .4); } barsOut(B, 'cy', g); }
  }
  // ---------- light you can see: projector throws, and par cans having a wander
  const beamM = o => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false, opacity: o });
  const throwM = beamM(neon ? .16 : toon ? .2 : .13);
  const thrown = (from, s) => { const y = screenY(s), c = Math.cos(s.a), n = Math.sin(s.a), P = (u, v) => [s.x + c * u + n * .2, y + v, s.z - n * u + c * .2], q = [P(-s.w / 2, 0), P(s.w / 2, 0), P(s.w / 2, s.h), P(-s.w / 2, s.h)], pos = [], col = []; for (let i = s.big ? 1 : 0; i < 4; i++) { pos.push(...from, ...q[i], ...q[(i + 1) % 4]); col.push(1, 1, 1, .22, .27, .3, .22, .27, .3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, throwM); m.renderOrder = 5; scene.add(m); };
  const lens = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const projector = (g, x, y, z, k = 1) => { const p = new Builder(); p.box(x, y, z, 1.3 * k, .5 * k, 1.1 * k, toon ? 0xfffaf0 : 0xd4d7db); p.box(x, y + .08 * k, z - .62 * k, .42 * k, .34 * k, .22 * k, 0x1a1c20); solid(p, 'ye', g); const l = new THREE.Mesh(new THREE.CircleGeometry(.15 * k, 14), lens); l.rotation.y = Math.PI; l.position.set(x, y + .25 * k, z - .74 * k); g.add(l); };
  for (const r of L.rigs) { // drawn in its own frame: -z is towards the screen
    const y = L.inShed(r.x, r.z) ? .1 : L.terrainH(r.x, r.z), g = new THREE.Group(); g.position.set(r.x, y, r.z); g.rotation.y = r.a; scene.add(g);
    const B = new Bars(neon), b = new Builder(), w = r.span / 2, h = r.h; for (const q of [-1, 1]) { const foot = L.terrainH(r.x + Math.cos(r.a) * q * w, r.z - Math.sin(r.a) * q * w) - L.terrainH(r.x, r.z); B.truss(V(q * w, foot - .2, 0), V(q * w, h + .3, 0)); b.box(q * w, foot, 0, 1.1, .12, 1.1, 0x33363c); } B.truss(V(-w, h, 0), V(w, h, 0));
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * r.span * .27 || .1; b.box(x, h - .85, 0, .34, .5, .34, 0x1d1f24, { taper: .7 }); const c = Math.cos(r.a), s = Math.sin(r.a); beams.push({ x: r.x + c * x, y: y + h - .75, z: r.z - s * x, len: Math.min(h * 1.5, 11), k: beams.length, a: r.a }); }
    barsOut(B, 'cy', g); solid(b, 'mg', g); projector(g, 0, h - 1, 0); const s = Math.sin(r.a), c = Math.cos(r.a); thrown([r.x - s * .8, y + h - .75, r.z - c * .8], r.to);
  }
  const cg = new THREE.CylinderGeometry(.12, 1.25, 1, 10, 1, true); cg.translate(0, -.5, 0); { const p = cg.attributes.position, a = []; for (let i = 0; i < p.count; i++) { const v = p.getY(i) > -.5 ? 1 : 0; a.push(v, v, v); } cg.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); }
  const pars = new THREE.InstancedMesh(cg, beamM(neon ? .4 : toon ? .42 : .34), beams.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = V(1, 1, 1), P1 = V(0, 0, 0); pars.frustumCulled = false; pars.renderOrder = 6; beams.forEach((b, i) => pars.setColorAt(i, new THREE.Color(PAL[i % 5]))); scene.add(pars);

  // ---------- drive-in extras: the booth
  { const D = L.DRIVEIN, b = new Builder(), y = .1; b.box(D.bx, y, D.z, 5, 4.4, 6, toon ? 0xff7f6a : 0xd9d2c0); b.box(D.bx, y + 4.4, D.z, 6, .4, 7, toon ? 0x4fc9c4 : 0x59564f); b.box(D.bx + 2.52, y + 1, D.z, .1, 1.4, 4, 0x2c3640); solid(b, 'mg');
    const g = new THREE.Group(); g.position.set(D.bx - .5, 4.9, D.z); g.rotation.y = Math.PI / 2; scene.add(g); projector(g, 0, 0, 0, 1.9); thrown([D.bx - 1.9, 5.4, D.z], L.screens.find(s => s.big)); }

  // ---------- racks
  const sm = serverMat(kind, mk), rk = new THREE.InstancedMesh(serverGeo(1.02, 2.06, 1.02, 0, 'rack'), holey(mk({ map: sm.map })), L.racks.length); L.racks.forEach((r, i) => rk.setMatrixAt(i, M.compose(P1.set(r.x, .1 + r.y, r.z), Q.setFromEuler(E.set(0, r.a, 0)), S1))); rk.castShadow = !neon; rk.receiveShadow = true; rk.computeBoundingSphere(); scene.add(rk); show.serverMat = sm;

  // ---------- containers
  const corr = canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = toon ? '#d2d2d8' : '#c4c4c4'; c.fillRect(i * 16, 0, 7, h); c.fillStyle = '#e2e2e2'; c.fillRect(i * 16 + 7, 0, 2, h); } });
  { const b = new Builder(), cc = toon ? [0x19c5c9, 0xff2e63, 0xffd21f, 0x7a3fd0, 0x46c96f] : [0x2b6f93, 0x9c4a2e, 0xb98a2f, 0x2f6b46, 0x5a4a78]; for (const q of L.boxes) { const w = q.ax ? q.l : 2.44, d = q.ax ? 2.44 : q.l; b.box(q.x, .1 + q.y, q.z, w, 2.58, d, cc[q.c], { uw: 1.6 }); if (q.y > 5) b.quad([q.x - w / 2, .1 + q.y, q.z - d / 2], [q.x + w / 2, .1 + q.y, q.z - d / 2], [q.x + w / 2, .1 + q.y, q.z + d / 2], [q.x - w / 2, .1 + q.y, q.z + d / 2], 0x2a2a2e); } solid(b, 'vi', scene, holey(mk({ vertexColors: true, map: corr }))); 
    const arch = L.boxes.find(q => q.y > 5), pl = new THREE.MeshBasicMaterial({ map: canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); drawLogo(c, 140, 40, 744); }), toneMapped: false }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.8), pl); m.position.set(arch.x + s * 1.26, arch.y + 1.4, arch.z); m.rotation.y = s * Math.PI / 2; scene.add(m); } }

  // ---------- the warehouse. Inside faces and outside faces are separate, so from inside the camera sees straight in
  const S = L.SHED, x0 = S.x - S.w / 2, x1 = S.x + S.w / 2, z0 = S.z - S.d / 2, z1 = S.z + S.d / 2, gap = S.door / 2, H = S.h, DH = S.doorH, RH = 3.2, wallT = canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { c.fillStyle = '#d6d6d6'; c.fillRect(i * 32, 0, 12, h); } });
  const outer = new THREE.Group(), inner = new THREE.Group(); scene.add(outer, inner);
  const skin = side => { const b = new Builder(), c = side > 0 ? (toon ? 0xfff0d0 : 0xb9bcbc) : (toon ? 0x6a5f86 : 0x6f7274), dk = side > 0 ? (toon ? 0x2369f5 : 0x3a4148) : c;
    const pane = (a, b2, y0, y1, n, col) => { const L2 = Math.hypot(b2[0] - a[0], b2[1] - a[1]), q = [[a[0], y0, a[1]], [b2[0], y0, b2[1]], [b2[0], y1, b2[1]], [a[0], y1, a[1]]], e = [b2[0] - a[0], b2[1] - a[1]], nx = -e[1] * 1, facing = nx * n[0] + e[0] * n[1]; (facing * side > 0) ? b.quad(q[0], q[1], q[2], q[3], col, L2 / 4, 1) : b.quad(q[1], q[0], q[3], q[2], col, L2 / 4, 1); };
    const wall = (a, c2, n, y0 = 0) => { if (y0 < 2.2) pane(a, c2, y0, 2.2, n, dk); pane(a, c2, Math.max(y0, 2.2), H, n, c); };
    wall([x0, z0], [x1, z0], [0, -1]); wall([x0, z1], [x0 + 3, z1], [0, 1]); wall([x0 + 3, z1], [x0 + 17, z1], [0, 1], DH); wall([x0 + 17, z1], [x1, z1], [0, 1]);
    for (const [x, n] of [[x0, -1], [x1, 1]]) { wall([x, z0], [x, S.z - gap], [n, 0]); wall([x, S.z - gap], [x, S.z + gap], [n, 0], DH); wall([x, S.z + gap], [x, z1], [n, 0]); side > 0 ? 0 : 0; const T = [[x, H, z0], [x, H, z1], [x, H + RH, S.z]]; (n * side > 0) ? b.tri(T[1], T[0], T[2], c) : b.tri(T[0], T[1], T[2], c); }
    const N = 10; for (let i = 0; i < N; i++) { const a = x0 + (x1 - x0) * i / N, e = x0 + (x1 - x0) * (i + 1) / N, lit = i % 3 === 1, rc = lit ? (toon ? 0xbfefff : 0xdfeaf0) : side > 0 ? (toon ? 0x4fc9c4 : 0x5d6468) : (toon ? 0x4a3f66 : 0x4c4f52); for (const s of [-1, 1]) { const ze = s < 0 ? z0 : z1, q = [[a, H, ze], [e, H, ze], [e, H + RH, S.z], [a, H + RH, S.z]]; (s * side > 0) ? b.quad(q[0], q[1], q[2], q[3], rc) : b.quad(q[1], q[0], q[3], q[2], rc); } } return b.geo(); };
  const wm = neon ? fillM : holey(mk({ vertexColors: true, map: wallT })); { const g = skin(1); add(new THREE.Mesh(g, wm), 1, outer); if (toon) outer.add(new THREE.Mesh(hull(g), om)); add(new THREE.Mesh(skin(-1), wm), 0, inner); }
  if (neon) { const e = []; const box = (x, z, X, Z, y, Y) => e.push(x, y, z, X, y, Z, x, Y, z, X, Y, Z, x, y, z, x, Y, z, X, y, Z, X, Y, Z); box(x0, z0, x1, z0, .1, H); box(x0, z1, x1, z1, .1, H); for (const x of [x0, x1]) { e.push(x, H, z0, x, H + RH, S.z, x, H + RH, S.z, x, H, z1); box(x, S.z - gap, x, S.z + gap, .1, DH); box(x, z0, x, z1, H, H); } box(x0 + 3, z1, x0 + 17, z1, .1, DH); e.push(x0, H + RH, S.z, x1, H + RH, S.z); scene.add(lines(e, 'mg')); }
  { const B = new Bars(neon); for (let i = 1; i < 6; i++) { const x = x0 + (x1 - x0) * i / 6; B.truss(V(x, H - .4, z0 + .5), V(x, H + RH - .7, S.z), .35, 0x6b7076); B.truss(V(x, H + RH - .7, S.z), V(x, H - .4, z1 - .5), .35, 0x6b7076); } barsOut(B, 'vi', outer); }
  const signM = holey(new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 256, (c, w, h) => { const bg = neon ? '#000' : '#fff'; c.fillStyle = bg; c.fillRect(0, 0, w, h); drawLogo(c, 152, 34, 720, neon ? '#fff' : '#000'); c.fillStyle = neon ? '#fff' : '#000'; c.font = '62px Barlow'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GYMKHANA', w / 2, 204); }) }));
  for (const [x, z, a] of [[x1 + .15, S.z, Math.PI / 2], [x0 - .15, S.z, -Math.PI / 2], [S.x + 8, z1 + .15, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), signM); m.position.set(x, 11.4, z); m.rotation.y = a; outer.add(m); }

  show.mats = mats;
  let blink = 0; const tint = new THREE.Color();
  show.tick = (t, car) => {
    for (const [ch, m] of Object.entries(mats)) if (ch !== 'live') m.map = channels[show.finale ? 'art' : ch].tex;
    throwM.opacity = (neon ? .16 : toon ? .2 : .13) * (show.finale ? 1.5 : 1);
    outer.visible = !L.inShed(car.x, car.z); waterT.offset.y = -t * .12; const b = Math.floor(t * 2.6) % 2; if (b !== blink) { blink = b; sm.map.offset.x = b * .5; }
    let any = false; beams.forEach((q, i) => { if (Math.hypot(q.x - car.x, q.z - car.z) > 95 && show.ready) return; any = true; pars.setColorAt(i, tint.set(PAL[i % 5]).multiplyScalar(Math.max(0, Math.min(1, (Math.hypot(q.x - car.x + Math.sin(car.h) * 5, q.z - car.z + Math.cos(car.h) * 5) - 7) / 9)))); const p = t * (show.finale ? 1.2 : .9) + q.k * (show.finale ? .22 : 1.7); pars.setMatrixAt(i, M.compose(P1.set(q.x, q.y, q.z), Q.setFromEuler(E.set(Math.sin(p) * .55, q.a, Math.cos(p * .8) * .6, 'YXZ')), S1.set(1, q.len, 1))); }); S1.set(1, 1, 1); if (any) pars.instanceMatrix.needsUpdate = pars.instanceColor.needsUpdate = true; show.ready = true;
  };
  return show;
}
