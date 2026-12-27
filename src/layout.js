// The map: one layout, shared by all three looks. Metres, y up, heading 0 = +z.
import { DRIVERS, parked } from './drivers.js';
export const HALF = 292;            // drivable half-size
export const TOWN = 112;            // town tarmac half-size
export const PAN = { x: -212, z: 200, r: 36 }; // skidpan
export const ROAD_W = 6;            // half-width of the country road
export const DRIVEIN = { x: -168, z: 58, r: 40, sx: -203, w: 32, h: 18, base: 3, bx: -134 }; // sx: screen, bx: projection booth
export const SHED = { x: -145, z: -150, w: 70, d: 48, h: 15, door: 15, doorH: 8 };           // the gymkhana warehouse, doors at both ends
export const APRON = [{ x0: -184, x1: -92, z0: -178, z1: -112 }, { x0: -184, x1: -112, z0: -112, z1: -86 }]; // concrete, inside and out
const SITES = [{ x: DRIVEIN.x, z: DRIVEIN.z, r0: 44, r1: 62 }, { x: SHED.x, z: -136, r0: 62, r1: 86 }]; // levelled at town height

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
  { x: -129, z: 190, a: .4, w: 7, l: 10, h: 2 },
  { x: 8, z: -6, a: 0, w: 7, l: 9, h: 1.7 },
  { x: -60, z: -150, a: -1.5, w: 7, l: 10, h: 2 },
  { x: 202, z: 247, a: -1.29, w: 7, l: 10, h: 2 },
].map(r => ({ ...r, s: Math.sin(r.a), c: Math.cos(r.a), y: rawH(r.x, r.z) }));
const PADS = RAMPS.map(r => ({ x: r.x, z: r.z, y: r.y, r0: 10, r1: 34 })).concat(SITES.map(s => ({ ...s, y: 0 })));

// ---------- the river ----------
export const WATER = -3, BED = -4.1;
function spline(p, closed, step) {
  const out = [], n = p.length, at = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  return out;
}
export const river = spline([[40, 400], [44, 320], [48, 250], [52, 172], [78, 143], [122, 139], [147, 98], [142, 40], [146, -20], [142, -60], [134, -105], [122, -135], [103, -168], [98, -205], [90, -260], [95, -330], [95, -400]], false, 2);
const RN = 404, rdist = new Float32Array(RN * RN).fill(99);
river.forEach(([x, z]) => { const ci = Math.round(x / 2 + RN / 2), cj = Math.round(z / 2 + RN / 2); for (let j = Math.max(0, cj - 25); j <= Math.min(RN - 1, cj + 25); j++) for (let i = Math.max(0, ci - 25); i <= Math.min(RN - 1, ci + 25); i++) { const d = Math.hypot((i - RN / 2) * 2 - x, (j - RN / 2) * 2 - z), k = j * RN + i; if (d < rdist[k]) rdist[k] = d; } });
export function riverDist(x, z) { // bilinear, so the banks are smooth
  const u = Math.max(0, Math.min(RN - 1.01, x / 2 + RN / 2)), v = Math.max(0, Math.min(RN - 1.01, z / 2 + RN / 2)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * RN + i;
  return (rdist[k] * (1 - a) + rdist[k + 1] * a) * (1 - b) + (rdist[k + RN] * (1 - a) + rdist[k + RN + 1] * a) * b;
}
function uncut(x, z, d) { // the land as it would be with no river in it
  let h = rawH(x, z);
  for (const p of PADS) { const e = Math.hypot(x - p.x, z - p.z); if (e < p.r1) h += (p.y - h) * (1 - smooth(p.r0, p.r1, e)); }
  for (const j of JUMPS) { const e = Math.hypot(x - j.x, z - j.z); if (e < 52) h += (0 - h) * (1 - smooth(27, 52, e)); }
  const lo = WATER + 2.2; if (h < lo && d < 48) h += (lo - h) * (1 - smooth(24, 48, d));
  return h;
}
// two gaps to clear, straight off the end of town streets. Launch ramp one side, landing ramp the other; works both ways.
const JUMPS = [-35, -105].map(z => { const p = river.reduce((m, q) => Math.abs(q[1] - z) < Math.abs(m[1] - z) && q[0] > 112 ? q : m, [0, 9999]); return { x: p[0], z }; });
export const jumps = JUMPS;
for (const j of JUMPS) for (const s of [-1, 1]) RAMPS.push({ x: j.x + s * 15.5, z: j.z, a: -s * Math.PI / 2, w: 8, l: 14, h: 4, s: -s, c: 0, y: 0, drop: 4.5, river: true });
RAMPS.push({ x: -168, z: -93, a: Math.PI / 2, w: 6, l: 9, h: 2, s: 1, c: 0, y: .07, drop: .1 }, { x: -122, z: -156, a: -Math.PI / 2, w: 6, l: 8, h: 1.5, s: -1, c: 0, y: .07, drop: .1 }); // over Tim's car; and into the shed
export const ramps = RAMPS;
export function terrainH(x, z) { // hills, level pads, and the river cut through the lot
  const d = riverDist(x, z), h = uncut(x, z, d), bank = 15 + Math.max(0, h - 6) * 1.2;
  return d > 5 + bank ? h : BED + (h - BED) * smooth(5, 5 + bank, d);
}

// y, if given, is where you already are: a bridge deck above your head isn't ground
export function groundH(x, z, y) {
  let h = terrainH(x, z);
  const k = deckH(x, z); if (k !== null && k > h && (y === undefined || y > k - 1.6)) h = k;
  for (const r of ramps) {
    const dx = x - r.x, dz = z - r.z;
    if (dx * dx + dz * dz > 90) continue;
    const u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s;
    if (Math.abs(u) < r.l / 2 && Math.abs(v) < r.w / 2) h = Math.max(h, r.y + (u / r.l + .5) * r.h - (r.river ? .25 : 0));
  }
  return h;
}

// ---------- roads ----------
const ctrl = [[0,-165],[60,-215],[130,-190],[170,-238],[238,-215],[240,-140],[180,-110],[175,-50],[240,-10],[235,70],
  [172,90],[185,160],[245,200],[200,248],[120,235],[90,175],[20,170],[-30,230],[-100,245],[-135,180],[-175,130],[-240,90],
  [-235,10],[-170,-15],[-180,-80],[-245,-120],[-228,-200],[-160,-245],[-100,-205],[-50,-215]];

const loop = spline(ctrl, true, 2.5);
const straight = (a, b) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5);
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
};
const nearest = p => loop.reduce((m, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(m[0] - p[0], m[1] - p[1]) ? q : m);
export const roads = [{ pts: loop, closed: true }];
for (const g of [[35, -110], [110, 35], [-35, 110], [-110, -35]]) roads.push({ pts: straight(g, nearest(g)) });
{ const e = nearest([PAN.x, PAN.z]), d = Math.hypot(e[0] - PAN.x, e[1] - PAN.z);
  roads.push({ pts: straight([PAN.x + (e[0] - PAN.x) / d * (PAN.r - 3), PAN.z + (e[1] - PAN.z) / d * (PAN.r - 3)], e) }); }

roads.push({ pts: straight([-108, 35], [-134, 44]) }); // to the drive-in

// wherever a road meets the river it simply carries on at the old ground level: that's the bridge
export const DECK = 8.9;
export const bridges = [];
for (const r of roads) {
  let run = null; const n = r.pts.length;
  for (let i = 0; i <= n; i++) {
    const p = r.pts[i % n], d = i < n ? riverDist(p[0], p[1]) : 99, cut = i < n && d < 30 && uncut(p[0], p[1], d) - terrainH(p[0], p[1]) > .04;
    if (cut) (run ||= []).push(p); else if (run) { if (run.length > 4) bridges.push({ pts: run }); run = null; }
  }
}
for (const b of bridges) { const X = b.pts.map(p => p[0]), Z = b.pts.map(p => p[1]); b.box = [Math.min(...X) - 9, Math.max(...X) + 9, Math.min(...Z) - 9, Math.max(...Z) + 9]; }
function deckH(x, z) {
  for (const b of bridges) {
    if (x < b.box[0] || x > b.box[1] || z < b.box[2] || z > b.box[3]) continue;
    for (let i = 0; i < b.pts.length - 1; i++) { const [ax, az] = b.pts[i], [cx, cz] = b.pts[i + 1], dx = cx - ax, dz = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < DECK) return uncut(x, z, riverDist(x, z)); }
  }
  return null;
}
export const roadH = (x, z) => { const t = terrainH(x, z), d = deckH(x, z); return d !== null && d > t ? d : t; };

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
export const inShed = (x, z) => Math.abs(x - SHED.x) < SHED.w / 2 && Math.abs(z - SHED.z) < SHED.d / 2;
export function surfaceAt(x, z, y) {
  if (y !== undefined && y < WATER - .2 && riverDist(x, z) < 20) return 'water';
  if (Math.abs(x) < TOWN && Math.abs(z) < TOWN) return 'tarmac';
  if (Math.hypot(x - PAN.x, z - PAN.z) < PAN.r) return 'tarmac';
  if (Math.hypot(x - DRIVEIN.x, z - DRIVEIN.z) < DRIVEIN.r || APRON.some(a => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1)) return 'tarmac';
  return roadDist(x, z) < ROAD_W + .5 ? 'track' : 'grass';
}

// ---------- town ----------
export const blocks = [], buildings = [], trees = [], props = [], signs = [];
const addProp = (type, x, z, a = 0, c = 0, more) => { if (type === 'car' && DRIVERS[parked(c)].parks === 'badly') { a += .75; x += 1.1; z += .9; } props.push({ type, x, z, a, c, ...more }); };
let pile = 0; // a stack of servers: hit one and the rest come down with it
const stack = (x, z, n, a = 0) => { pile++; for (let i = 0; i < n; i++) addProp('crate', x, z, a + (i % 2 ? .06 : -.05), i, { e: i * 1.2, pile }); };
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
for (let i = 0; i < 8; i++) stack(15 + (i % 4) * 1.5, 19.5 + Math.floor(i / 4) * 1.5, 1 + (i * 5 % 3));
for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; if (Math.abs(a - 5.3) > .4) addProp(i % 2 ? 'cone' : 'barrel', PAN.x + Math.cos(a) * (PAN.r - 2), PAN.z + Math.sin(a) * (PAN.r - 2)); }

// ---------- screens, and the tri-lite rigs that light them ----------
// screen: centre x,z, facing a (0 = +z), w wide, y0 bottom edge above the ground. rig: goalpost of truss, projector in the middle.
export const screens = [], rigs = [], racks = [], solids = [], boxes = [], stunts = [];
const face = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
function setup(x, z, a, w, y0, throwD, ch, o = {}) {
  const [fx, fz] = face(a, throwD), s = { x, z, a, w, h: w * 9 / 16, y0, ch, ...o }; screens.push(s);
  rigs.push({ x: x + fx, z: z + fz, a, span: Math.min(w, 10), h: o.rigH || 6.6, to: s });
}
[[0, 70, Math.PI, 'live'], [0, -70, 0, 'reel'], [70, 0, -Math.PI / 2, 'art'], [-70, 0, Math.PI / 2, 'film']].forEach(([bx, bz, a, ch]) => { // projection-mapped walls round the car park
  const [fx, fz] = face(a, 1), b = buildings.find(b => Math.abs(b.x - bx) < 24 && Math.abs(b.z - bz) < 24 && (b.x - bx) * fx + (b.z - bz) * fz > 5 && ((b.x - bx) * fz + (b.z - bz) * fx) * (ch === 'live' || ch === 'art' ? 1 : -1) > 0);
  setup(fx ? b.x + fx * (b.w / 2 + 1.15) : b.x, fz ? b.z + fz * (b.d / 2 + 1.15) : b.z, a, 9.6, .9, 18, ch, { wall: true });
});
for (const [px, pz, ch] of [[236, 40, 'reel'], [-236, -160, 'art'], [-65, 240, 'reel'], [178, -80, 'film'], [205, 175, 'art']]) { // out on the loop
  let i = 0, best = 1e9; loop.forEach((q, k) => { const d = Math.hypot(q[0] - px, q[1] - pz); if (d < best) { best = d; i = k; } });
  const n = loop.length, p = loop[i], q = loop[(i + 3) % n], tx = q[0] - p[0], tz = q[1] - p[1], l = Math.hypot(tx, tz), s = p[0] * tz - p[1] * tx > 0 ? 1 : -1;
  setup(p[0] + tz / l * s * 15, p[1] - tx / l * s * 15, Math.atan2(-tx, -tz) + s * .45, 9.6, 1.1, 11, ch, { stand: true });
}
{ const D = DRIVEIN; screens.push({ x: D.sx, z: D.z, a: Math.PI / 2, w: D.w, h: D.h, y0: D.base, ch: 'film', big: true });
  solids.push([D.sx - 2, D.sx + .3, D.z - D.w / 2, D.z + D.w / 2], [D.bx - 2.5, D.bx + 2.5, D.z - 3, D.z + 3]);
  let i = 3; for (const x of [-152, -163, -174]) for (const z of [36, 43, 50, 66, 73, 80]) if (++i % 3 === 0) addProp('car', x, z, -Math.PI / 2 + range(-.04, .04), i); }
{ const S = SHED, x0 = S.x - S.w / 2, x1 = S.x + S.w / 2, z0 = S.z - S.d / 2, z1 = S.z + S.d / 2, g = S.door / 2, t = .5;
  for (const x of [x0, x1]) solids.push([x - t, x + t, z0, S.z - g], [x - t, x + t, S.z + g, z1]); solids.push([x0, x1, z0 - t, z0 + t], [x0, x0 + 3, z1 - t, z1 + t], [x0 + 17, x1, z1 - t, z1 + t]); // the side door lets out into the yard
  setup(S.x + 3, z0 + 1.1, 0, 21, 1.6, 13, 'live', { rigH: 10.5 }); setup(S.x - 3, z1 - 1.1, Math.PI, 21, 1.6, 13, 'reel', { rigH: 10.5 });
  // servers, piled high: solid walls of racks down the sides, two or three deep
  const bank = (bx0, bz0, nx, nz, a, hi) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const n = Math.max(1, Math.round(hi * (.55 + .45 * Math.abs(Math.sin(i * 1.7 + j * 2.3 + bx0))))); for (let k = 0; k < n; k++) racks.push({ x: bx0 + (i + .5) * 1.1, z: bz0 + (j + .5) * 1.1, y: k * 2.1, a }); } solids.push([bx0, bx0 + nx * 1.1, bz0, bz0 + nz * 1.1]); };
  bank(x0 + 1, z0 + 1, 11, 2, 0, 5); bank(x1 - 13.1, z0 + 1, 9, 2, 0, 5); bank(x1 - 14.2, z1 - 3.2, 10, 2, Math.PI, 5);
  bank(x0 + 1, z0 + 3.2, 2, 9, Math.PI / 2, 4); bank(x1 - 3.2, z1 - 13.1, 2, 9, -Math.PI / 2, 4);
  for (let i = 0; i < 9; i++) stack(x0 + 9, S.z - 5.2 + i * 1.3, 2 + (i % 3 !== 1), Math.PI / 2);   // the wall to go through
  for (const [x, z] of [[S.x + 12, S.z + 10], [S.x - 12, S.z - 10]]) { stack(x, z, 4); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; addProp('cone', x + Math.cos(a) * 1.9, z + Math.sin(a) * 1.9); } } // two to donut round
  for (let i = 0; i < 5; i++) stack(-101 + (i % 2) * 1.4, -172 + i * 1.4, 1 + i % 3);
  stunts.push({ t: 'orbit', x: S.x + 12, z: S.z + 10, r: 13, n: 'ROUND THE SERVERS' }, { t: 'orbit', x: S.x - 12, z: S.z - 10, r: 13, n: 'OTHER WAY ROUND' }, { t: 'gate', x0: x0, x1: x0, z0: S.z - g, z1: S.z + g, n: 'OUT THE BACK DOOR' }, { t: 'gate', x0: x0 + 3, x1: x0 + 17, z0: z1, z1: z1, n: 'SIDE DOOR, SIDEWAYS' });
  // ---- the yard: shipping containers, tight gaps, things to go round. [x, z, along x?, height off the ground, colour]
  const can = (x, z, ax, y, c, long = 6.1) => { boxes.push({ x, z, ax, y, c, l: long }); if (!y) solids.push(ax ? [x - long / 2, x + long / 2, z - 1.22, z + 1.22] : [x - 1.22, x + 1.22, z - long / 2, z + long / 2]); };
  can(-146, -123.2, 0, 0, 3, 5.4); can(-146, -117.4, 0, 0, 0); can(-146, -117.4, 0, 2.6, 1); can(-146, -103, 0, 0, 2); can(-146, -103, 0, 2.6, 3); can(-146, -110.2, 0, 5.2, 4, 12.2);  // the arch
  can(-124, -118.6, 1, 0, 1); can(-117.6, -118.6, 1, 0, 2); can(-121, -118.6, 1, 2.6, 0); can(-137, -90, 1, 0, 4); can(-130.6, -90, 1, 0, 3); can(-134, -90, 1, 2.6, 1); can(-181, -104, 0, 0, 0); can(-181, -110.4, 0, 0, 3); can(-181, -107, 0, 2.6, 2);
  can(-113.6, -100, 0, 0, 2); can(-113.6, -91.2, 0, 0, 0); can(-113.6, -91.2, 0, 2.6, 4); // needle: a gap a shade wider than the car is long
  stunts.push({ t: 'gate', x0: -146, x1: -146, z0: -114.3, z1: -106.1, n: 'UNDER THE ARCH' }, { t: 'gate', x0: -113.6, x1: -113.6, z0: -96.9, z1: -94.3, n: 'THREADED THE NEEDLE', any: true }, { t: 'orbit', x: -129, z: -105, r: 14, n: 'ROUND THE TYRES' }, { t: 'hop', x: -157, z: -93, r: 5, n: 'OVER TIM’S SCENIC' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; addProp('tyre', -129 + Math.cos(a) * .95, -105 + Math.sin(a) * .95); addProp('tyre', -129 + Math.cos(a) * .95, -105 + Math.sin(a) * .95, 0, 0, { e: 1.1 }); } addProp('tyre', -129, -105, 0, 0, { e: 1.1 });
  for (const [x, z] of [[-150, -98.6], [-150, -121], [-162, -120], [-175, -98], [-110, -104]]) addProp('tyre', x, z); addProp('car', -157, -93, 0, 1);
  for (const j of JUMPS) stunts.push({ t: 'hop', x: j.x, z: j.z, r: 6, n: 'CLEARED THE RIVER', big: true }); }
export const keep = [[-60, -150, 12], ...SITES.map(s => [s.x, s.z, s.r0 + 6]), ...rigs.map(r => [r.x, r.z, 11]), ...screens.map(s => [s.x, s.z, s.w * .6 + 3]), ...JUMPS.map(j => [j.x, j.z, 34])];

// ---------- countryside ----------
for (let i = 0; i < loop.length; i++) { // bales on the outside of the tight stuff
  const a = loop[(i + loop.length - 6) % loop.length], b = loop[i], c = loop[(i + 6) % loop.length];
  const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]);
  if (Math.abs(cross / L) > .42 && i % 2 === 0) {
    const tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz), s = Math.sign(cross) * 8.6;
    const x = b[0] + tz / l * s, z = b[1] - tx / l * s;
    if (roadDist(x, z) > 6.5 && riverDist(x, z) > 22) addProp('bale', x, z, Math.atan2(tx, tz), i);
  }
}
const clear = (x, z, m) => riverDist(x, z) > 13 && keep.every(k => Math.hypot(x - k[0], z - k[1]) > k[2]) && roadDist(x, z) > m && Math.max(Math.abs(x), Math.abs(z)) > TOWN + 6 && Math.hypot(x - PAN.x, z - PAN.z) > PAN.r + 5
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
solids.forEach(([x0, x1, z0, z1]) => put({ x0, x1, z0, z1 }, x0 - 3, z0 - 3, x1 + 3, z1 + 3));
const post = (x, z, r, yb) => put({ x, z, r, yb }, x - 3, z - 3, x + 3, z + 3);
rigs.forEach(r => [-1, 1].forEach(o => post(r.x + Math.cos(r.a) * o * r.span / 2, r.z - Math.sin(r.a) * o * r.span / 2, .35)));
screens.forEach(s => { if (!s.big) for (let u = -s.w / 2; u <= s.w / 2; u += 1.2) post(s.x + Math.cos(s.a) * u, s.z - Math.sin(s.a) * u, .4); });
export const parapets = []; // [bridge side runs of points], only where there's a drop to fall down
for (const b of bridges) for (const s of [-1, 1]) {
  let run = null; const n = b.pts.length;
  for (let i = 0; i < n; i++) {
    const a = b.pts[Math.max(0, i - 1)], c = b.pts[Math.min(n - 1, i + 1)], tx = c[0] - a[0], tz = c[1] - a[1], l = Math.hypot(tx, tz) || 1, x = b.pts[i][0] + tz / l * s * 8.5, z = b.pts[i][1] - tx / l * s * 8.5, y = roadH(x, z);
    if (y - terrainH(x, z) > .7) { if (!run) parapets.push(run = []); const q = run[run.length - 1]; if (q) for (const t of [.5, 1]) post(q[0] + (x - q[0]) * t, q[2] + (z - q[2]) * t, .5, y - 1.6); run.push([x, y, z]); } else run = null;
  }
}
const none = [];
export const collidersNear = (x, z) => hash.get(Math.floor(x / cell) * 1000 + Math.floor(z / cell)) || none;
