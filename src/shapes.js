// Eleven real cars, boiled down to a few dozen numbers each. Metres, nose at +z, lengths about 95% of the real thing.
// top: bonnet, beltline and tail, back to front. cab: rear screen, roof and windscreen, back to front.
// dlo: side glass; y 0 sits on the beltline, y 9 tucks up under the roof. pil: pillars across the glass [z, width].
import { Builder } from './geo.js';
const GLASS = 0x1a2430, BLACK = 0x15161a, CHROME = 0xc9cdd3, LAMP = 0xf4f8ff, TAIL = 0x7a0d12;

export const SHAPES = {
  andy: { L: 4.52, W: 1.9, zf: 1.42, zr: -1.33, nose: .24, tail: .2, // EQC: smooth, heavy, light bar across the back
    top: [[-2.26, .8], [-2.17, 1.02], [-1.6, 1.07], [.85, 1.0], [1.0, 1.0], [1.8, .93], [2.1, .83], [2.26, .64]],
    cab: [[-2.12, 1.05], [-1.68, 1.44], [-1.5, 1.52], [-.5, 1.6], [.2, 1.57], [1.12, .99]],
    dlo: [[.92, 0], [-1.2, 0], [-1.55, 1.24], [-1.25, 9], [-.5, 9], [.16, 9]], pil: [[-.1, .09], [-1.0, .08]], trim: CHROME, rails: 0x8d9096, rim: 0xd8dade },
  tim: { L: 4.1, W: 1.82, zf: 1.3, zr: -1.3, nose: .26, tail: .08, // Scenic: an egg with a tailgate
    top: [[-2.05, .8], [-2.0, 1.0], [-1.5, 1.02], [1.0, .99], [1.35, .97], [1.75, .87], [1.96, .74], [2.05, .58]],
    cab: [[-1.98, 1.0], [-1.76, 1.52], [-1.6, 1.61], [-.5, 1.68], [.2, 1.65], [.65, 1.5], [1.52, .95]], ws: 2,
    dlo: [[1.22, 0], [-1.56, 0], [-1.56, 9], [-.5, 9], [.2, 9], [.6, 9]], pil: [[.72, .1], [-.12, .1], [-1.0, .1]], rim: 0xa9aaa6 },
  david: { L: 4.06, W: 1.77, zf: 1.32, zr: -1.15, nose: .22, tail: .16, flare: .05, clad: true, // CX-3: all bonnet, blacked-out rear pillar
    top: [[-2.03, .84], [-1.95, 1.03], [-1.4, 1.09], [.45, .98], [.7, .97], [1.6, .91], [1.9, .81], [2.03, .62]],
    cab: [[-1.88, 1.06], [-1.5, 1.4], [-1.36, 1.46], [-.5, 1.53], [0, 1.5], [.82, .96]],
    dlo: [[.62, 0], [-1.0, 0], [-1.38, 1.25], [-1.1, 9], [-.5, 9], [-.02, 9]], pil: [[-.26, .09], [-.98, .06]], rim: 0x8c9097 },
  brandon: { L: 3.95, W: 1.8, zf: 1.24, zr: -1.24, nose: .3, tail: .16, flare: .03, clad: true, // C3 Aircross: a friendly brick
    top: [[-1.97, .86], [-1.92, 1.04], [-1.4, 1.06], [.7, 1.02], [.9, 1.02], [1.5, .99], [1.8, .9], [1.97, .68]],
    cab: [[-1.88, 1.04], [-1.72, 1.46], [-1.55, 1.58], [-.5, 1.65], [.2, 1.62], [1.0, 1.0]], roof: 0x1c1c20,
    dlo: [[.8, 0], [-1.6, 0], [-1.55, 9], [-.5, 9], [.16, 9]], pil: [[-.16, .1], [-.98, .08]], rails: 0xffffff, rim: 0x2b2c30 },
  voy: { L: 4.1, W: 1.81, zf: 1.27, zr: -1.2, nose: .22, tail: .14, flare: .03, clad: true, // ZS EV
    top: [[-2.05, .84], [-1.98, 1.03], [-1.4, 1.07], [.65, 1.0], [.85, 1.0], [1.65, .96], [1.92, .87], [2.05, .66]],
    cab: [[-1.94, 1.05], [-1.62, 1.45], [-1.48, 1.55], [-.5, 1.62], [.15, 1.59], [.98, .99]],
    dlo: [[.78, 0], [-1.05, 0], [-1.46, 1.32], [-1.3, 9], [-.5, 9], [.12, 9]], pil: [[-.16, .09], [-.96, .08]], rails: 0x9a9da3, trim: CHROME, rim: 0x5a93b8 },
  andyk: { L: 4.3, W: 1.82, zf: 1.4, zr: -1.22, nose: .26, tail: .16, flare: .05, // Civic: long, low, nearly a coupe
    top: [[-2.15, .82], [-2.1, 1.0], [-1.85, 1.02], [-1.2, 1.0], [.8, .91], [1.02, .9], [1.75, .82], [2.02, .7], [2.15, .52]],
    cab: [[-2.04, 1.01], [-1.72, 1.15], [-1.0, 1.36], [-.35, 1.43], [.15, 1.4], [1.2, .88]], rs: 1,
    dlo: [[1.0, 0], [-1.05, 0], [-1.5, 1.12], [-.95, 9], [-.35, 9], [.12, 9]], pil: [[-.12, .08], [-1.0, .06]], rim: 0x55585e },
  dan: { L: 4.36, W: 1.86, zf: 1.38, zr: -1.3, nose: .3, tail: .22, flare: .03, clad: true, // ID.4: a bar of soap with a silver roof arch
    top: [[-2.18, .82], [-2.09, 1.03], [-1.5, 1.08], [.8, 1.0], [1.02, .99], [1.65, .92], [1.98, .8], [2.18, .58]],
    cab: [[-2.04, 1.05], [-1.74, 1.4], [-1.52, 1.52], [-.5, 1.6], [.25, 1.57], [1.2, .97]],
    dlo: [[1.0, 0], [-1.05, 0], [-1.5, 1.26], [-1.28, 9], [-.5, 9], [.22, 9]], pil: [[-.08, .09], [-.98, .08]], arch: 0xc4c8ce, rim: 0xc4c8ce },
  gabriel: { L: 3.86, W: 1.74, zf: 1.25, zr: -1.2, nose: .28, tail: .18, flare: .07, // Clio 4: hips
    top: [[-1.93, .82], [-1.86, .98], [-1.4, 1.04], [.6, .93], [.85, .91], [1.5, .84], [1.78, .72], [1.93, .5]],
    cab: [[-1.8, 1.01], [-1.52, 1.32], [-1.36, 1.39], [-.5, 1.45], [0, 1.42], [1.02, .89]],
    dlo: [[.84, 0], [-.95, 0], [-1.3, 1.2], [-1.02, 9], [-.5, 9], [-.02, 9]], pil: [[-.18, .08], [-.92, .06]], trim: CHROME, rim: 0xd8dade },
  anton: { L: 4.4, W: 1.89, zf: 1.5, zr: -1.35, nose: .1, tail: .08, // Ioniq 5: drawn with a ruler
    top: [[-2.2, .9], [-2.16, 1.04], [-1.6, 1.05], [.9, .98], [1.2, .97], [1.95, .89], [2.13, .8], [2.2, .6]],
    cab: [[-2.12, 1.04], [-1.66, 1.42], [-1.45, 1.52], [-.45, 1.58], [.35, 1.55], [1.36, .96]],
    dlo: [[1.14, 0], [-1.0, 0], [-1.28, 9], [-.45, 9], [.32, 9]], pil: [[.0, .08], [-.94, .07]], trim: BLACK, rim: 0x3a3d42 },
  jack: { L: 4.43, W: 1.89, zf: 1.4, zr: -1.3, nose: .2, tail: .16, flare: .04, // Q5: upright, big grille, wraparound tailgate
    top: [[-2.21, .86], [-2.14, 1.06], [-1.6, 1.1], [.75, 1.03], [.95, 1.03], [1.75, .99], [2.06, .9], [2.21, .68]],
    cab: [[-2.1, 1.07], [-1.78, 1.47], [-1.6, 1.56], [-.5, 1.64], [.12, 1.61], [1.06, 1.02]],
    dlo: [[.86, 0], [-1.25, 0], [-1.58, 1.34], [-1.42, 9], [-.5, 9], [.08, 9]], pil: [[-.16, .09], [-1.02, .08]], trim: CHROME, rails: 0x8d9096, rim: 0xd8dade },
  luke: { L: 3.86, W: 1.76, zf: 1.25, zr: -1.15, nose: .26, tail: .16, flare: .05, // Fiesta: three doors, one enormous
    top: [[-1.93, .82], [-1.86, .98], [-1.35, 1.06], [.5, .92], [.8, .9], [1.48, .83], [1.78, .71], [1.93, .5]],
    cab: [[-1.8, 1.01], [-1.55, 1.31], [-1.4, 1.37], [-.5, 1.44], [0, 1.41], [1.02, .88]],
    dlo: [[.84, 0], [-.7, 0], [-1.28, 1.2], [-1.08, 9], [-.5, 9], [-.02, 9]], pil: [[-.5, .1]], rim: 0x2b2c30 },
};

const at = (pts, z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0] || 1); } return pts[pts.length - 1][1]; };
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), hat = (v, w) => Math.max(0, 1 - Math.abs(v) / w);
const cut = (poly, a, v, keep) => { const o = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], d = (p[a] - v) * keep, e = (q[a] - v) * keep; if (d >= 0) o.push(p); if (d * e < 0) { const t = d / (d - e); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
const split = (poly, a, step) => { const v = poly.map(p => p[a]), lo = Math.min(...v), hi = Math.max(...v), out = []; for (let k = Math.floor(lo / step + 1e-6); k * step < hi - 1e-6; k++) { const c = cut(cut(poly, a, k * step, 1), a, (k + 1) * step, -1); if (c.length > 2) out.push(c); } return out; };

export class Coach { // coachbuilder, not the driving sort
  constructor(s, paint, neon) {
    Object.assign(this, { s, P: paint, neon, b: new Builder(), t: new Builder(), H: s.L / 2, W: s.W / 2 });
    this.belt = z => at(s.top, z); this.roof = z => z < s.cab[0][0] || z > s.cab[s.cab.length - 1][0] ? 0 : at(s.cab, z); this.R = Math.max(...s.cab.map(p => p[1]));
  }
  ink(c) { return this.neon ? this.P : c; }
  low(z) { const r = .43, { s, H } = this, base = .24 + .1 * cl((Math.abs(z) - H + .4) / .4, 0, 1); for (const w of [s.zf, s.zr]) { const d = z - w; if (Math.abs(d) < r) return Math.max(base, .36 + Math.sqrt(r * r - d * d)); } return base; }
  half(z, y) { const { s, H, W } = this, u = cl((Math.abs(z) - H + .55) / .55, 0, 1), t = this.belt(z); return W - (z > 0 ? s.nose : s.tail) * u * u - .06 * cl((.42 - y) / .2, 0, 1) - .06 * cl((y - t + .1) / .1, 0, 1) + (s.flare || 0) * hat(z - s.zr, .75) * hat(y - .74, .3); }
  side3(z, y) { return this.W - .085 - .3 * (y - 1) + .018 * z; } // cabin flank: leans in, narrows towards the back
  face(p, dir, c, B = this.b) { // any convex polygon, turned to face dir
    let n = [0, 0, 0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    if (Math.hypot(...n) < 1e-6) return; if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0) p = [...p].reverse();
    const m = [.5, .5]; for (let i = 1; i < p.length - 1; i++) B.tri(p[0], p[i], p[i + 1], c, m, m, m);
  }
  shell() {
    const { s, H, P } = this, C = s.clad && !this.neon ? 0x222327 : P, zs = new Set(s.top.map(p => p[0]));
    for (const e of [.55, .36, .2, .08]) { zs.add(H - e); zs.add(e - H); } zs.add(0);
    for (const w of [s.zf, s.zr]) { for (let i = 0; i <= 8; i++) zs.add(+(w - .43 * Math.cos(i * Math.PI / 8)).toFixed(4)); zs.add(w - .75); zs.add(w + .75); }
    const Z = [...zs].filter(z => Math.abs(z) <= H).sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > .012);
    const col = z => { const b = this.low(z), t = this.belt(z); return [0, .42, .58, .74, t - .1, t].map(y => cl(y, b, t)).map((y, i, a) => Math.max(y, ...a.slice(0, i + 1))); };
    const V = (g, z, y) => [g * this.half(z, y), y, z], crown = z => .045 * cl((H - Math.abs(z)) / .35, 0, 1);
    for (let k = 0; k < Z.length - 1; k++) {
      const a = Z[k], b = Z[k + 1], A = col(a), D = col(b);
      for (const g of [-1, 1]) {
        for (let i = 0; i < 5; i++) this.face([V(g, a, A[i]), V(g, b, D[i]), V(g, b, D[i + 1]), V(g, a, A[i + 1])], [g, 0, 0], i ? P : C);
        const T = (z, f) => [g * this.half(z, this.belt(z)) * f, this.belt(z) + crown(z) * (f ? f < 1 ? .8 : 0 : 1), z];
        this.face([T(a, 1), T(b, 1), T(b, .82), T(a, .82)], [0, 1, 0], P); this.face([T(a, .82), T(b, .82), T(b, 0), T(a, 0)], [0, 1, 0], P);
      }
      this.face([V(-1, a, A[0]), V(1, a, A[0]), V(1, b, D[0]), V(-1, b, D[0])], [0, -1, 0], this.neon ? P : BLACK);
    }
    for (const z of [Z[0], Z[Z.length - 1]]) { const A = col(z); for (let i = 0; i < 5; i++) this.face([V(-1, z, A[i]), V(1, z, A[i]), V(1, z, A[i + 1]), V(-1, z, A[i + 1])], [0, 0, z], i ? P : C); }
    if (!this.neon) this.b.box(0, .22, 0, s.W - .66, .56, s.L - .5, BLACK);
    // cabin
    const X = (z, y) => this.side3(z, y), c = s.cab, roofC = this.neon ? P : s.roof ?? P, last = c.length - 2;
    const ws = last - (s.ws || 1) + 1, rs = s.rs || 0;
    for (let i = 0; i <= last; i++) {
      const [a, ya] = c[i], [b, yb] = c[i + 1], base = z => this.belt(z) - .06, e = (z, y) => Math.max(base(z), y - .06), q = (g, z, y) => [g * (X(z, y) - .07), y, z];
      for (const g of [-1, 1]) {
        this.face([[g * X(a, base(a)), base(a), a], [g * X(b, base(b)), base(b), b], [g * X(b, e(b, yb)), e(b, yb), b], [g * X(a, e(a, ya)), e(a, ya), a]], [g, 0, 0], P);
        this.face([[g * X(a, e(a, ya)), e(a, ya), a], [g * X(b, e(b, yb)), e(b, yb), b], q(g, b, yb), q(g, a, ya)], [g, .5, 0], P);
      }
      this.face([q(-1, a, ya), q(1, a, ya), q(1, b, yb), q(-1, b, yb)], [0, 1, i < 2 ? -.5 : 0], i > rs && i < ws ? roofC : P);
      const screen = i <= rs ? [.1, i === rs ? .94 : 1] : i >= ws ? [i === ws ? .06 : 0, i === last ? .93 : 1] : null;
      if (screen) { // glass sits a whisker proud of the panel
        const L = Math.hypot(b - a, yb - ya), n = [0, (b - a) / L * .012, -(yb - ya) / L * .012], [u, v] = screen, w = t => { const z = a + (b - a) * t, y = ya + (yb - ya) * t; return [X(z, y) - .1, y + n[1], z + n[2]]; }, [x0, y0, z0] = w(u), [x1, y1, z1] = w(v);
        this.face([[-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1]], n, this.neon ? P : GLASS);
      }
    }
    // side glass, trim, pillars
    const dl = s.dlo.map(([z, y]) => [z, cl(y, this.belt(z) + .035, this.roof(z) - .1)]); this.dl = dl;
    if (s.trim !== undefined && !this.neon) { const mz = dl.reduce((a, p) => a + p[0], 0) / dl.length, my = dl.reduce((a, p) => a + p[1], 0) / dl.length; this.flank(dl.map(([z, y]) => [z + Math.sign(z - mz) * .035, y + (y > my ? .02 : -.024)]), s.trim, .006); }
    this.flank(dl, this.neon ? P : GLASS, .012);
    for (const [z, w] of s.pil) { const p = cut(cut(dl, 0, z - w / 2, 1), 0, z + w / 2, -1); if (p.length > 2) this.flank(p, this.neon ? P : BLACK, .018); }
    for (const g of [-1, 1]) {
      const mz = dl[0][0] - .1, my = this.belt(mz); this.b.box(g * (this.W + .04), my + .02, mz, .2, .13, .13, P); this.b.box(g * (this.W - .06), my, mz, .1, .05, .06, this.neon ? P : BLACK);
      if (s.rails !== undefined) { const z0 = c[1][0] + .15, z1 = c[ws][0] - .05, n = 4; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, x = z => g * (X(z, this.roof(z)) - .11), h = z => this.roof(z) + .045; for (const dx of [-.02, .02]) this.face([[x(a) + dx, h(a) - .06, a], [x(b) + dx, h(b) - .06, b], [x(b) + dx, h(b), b], [x(a) + dx, h(a), a]], [dx, 0, 0], this.ink(s.rails)); this.face([[x(a) - .02, h(a), a], [x(a) + .02, h(a), a], [x(b) + .02, h(b), b], [x(b) - .02, h(b), b]], [0, 1, 0], this.ink(s.rails)); } }
      if (s.arch !== undefined) for (let i = 1; i < last; i++) { const [a, ya] = c[i], [b, yb] = c[i + 1]; if (i < ws) this.face([[g * (X(a, ya) + .004), ya - .055, a], [g * (X(b, yb) + .004), yb - .055, b], [g * (X(b, yb) - .06), yb + .008, b], [g * (X(a, ya) - .06), ya + .008, a]], [g, 1, 0], this.ink(s.arch)); }
      for (const w of [s.zf, s.zr]) if (s.clad && !this.neon) for (let i = 0; i < 8; i++) { const p = (r, j) => { const f = j * Math.PI / 8, z = w + Math.cos(f) * r, y = .36 + Math.sin(f) * r; return [g * (this.half(z, Math.min(y, this.belt(z) - .1)) + .014), y, z]; }; this.face([p(.42, i), p(.42, i + 1), p(.515, i + 1), p(.515, i)], [g, 0, 0], 0x222327); }
    }
    return this;
  }
  flank(poly, c, off) { for (const g of [-1, 1]) this.face(poly.map(([z, y]) => [g * (this.side3(z, y) + off), y, z]), [g, 0, 0], c); } // flat on the cabin side
  side(poly, c, { off = .014, only = 0, B = this.b } = {}) { for (const g of only ? [only] : [-1, 1]) for (const r of split(poly, 0, .14)) for (const q of split(r, 1, .1)) this.face(q.map(([z, y]) => [g * ((y > this.belt(z) + .01 ? this.side3(z, y) : this.half(z, y)) + off), y, z]), [g, 0, 0], c, B); }
  // z of the bodywork at (x, y), coming in from the nose (e = 1) or the tail (e = -1)
  skin(x, y, e) { x = Math.abs(x); const { H } = this; for (let d = 0; d < 1.2; d += .01) { const z = e * (H - d); if ((y <= this.belt(z) + .03 && x <= this.half(z, Math.min(y, this.belt(z))) + .004) || (y <= this.roof(z) + .002 && y > this.belt(z) && x <= this.side3(z, y) + .004)) return z; } return e * (H - 1.2); }
  end(e, poly, c, { off = .016, one = false, B = this.b } = {}) { for (const g of one ? [1] : [-1, 1]) for (const r of split(poly, 0, .045)) for (const q of split(r, 1, .06)) { // stops once it has wrapped far enough round the corner
    const p = q.map(([x, y]) => { const z = this.skin(x, y, e), d = this.H - Math.abs(z); return [g * (x + off * cl((d - .03) / .12, 0, 1)), y, z + e * off]; }); if (Math.max(...p.map(v => this.H - Math.abs(v[2]))) < .5 || q.every(v => v[1] > this.belt(e * (this.H - .1)))) this.face(p, [0, .2, e], c, B); } }
  post() { const [[a], [b]] = this.s.cab, B = this.neon ? this.b : this.t, c = this.neon ? this.P : TAIL; for (const g of [-1, 1]) for (let i = 0; i < 5; i++) { const s = i => { const z = a + (b - a) * (i / 5) * .94, y = this.roof(z), x = this.side3(z, y); return [[g * (x - .1), y + .005, z - .02], [g * (x + .014), Math.max(y - .055, .9), z - .02], [g * (x + .014), Math.max(y - .055, .9), z + .09]]; }, p = s(i), q = s(i + 1); this.face([p[0], q[0], q[1], p[1]], [0, .1, -1], c, B); this.face([p[1], q[1], q[2], p[2]], [g, 0, 0], c, B); } } // lamps up the rear pillars
  front(poly, c, o) { this.end(1, poly, c, o); }
  back(poly, c, o) { this.end(-1, poly, c, o); }
  lamp(poly) { this.end(-1, poly, TAIL, { B: this.t, off: .022 }); }
  rect(x0, x1, y0, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  wide(w, y0, y1, w1 = w) { return [[-w, y0], [w, y0], [w1, y1], [-w1, y1]]; }
}

// ---------- the bits you'd recognise them by ----------
export const FACES = {
  andy(k, r, w) {
    k.front(w(.5, .42, .74, .56), BLACK, { one: true }); for (const y of [.52, .62]) k.front(w(.48, y, y + .025), CHROME, { one: true, off: .024 });
    k.front([[.54, .6], [.88, .66], [.84, .78], [.58, .75]], LAMP); k.front(w(.6, .79, .81), 0xdff4ff, { one: true }); k.front(w(.7, .3, .38), BLACK, { one: true });
    k.lamp(w(.62, .9, .95)); k.lamp([[.58, .84], [.92, .86], [.92, .97], [.58, .96]]); k.back(w(.62, .34, .5), 0x2a2c31, { one: true }); k.back(w(.6, .36, .385), CHROME, { one: true, off: .026 });
    k.side([[-.95, .3], [1.0, .3], [1.0, .34], [-.95, .34]], CHROME);
  },
  tim(k, r, w) {
    k.front([[.42, .62], [.82, .64], [.76, .82], [.5, .76]], 0xd9d6c0); k.front(w(.36, .66, .71), BLACK, { one: true }); k.front(w(.62, .36, .5), BLACK, { one: true }); k.front([[-.06, .72], [0, .64], [.06, .72], [0, .8]], CHROME, { one: true, off: .024 });
    k.post(); k.lamp([[.64, .84], [.86, .84], [.86, .97], [.64, .97]]); k.back(w(.78, .42, .5), BLACK, { one: true });
    const R = 0x8a4a24; k.side(r(-.6, .1, .44, .92), 0x4d5b66, { only: 1 }); k.front(r(.12, .66, .8, .93), 0x6b3a30, { one: true });
    k.side(r(.35, .8, .26, .42), R, { only: 1 }); k.side(r(-.8, -.1, .26, .4), R, { only: -1 }); k.side(r(-1.95, -1.76, .5, .72), R, { only: 1 }); k.side([[-1.5, .8], [-1.1, .8], [-1.3, .92]], R); k.back([[.1, .52], [.6, .5], [.5, .62], [.2, .6]], R, { one: true });
    k.back(r(.2, .3, .98, 1.5), 0xb9b9b4, { one: true, off: .03 }); k.front(r(.3, .4, .36, .76), 0xc9c9c4, { one: true, off: .03 }); k.b.box(-.5, .24, -k.H - .1, .1, .1, .3, 0x3a3a3c);
  },
  david(k, r, w) {
    k.front([[-.36, .42], [.36, .42], [.52, .72], [-.52, .72]], BLACK, { one: true }); k.front([[-.36, .4], [.36, .4], [.36, .44], [-.36, .44]], CHROME, { one: true, off: .026 }); k.front([[.36, .41], [.41, .41], [.58, .74], [.53, .74]], CHROME, { off: .026 });
    k.front([[.55, .68], [.86, .74], [.84, .81], [.56, .76]], LAMP); k.front(r(.6, .78, .4, .46), BLACK);
    k.lamp([[.5, .86], [.86, .83], [.86, .97], [.54, .95]]); k.back(w(.76, .32, .52), 0x222327, { one: true }); k.back(r(.48, .6, .3, .4), CHROME, { off: .03 });
    k.flank([[-.9, 1.11], [-1.6, 1.13], [-1.66, 1.19], [-1.44, 1.345], [-1.0, 1.4], [-.9, 1.4]], BLACK, .008);
  },
  brandon(k, r, w) {
    k.front(w(.84, .74, .79), LAMP, { one: true }); k.front(w(.4, .64, .74), BLACK, { one: true }); k.front(r(.48, .76, .48, .66), BLACK); k.front(r(.53, .71, .52, .62), LAMP, { off: .026 }); k.front(w(.42, .36, .58), BLACK, { one: true });
    for (const y of [.75, .7]) k.front(w(.16, y, y + .02), CHROME, { one: true, off: .026 });
    k.lamp([[.5, .82], [.86, .82], [.86, 1.0], [.5, 1.0]]); k.back(r(.58, .76, .88, .94), 0xff8a50, { off: .034 }); k.back(w(.8, .34, .56), 0x222327, { one: true }); k.back(w(.4, .34, .42), CHROME, { one: true, off: .026 });
    for (let i = 0; i < 5; i++) k.flank([[-1.56, 1.13 + i * .065], [-1.06, 1.13 + i * .065], [-1.06, 1.165 + i * .065], [-1.56, 1.165 + i * .065]], 0xffffff, .024);
  },
  voy(k, r, w) {
    k.front([[-.5, .46], [.5, .46], [.6, .7], [-.6, .7]], 0x7d838b, { one: true }); for (let i = 0; i < 3; i++) k.front(w(.46 + i * .03, .5 + i * .06, .52 + i * .06), 0xb8bdc4, { one: true, off: .024 });
    k.front([[.56, .68], [.88, .72], [.86, .84], [.6, .8]], LAMP); k.front(r(.16, .34, .56, .67), 0x3aa0ff, { one: true, off: .032 }); k.front(w(.7, .34, .42), BLACK, { one: true });
    k.lamp([[.48, .84], [.88, .82], [.88, 1.0], [.56, .99]]); k.back(w(.76, .32, .52), 0x222327, { one: true }); k.back(w(.42, .34, .4), CHROME, { one: true, off: .026 }); k.back(r(-.1, .1, .84, .94), 0xd3202a, { one: true, off: .02 });
  },
  andyk(k, r, w) {
    k.front(w(.86, .58, .66), BLACK, { one: true }); k.front([[.46, .58], [.86, .62], [.84, .71], [.48, .66]], LAMP, { off: .026 }); k.front(w(.4, .3, .5, .3), BLACK, { one: true }); k.front([[.54, .3], [.82, .32], [.8, .52], [.6, .48]], BLACK);
    k.lamp([[.5, .89], [.88, .89], [.88, .96], [.5, .96]]); k.lamp([[.78, .7], [.88, .7], [.88, .93], [.8, .93]]); k.lamp([[.56, .7], [.8, .7], [.8, .755], [.56, .755]]);
    k.back([[.5, .36], [.84, .38], [.84, .6], [.6, .56]], BLACK); k.back(w(.4, .3, .4), BLACK, { one: true }); for (const x of [-.09, .09]) k.b.box(x, .3, -k.H - .02, .12, .1, .12, 0xb0b3b8);
    k.b.box(0, 1.17, -1.8, 1.2, .045, .16, k.P); // the bar across the back window
    k.side([[-.6, .5], [.1, .5], [.1, .56], [-.6, .54]], 0xd9dde2, { only: 1 }); k.side([[1.75, .52], [2.05, .52], [2.0, .62], [1.78, .6]], 0xd9dde2, { only: 1 }); k.side([[-2.0, .45], [-1.7, .45], [-1.72, .56], [-1.98, .54]], 0xd9dde2, { only: -1 }); k.back(r(.45, .78, .58, .67), 0xffc400, { one: true, off: .026 });
  },
  dan(k, r, w) {
    k.front([[.44, .6], [.86, .64], [.8, .78], [.46, .72]], LAMP); k.front(w(.46, .69, .71), 0xdff4ff, { one: true }); k.front(w(.7, .34, .5, .62), 0x2c2e33, { one: true });
    k.lamp(w(.6, .9, .955)); k.lamp([[.56, .82], [.92, .84], [.92, .98], [.56, .97]]); k.back(w(.76, .34, .54), 0x26282c, { one: true }); k.back(w(.66, .33, .36), CHROME, { one: true, off: .026 });
    const R = k.R, b = k.b, ring = (z, a, y0, m, y1, t, y2) => [z, [[-a, y0], [a, y0], [m, y1], [t, y2], [-t, y2], [-m, y1]]]; // roof box
    b.loft([ring(-1.35, .3, R + .06, .36, R + .16, .28, R + .26), ring(-1.1, .36, R + .04, .42, R + .18, .34, R + .36), ring(.3, .36, R + .04, .42, R + .16, .32, R + .32), ring(.7, .22, R + .06, .28, R + .12, .18, R + .18)], k.ink(0x3b3e44));
    k.back(r(-.62, -.36, 1.1, 1.34), 0xffd400, { one: true, off: .03 }); k.back(r(-.57, -.41, 1.2, 1.24), 0x111111, { one: true, off: .04 });
  },
  gabriel(k, r, w) {
    k.front(w(.82, .55, .66, .7), BLACK, { one: true }); k.front([[-.1, .62], [0, .5], [.1, .62], [0, .74]], 0xffffff, { one: true, off: .034 }); k.front([[.4, .56], [.84, .62], [.76, .78], [.5, .68]], LAMP, { off: .026 }); k.front(w(.56, .34, .46), BLACK, { one: true }); k.front(r(.64, .78, .38, .5), 0xdff4ff);
    k.lamp([[.46, .84], [.86, .8], [.86, .95], [.6, .97]]); k.back(w(.7, .32, .48), BLACK, { one: true }); k.back(w(.5, .33, .36), CHROME, { one: true, off: .026 }); k.back([[-.07, .9], [0, .82], [.07, .9], [0, .98]], 0xffffff, { one: true });
    k.side(r(-.68, .75, .28, .4), BLACK); k.side(r(-.66, .73, .35, .38), 0xffffff, { off: .024 });
  },
  anton(k, r, w) {
    k.front(w(.88, .66, .77), BLACK, { one: true }); for (const x of [.52, .7]) k.front(r(x, x + .12, .67, .76), LAMP, { off: .026 }); k.front(w(.7, .34, .44), BLACK, { one: true }); k.front(w(.88, .8, .815), 0xdff4ff, { one: true, off: .02 });
    k.back(w(.9, .82, .98), BLACK, { one: true }); for (let i = 0; i < 6; i++) for (const y of [.835, .905]) k.lamp(r(.36 + i * .088, .36 + i * .088 + .06, y, y + .055)); k.back(w(.8, .32, .48), 0x2b2e33, { one: true });
    if (!k.neon) for (const p of [[[.95, .8], [1.02, .78], [-.62, .4], [-.7, .42]]]) k.side(p, 0x111214, { off: .02 }); // the slash down the doors
  },
  jack(k, r, w) {
    k.front([[-.36, .38], [.36, .38], [.5, .56], [.42, .84], [-.42, .84], [-.5, .56]], 0x1c1e22, { one: true }); for (let i = 0; i < 5; i++) k.front(w(.42, .45 + i * .075, .47 + i * .075), CHROME, { one: true, off: .024 });
    k.front([[.54, .7], [.9, .72], [.88, .85], [.54, .82]], LAMP); k.front(r(.58, .82, .4, .54), BLACK);
    k.lamp([[.46, .86], [.92, .86], [.92, 1.0], [.54, 1.0]]); k.back(w(.46, .97, .985), CHROME, { one: true }); k.back(w(.74, .32, .5), 0x2a2d33, { one: true }); for (const x of [.42]) k.back(r(x, x + .24, .34, .42), CHROME, { off: .026 });
    k.side([[-1.95, .9], [1.5, .84], [1.5, .855], [-1.95, .915]], 0x2a3f7d, { off: .012 });
    const R = k.R, b = k.b, ball = (x, y, z, q) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI, c = (i + 1) / 5 * Math.PI; b.cone(x, y - Math.cos(a) * q, z, Math.max(.001, Math.sin(a) * q), Math.max(.001, Math.sin(c) * q), (Math.cos(a) - Math.cos(c)) * q, 7, k.ink(i % 2 ? 0x17181c : 0xffffff), undefined, i * .4); } };
    ball(-.28, R + .2, -.75, .2); ball(.26, R + .2, -.95, .2); ball(.02, R + .2, -.4, .2);
    if (!k.neon) { b.box(0, R + .01, -.7, 1.1, .05, .06, 0xb9bdc4); b.box(0, R + .01, -.15, 1.1, .05, .06, 0xb9bdc4); [.2, .26, .15, .12].forEach((h, i) => k.back(r(.36 + i * .08, .41 + i * .08, 1.14, 1.14 + h * .8), 0xffffff, { one: true, off: .03 })); }
  },
  luke(k, r, w) {
    k.front([[-.44, .32], [.44, .32], [.58, .48], [.5, .62], [-.5, .62], [-.58, .48]], BLACK, { one: true }); k.front(r(.24, .4, .53, .6), 0xd3202a, { one: true, off: .026 }); k.front([[.5, .58], [.84, .62], [.76, .76], [.54, .68]], LAMP, { off: .026 });
    k.lamp([[.48, .82], [.86, .82], [.86, .96], [.52, .95]]); k.back(w(.68, .3, .46), BLACK, { one: true });
    const { R, H, W, b } = k; for (const g of [-1, 1]) b.box(g * .5, R - .14, -1.5, .05, .24, .2, k.ink(BLACK)); b.box(0, R + .09, -1.58, 1.4, .05, .34, k.ink(BLACK)); b.box(0, .2, H - .1, W * 1.6, .05, .3, k.ink(0xd3202a));
    if (!k.neon) for (const g of [-1, 1]) { b.box(g * (W - .03), .2, .05, .1, .08, 1.55, 0xd3202a); b.box(.42 + g * .11, .3, -H - .04, .15, .13, .2, 0xc9ccd2); }
    if (!k.neon) for (const g of [-1, 1]) { const x0 = g * .13, x1 = g * .3, q = (z0, z1, f) => { for (let i = 0; i < 4; i++) { const a = z0 + (z1 - z0) * i / 4, c = z0 + (z1 - z0) * (i + 1) / 4; k.face([[x0, f(a), a], [x1, f(a), a], [x1, f(c), c], [x0, f(c), c]], [0, 1, 0], 0xd3202a); } }; q(1.0, 1.78, z => k.belt(z) + .056); q(-1.38, -.02, z => k.roof(z) + .014); }
  },
};
export function coachwork(id, paint, neon) {
  const s = SHAPES[id], k = new Coach(s, paint, neon).shell();
  if (neon) { const wide = k.end, ink = k.ink(0); k.end = (e, p, c, o = {}) => { if (c === LAMP || o.B) wide.call(k, e, p, ink, { ...o, B: k.b }); }; const f = k.flank; k.flank = () => {}; k.side = () => {}; }
  FACES[id](k, k.rect, k.wide); return { body: k.b.geo(), tail: k.t.geo() };
}
