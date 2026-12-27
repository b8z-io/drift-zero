import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { Builder, hull, outlineMat, canvasTex } from './geo.js';
import { LOGO } from './brand.js';
import { DRIVERS } from './drivers.js';
import { coachwork, SHAPES } from './shapes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BLUE = 0x14a5e2, GREEN = 0x12b53f; // paint, nudged so the lit result lands on 7thSense blue and green
const GLASS = 0x141c26, BLACK = 0x15161a;
// ring helper: symmetric cross-section, lower width/height, waist, shoulder
const ring = (z, wb, yb, wm, ym, wt, yt) => [z, [[-wb, yb], [wb, yb], [wm, ym], [wt, yt], [-wt, yt], [-wm, ym]]];

export function carBody(kind, paint, accent = 0xffffff) {
  const b = new Builder();
  if (kind === 'rally') { // boxy 90s homologation special
    b.loft([ring(-2.02, .8, .42, .86, .7, .8, .98), ring(-1.75, .86, .3, .92, .68, .84, 1.04), ring(-.9, .88, .26, .93, .68, .84, 1.02), ring(.75, .88, .26, .93, .66, .84, .98), ring(1.7, .86, .28, .92, .62, .8, .86), ring(2.08, .76, .36, .84, .56, .72, .74)], paint);
    b.loft([ring(-1.72, .8, 1.0, .77, 1.12, .7, 1.14), ring(-1.3, .82, 1.0, .74, 1.3, .64, 1.5), ring(.1, .82, .96, .74, 1.3, .64, 1.52), ring(.95, .8, .92, .76, .96, .7, .97)], (k, i) => i === 3 && k === 1 ? paint : i === 0 ? BLACK : GLASS);
    // white base, blue and green flashes; the logo itself goes on as a decal in makeCar
    for (const s of [-1, 1]) { b.box(s * .71, .98, -1.32, .09, .5, .12, paint, { taper: .9 }); b.box(s * .71, .98, -.5, .1, .5, .1, paint, { taper: .92 }); b.box(s * .7, .96, .12, .09, .53, .09, paint, { taper: .92 }); }
        for (const s of [-1, 1]) b.box(s * .6, 1.04, -1.86, .06, .36, .3, paint);
    b.box(0, 1.38, -1.92, 1.66, .06, .42, paint); b.box(0, 1.43, -2.1, 1.66, .07, .05, accent); // the wing
    for (const s of [-1, 1]) b.box(s * .66, .93, 1.25, .16, .06, 1.0, s > 0 ? BLUE : GREEN);
    for (const s of [-1, 1]) { b.box(s * .9, .3, -.05, .05, .11, 1.75, BLUE); b.box(s * .9, .3, -.95, .055, .11, .5, GREEN); }
    for (const x of [-.48, -.16, .16, .48]) { b.box(x, .74, 2.02, .27, .27, .12, BLACK); b.box(x, .765, 2.09, .21, .21, .03, 0xfff3c0); }
    b.box(0, .2, -2.02, 1.3, .22, .1, BLACK);
    for (const s of [-1, 1]) b.box(s * .86, .02, -1.72, .26, .3, .03, GREEN); // mud flaps
  } else if (kind === 'cartoon') { // big daft muscle car
    b.loft([ring(-2.3, .84, .42, .95, .72, .88, .98), ring(-2.0, .92, .3, 1.02, .74, .92, 1.08), ring(-1.0, .92, .26, 1.03, .74, .9, 1.02), ring(.6, .9, .26, .98, .7, .86, .98), ring(1.6, .92, .28, 1.0, .68, .88, .96), ring(2.25, .84, .34, .94, .64, .84, .86)], paint);
    b.loft([ring(-1.75, .8, 1.02, .76, 1.06, .72, 1.08), ring(-.85, .84, 1.0, .74, 1.28, .62, 1.46), ring(-.05, .84, .98, .74, 1.28, .62, 1.46), ring(.72, .82, .96, .78, .99, .72, 1.0)], (k, i) => i === 3 && k === 1 ? paint : i === 0 ? BLACK : GLASS);
    for (const s of [-1, 1]) { b.box(s * .71, 1.0, -.86, .12, .46, .22, paint, { taper: .9 }); b.box(s * .22, .985, 1.45, .22, .02, 1.5, accent); b.box(s * .22, 1.465, -.45, .22, .02, .8, accent); b.box(s * .22, 1.06, -2.02, .22, .03, .5, accent); }
    b.box(0, .98, 1.1, .56, .28, .56, BLACK); b.box(0, 1.26, 1.1, .46, .07, .46, 0xd8d8de); // blower
    b.box(0, 1.1, -2.2, 1.86, .08, .3, paint);
    b.box(0, .34, 2.27, 1.7, .16, .12, 0xd8d8de); b.box(0, .34, -2.32, 1.7, .16, .12, 0xd8d8de);
    for (const s of [-1, 1]) { b.box(s * .62, .58, 2.22, .34, .2, .1, 0xfff6c8); b.box(s * 1.03, .22, 0, .1, .1, 1.7, 0xd8d8de); }
  } else { // wedge from the year 2000 as promised in 1982
    b.loft([ring(-2.2, .8, .4, 1.0, .62, .84, .92), ring(-1.5, .96, .22, 1.04, .6, .86, .96), ring(.4, .92, .2, 1.0, .5, .84, .82), ring(1.5, .88, .2, .96, .42, .8, .6), ring(2.35, .6, .24, .8, .32, .62, .38)], paint);
    b.loft([ring(-1.9, .6, .9, .58, .94, .5, .96), ring(-.75, .74, .9, .66, 1.12, .5, 1.24), ring(-.2, .76, .84, .66, 1.1, .5, 1.22), ring(1.05, .66, .66, .6, .68, .5, .7)], GLASS);
    b.loft([ring(-2.35, .98, 1.2, 1.0, 1.24, .98, 1.28), ring(-1.95, .98, 1.14, 1.0, 1.17, .98, 1.2)], paint);
    for (const s of [-1, 1]) b.box(s * .7, .92, -2.1, .06, .26, .24, paint);
  }
  return b.geo();
}
// ---------- the office car park ----------
// Split every painted panel along the stripe edges, so tartan needs no texture and works on instanced parked cars too.
const SETT = [[0, 0], [.1, 1], [.24, 0], [.3, 2], [.325, 0], [.37, 1], [.51, 0]], REP = .56; // [start, thread]
function tartan(g, paint, dim) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, base = new THREE.Color(paint), pos = [], nor = [], col = [], uv = [];
  const T = { 0: base, 1: new THREE.Color(0x0c4a2a), 2: new THREE.Color(0xffd23a), 3: new THREE.Color(0x3a1512) }, thread = v => { const f = ((v % REP) + REP) % REP; let t = 0; for (const [s, k] of SETT) if (f >= s) t = k; return t; };
  const clip = (poly, a, v, keep) => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], d = (p[a] - v) * keep, e = (q[a] - v) * keep; if (d >= 0) o.push(p); if (d * e < 0) { const t = d / (d - e); o.push(p.map((x, j) => x + (q[j] - x) * t)); } }); return o; };
  const slice = (poly, a) => { const lo = Math.min(...poly.map(p => p[a])), hi = Math.max(...poly.map(p => p[a])), cuts = [lo]; for (let r = Math.floor(lo / REP); r <= Math.ceil(hi / REP); r++) for (const [s] of SETT) { const v = r * REP + s; if (v > lo + 1e-4 && v < hi - 1e-4) cuts.push(v); } cuts.push(hi); return cuts.slice(1).map((v, i) => [clip(clip(poly, a, cuts[i], 1), a, v, -1), thread((v + cuts[i]) / 2)]).filter(x => x[0].length > 2); };
  const put = (poly, n, c) => { for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) { pos.push(...p); nor.push(...n); col.push(c.r * dim, c.g * dim, c.b * dim); uv.push(.5, .5); } };
  for (let i = 0; i < P.length; i += 9) {
    const tri = [0, 3, 6].map(k => [P[i + k], P[i + k + 1], P[i + k + 2]]), n = [N[i], N[i + 1], N[i + 2]], c = new THREE.Color(C[i], C[i + 1], C[i + 2]);
    if (Math.abs(c.r - base.r) + Math.abs(c.g - base.g) + Math.abs(c.b - base.b) > .004) { put(tri, n, c); continue; }
    const ab = n.map(Math.abs), ax = ab[0] > .6 ? [2, 1] : ab[1] > .6 ? [2, 0] : [0, 1];
    for (const [strip, k1] of slice(tri, ax[0])) for (const [cell, k2] of slice(strip, ax[1])) put(cell, n, k1 === 2 || k2 === 2 ? T[2] : k1 && k2 ? T[1] : k1 || k2 ? T[3] : T[0]);
  }
  const o = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) o.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return o;
}
export function driverBody(id, neon, finish) {
  const d = DRIVERS[id], P = neon ? d.neon : d.paint, g = coachwork(id, P, neon).body;
  return d.tartan && finish ? tartan(g, P, 1) : g;
}
// The whole car as one lump, for parking: tail lamps and wheels baked in. Neon ones are drawn as ribbons along their edges.
export function parkedBody(id, neon) {
  const s = SHAPES[id], d = DRIVERS[id], list = [];
  const wheels = kind => { for (const x of [-1, 1]) for (const z of [s.zf, s.zr]) { const w = wheelGeo(kind, s.rim); if (x < 0) w.rotateY(Math.PI); w.translate(x * (s.W / 2 - .13), .36, z); list.push(w); } };
  if (!neon) { const g = coachwork(id, d.paint, false); list.push(d.tartan ? tartan(g.body, d.paint, 1) : g.body, g.tail); wheels('parked'); }
  else {
    const body = coachwork(id, d.paint, false).body; body.attributes.color.array.forEach((v, i, a) => a[i] = [.004, .002, .02][i % 3]); body.attributes.uv.array.fill(.5); list.push(body); const n = list.length;
    const b = new Builder(), wires = [driverBody(id, true)]; wheels('neon'); wires.push(...list.splice(n));
    for (const g of wires) { const e = new THREE.EdgesGeometry(g, 32).attributes.position.array; for (let i = 0; i < e.length; i += 6) { const p = [e[i], e[i + 1], e[i + 2]], q = [e[i + 3], e[i + 4], e[i + 5]], o = [0, 1, 2].map(k => (p[k] + q[k]) / 2 - [0, .75, 0][k]), D = p.map((v, k) => q[k] - v), N = [D[1] * o[2] - D[2] * o[1], D[2] * o[0] - D[0] * o[2], D[0] * o[1] - D[1] * o[0]], L = Math.hypot(...N) || 1, l = Math.hypot(...o) || 1, off = k => o[k] / l * .012, w = N.map(v => v / L * .016), P = (v, g) => v.map((c, k) => c + off(k) + w[k] * g), z = [0, 0]; b.tri(P(p, -1), P(p, 1), P(q, 1), d.neon, z, z, z); b.tri(P(p, -1), P(q, 1), P(q, -1), d.neon, z, z, z); b.tri(P(q, 1), P(p, 1), P(p, -1), d.neon, z, z, z); b.tri(P(q, -1), P(q, 1), P(p, -1), d.neon, z, z, z); } }
    list.push(b.geo());
  }
  return mergeGeometries(list.map(g => { g.deleteAttribute('uv2'); return g.index ? g.toNonIndexed() : g; }));
}
const plates = {};
function plate(text) { return plates[text] ||= canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#f7c600'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '52px Barlow'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4); }); }
let logoT, sevenT, glowT;
const paintLogo = (c, w, h, box) => { c.clearRect(0, 0, w, h); const k = Math.min(w * .94 / box[2], h * .94 / box[3]); c.translate((w - box[2] * k) / 2, (h - box[3] * k) / 2); c.scale(k, k); for (const [p, f] of [['blue', '#50C8F0'], ['green', '#1EC350'], ['name', '#000000']]) { if (p === 'name' && box[2] < 400) continue; c.fillStyle = f; c.fill(new Path2D(LOGO[p])); } };
function decals(body) {
  logoT ||= canvasTex(1024, 160, (c, w, h) => paintLogo(c, w, h, [0, 0, LOGO.w, LOGO.h])); sevenT ||= canvasTex(256, 256, (c, w, h) => paintLogo(c, w, h, [0, 0, 280.4, 279.2]));
  const add = (t, w, h, x, y, z, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.position.set(x, y, z); f(m); body.add(m); };
  for (const s of [-1, 1]) add(logoT, 1.6, .25, s * .955, .61, 0, m => m.rotation.y = s * Math.PI / 2);
  // read the right way up from the chase camera
  add(sevenT, .92, .92, 0, 1.53, -.55, m => m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0))));
  add(logoT, 1.1, .172, 0, .945, 1.42, m => m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -.12, .993).normalize(), new THREE.Vector3(0, .993, .12).normalize())));
}

export function wheelGeo(kind, tint) {
  const b = new Builder(), r = .36, w = kind === 'cartoon' ? .34 : .26, n = kind === 'neon' ? 10 : 14, rim = { rally: 0xf2f2ee, cartoon: 0xe6e6ee, neon: 0x101020, parked: tint }[kind === 'neon' ? kind : tint === undefined ? kind : 'parked'];
  b.cone(0, -w / 2, 0, r, r, w, n, 0x1b1b1e, 0x1b1b1e);
  if (tint !== undefined && kind !== 'neon') { // five spokes
    b.cone(0, w / 2 - .02, 0, r * .74, r * .7, .03, n, tint, tint); b.cone(0, w / 2, 0, r * .62, r * .62, .014, n, 0x0c0c0e, 0x0c0c0e);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.box(Math.sin(a) * .13, w / 2 + .012, Math.cos(a) * .13, .075, .016, .27, tint, { a }); }
    const g = b.geo(); g.rotateZ(-Math.PI / 2); return g;
  }
  b.cone(0, -w / 2 - .01, 0, r * .62, r * .62, w + .025, 6, rim, rim);
  b.box(0, w / 2 + .012, 0, r * 1.15, .012, .07, BLACK); b.box(0, w / 2 + .012, 0, .07, .012, r * 1.15, BLACK);
  const g = b.geo(); g.rotateZ(-Math.PI / 2); return g;
}
export function edgesOf(geo, angle, mat) {
  const e = new THREE.EdgesGeometry(geo, angle), l = new LineSegments2(new LineSegmentsGeometry().setPositions(e.attributes.position.array), mat); l.frustumCulled = false; return l;
}
const WB = { rally: [.8, 1.32, -1.3], cartoon: [.86, 1.42, -1.42], neon: [.88, 1.4, -1.4] };

export function makeCar(kind, mats, who) { // mats: {body, line}; who: a key of DRIVERS, or nothing for the house car
  const root = new THREE.Group(), body = new THREE.Group(), neon = kind === 'neon', D = DRIVERS[who]; root.add(body);
  const paint = { rally: 0xffffff, cartoon: 0xff4a1c, neon: 0x090618 }[kind], accent = { rally: BLUE, cartoon: 0xfff4e0, neon: 0 }[kind];
  const S = SHAPES[who], coach = D && coachwork(who, D.paint, false), plain = coach?.body, g = D ? D.tartan ? tartan(plain, D.paint, 1) : plain.clone() : carBody(kind, paint, accent), wg = wheelGeo(kind, S?.rim);
  if (neon && D) g.attributes.color.array.forEach((v, i, a) => a[i] = D.tartan ? v * .22 : [.004, .002, .02][i % 3]);
  const mesh = new THREE.Mesh(g, mats.body); mesh.castShadow = true; body.add(mesh);
  if (kind === 'cartoon') body.add(new THREE.Mesh(hull(plain || g), outlineMat(0x120818, .0028)));
  if (neon) body.add(edgesOf(D ? driverBody(who, true) : g, D ? 32 : 24, mats.line));
  if (kind === 'rally' && !D) decals(body);
  // lights
  const tail = new THREE.MeshBasicMaterial({ color: 0x8a0d12, fog: false }), lamp = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), tail); m.position.set(x, y, z); body.add(m); };
  let wx, zf, zr;
  if (D) {
    const H = S.L / 2; [wx, zf, zr] = [S.W / 2 - .13, S.zf, S.zr]; body.add(new THREE.Mesh(coach.tail, tail));
    if (!neon) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .155), new THREE.MeshBasicMaterial({ map: plate(D.plate) })); p.rotation.y = Math.PI; p.position.set(0, .66, -H - .03); body.add(p); }
    if (D.glow) { // of course it has
      glowT ||= canvasTex(128, 128, (c, w) => { const r = c.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, '#fff'); r.addColorStop(.5, '#777'); r.addColorStop(1, '#000'); c.fillStyle = r; c.fillRect(0, 0, w, w); });
      const u = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 6.6), new THREE.MeshBasicMaterial({ map: glowT, color: D.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -20 })); u.rotation.x = -Math.PI / 2; u.position.y = .1; if (!neon) root.add(u);
    }
  } else {
    const yz = { rally: [.82, -2.02], cartoon: [.8, -2.29], neon: [.74, -2.24] }[kind]; [wx, zf, zr] = WB[kind];
    for (const s of [-1, 1]) lamp(neon ? .62 : .4, neon ? .07 : .17, s * (neon ? .42 : .56), ...yz);
  }
  const wheels = [];
  for (const [x, z] of [[wx, zf], [-wx, zf], [wx, zr], [-wx, zr]]) {
    const pivot = new THREE.Group(), spin = new THREE.Mesh(wg, mats.body); spin.castShadow = true; pivot.position.set(x, .36, z); if (x < 0) spin.scale.x = -1;
    pivot.add(spin); if (neon) spin.add(edgesOf(wg, 40, mats.line2)); if (kind === 'cartoon') pivot.add(new THREE.Mesh(hull(wg), outlineMat(0x120818, .0022)));
    root.add(pivot); wheels.push({ pivot, spin, front: z > 0 });
  }
  let roll = 0;
  return {
    root,
    update(c, dt) {
      root.position.set(c.x, c.y + .1, c.z);
      root.rotation.set(c.slopeP + (c.grounded ? 0 : c.pitch * .6), c.h, c.slopeR, 'YXZ');
      const wob = D?.wobble && c.speed > 1 ? Math.sin(performance.now() * .031) * D.wobble : 0, soft = D?.soft ?? 1;
      body.rotation.set(c.pitch * soft, 0, c.roll * soft + wob); body.position.y = Math.abs(c.roll) * .25 * soft;
      roll += (c.hand && c.grounded ? 0 : c.vf) * dt / .36;
      const steer = -c.steer * .58 * (c.drifting ? .3 : 1) + (c.drifting ? Math.max(-.42, Math.min(.42, c.slip * .6)) : 0);
      for (const w of wheels) { w.spin.rotation.x = roll + (!w.front && c.drifting ? roll * .4 : 0); if (w.front) w.pivot.rotation.y = steer; }
      tail.color.set(c.brake || c.hand ? (kind === 'neon' ? 0xff2050 : 0xff2a22) : (kind === 'neon' ? 0x90103a : 0x7a0d12));
    },
  };
}
