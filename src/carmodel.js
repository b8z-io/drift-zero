import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { Builder, hull, outlineMat, canvasTex } from './geo.js';
import { LOGO } from './brand.js';
import { DRIVERS } from './drivers.js';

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
  const d = DRIVERS[id], m = d.m, b = new Builder(), P = neon ? d.neon : d.paint, C = neon ? 0x090618 : m.clad ? 0x222327 : P, H = m.L / 2, W = m.W / 2, B = m.belt, R = m.roof, hood = m.hood, dark = neon ? 0x15102a : BLACK;
  b.loft([ring(-H, W - .12, .42, W - .02, .72, W - .08, B - .05), ring(-H + .22, W - .05, .3, W, .72, W - .05, B), ring(-.2, W - .05, .27, W, .7, W - .06, B), ring(m.ws, W - .05, .27, W, .68, W - .08, B - .03), ring(H - .4, W - .06, .29, W - .02, .62, W - .12, hood), ring(H, W - .2, .36, W - .12, .56, W - .2, hood - .14)], P);
  b.loft([ring(-H + .07, W - .1, B - .06, W - .12, B, W - .16, B + .02), ring(-H + m.rake, W - .08, B - .06, W - .16, R - .22, W - .26, R), ring(m.rf, W - .08, B - .06, W - .16, R - .22, W - .26, R - .01), ring(m.ws + .02, W - .1, B - .08, W - .14, B - .02, W - .18, B)], (k, i) => i === 3 && k === 1 ? (neon ? P : m.roofCol ?? P) : i === 0 ? dark : neon ? 0x0c0a20 : GLASS);
  const zr = -H + m.rake;
  for (const s of [-1, 1]) {
    const q = (z, w, c) => b.box(s * (W - .15), B - .02, z, .11, R - B - .1, w, c, { taper: .86 });
    q(zr + .1, m.cp, m.cpCol && !neon ? m.cpCol : P); q((zr + m.rf) / 2 + .1, .09, dark); q(m.rf + .02, .1, P);
    b.box(s * (W - .03), .24, 0, .08, .16, m.L - 1.2, C);
    for (const z of [m.zf, m.zr]) { b.box(s * (W - .015), .36, z, .05, .42, .96, C, { taper: 1 }); }
    if (m.rails) b.box(s * (W - .3), R, (zr + m.rf) / 2, .05, .07, m.rf - zr - .1, m.railCol ?? 0x8f9298);
    b.box(s * (W + .06), B - .02, m.ws - .22, .2, .13, .12, P);                                  // mirrors
    b.box(s * (W - .32), hood - .24, H - .03, .36, m.slim ? .09 : .17, .1, neon ? 0xffffff : 0xf4f8ff); // headlights
  }
  b.box(0, .34, H - .02, W * 1.5, .16, .1, C); b.box(0, .34, -H + .02, W * 1.6, .2, .1, C);
  b.box(0, hood - .3, H - .01, W * .95, .2, .08, dark);
  b.box(0, R - .04, zr - .06, W * 1.35, .05, .24, id === 'andy' ? dark : P); // roof spoiler
  if (id === 'andy' && !neon) { b.box(0, hood - .1, H - .02, W * 1.3, .03, .08, 0xdff4ff); for (const s of [-1, 1]) b.box(s * (W - .03), B - .01, -.1, .04, .03, 2.5, 0xb9bdc4); }
  if (id === 'brandon' && !neon) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s * (W - .1), B + .06 + i * .09, zr + .16, .05, .04, .3, 0xffffff);
  if (id === 'voy' && !neon) b.box(W * .4, hood - .27, H + .02, .2, .14, .06, 0x3aa0ff);
  if (id === 'tim' && !neon) { // MOT history available on request
    const rust = 0x8a4a24, primer = 0x6b3a30;
    b.box(W - .005, .44, -.35, .03, .42, .8, 0x4d5b66); b.box(-W + .3, hood - .07, 1.25, .5, .1, .5, primer);
    for (const [x, y, z, l] of [[W, .3, .5, .5], [-W, .32, -.3, .7], [-W, .62, .3, .3], [W, .7, -1.5, .25]]) b.box(x, y, z, .03, .13, l, rust);
    b.box(-.35, .5, -H - .005, .5, .13, .06, rust); b.box(.42, .47, H + .01, .1, .34, .07, 0xc9c9c4, { a: 0 }); b.box(.25, B + .02, -H + .12, .09, .5, .06, 0xb9b9b4); // gaffer tape
    b.box(-.5, .24, -H - .1, .1, .1, .3, 0x3a3a3c);
  }
  const ink = c => neon ? P : c;
  if (id === 'andyk' && !neon) { // every bollard in Chichester has a bit of this car on it
    for (const [x, y, z, w, l] of [[W, .46, 1.75, .04, .5], [-W, .42, -1.8, .04, .45], [W, .5, -.6, .03, .7]]) b.box(x - Math.sign(x) * .02, y, z, w, .1, l, 0xd9dde2);
    b.box(.62, .5, -H - .005, .3, .12, .06, 0xffc400); b.box(-.4, .36, H + .03, .5, .14, .06, 0x24262a);
  }
  if (id === 'dan') { // the roof box
    b.loft([ring(-1.35, .3, R + .1, .36, R + .2, .28, R + .3), ring(-1.1, .36, R + .08, .42, R + .22, .34, R + .4), ring(.35, .36, R + .08, .42, R + .2, .32, R + .36), ring(.75, .22, R + .1, .28, R + .16, .18, R + .22)], ink(0x3b3e44));
    if (!neon) { b.box(-.5, B + .1, -H + .2, .26, .26, .05, 0xffd400); b.box(-.5, B + .2, -H + .17, .16, .04, .05, 0x111111); }
  }
  if (id === 'gabriel' && !neon) for (const s of [-1, 1]) { b.box(s * (W - .03), B - .01, -.1, .04, .035, 2.3, 0xffffff); b.box(s * (W - .01), .34, 0, .05, .04, 1.4, 0xffffff); }
  if (id === 'jack') { // match day
    const ball = (x, y, z, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI, c = (i + 1) / 5 * Math.PI; b.cone(x, y - Math.cos(a) * r, z, Math.max(.001, Math.sin(a) * r), Math.max(.001, Math.sin(c) * r), (Math.cos(a) - Math.cos(c)) * r, 7, ink(i % 2 ? 0x17181c : 0xffffff), undefined, i * .4); } };
    ball(-.28, R + .22, -.75, .2); ball(.26, R + .22, -.95, .2); ball(.02, R + .22, -.4, .2);
    if (!neon) { b.box(0, R + .03, -.7, 1.1, .05, .06, 0xb9bdc4); b.box(0, R + .03, -.15, 1.1, .05, .06, 0xb9bdc4); [.2, .26, .15, .12].forEach((h, i) => b.box(.55 - i * .1, B + .06, -H + .16, .05, h, .05, 0xffffff)); }
  }
  if (id === 'luke') {
    for (const s of [-1, 1]) b.box(s * .55, R - .06, zr - .16, .06, .24, .24, ink(BLACK)); b.box(0, R + .18, zr - .22, W * 1.75, .05, .34, ink(BLACK));
    b.box(0, .16, H - .04, W * 1.8, .07, .3, ink(0xd3202a));
    if (!neon) for (const s of [-1, 1]) { b.box(s * .24, hood - .02, 1.3, .16, .05, .95, 0xd3202a); b.box(s * .24, R, -.6, .16, .03, 1.1, 0xd3202a); b.box(s * W * .985, .18, 0, .1, .1, 1.7, 0xd3202a); b.box(s * .5, .26, -H - .06, .2, .16, .22, 0xc9ccd2); }
  }
  const g = b.geo(); return DRIVERS[id].tartan && finish ? tartan(g, P, neon ? .3 : 1) : g;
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

export function wheelGeo(kind) {
  const b = new Builder(), r = .36, w = kind === 'cartoon' ? .34 : .26, n = kind === 'neon' ? 10 : 14, rim = { rally: 0xf2f2ee, cartoon: 0xe6e6ee, neon: 0x101020 }[kind];
  b.cone(0, -w / 2, 0, r, r, w, n, 0x1b1b1e, 0x1b1b1e); b.cone(0, -w / 2 - .01, 0, r * .62, r * .62, w + .025, 6, rim, rim);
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
  const plain = D && driverBody(who, false), g = D ? driverBody(who, false, true) : carBody(kind, paint, accent), wg = wheelGeo(kind);
  if (neon && D) g.attributes.color.array.forEach((v, i, a) => a[i] = D.tartan ? v * .22 : [.004, .002, .02][i % 3]);
  const mesh = new THREE.Mesh(g, mats.body); mesh.castShadow = true; body.add(mesh);
  if (kind === 'cartoon') body.add(new THREE.Mesh(hull(plain || g), outlineMat(0x120818, .0028)));
  if (neon) body.add(edgesOf(D ? driverBody(who, true) : g, 24, mats.line));
  if (kind === 'rally' && !D) decals(body);
  // lights
  const tail = new THREE.MeshBasicMaterial({ color: 0x8a0d12, fog: false }), lamp = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), tail); m.position.set(x, y, z); body.add(m); };
  let wx, zf, zr;
  if (D) {
    const m = D.m, H = m.L / 2, W = m.W / 2; [wx, zf, zr] = [W - .1, m.zf, m.zr];
    if (m.tail === 'bar') lamp(W * 1.75, .07, 0, m.belt - .1, -H - .01);
    else if (m.tail === 'pixel') { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const y of [0, .11]) lamp(.085, .085, s * (W - .16 - i * .11), m.belt - .22 + y, -H - .01); }
    else for (const s of [-1, 1]) m.tail === 'tall' ? lamp(.14, .5, s * (W - .16), m.belt + .1, -H + .06) : lamp(.36, .16, s * (W - .28), m.belt - .16, -H - .01);
    if (!neon) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .155), new THREE.MeshBasicMaterial({ map: plate(D.plate) })); p.rotation.y = Math.PI; p.position.set(0, .66, -H - .04); body.add(p); }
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
      const wob = D?.wobble && c.speed > 1 ? Math.sin(performance.now() * .031) * D.wobble : 0, soft = D?.m.soft ?? 1;
      body.rotation.set(c.pitch * soft, 0, c.roll * soft + wob); body.position.y = Math.abs(c.roll) * .25 * soft;
      roll += (c.hand && c.grounded ? 0 : c.vf) * dt / .36;
      const steer = -c.steer * .58 * (c.drifting ? .3 : 1) + (c.drifting ? Math.max(-.42, Math.min(.42, c.slip * .6)) : 0);
      for (const w of wheels) { w.spin.rotation.x = roll + (!w.front && c.drifting ? roll * .4 : 0); if (w.front) w.pivot.rotation.y = steer; }
      tail.color.set(c.brake || c.hand ? (kind === 'neon' ? 0xff2050 : 0xff2a22) : (kind === 'neon' ? 0x90103a : 0x7a0d12));
    },
  };
}
