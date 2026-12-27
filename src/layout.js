// The map: one layout, shared by all three looks. Metres, y up, heading 0 = +z.
import { DRIVERS, parked } from './drivers.js';
export const HALF = 292;            // drivable half-size
export const TOWN = 112;            // town tarmac half-size
export const PAN = { x: -212, z: 200, r: 36 }; // skidpan
export const ROAD_W = 6;            // half-width of the country road

let seed = 1977;
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const range = (a, b) => a + (b - a) * rnd();
const smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

// ---------- height ----------
function rawH(x, z) {
  const c = Math.max(Math.abs(x), Math.abs(z));
  const m = smooth(TOWN + 8, TOWN + 65, c) * smooth(PAN.r + 4, PAN.r + 40, Math.hypot(x - PAN.x, z - PAN.z));
  let h = m * (3.6 * Math.sin(x * .021 + 1) * Math.cos(z * .019) + 2 * Math.sin(x * .034 + z * .028) + 1.5);
  if (c > 268) h += Math.pow((c - 268) / 10, 1.7) * (2.2 + Math.sin(x * .05) * .6 + Math.cos(z * .06) * .6);
  return h;
}

const RAMPS = [
  { x: 60, z: 205, a: -1.3, w: 7, l: 10, h: 2 },
  { x: 8, z: -6, a: 0, w: 7, l: 9, h: 1.7 },
  { x: 150, z: 20, a: 1.4, w: 7, l: 10, h: 2 },
  { x: -60, z: -150, a: -1.5, w: 7, l: 10, h: 2 },
  { x: 140, z: -150, a: 2.4, w: 7, l: 10, h: 2 },
  { x: -150, z: 60, a: 3.0, w: 7, l: 10, h: 2 },
].map(r => ({ ...r, s: Math.sin(r.a), c: Math.cos(r.a), y: rawH(r.x, r.z) }));
export const ramps = RAMPS;
export function terrainH(x, z) { // hills, with a level pad under each ramp
  let h = rawH(x, z);
  for (const r of RAMPS) { const d = Math.hypot(x - r.x, z - r.z); if (d < 34) h += (r.y - h) * (1 - smooth(10, 34, d)); }
  return h;
}

export function groundH(x, z) {
  let h = terrainH(x, z);
  for (const r of ramps) {
    const dx = x - r.x, dz = z - r.z;
    if (dx * dx + dz * dz > 60) continue;
    const u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s;
    if (Math.abs(u) < r.l / 2 && Math.abs(v) < r.w / 2) h = Math.max(h, r.y + (u / r.l + .5) * r.h);
  }
  return h;
}

// ---------- roads ----------
const ctrl = [[0,-165],[60,-215],[130,-190],[170,-238],[238,-215],[240,-140],[180,-110],[175,-50],[240,-10],[235,70],
  [172,90],[185,160],[245,200],[200,248],[120,235],[90,175],[20,170],[-30,230],[-100,245],[-135,180],[-175,130],[-240,90],
  [-235,10],[-170,-15],[-180,-80],[-245,-120],[-228,-200],[-160,-245],[-100,-205],[-50,-215]];

function closedSpline(p) {
  const out = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    const steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2.5);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  return out;
}
const loop = closedSpline(ctrl);
const straight = (a, b) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5);
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
};
const nearest = p => loop.reduce((m, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(m[0] - p[0], m[1] - p[1]) ? q : m);
export const roads = [{ pts: loop, closed: true }];
for (const g of [[35, -110], [110, 35], [-35, 110], [-110, -35]]) roads.push({ pts: straight(g, nearest(g)) });
{ const e = nearest([PAN.x, PAN.z]), d = Math.hypot(e[0] - PAN.x, e[1] - PAN.z);
  roads.push({ pts: straight([PAN.x + (e[0] - PAN.x) / d * (PAN.r - 3), PAN.z + (e[1] - PAN.z) / d * (PAN.r - 3)], e) }); }

// distance-to-road lookup, 2 m cells
const N = 300, dist = new Float32Array(N * N).fill(99);
roads.forEach(r => r.pts.forEach(([x, z]) => {
  const ci = Math.round(x / 2 + N / 2), cj = Math.round(z / 2 + N / 2);
  for (let j = cj - 9; j <= cj + 9; j++) for (let i = ci - 9; i <= ci + 9; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    const d = Math.hypot((i - N / 2) * 2 - x, (j - N / 2) * 2 - z), k = j * N + i;
    if (d < dist[k]) dist[k] = d;
  }
}));
export function roadDist(x, z) {
  const i = Math.round(x / 2 + N / 2), j = Math.round(z / 2 + N / 2);
  return i < 0 || j < 0 || i >= N || j >= N ? 99 : dist[j * N + i];
}
export function surfaceAt(x, z) {
  if (Math.abs(x) < TOWN && Math.abs(z) < TOWN) return 'tarmac';
  if (Math.hypot(x - PAN.x, z - PAN.z) < PAN.r) return 'tarmac';
  return roadDist(x, z) < ROAD_W + .5 ? 'track' : 'grass';
}

// ---------- town ----------
export const blocks = [], buildings = [], trees = [], props = [], signs = [];
const addProp = (type, x, z, a = 0, c = 0) => { if (type === 'car' && DRIVERS[parked(c)].parks === 'badly') { a += .75; x += 1.1; z += .9; } props.push({ type, x, z, a, c }); };
for (const bx of [-70, 0, 70]) for (const bz of [-70, 0, 70]) {
  const kind = bx === 0 && bz === 0 ? 'lot' : bx === 70 && bz === -70 ? 'park' : 'built';
  blocks.push({ x: bx, z: bz, r: 28, kind });
  if (kind === 'park') {
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = 21; trees.push({ x: bx + Math.cos(a) * r, z: bz + Math.sin(a) * r, s: range(.8, 1.05), k: rnd() }); }
  } else if (kind === 'built') {
    // four corners plus the odd infill; alleys between them are drivable
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const w = range(14, 19), d = range(14, 19);
      buildings.push({ x: bx + sx * (24 - w / 2), z: bz + sz * (24 - d / 2), w, d, k: rnd(), c: Math.floor(rnd() * 6) });
    }
  }
}
for (const s of [-105, -35, 35, 105]) for (let t = -84; t <= 84; t += 28) {
  if (Math.abs(Math.abs(t) - 35) < 9) continue;
  const inner = s === 105 ? -8.4 : 8.4;
  addProp('lamp', s + inner, t, s === 105 ? 1.571 : -1.571);
  if (rnd() < .7) addProp('bin', s + inner * 1.12, t + 5);
}
for (let i = 0; i < 18; i++) { // parked cars, tucked against the kerb
  const s = [-105, -35, 35, 105][i % 4], t = [-70, 0, 70][Math.floor(i / 4) % 3] + range(-15, 15), side = s === 105 ? -1 : s === -105 ? 1 : rnd() < .5 ? -1 : 1;
  if (s === -35 && Math.abs(t) < 28) continue;
  if (rnd() < .5) addProp('car', s + side * 5.7, t, rnd() < .5 ? 0 : Math.PI, i);
  else addProp('car', t, s + side * 5.7, rnd() < .5 ? 1.571 : -1.571, i);
}
for (let i = 0; i < 7; i++) addProp('cone', -20 + i * 6.2, 17); // slalom in the lot
for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; addProp('cone', -14 + Math.cos(a) * 5, -13 + Math.sin(a) * 5); }
for (let i = 0; i < 10; i++) addProp('crate', 16 + (i % 4) * 1.5, 22 + Math.floor(i / 4) * 1.5);
for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; if (Math.abs(a - 5.3) > .4) addProp(i % 2 ? 'cone' : 'barrel', PAN.x + Math.cos(a) * (PAN.r - 2), PAN.z + Math.sin(a) * (PAN.r - 2)); }

// ---------- countryside ----------
for (let i = 0; i < loop.length; i++) { // bales on the outside of the tight stuff
  const a = loop[(i + loop.length - 6) % loop.length], b = loop[i], c = loop[(i + 6) % loop.length];
  const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]);
  if (Math.abs(cross / L) > .42 && i % 2 === 0) {
    const tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz), s = Math.sign(cross) * 8.6;
    const x = b[0] + tz / l * s, z = b[1] - tx / l * s;
    if (roadDist(x, z) > 6.5) addProp('bale', x, z, Math.atan2(tx, tz), i);
  }
}
const clear = (x, z, m) => roadDist(x, z) > m && Math.max(Math.abs(x), Math.abs(z)) > TOWN + 6 && Math.hypot(x - PAN.x, z - PAN.z) > PAN.r + 5
  && ramps.every(r => Math.abs((x - r.x) * r.c - (z - r.z) * r.s) > 9 || Math.abs((x - r.x) * r.s + (z - r.z) * r.c) > 42);
for (let i = 0; i < 1500 && trees.length < 480; i++) {
  const x = range(-285, 285), z = range(-285, 285);
  // clump them: woods and clearings, not wallpaper
  if (Math.sin(x * .031 + 2) + Math.sin(z * .037) + rnd() * 1.4 < .55) continue;
  if (clear(x, z, 10.5)) trees.push({ x, z, s: range(.75, 1.3), k: rnd() });
}
const slogans = ['NEVER MIND THE BOLLARDS', 'GOD SAVE THE CLUTCH', 'ANARCHY IN THE UK-TURN', 'LONDON STALLING', 'BALD TYRES 4 LESS', 'PRETTY VACANT PARKING'];
[[122, 60, -1.2], [-60, 128, 2.6], [-124, -60, 1.2], [62, -130, -.4], [-160, 165, 2.2], [205, 125, -1.9]].forEach(([x, z, a], i) => signs.push({ x, z, a, t: slogans[i] }));

// ---------- static colliders in a hash ----------
const cell = 20, hash = new Map();
const put = (o, x0, z0, x1, z1) => {
  for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) {
    const k = i * 1000 + j; (hash.get(k) || hash.set(k, []).get(k)).push(o);
  }
};
trees.forEach(t => put({ x: t.x, z: t.z, r: .45 * t.s }, t.x - 3, t.z - 3, t.x + 3, t.z + 3));
buildings.forEach(b => put({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 }, b.x - b.w / 2 - 3, b.z - b.d / 2 - 3, b.x + b.w / 2 + 3, b.z + b.d / 2 + 3));
put({ x: 70, z: -70, r: 4.2 }, 60, -80, 80, -60); // fountain
signs.forEach(s => [-3, 3].forEach(o => { const x = s.x + Math.cos(s.a) * o, z = s.z - Math.sin(s.a) * o; put({ x, z, r: .3 }, x - 3, z - 3, x + 3, z + 3); }));
const none = [];
export const collidersNear = (x, z) => hash.get(Math.floor(x / cell) * 1000 + Math.floor(z / cell)) || none;
