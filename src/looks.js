// Three complete scenes built from the same layout.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { Builder, hull, canvasTex, holey, outlineMat } from './geo.js';
import { makeCar, parkedBody } from './carmodel.js';
import { DRIVERS, IDS, parked } from './drivers.js';
import * as L from './layout.js';
import { dress, serverGeo } from './show.js';

const OUT = 0x120818;
const TOWN = L.TOWN;
const hx = n => '#' + n.toString(16).padStart(6, '0');
let rs = 5; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;

// ---------- shared shapes ----------
function terrainGeo(colorAt) {
  const S = 380, n = 210, g = new THREE.PlaneGeometry(S * 2, S * 2, n, n); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, L.terrainH(x, z)); k.set(colorAt(x, z, p.getY(i))); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
function ribbon(half, lift, alphaEdge = false) { // all country roads, uv: x across, y in 8 m lengths
  const pos = [], uv = [], col = [], idx = [], lat = [-1, -.72, -.36, 0, .36, .72, 1];
  L.roads.forEach((r, ri) => {
    const n = r.pts.length, base = pos.length / 3; let d = 0;
    for (let i = 0; i <= (r.closed ? n : n - 1); i++) {
      const P = k => r.closed ? r.pts[(k + n) % n] : r.pts[Math.min(n - 1, Math.max(0, k))], a = P(i - 1), b = P(i), c = P(i + 1);
      const tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz) || 1; d += i ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
      for (const u of lat) { const x = b[0] + tz / l * u * half, z = b[1] - tx / l * u * half; pos.push(x, L.roadH(x, z) + lift + ri * .004, z); uv.push(u * .5 + .5, d / 8); col.push(1, 1, 1, alphaEdge && Math.abs(u) === 1 ? 0 : 1); }
    }
    const w = lat.length, rows = (pos.length / 3 - base) / w;
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < w - 1; j++) { const q = base + i * w + j; idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
function flat(x0, z0, x1, z1, y, tile) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([x0, z1, x1, z1, x1, z0, x0, z0].map(v => v / tile), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g;
}
function disc(tile, y) { const g = new THREE.CircleGeometry(L.PAN.r, 64); g.rotateX(-Math.PI / 2); g.translate(L.PAN.x, L.terrainH(L.PAN.x, L.PAN.z) + y, L.PAN.z); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / tile, p.getZ(i) / tile); return g; }
function markings(color, yellow) {
  const b = new Builder(), y = .1, q = (x, z, w, d, c) => b.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], c);
  for (const s of [-105, -35, 35, 105]) for (const m of [-70, 0, 70]) {
    for (let t = -21; t <= 21; t += 6) { q(s, m + t, .22, 3, yellow); q(m + t, s, 3, .22, yellow); }
    for (const e of [-26, 26]) for (let k = -4.8; k <= 4.8; k += 1.6) { q(s + k, m + e, .8, 2.6, color); q(m + e, s + k, 2.6, .8, color); }
  }
  for (let i = 0; i < 10; i++) { q(-24 + i * 5.3, 25, .16, 5, color); q(-24 + i * 5.3, -25, .16, 5, color); }
  for (const r of [8, 18]) for (let i = 0; i < 48; i++) { // skidpan rings
    const a = i / 48 * 6.283, w = 6.283 / 48 * .55, P = (t, R) => [L.PAN.x + Math.sin(t) * R, L.terrainH(L.PAN.x, L.PAN.z) + .13, L.PAN.z + Math.cos(t) * R];
    b.quad(P(a, r + .15), P(a + w, r + .15), P(a + w, r - .15), P(a, r - .15), i % 2 ? color : yellow);
  }
  return b.geo();
}
function rampGeo(side, top, stripe) {
  const b = new Builder();
  for (const r of L.ramps) {
    const D = -(r.drop || 0), P = (v, y, u) => [r.x + u * r.s + v * r.c, r.y + y, r.z + u * r.c - v * r.s], w = r.w / 2, l = r.l / 2, h = r.h;
    const strip = (v0, v1, u0, u1, lift, c) => { const Y = u => (u / r.l + .5) * h + lift; b.quad(P(v0, Y(u0), u0), P(v1, Y(u0), u0), P(v1, Y(u1), u1), P(v0, Y(u1), u1), c); };
    // v is "left" (+x at heading 0) so -w..w runs anticlockwise with the surface facing up
    b.quad(P(-w, .02, -l), P(-w, h, l), P(w, h, l), P(w, .02, -l), top);
    b.quad(P(w, D, l), P(-w, D, l), P(-w, h, l), P(w, h, l), side); b.quad(P(-w, D, l), P(w, D, l), P(w, h, l), P(-w, h, l), side);
    for (const q of [w, -w]) { const a = P(q, D, -l), c = P(q, D, l), d = P(q, h, l), e = P(q, .02, -l); b.quad(a, c, d, e, side); b.quad(c, a, e, d, side); }
    for (let i = 0; i < 3; i++) { const u = -l + 1.5 + i * 2.8; for (const s of [-1, 1]) { const Y = x => (x / r.l + .5) * h + .04; const A = P(0, Y(u + 1.6), u + 1.6), B = P(0, Y(u + .7), u + .7), C = P(s * w * .7, Y(u - .9), u - .9), D = P(s * w * .7, Y(u), u); b.quad(A, B, C, D, stripe); b.quad(B, A, D, C, stripe); } }
  }
  return b.geo();
}
function signMesh(s, bg, fg, font, glow) {
  const tex = canvasTex(1024, 384, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 14; c.strokeRect(20, 20, w - 40, h - 40);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    const words = s.t.split(' '), mid = Math.ceil(words.length / 2), lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    lines.forEach((l, i) => { let z = 150; do { c.font = `${z}px ${font}`; z -= 6; } while (c.measureText(l).width > w - 110); c.fillText(l, w / 2, h / 2 + (i ? 78 : -72)); });
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.6), holey(new THREE.MeshBasicMaterial({ map: tex, color: glow || 0xffffff })));
  const back = new THREE.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; back.position.z = -.02; m.add(back); // reads properly from both sides
  m.position.set(s.x, L.terrainH(s.x, s.z) + 4.4, s.z); m.rotation.y = s.a; return m;
}
const lm = (color, w) => holey(new LineMaterial({ color, linewidth: w, fog: true }));
function lines(arr, mat) { const l = new LineSegments2(new LineSegmentsGeometry().setPositions(arr), mat); l.frustumCulled = false; return l; }

// ---------- movable props: one InstancedMesh per type ----------
function propGeos(k) {
  const neon = k === 'neon', toon = k === 'cartoon', g = {};
  const B = f => { const b = new Builder(); f(b); return b.geo(); };
  g.cone = B(b => { b.box(0, -.4, 0, .62, .07, .62, neon ? 0xff7a00 : toon ? 0x222 : 0x202022); b.cone(0, -.33, 0, .24, .13, .4, neon ? 4 : 9, 0xff5a12); b.cone(0, -.1, 0, .175, .14, .14, neon ? 4 : 9, 0xffffff); b.cone(0, .07, 0, .13, .05, .3, neon ? 4 : 9, 0xff5a12); });
  g.barrel = B(b => { const c = neon ? 0xff2a6d : toon ? 0x19b5c9 : 0xb03a26; b.cone(0, -.55, 0, .42, .42, 1.1, neon ? 6 : 12, c, neon ? c : 0x8a8a88); if (!neon) b.cone(0, -.12, 0, .435, .435, .24, 12, 0xf2efe6); });
  g.crate = serverGeo(1.2, 1.2, 1.2, -.6, 'box');
  g.tyre = B(b => { const c = neon ? 0xff7a00 : toon ? 0x2a2436 : 0x1c1c1f; for (let i = 0; i < 4; i++) b.cone(0, -.55 + i * .275, 0, .5, .5, .24, neon ? 6 : 12, i === 2 && !neon ? 0xe8e4da : c, neon ? c : 0x0b0b0d); });
  g.bin = B(b => { const c = neon ? 0x9d4dff : toon ? 0x3f8f4f : 0x3b4a40; b.cone(0, -.55, 0, .3, .37, .95, neon ? 6 : 10, c, c); if (!neon) b.cone(0, .4, 0, .4, .3, .12, 10, 0x2a2f2c); });
  g.bale = B(b => { if (neon) b.box(0, -.6, 0, 1.3, 1.2, 1.9, 0xffe600); else { b.box(0, -.6, 0, 1.2, .58, 1.9, toon ? 0xffcf4a : 0xd2a94e); b.box(0, 0, 0, 1.14, .56, 1.8, toon ? 0xffd968 : 0xdcb75e); for (const z of [-.5, .5]) b.box(0, -.61, z, 1.24, 1.2, .06, toon ? 0xe05a2a : 0xb0532c); } });
  g.lamp = B(b => { const c = neon ? 0x00e5ff : toon ? 0x4a3a78 : 0x3d4644; b.cone(0, 0, 0, .13, .07, 6.4, 6, c); b.box(0, 6.3, .9, .12, .12, 2, c); b.box(0, 6.2, 1.8, .34, .12, .8, neon ? 0xffffff : 0xfff0b8); });
  for (const id of IDS) g['car-' + id] = parkedBody(id, neon);
  return g;
}
function makeProps(kind, scene, mat, state, smat) {
  const geos = propGeos(kind), sets = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3();
  state.forEach((p, i) => (sets[p.type === 'car' ? 'car-' + parked(p.c) : p.type] ||= { list: [] }).list.push(i));
  for (const t in sets) {
    const s = sets[t], n = s.list.length; s.mesh = new THREE.InstancedMesh(geos[t], t === 'crate' ? smat : mat, n); s.mesh.castShadow = true; s.mesh.frustumCulled = false; scene.add(s.mesh);
    if (kind === 'cartoon') { s.out = new THREE.InstancedMesh(hull(geos[t]), outlineMat(OUT, .0022), n); s.out.frustumCulled = false; s.out.instanceMatrix = s.mesh.instanceMatrix; scene.add(s.out); }
  }
  const seen = [];
  return () => {
    for (const t in sets) {
      const s = sets[t]; let dirty = false;
      s.list.forEach((k, i) => { const p = state[k]; if (seen[k] === p.ver) return; seen[k] = p.ver; dirty = true;
        ax.set(Math.cos(p.dir), 0, -Math.sin(p.dir)); Q.setFromAxisAngle(ax, p.tilt); R.setFromAxisAngle(Y, p.a); Q.multiply(R); M.compose(V.set(p.x, p.y + .08, p.z), Q, one); s.mesh.setMatrixAt(i, M); });
      if (dirty) s.mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// One car per driver, built the first time someone picks it.
function garage(kind, scene, mats, extra) {
  const made = {}; let now;
  return { get car() { return now; }, use(who) { const k = who || 'house'; if (now) now.root.visible = false; if (!made[k]) { made[k] = makeCar(kind, mats, who); extra?.(made[k]); scene.add(made[k].root); } now = made[k]; now.root.visible = true; now.who = who; } };
}
function sunRig(scene, color, int, dir, sky, ground, amb) {
  scene.add(new THREE.HemisphereLight(sky, ground, amb));
  const s = new THREE.DirectionalLight(color, int); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -62; c.right = c.top = 62; c.near = 10; c.far = 260; s.shadow.bias = -.0006; s.shadow.normalBias = .16;
  scene.add(s, s.target);
  return (x, y, z) => { const q = 124 / 2048 * 4; x = Math.round(x / q) * q; z = Math.round(z / q) * q; s.target.position.set(x, y, z); s.position.set(x + dir[0] * 130, y + dir[1] * 130, z + dir[2] * 130); };
}
const speckle = (c, w, h, n, cols, a, b) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; const s = a + rr() * (b - a); c.fillRect(rr() * w, rr() * h, s, s); } };
const mesh = (g, m, shadow) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = !!shadow; return o; };
const noise = (x, z) => Math.sin(x * .06 + Math.sin(z * .05) * 2) * .5 + Math.sin(z * .083 + x * .021) * .5;

// ====================================================================== RALLY
export function rally(state) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc9c3b0); scene.fog = new THREE.Fog(0xc9c3b0, 70, 270);
  const sun = sunRig(scene, 0xffdfae, 3.0, [.62, .62, -.48], 0xcfe0ee, 0x8a7a5c, 2.1);
  const lam = o => new THREE.MeshLambertMaterial(o);
  const grass = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#c4c4bc'; c.fillRect(0, 0, w, h); speckle(c, w, h, 9000, ['#a9ab9c', '#d9d6c6', '#b7b59f', '#8f9484', '#e4dcc0'], 1, 5); }, 90, 90);
  const a = new THREE.Color(0x8a9a4e), b2 = new THREE.Color(0xb39a58), rock = new THREE.Color(0x6e6a5e), t = new THREE.Color();
  scene.add(mesh(terrainGeo((x, z, y) => L.riverDist(x, z) < 15 && y < -1.2 ? t.set(0x7d6a48) : t.copy(a).lerp(b2, noise(x, z) * .5 + .5).lerp(rock, Math.min(1, Math.max(0, (y - 9) / 9)))), lam({ map: grass, vertexColors: true })));
  const verge = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#8d7650'; c.fillRect(0, 0, w, h); speckle(c, w, h, 2500, ['#77623f', '#a08a60', '#6d6a3a'], 1, 6); });
  const grav = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#b39c74'; c.fillRect(0, 0, w, h); speckle(c, w, h, 26000, ['#a99268', '#bfa980', '#a08a64', '#c9b68e'], 1, 5);
    for (const u of [.2, .33, .62, .75]) { const g = c.createLinearGradient((u - .06) * w, 0, (u + .06) * w, 0); g.addColorStop(0, 'rgba(96,76,48,0)'); g.addColorStop(.5, 'rgba(96,76,48,.5)'); g.addColorStop(1, 'rgba(96,76,48,0)'); c.fillStyle = g; c.fillRect((u - .06) * w, 0, w * .12, h); }
    speckle(c, w, h, 900, ['#cdbb95', '#8b7753'], 2, 7);
  });
  scene.add(mesh(ribbon(8.6, .06, true), lam({ map: verge, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })));
  scene.add(mesh(ribbon(6, .1), lam({ map: grav, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
  const tar = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#74747a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 9000, ['#6c6c71', '#7d7d82', '#707075', '#84848a'], 1, 3); c.strokeStyle = 'rgba(50,48,44,.5)'; for (let i = 0; i < 5; i++) { c.beginPath(); let x = rr() * w, y = rr() * h; c.moveTo(x, y); for (let j = 0; j < 6; j++) c.lineTo(x += (rr() - .5) * 90, y += (rr() - .5) * 90); c.stroke(); } });
  const tm = lam({ map: tar }); scene.add(mesh(flat(-TOWN, -TOWN, TOWN, TOWN, .07, 14), tm), mesh(disc(14, .1), tm));
  scene.add(mesh(markings(0xd9d6cc, 0xd9d6cc), lam({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
  const slab = new Builder(), walls = new Builder(), solid = new Builder();
  for (const b of L.blocks) if (b.kind !== 'lot') slab.box(b.x, 0, b.z, 56, .2, 56, 0xb0aa9c, { topColor: b.kind === 'park' ? 0x7d8648 : 0xaaa394, uw: 4 });
  const wc = [0xe6dcc6, 0xd8c6a0, 0xcfc4b4, 0xe2cbb0, 0xc3b8a2, 0xd9d4c8], rc = [0x8a4230, 0x7a3a2c, 0x59564f, 0x6a4636];
  for (const b of L.buildings) {
    const h = 5.6 + Math.floor(b.k * 2.2) * 2.8, r = rc[Math.floor(b.k * 97) % 4], ov = .5; walls.box(b.x, .2, b.z, b.w, h, b.d, wc[b.c], { uw: 3.4, uh: 2.8, top: false });
    const y = h + .2, long = b.w > b.d, H = Math.min(b.w, b.d) * .38, P = (u, v, yy) => long ? [b.x + u * (b.w / 2 + ov), yy, b.z + v * (b.d / 2 + ov)] : [b.x + v * (b.w / 2 + ov), yy, b.z - u * (b.d / 2 + ov)];
    solid.quad(P(-1, 1, y - .2), P(1, 1, y - .2), P(1, 0, y + H), P(-1, 0, y + H), r); solid.quad(P(1, -1, y - .2), P(-1, -1, y - .2), P(-1, 0, y + H), P(1, 0, y + H), r);
    solid.tri(P(1, 1, y - .2), P(1, -1, y - .2), P(1, 0, y + H), wc[b.c]); solid.tri(P(-1, -1, y - .2), P(-1, 1, y - .2), P(-1, 0, y + H), wc[b.c]);
    const [cx, , cz] = P(.55, .2, 0); solid.box(cx, y + H * .5, cz, 1.1, H * .85, 1.1, 0x8a6a58);
  }
  const win = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); speckle(c, w, h, 300, ['#eee', '#f6f6f6', '#e4e4e4'], 2, 6); c.fillStyle = '#6b5a48'; c.fillRect(36, 26, 56, 72); c.fillStyle = '#2c3640'; c.fillRect(41, 31, 21, 30); c.fillRect(66, 31, 21, 30); c.fillRect(41, 65, 21, 28); c.fillRect(66, 65, 21, 28); c.fillStyle = '#c9c0b0'; c.fillRect(32, 98, 64, 6); });
  // stone fountain in the park
  solid.cone(70, .2, -70, 4.2, 4.2, .8, 16, 0x9a958a, 0x4f7f8c); solid.cone(70, 1, -70, .5, .4, 2.2, 8, 0x9a958a); solid.cone(70, 3, -70, .5, 1.5, .5, 12, 0x9a958a);
  const vc = holey(lam({ vertexColors: true }));
  scene.add(mesh(slab.geo(), lam({ vertexColors: true }), 0), mesh(walls.geo(), holey(lam({ vertexColors: true, map: win })), 1), mesh(solid.geo(), vc, 1), mesh(rampGeo(0x6e5638, 0x9a7a4c, 0xe0463a), lam({ vertexColors: true }), 1));
  // pines, and birches doing their autumn thing
  const pine = new Builder(); pine.cone(0, 0, 0, .32, .2, 2, 6, 0x5a4630); [[2.5, 3.2, 1.4, 0x33502e], [2.0, 2.9, 3.4, 0x3b5a33], [1.35, 2.8, 5.3, 0x44663a]].forEach(([r, h, y, c]) => pine.cone(0, y, 0, r, 0, h, 8, c, c, y));
  const birch = new Builder(); birch.cone(0, 0, 0, .22, .14, 3.4, 6, 0xd9d3c4); [[0, 4.6, 0, 1.9], [.9, 3.8, .6, 1.3], [-.8, 4, -.7, 1.4]].forEach(([x, y, z, r]) => { birch.cone(x, y - r * .1, z, r, r * .55, r * .7, 7, 0xffffff); birch.cone(x, y + r * .6, z, r * .55, 0, r * .4, 7, 0xffffff); birch.cone(x, y - r * .75, z, r * .5, r, r * .65, 7, 0xe0e0e0); });
  scene.add(...forest(L.trees, [[pine.geo(), v => v.k < .62, null], [birch.geo(), v => v.k >= .62, [0xd9962e, 0xc8702a, 0xe0b23c, 0x9c9a3e]]], vc));
  const posts = new Builder(); L.signs.forEach(s => [-3, 3].forEach(o => posts.box(s.x + Math.cos(s.a) * o, L.terrainH(s.x, s.z) - .5, s.z - Math.sin(s.a) * o, .25, 5, .25, 0x4c4034))); scene.add(mesh(posts.geo(), vc, 1));
  L.signs.forEach(s => scene.add(signMesh(s, '#f1ead6', '#a3231d', 'Barlow')));
  const pm = new THREE.MeshLambertMaterial({ vertexColors: true }), cars = garage('rally', scene, { body: new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x1c1c20, shininess: 30 }) });
  const show = dress('rally', scene, { mk: lam, lines: null, flat });
  return { name: 'rally', scene, cars, show, tick: show.tick, props: makeProps('rally', scene, pm, state, show.serverMat), sun, tone: THREE.ACESFilmicToneMapping, exposure: 1.42, skid: { color: 0x2a2018, opacity: .62 }, puff: 0 };
}
function forest(list, kinds, mat, out) {
  const res = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (const [geo, test, tints] of kinds) { // split in quarters so off-screen woods get culled
    for (const sx of [0, 1]) for (const sz of [0, 1]) {
      const l = list.filter(v => test(v) && (v.x > 0) == sx && (v.z > 0) == sz); if (!l.length) continue;
      const m = new THREE.InstancedMesh(geo, mat, l.length), o = out && new THREE.InstancedMesh(out.get(geo), out.mat, l.length);
      l.forEach((v, i) => { M.compose(new THREE.Vector3(v.x, L.terrainH(v.x, v.z) - .1, v.z), Q.setFromAxisAngle(Y, v.k * 40), new THREE.Vector3(v.s, v.s, v.s)); m.setMatrixAt(i, M); o?.setMatrixAt(i, M); if (tints) m.setColorAt(i, c.set(tints[Math.floor(v.k * 971) % tints.length])); });
      m.castShadow = true; m.computeBoundingSphere(); res.push(m); if (o) { o.computeBoundingSphere(); res.push(o); }
    }
  }
  return res;
}

// ====================================================================== CARTOON
export function cartoon(state) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xff9d7a); scene.fog = new THREE.Fog(0xffa58a, 110, 330);
  const sun = sunRig(scene, 0xfff0cc, 2.6, [-.6, .66, -.45], 0xd8c8ff, 0x8a5ab0, 1.55);
  const ramp3 = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 165, 165, 165, 255, 255, 255, 255, 255]), 3, 1); ramp3.needsUpdate = true;
  const toon = o => new THREE.MeshToonMaterial({ gradientMap: ramp3, ...o });
  scene.add(mesh(terrainGeo((x, z, y) => L.riverDist(x, z) < 15 && y < -1.2 ? 0xe9cf7e : y > 14 ? 0xd98a5a : y > 8 ? 0xe8b06a : noise(x, z) > .15 ? 0x7cc142 : noise(x, z) > -.45 ? 0x68b03c : 0xe9cf7e), toon({ vertexColors: true })));
  const road = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5b5470'; c.fillRect(0, 0, w, h); c.fillStyle = '#665f7c'; for (let i = 0; i < 26; i++) c.fillRect(rr() * w, rr() * h, 12 + rr() * 26, 3); c.fillStyle = '#fff6e0'; c.fillRect(7, 0, 6, h); c.fillRect(w - 13, 0, 6, h); c.fillStyle = '#ffd21f'; c.fillRect(w / 2 - 4, 0, 8, h * .5); });
  scene.add(mesh(ribbon(7.4, .06), toon({ color: 0xe8c98a, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })), mesh(ribbon(6, .1), toon({ map: road, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
  const tar = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5b5470'; c.fillRect(0, 0, w, h); c.fillStyle = '#655e7b'; for (let i = 0; i < 22; i++) c.fillRect(rr() * w, rr() * h, 14 + rr() * 30, 3); c.fillStyle = '#514a66'; for (let i = 0; i < 6; i++) c.fillRect(rr() * w, rr() * h, 26, 20); });
  const tm = toon({ map: tar }); scene.add(mesh(flat(-TOWN, -TOWN, TOWN, TOWN, .07, 16), tm), mesh(disc(16, .1), tm), mesh(markings(0xfff6e0, 0xffd21f), toon({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
  const slab = new Builder(), walls = new Builder(), solid = new Builder(), cols = [0xffc24a, 0xff7f6a, 0x4fc9c4, 0xf79ac0, 0xfff0d0, 0x9a86f0];
  for (const b of L.blocks) if (b.kind !== 'lot') slab.box(b.x, 0, b.z, 56, .22, 56, 0xd8cfe0, { topColor: b.kind === 'park' ? 0x7cc142 : 0xe6dcea });
  for (const b of L.buildings) {
    const h = 3.5 * (2 + Math.floor(b.k * 6)), c = cols[b.c], c2 = cols[(b.c + 2) % 6];
    walls.box(b.x, 3.7, b.z, b.w, h, b.d, c, { uw: 3.6, uh: 3.5, top: false }); solid.box(b.x, .2, b.z, b.w + .1, 3.5, b.d + .1, c2);
    solid.box(b.x, 3.1, b.z, b.w + 1.8, .5, b.d + 1.8, 0xfffaf0); solid.box(b.x, 3.7 + h, b.z, b.w + .7, .8, b.d + .7, 0xfffaf0, { topColor: 0xb9a9c9 });
    solid.box(b.x + 2, 4.5 + h, b.z - 2, 3, 1.6, 2.4, 0xc9c2d6); solid.cone(b.x - 3, 4.5 + h, b.z + 2, 1.3, 1.3, 2.4, 8, c2); solid.cone(b.x - 3, 6.9 + h, b.z + 2, 1.5, 0, 1, 8, 0xc8553a);
    for (const s of [-1, 1]) { solid.box(b.x + s * b.w * .25, .4, b.z + s * (b.d / 2 + .06), b.w * .32, 2.3, .1, 0x2c3f66); solid.box(b.x + s * (b.w / 2 + .06), .4, b.z - s * b.d * .2, .1, 2.3, b.d * .35, 0x2c3f66); }
  }
  solid.cone(70, .2, -70, 4.2, 4.2, .9, 14, 0xfffaf0, 0x3fc7ff); solid.cone(70, 1, -70, .5, .4, 2.4, 8, 0xfffaf0); solid.cone(70, 3.2, -70, .5, 1.6, .5, 12, 0xfffaf0, 0x3fc7ff);
  const win = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#120818'; c.fillRect(24, 24, 80, 76); c.fillStyle = '#3f6fae'; c.fillRect(30, 30, 68, 64); c.fillStyle = '#9fd8f0'; c.beginPath(); c.moveTo(38, 94); c.lineTo(76, 30); c.lineTo(94, 30); c.lineTo(56, 94); c.fill(); c.fillStyle = 'rgba(18,8,24,.16)'; c.fillRect(0, 118, w, 10); });
  const vc = holey(toon({ vertexColors: true })), om = holey(outlineMat(OUT, .0022)), sg = solid.geo(), wg = walls.geo(), rg = rampGeo(0x7a3fd0, 0xffd21f, OUT), bg = slab.geo();
  scene.add(mesh(bg, toon({ vertexColors: true })), mesh(wg, holey(toon({ vertexColors: true, map: win })), 1), mesh(sg, vc, 1), new THREE.Mesh(hull(sg), om), new THREE.Mesh(hull(wg), om), mesh(rg, toon({ vertexColors: true }), 1), new THREE.Mesh(hull(bg), outlineMat(OUT, .0014)));
  const palm = new Builder(); let px = 0; for (let i = 0; i < 6; i++) { palm.cone(px, i * 1.05, 0, .3 - i * .02, .24 - i * .015, 1.1, 6, i % 2 ? 0xb9794a : 0xa3683e); px += .05 + i * .035; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, s = Math.sin(a), c = Math.cos(a), P = (d, y, w) => [px + s * d + c * w, 6.3 + y, c * d - s * w], g = i % 2 ? 0x2fae62 : 0x46c96f; const A = [P(0, 0, -.25), P(0, 0, .25)], B = [P(1.5, .55, -.55), P(1.5, .55, .55)], C = [P(3.1, -.5, 0), P(3.1, -.5, .05)]; for (const f of [0, 1]) { const q = (a, b, c, d) => f ? palm.quad(d, c, b, a, g) : palm.quad(a, b, c, d, g); q(A[0], A[1], B[1], B[0]); q(B[0], B[1], C[1], C[0]); } }
  palm.cone(px, 5.95, 0, .35, .45, .4, 6, 0x6b4428);
  const bush = new Builder(); bush.cone(0, 0, 0, .3, .24, 1.8, 6, 0x8a5a3a); [[0, 1.5, 0, 1.9], [.3, 3, .2, 1.4]].forEach(([x, y, z, r]) => { bush.cone(x, y, z, r * .7, r, r * .45, 8, 0x2f9a4a); bush.cone(x, y + r * .45, z, r, r * .62, r * .5, 8, 0x46b84f); bush.cone(x, y + r * .95, z, r * .62, 0, r * .3, 8, 0x68d060); });
  const pg = palm.geo(), sbg = bush.geo(), hm = new Map([[pg, hull(pg)], [sbg, hull(sbg)]]);
  // leaves are two-sided and paper-thin, so only the trunk part of the palm gets a proper hull: welding cancels the rest
  scene.add(...forest(L.trees, [[pg, v => v.k < .55, null], [sbg, v => v.k >= .55, null]], vc, { get: g => hm.get(g), mat: om }));
  const posts = new Builder(); L.signs.forEach(s => [-3, 3].forEach(o => posts.box(s.x + Math.cos(s.a) * o, L.terrainH(s.x, s.z) - .5, s.z - Math.sin(s.a) * o, .3, 5, .3, 0x4a3a78))); scene.add(mesh(posts.geo(), vc, 1));
  L.signs.forEach((s, i) => scene.add(signMesh(s, ['#ff2e63', '#ffd21f', '#19c5c9'][i % 3], ['#fff6e0', '#120818', '#120818'][i % 3], 'Bangers')));
  const cars = garage('cartoon', scene, { body: toon({ vertexColors: true }) });
  const show = dress('cartoon', scene, { mk: toon, lines: null, flat });
  return { name: 'cartoon', scene, cars, show, tick: show.tick, props: makeProps('cartoon', scene, toon({ vertexColors: true }), state, show.serverMat), sun, tone: THREE.NoToneMapping, exposure: 1, skid: { color: 0x1c1428, opacity: .75 }, puff: 1 };
}

// ====================================================================== NEON
const HOT = new THREE.Color(0xff3fc0);
export function neon(state) {
  const scene = new THREE.Scene(), FOG = 0x0a0320; scene.background = new THREE.Color(FOG); scene.fog = new THREE.Fog(FOG, 70, 300);
  const time = { value: 0 }, shade = (body, extra = {}) => new THREE.ShaderMaterial({ fog: true, ...extra,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: time },
    vertexShader: `varying vec3 vW; varying vec2 vU; varying vec4 vC; attribute vec4 color;
      #include <fog_pars_vertex>
      void main(){ vU = uv; vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vW; varying vec2 vU; varying vec4 vC; uniform float uT;
      #include <fog_pars_fragment>
      float ln(float x, float s, float w){ float d = abs(fract(x / s - .5) - .5) * s, f = fwidth(x); return (1. - smoothstep(w, w + f * 1.5, d)) * min(1., 3. * w / f + .15); }
      void main(){ vec3 c; ${body} gl_FragColor = vec4(c, 1.);
      #include <fog_fragment>
      }` });
  scene.add(new THREE.Mesh(terrainGeo(() => 0xffffff), shade(`float minor = max(ln(vW.x, 5., .03), ln(vW.z, 5., .03)), major = max(ln(vW.x, 20., .07), ln(vW.z, 20., .07));
    float hi = smoothstep(4., 22., vW.y); vec3 k = mix(vec3(.42,.05,.9), vec3(1.,.1,.5), hi);
    c = vec3(.018,.006,.05) + k * minor * .28 + k * major * .95;
    c += vec3(.0,.7,1.) * exp(-abs(fract(length(vW.xz) / 120. - uT * .12) - .5) * 60.) * (.25 + major) * .5;`)));
  const off = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  scene.add(new THREE.Mesh(ribbon(6, .1), shade(`float d = step(.5, fract(vU.y)) * (1. - smoothstep(.006, .012, abs(vU.x - .5)));
    c = vec3(.012,.01,.04) + vec3(1.,.85,.1) * d * .8 + vec3(0.,.5,.7) * exp(-abs(fract(vU.y * .25 - uT * .7) - .5) * 30.) * .16;`, off)));
  const asph = `c = vec3(.012,.012,.045) + vec3(0.,.35,.6) * max(ln(vW.x, 3.5, .015), ln(vW.z, 3.5, .015)) * .22;`;
  const withCol = g => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4)); return g; };
  scene.add(new THREE.Mesh(withCol(flat(-TOWN, -TOWN, TOWN, TOWN, .07, 10)), shade(asph)), new THREE.Mesh(withCol(disc(10, .1)), shade(asph)));
  const mk = markings(0x15506a, 0x8a7208); scene.add(new THREE.Mesh(mk, new THREE.MeshBasicMaterial({ vertexColors: true, ...off })));
  // --- vector work
  const seg = { cy: [], mg: [], vi: [], ye: [], gr: [] }, fill = new Builder(), DARK = 0x07041a;
  const boxE = (k, x, y, z, w, h, d) => { const P = (i, j) => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4].reduce((o, s, n) => (o[n ? 2 : 0] += s * (n ? d : w) / 2, o), [x, y + j * h, z]); for (let i = 0; i < 4; i++) seg[k].push(...P(i, 0), ...P(i + 1, 0), ...P(i, 1), ...P(i + 1, 1), ...P(i, 0), ...P(i, 1)); };
  for (const b of L.blocks) if (b.kind !== 'lot') { fill.box(b.x, 0, b.z, 56, .2, 56, DARK); boxE(b.kind === 'park' ? 'gr' : 'vi', b.x, .22, b.z, 56, .02, 56); }
  const ks = ['cy', 'mg', 'vi'];
  for (const b of L.buildings) {
    const k = ks[b.c % 3], h = 9 + Math.floor(b.k * 7) * 4, n = 1 + b.c % 3; let y = .2, w = b.w, d = b.d;
    for (let i = 0; i < n; i++) { const hh = h / n; fill.box(b.x, y, b.z, w, hh, d, DARK); boxE(k, b.x, y, b.z, w, hh, d); for (let f = 2; f < hh - 1; f += 2) if (rr() < .5) { const t = seg[rr() < .5 ? 'vi' : k], s = rr() * .5 - .5, e = s + .3 + rr() * .3; for (const q of [-1, 1]) { t.push(b.x + s * w, y + f, b.z + q * (d / 2 + .05), b.x + e * w, y + f, b.z + q * (d / 2 + .05)); t.push(b.x + q * (w / 2 + .05), y + f, b.z + s * d, b.x + q * (w / 2 + .05), y + f, b.z + e * d); } } y += hh; w *= .72; d *= .72; }
    seg.ye.push(b.x, y, b.z, b.x, y + 4, b.z);
  }
  for (const [r, y] of [[4.2, .3], [4.2, 1], [2.4, 2.4], [1.2, 3.4]]) for (let i = 0; i < 16; i++) { const p = i => [70 + Math.sin(i / 16 * 6.283) * r, y, -70 + Math.cos(i / 16 * 6.283) * r]; seg.cy.push(...p(i), ...p(i + 1)); }
  for (const t of L.trees) { // three-sided laser pines
    const y = L.terrainH(t.x, t.z), s = t.s, k = t.k < .5 ? 'gr' : t.k < .75 ? 'cy' : 'mg', p = (i, r, yy) => { const a = i / 3 * 6.283 + t.k * 9; return [t.x + Math.sin(a) * r * s, y + yy * s, t.z + Math.cos(a) * r * s]; };
    for (const [r, y0, y1] of [[2.1, 1.2, 5], [1.5, 3.6, 7.4]]) { for (let i = 0; i < 3; i++) { seg[k].push(...p(i, r, y0), ...p(i + 1, r, y0), ...p(i, r, y0), ...p(0, 0, y1)); } fill.cone(t.x, y + y0 * s, t.z, r * s * .96, 0, (y1 - y0) * s * .97, 3, DARK, DARK, t.k * 9); }
    seg[k].push(t.x, y, t.z, t.x, y + 1.2 * s, t.z);
  }
  for (const r of L.roads) for (const side of [-1, 1]) { // road edges, except where another road crosses
    let prev = null; const n = r.pts.length;
    for (let i = 0; i <= n - (r.closed ? 0 : 1); i++) {
      const a = r.closed ? r.pts[(i + n - 1) % n] : r.pts[Math.max(0, i - 1)], b = r.pts[i % n], c = r.closed ? r.pts[(i + 1) % n] : r.pts[Math.min(n - 1, i + 1)], tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz) || 1;
      const x = b[0] + tz / l * 6 * side, z = b[1] - tx / l * 6 * side, ok = L.roadDist(x, z) > 4.6 && !(Math.abs(x) < TOWN && Math.abs(z) < TOWN) && Math.hypot(x - L.PAN.x, z - L.PAN.z) > L.PAN.r, q = ok ? [x, L.roadH(x, z) + .3, z] : null;
      if (q && prev) seg[side > 0 ? 'cy' : 'mg'].push(...prev, ...q); prev = q;
    }
  }
  for (let i = 0; i < 72; i++) { const p = i => { const a = i / 72 * 6.283; return [L.PAN.x + Math.sin(a) * L.PAN.r, L.terrainH(L.PAN.x, L.PAN.z) + .16, L.PAN.z + Math.cos(a) * L.PAN.r]; }; seg.ye.push(...p(i), ...p(i + 1)); }
  boxE('cy', 0, .1, 0, TOWN * 2, 0, TOWN * 2);
  for (const r of L.ramps) { const P = (v, y, u) => [r.x + u * r.s + v * r.c, r.y + y + .05, r.z + u * r.c - v * r.s], w = r.w / 2, l = r.l / 2, A = P(w, 0, -l), B = P(-w, 0, -l), C = P(-w, r.h, l), D = P(w, r.h, l), E = P(-w, 0, l), F = P(w, 0, l); for (const [p, q] of [[A, B], [B, C], [C, D], [D, A], [C, E], [D, F], [E, F], [B, E], [A, F]]) seg.ye.push(...p, ...q); }
  scene.add(new THREE.Mesh(rampGeo(DARK, 0x120830, 0x8a7a00), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const fm = holey(new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })); scene.add(new THREE.Mesh(fill.geo(), fm));
  const LC = { cy: 0x18d8ff, mg: 0xff1f8a, vi: 0x8a3cff, ye: 0xffd400, gr: 0x20ff90 }; for (const k in seg) scene.add(lines(seg[k], lm(LC[k], 2.4)));
  L.signs.forEach((s, i) => scene.add(signMesh(s, '#07041a', ['#ff3f9c', '#28dcff', '#ffe23a'][i % 3], 'Oxanium', 0xffffff)));
  // props: bright edges drawn in the texture
  const edge = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#0d0d12'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 16; c.strokeRect(0, 0, w, h); });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 8.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0x6a2cff, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -20, map: canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#666'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, w); }) }));
  under.rotation.x = -Math.PI / 2; under.position.y = .12;
  const bl = new LineMaterial({ color: 0x3df0ff, linewidth: 2.6 }), bl2 = new LineMaterial({ color: 0xff3fa4, linewidth: 2 });
  const cars = garage('neon', scene, { body: new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), line: bl, line2: bl2 }, c => c.root.add(under.clone()));
  const lms = {}, show = dress('neon', scene, { mk: o => new THREE.MeshBasicMaterial(o), lines: (a, k) => lines(a, lms[k] ||= lm({ ...LC, dim: 0x4a34a8 }[k], k === 'dim' ? 1.4 : 2)), flat });
  return { name: 'neon', scene, cars, show, props: makeProps('neon', scene, new THREE.MeshBasicMaterial({ vertexColors: true, map: edge }), state, show.serverMat), sun: () => {}, tone: THREE.NoToneMapping, exposure: 1, skid: { color: 0xe01a90, opacity: .55, glow: true }, puff: 2, bloom: true,
    tick(t, c) { show.tick(t, c); time.value = t % 1000; const k = Math.min(1, Math.abs(c.slip) * 1.6); const w = DRIVERS[cars.car.who]; bl.color.set(w ? w.neon : 0x38e0ff).lerp(HOT, w ? k * .75 : k); under.material.color.setHSL(.72 + k * .18, 1, .2 + k * .1); } };
}
