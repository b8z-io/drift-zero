import { HALF, groundH, surfaceAt, collidersNear, props } from './layout.js';

export const TOP = 40;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export const PROP = { // r = radius, m = mass relative to the car, h = half height
  cone: { r: .35, m: .02, h: .4 }, barrel: { r: .5, m: .06, h: .55 }, crate: { r: .7, m: .07, h: .6 }, bin: { r: .45, m: .05, h: .55 },
  bale: { r: .95, m: .16, h: .6 }, tyre: { r: .55, m: .06, h: .55 }, lamp: { r: .3, m: .12, h: 0, post: true }, car: { r: 1.5, m: .8, h: 0, heavy: true },
};
export const SPAWN = { x: -35, z: -92, h: 0 };

export class Car {
  constructor() { this.events = []; this.spec = { pow: 1, grip: 1, top: 1 }; this.initProps(); this.reset(); }
  reset(p = SPAWN) {
    Object.assign(this, { x: p.x, z: p.z, h: p.h, y: groundH(p.x, p.z), vx: 0, vz: 0, vy: 0, yaw: 0, steer: 0, slip: 0, speed: 0, vf: 0, vl: 0,
      drifting: false, hold: 0, straight: 0, air: 0, grounded: true, pitch: 0, roll: 0, surface: 'tarmac', throttle: 0, brake: 0, hand: 0, slopeP: 0, slopeR: 0 });
  }
  initProps() {
    this.props = props.map(p => ({ ...p, ...PROP[p.type], y0: groundH(p.x, p.z) + (p.e || 0), x0: p.x, z0: p.z, a0: p.a }));
    this.props.forEach(p => this.resetProp(p));
  }
  resetProp(p) { Object.assign(p, { x: p.x0, z: p.z0, y: p.y0 + p.h, a: p.a0, vx: 0, vy: 0, vz: 0, tilt: 0, tiltV: 0, dir: 0, spin: 0, live: false, hit: false, t: 0, ver: (p.ver || 0) + 1 }); }

  step(dt, inp) {
    this.steer += clamp(inp.steer - this.steer, -dt * 9, dt * 9);
    this.throttle = inp.throttle; this.brake = inp.brake; this.hand = inp.hand;
    const st = -this.steer; // + = left, same sense as heading
    const sh = Math.sin(this.h), ch = Math.cos(this.h);
    let vf = this.vx * sh + this.vz * ch, vl = this.vx * ch - this.vz * sh;
    const v = Math.hypot(vf, vl);
    const was = this.surface; this.surface = surfaceAt(this.x, this.z, this.y); if (this.surface === 'water' && was !== 'water') this.events.push({ t: 'splash', f: Math.hypot(this.vx, this.vz) });
    const wet = this.surface === 'water';
    const grip = (this.surface === 'tarmac' ? 1 : this.surface === 'track' ? .9 : wet ? .5 : .74) * this.spec.grip;

    if (this.grounded) {
      const beta = Math.atan2(vl, vf);
      // ---- longitudinal
      let aF = 0;
      const top = (wet ? TOP * .34 : this.surface === 'grass' ? TOP * .72 : TOP) * this.spec.top;
      if (inp.throttle) aF += vf < -1 ? 26 : 17 * this.spec.pow * inp.throttle * clamp(1.15 - Math.pow(Math.max(vf, 0) / top, 2), -.3, 1);
      if (inp.brake) aF += vf > 1 ? -27 * grip : -11 * clamp(1 + vf / 11, 0, 1);
      if (inp.hand) aF -= clamp(vf * 3, -1, 1) * 8;
      aF -= vf * (inp.throttle || inp.brake ? .02 : .28) + (wet ? vf * .8 : 0);
      // ---- are we sliding?
      if (!this.drifting) {
        const hard = Math.abs(st) > .8 && vf > 15 && (inp.throttle || inp.brake);
        const spin = Math.abs(st) > .88 && inp.throttle && vf > 2.5 && vf < 13; // full lock, full welly: light the rears up
        this.hold = hard || spin ? this.hold + dt : 0;
        if (vf > 2.5 && Math.abs(st) > .12 && (inp.hand || this.hold > (this.surface === 'tarmac' && !spin ? .32 : .16)) || (v > 7 && Math.abs(beta) > .45 && vf > 0)) {
          this.drifting = true; this.straight = 0; if (inp.hand) this.events.push({ t: 'kick' });
        }
      } else {
        this.straight = Math.abs(beta) < .13 && Math.abs(st) < .4 && !inp.hand ? this.straight + dt : 0;
        if (this.straight > .12 || v < 1.8) { this.drifting = false; this.hold = 0; }
      }
      let aL, yawT, rate;
      if (this.drifting) {
        // Steering asks for a body angle; the path bends because friction and thrust say so.
        // Full lock: at pace it tightens the slide; slow, it trims the angle to sit in a donut at about 6.5 m/s.
        const slow = 1 - clamp((v - 11) / 5, 0, 1);
        const lock = inp.throttle ? Math.pow(Math.abs(st), 4) * (slow * clamp((v - 6.5) * .15, -.3, .45) + (1 - slow) * .16) : 0;
        const want = -st * (lock + .62 + .22 * inp.throttle + (inp.hand ? .55 : 0) + (inp.brake ? .12 : 0));
        aL = -clamp(vl * 7, -16 * grip, 16 * grip);
        const cb = Math.cos(beta), sb = Math.sin(beta);
        const path = (-aF * sb + aL * cb) / Math.max(v, 4);
        const drag = aL * sb;                    // part of the slide that costs speed: give some back
        aF += -drag * cb * .05; aL += -drag * sb * .05;
        yawT = path + clamp(wrap(beta - want) * (inp.hand ? 4.2 : 3.4), -3.6, 3.6);
        rate = 11;
      } else {
        aL = -clamp(vl * 13, -36 * grip, 36 * grip);
        const s = Math.abs(vf);
        yawT = st * Math.min(s / 3.6, 2.9, 25 * grip / Math.max(s, 1)) * Math.sign(vf || 1);
        rate = 12;
      }
      this.yaw += (yawT - this.yaw) * Math.min(1, rate * dt);
      vf += aF * dt; vl += aL * dt;
      if (!inp.throttle && !inp.brake && v < .4) { vf *= .9; vl *= .8; }
      this.vx = sh * vf + ch * vl; this.vz = ch * vf - sh * vl;
      this.pitch += (-aF * .0035 - this.pitch) * Math.min(1, dt * 7);
      this.roll += (clamp(aL * .0075, -.16, .16) - this.roll) * Math.min(1, dt * 7);
    }
    this.h += this.yaw * dt;
    this.slip = v > 2.5 && vf > 0 ? Math.atan2(vl, vf) : 0;
    this.speed = v; this.vf = vf; this.vl = vl;

    // ---- move, follow ground, take off
    const g0 = groundH(this.x, this.z, this.y);
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    const g1 = groundH(nx, nz, this.y);
    if (g1 - this.y > .55 && g1 - g0 > .4) { this.vx *= -.3; this.vz *= -.3; this.events.push({ t: 'crash', f: v }); nx = this.x; nz = this.z; }
    this.x = nx; this.z = nz;
    const g = groundH(nx, nz, this.y);
    if (this.grounded) {
      const climb = (g - g0) / dt;
      if (climb < this.vy - 60 * dt && v > 9 && this.vy - climb > 1.6) { this.grounded = false; this.air = 0; this.vy = Math.min(this.vy, 11); }
      else { this.vy = climb; this.y = g; }
    }
    if (!this.grounded) {
      this.air += dt; this.vy -= 24 * dt; this.y += this.vy * dt; this.pitch += dt * .12; this.yaw *= 1 - dt * .4;
      if (this.y <= g) { this.y = g; this.grounded = true; this.events.push({ t: 'land', air: this.air, f: -this.vy }); this.vy = 0; }
    }
    const e = 1.6, G = (x, z) => groundH(x, z, this.y), gx = G(nx + e, nz) - G(nx - e, nz), gz = G(nx, nz + e) - G(nx, nz - e);
    if (this.grounded) {
      const k = Math.min(1, dt * 14), f = (gx * sh + gz * ch) / (2 * e), l = (gx * ch - gz * sh) / (2 * e);
      this.slopeP += (-Math.atan(clamp(f, -.5, .5)) - this.slopeP) * k; this.slopeR += (Math.atan(clamp(l, -.5, .5)) - this.slopeR) * k;
    }
    this.collide(); this.stepProps(dt);
  }

  bounce(nx, nz, depth, off, soft = 1) {
    this.x += nx * depth; this.z += nz * depth;
    const vn = this.vx * nx + this.vz * nz;
    if (vn >= 0) return;
    this.vx -= nx * vn * 1.35 * soft; this.vz -= nz * vn * 1.35 * soft;
    // hitting with the nose spins it away, hitting with the tail tucks it in
    const lat = nx * Math.cos(this.h) - nz * Math.sin(this.h);
    this.yaw += clamp(lat * off * -vn * .16, -3, 3);
    if (vn < -2.5) this.events.push({ t: 'crash', f: -vn, x: this.x - nx, z: this.z - nz });
  }
  collide() {
    this.near = 9;
    for (const off of [1.25, -1.25]) {
      const px = () => this.x + Math.sin(this.h) * off, pz = () => this.z + Math.cos(this.h) * off, R = .98;
      if (this.y < terrainTop(px(), pz()) + 4) for (const o of collidersNear(px(), pz())) {
        if (o.yb !== undefined && this.y < o.yb) continue; let dx, dz, d, r = R;
        if (o.r) { dx = px() - o.x; dz = pz() - o.z; d = Math.hypot(dx, dz); r += o.r; }
        else {
          const cx = clamp(px(), o.x0, o.x1), cz = clamp(pz(), o.z0, o.z1); dx = px() - cx; dz = pz() - cz; d = Math.hypot(dx, dz);
          if (d < 1e-4) { // centre is inside: leave by the nearest wall
            const e = [[px() - o.x0, -1, 0], [o.x1 - px(), 1, 0], [pz() - o.z0, 0, -1], [o.z1 - pz(), 0, 1]].sort((a, b) => a[0] - b[0])[0];
            this.bounce(e[1], e[2], e[0] + R, off); continue;
          }
        }
        this.near = Math.min(this.near, d - r);
        if (d < r) this.bounce(dx / d, dz / d, r - d, off);
      }
    }
    if (Math.abs(this.x) > HALF) this.bounce(-Math.sign(this.x), 0, Math.abs(this.x) - HALF, 0);
    if (Math.abs(this.z) > HALF) this.bounce(0, -Math.sign(this.z), Math.abs(this.z) - HALF, 0);
    for (const p of this.props) {
      const ax = p.x - this.x, az = p.z - this.z;
      if (ax * ax + az * az > 16 || p.y > this.y + 2.2 || this.y > p.y + 1.6 || (p.post && p.hit)) continue;
      const u = clamp(ax * Math.sin(this.h) + az * Math.cos(this.h), -1.3, 1.3);
      const dx = ax - Math.sin(this.h) * u, dz = az - Math.cos(this.h) * u, d = Math.hypot(dx, dz) || .01, r = .95 + p.r;
      if (d > r) continue;
      const nx = dx / d, nz = dz / d, rel = (this.vx - p.vx) * nx + (this.vz - p.vz) * nz;
      p.x += nx * (r - d); p.z += nz * (r - d);
      if (rel < .3) continue;
      const j = rel * (p.heavy ? 1.2 : 1.5) / (1 + p.m);
      p.vx += nx * j; p.vz += nz * j; this.vx -= nx * j * p.m; this.vz -= nz * j * p.m;
      p.live = true; p.t = 0;
      if (p.heavy) p.spin += (rnd1() - .5) * rel * .25;
      else { p.vx += this.vx * .15; p.vz += this.vz * .15; p.vy = p.post ? 0 : Math.min(9, 1.5 + rel * .28); p.spin = (rnd1() - .5) * rel; p.tiltV = p.post ? 1 : rel * .5; p.dir = Math.atan2(nx, nz); }
      if (rel > 2) this.events.push({ t: 'smash', type: p.type, c: p.c, f: rel, x: p.x, z: p.z, first: !p.hit });
      if (p.pile && !p.hit) for (const q of this.props) if (q.pile === p.pile && q !== p && !q.hit) { q.live = q.hit = true; q.t = 0; const k = .25 + rnd1() * .5; q.vx = p.vx * k + (rnd1() - .5) * 2; q.vz = p.vz * k + (rnd1() - .5) * 2; q.vy = rnd1() * 2; q.spin = (rnd1() - .5) * 6; q.tiltV = rel * .3 * rnd1(); q.dir = p.dir; }
      p.hit = true;
    }
  }
  stepProps(dt) {
    for (const p of this.props) {
      if (!p.live && !p.hit) continue;
      p.t += dt;
      if (p.t > 25 && Math.hypot(p.x - this.x, p.z - this.z) > 70 && Math.hypot(p.x0 - this.x, p.z0 - this.z) > 70) { this.resetProp(p); continue; }
      if (!p.live) continue;
      p.ver++;
      if (p.post) { // lamp posts just go over
        p.tiltV += dt * 7; p.tilt = Math.min(1.5, p.tilt + p.tiltV * dt); p.vx = p.vz = 0; if (p.tilt >= 1.5) p.live = false; continue;
      }
      p.x += p.vx * dt; p.z += p.vz * dt; p.a += p.spin * dt;
      for (const o of collidersNear(p.x, p.z)) {
        if (o.r) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .01; if (d < o.r + p.r) { p.x = o.x + dx / d * (o.r + p.r); p.z = o.z + dz / d * (o.r + p.r); p.vx *= -.4; p.vz *= -.4; } }
        else if (p.x > o.x0 - p.r && p.x < o.x1 + p.r && p.z > o.z0 - p.r && p.z < o.z1 + p.r) {
          const e = [[p.x - o.x0 + p.r, -1, 0], [o.x1 - p.x + p.r, 1, 0], [p.z - o.z0 + p.r, 0, -1], [o.z1 - p.z + p.r, 0, 1]].sort((a, b) => a[0] - b[0])[0];
          p.x += e[1] * e[0]; p.z += e[2] * e[0]; if (e[1]) p.vx *= -.4; else p.vz *= -.4;
        }
      }
      p.x = clamp(p.x, -HALF, HALF); p.z = clamp(p.z, -HALF, HALF);
      const g = groundH(p.x, p.z, p.y) + p.h;
      if (p.heavy) { p.y = g; const s = Math.hypot(p.vx, p.vz), k = Math.max(0, 1 - 11 * dt / Math.max(s, .01)); p.vx *= k; p.vz *= k; p.spin *= 1 - 2.5 * dt; if (s < .1) { p.live = false; p.spin = 0; } continue; }
      p.vy -= 22 * dt; p.y += p.vy * dt; p.tilt += p.tiltV * dt;
      if (p.y < g) {
        p.y = g; p.vy = p.vy < -2 ? -p.vy * .4 : 0; const k = 1 - 3 * dt; p.vx *= k; p.vz *= k; p.spin *= 1 - 4 * dt;
        p.tiltV *= .97;
        if (Math.hypot(p.vx, p.vz) < .4 && !p.vy) { p.live = false; p.tilt = Math.round(p.tilt / 1.5708) * 1.5708; }
      }
    }
  }
}
const rnd1 = Math.random, terrainTop = groundH;

// ---------- scoring ----------
export class Score {
  constructor(best = 0) { this.total = 0; this.best = best; this.run = 0; this.mult = 1; this.time = 0; this.grace = 0; this.active = false; this.kiss = 0; }
  update(dt, car, say) {
    const ang = Math.abs(car.slip) * 57.3, on = car.drifting && car.grounded && ang > 12 && car.speed > 3.5;
    this.kiss -= dt;
    if (on) {
      this.active = true; this.grace = 1.3; this.time += dt * (car.speed < 9 ? .35 : 1); // no farming the multiplier with donuts
      this.mult = Math.min(10, 1 + Math.floor(this.time / 2));
      this.run += car.speed * Math.min(ang, 75) * .11 * dt;
      if (car.near < 1.1 && car.near > 0 && this.kiss < 0) { this.kiss = 1.5; this.run += 150; say('CLOSE SHAVE +150'); }
    } else if (this.active && (car.grounded || !car.drifting)) {
      this.grace -= dt;
      if (this.grace <= 0) { const n = this.value; if (n >= 50) this.total += n; const rec = n > this.best; if (rec) this.best = n; this.clear(); return { banked: n, record: rec }; }
    }
  }
  get value() { return Math.round(this.run) * this.mult; }
  bonus(n) { if (this.active) { this.run += n; this.grace = Math.max(this.grace, 1); } else this.total += n; }
  bust() { const had = this.value; this.clear(); return had; }
  clear() { this.run = 0; this.mult = 1; this.time = 0; this.active = false; }
}
