// The coach. Each lesson carries a policy: what a decent driver would be pressing right now.
// Hints on screen are that policy, and "Show me" simply hands it the car. tools/train.mjs checks it can pass every lesson.
import { PAN, groundH } from './layout.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), DEG = 57.3;
const SX = -35; // the street used for the straight-line lessons
export const COL = { go: 0x2ee66b, brake: 0xff4a3d, hand: 0xffb400, line: 0x35b6ff };

const press = o => ({ steer: 0, throttle: 0, brake: 0, hand: 0, cue: '', ...o });
// drive along the street, x given by path(z)
const follow = (c, path, v, look = 9) => {
  const z = c.z + look + c.speed * .15, e = wrap(Math.atan2(path(z) - c.x, z - c.z) - c.h);
  return press({ steer: clamp(-e * 2, -.85, .85), throttle: c.speed < v ? 1 : 0, brake: c.speed > v + 3 ? 1 : 0 });
};
const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1));
const weave = pts => z => { // smooth line through [z, x] points
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (z < pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * ease((z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
const street = (path, z0, z1, col) => { const o = []; for (let z = z0; z <= z1; z += 2) o.push([path(z), z, typeof col === 'function' ? col(z) : col]); return o; };
const ring = (r, col) => Array.from({ length: 73 }, (_, i) => { const a = i / 72 * 6.2832; return [PAN.x + Math.cos(a) * r, PAN.z + Math.sin(a) * r, col]; });
const ringProps = (type, r, n) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return { type, x: PAN.x + Math.cos(a) * r, z: PAN.z + Math.sin(a) * r, a: 0 }; });

export const K = { b: .75, v: 17, kv: .16, kr: .012, kd: .04 };
// hold a right-hand drift round the skidpan at radius R
const orbit = (c, s, R) => {
  const r = Math.hypot(c.x - PAN.x, c.z - PAN.z), rd = (r - (s.r ?? r)) * 120; s.r = r; s.rd = (s.rd ?? 0) + (rd - (s.rd ?? 0)) * .1;
  if (!c.drifting) return c.speed < 9 ? press({ throttle: 1, cue: 'GO' }) : press({ throttle: 1, steer: .8, hand: 1, cue: 'TURN IN + HANDBRAKE' });
  // more lock scrubs speed and tightens the line, less lets it run
  const steer = clamp(K.b + (c.speed - K.v) * K.kv + (r - R) * K.kr + s.rd * K.kd, .3, 1);
  return press({ throttle: 1, steer, cue: steer > .8 ? 'MORE STEERING' : steer < .45 ? 'EASE THE STEERING' : 'HOLD IT THERE' });
};

const WEAVE = Array.from({ length: 6 }, (_, i) => ({ z: -62 + i * 24, s: i % 2 ? 1 : -1 })); // s: +1 pass on +x (left), -1 on the right
const weaveLine = weave([[-85, SX], ...WEAVE.map(g => [g.z, SX + g.s * 3.3]), [86, SX]]);
const WALLS = Array.from({ length: 5 }, (_, i) => ({ z: -52 + i * 33, s: i % 2 ? 1 : -1 }));
const wallLine = weave([[-80, SX], ...WALLS.flatMap(g => [[g.z - 3, SX + g.s * 4.5], [g.z + 3, SX + g.s * 4.5]]), [104, SX]]);
const onStreet = c => Math.abs(c.x - SX) < 13;

export const LESSONS = [
  { title: 'Go and stop', say: 'Hold Go down the green. Hit Brake on the red and stop before the cones.', done: 'It moves, it stops. Better than most.',
    start: { x: SX, z: -92, h: 0 }, set: [-4.5, -2.7, -.9, .9, 2.7, 4.5].map(o => ({ type: 'cone', x: SX + o, z: 6, a: 0 })),
    line: street(() => SX, -90, 4, z => z < -32 ? COL.go : COL.brake),
    policy: (c, s) => { s.fast ||= c.speed > 13.8; return c.z < -32 ? press({ throttle: 1, steer: clamp((c.h) * 2 + (c.x - SX) * -.05 * -1, -.4, .4), cue: 'GO' }) : press({ brake: c.vf > .4 ? 1 : 0, cue: c.vf > .4 ? 'BRAKE' : '' }); },
    check: (c, s) => { s.fast ||= c.speed > 13.8; if (c.z > 5) return 'Too late on the brakes. Hit them where the red starts.'; if (!onStreet(c)) return 'The road was over there.'; if (c.z > -32 && c.speed < 1) return s.fast ? 1 : 'Give it more next time. Forty at least.'; return clamp((c.z + 92) / 96, 0, .95); } },

  { title: 'Weave', say: 'Follow the blue line through the cones. Small, early steering. No need to rush.', done: 'Smooth. Like you meant it.',
    start: { x: SX, z: -98, h: 0 }, set: WEAVE.map(g => ({ type: 'cone', x: SX, z: g.z, a: 0 })), line: street(weaveLine, -90, 84, COL.line),
    policy: c => { const p = follow(c, weaveLine, 10.5, 7), n = WEAVE.find(g => g.z > c.z - 1); p.cue = !n ? 'STRAIGHT ON' : n.s > 0 ? '← LEFT OF THE CONE' : 'RIGHT OF THE CONE →'; return p; },
    check: (c, s) => { s.n ??= 0; if (s.hit > 1) return 'That’s two cones. They have families.'; if (!onStreet(c)) return 'Off the road. Slower, and look further ahead.'; const g = WEAVE[s.n]; if (g && c.z > g.z) { if (Math.sign(c.x - SX) !== g.s) return 'Wrong side of the cone. Follow the blue line.'; s.n++; } return s.n / WEAVE.length; } },

  { title: 'Handbrake turn', say: 'Get up to speed. When you reach orange: steer AND handbrake together, then let go of the handbrake.', done: 'That’s the party trick sorted.', gauge: [40, 90],
    start: { x: PAN.x, z: PAN.z - 32, h: 0 }, set: [], line: Array.from({ length: 24 }, (_, i) => [PAN.x, PAN.z - 30 + i * 2, i < 10 ? COL.go : COL.hand]),
    policy: (c, s) => { if (c.z < PAN.z - 10) return press({ throttle: 1, cue: 'GO' }); s.zone = true; return Math.abs(c.slip) * DEG < 30 && !s.big ? press({ steer: 1, hand: 1, cue: 'STEER + HANDBRAKE NOW' }) : (s.big = true, press({ steer: 1, throttle: 1, cue: 'HANDBRAKE OFF, BACK ON GO' })); },
    slow: (c, s) => s.zone && !c.drifting && c.z < PAN.z + 6,
    check: (c, s, dt) => { const a = Math.abs(c.slip) * DEG; if (c.hand && c.drifting) s.h = 1; if (s.h && a > 40) s.t = (s.t || 0) + dt; if (s.t > .5) return 1; if (Math.hypot(c.x - PAN.x, c.z - PAN.z) > 41) return s.h ? 'More steering with the handbrake. Commit.' : 'You sailed through the orange. Steer and handbrake, together.'; return clamp((s.t || 0) * 2, 0, .95); } },

  { title: 'Donuts', say: 'From a standstill: full steering, hold Go, don’t let go of either. Two full turns.', done: 'Council will be along with a letter.', gauge: [35, 70],
    start: { x: PAN.x, z: PAN.z, h: 0 }, set: [], line: ring(3, COL.go), policy: () => press({ steer: 1, throttle: 1, cue: 'FULL LOCK + GO' }),
    check: (c, s, dt) => { s.a ??= 0; if (c.drifting) { s.a += Math.abs(c.yaw) * dt; s.g = 0; } else if ((s.g = (s.g || 0) + dt) > .6) s.a = 0; if (Math.hypot(c.x - PAN.x, c.z - PAN.z) > 26) return 'That’s a lap, not a donut. Steering all the way over.'; return clamp(s.a / 12.57, 0, 1); } },

  { title: 'Hold the drift', say: 'Go, turn in, stab the handbrake. Then stay on Go and use small steering changes to hold the angle for five seconds.', done: 'There it is. That’s drifting.', gauge: [18, 55],
    start: { x: PAN.x + 19, z: PAN.z - 14, h: 0 }, set: [], line: ring(19, COL.line), policy: (c, s) => orbit(c, s, 19),
    check: (c, s, dt) => { const a = Math.abs(c.slip) * DEG; if (c.drifting && a > 15 && c.speed > 8) { s.t = (s.t || 0) + dt; s.g = 0; } else if (s.t && (s.g = (s.g || 0) + dt) > .5) s.t = 0; if (Math.hypot(c.x - PAN.x, c.z - PAN.z) > 44) return 'Ran wide. More steering, or a breath off Go.'; return clamp((s.t || 0) / 5, 0, 1); } },

  { title: 'The flick', say: 'Slide right, then throw the steering hard left with a dab of handbrake, and catch the slide the other way.', done: 'Scandinavian. Very smug.', gauge: [18, 60],
    start: { x: PAN.x + 8, z: PAN.z - 33, h: 0 }, set: [], line: [],
    policy: (c, s) => { if (c.speed < 12 && !s.one) return press({ throttle: 1, cue: 'GO' }); if (!s.one) return press({ steer: .9, throttle: 1, hand: c.drifting ? 0 : 1, cue: 'RIGHT + HANDBRAKE →' }); return press({ steer: -1, throttle: 1, hand: -c.slip * -DEG < 5 && c.slip * DEG > 5 ? 1 : 0, cue: '← NOW THROW IT LEFT' }); },
    slow: (c, s) => s.one && !s.two && c.steer > -.3,
    check: (c, s, dt) => { const a = c.slip * DEG; if (c.drifting && a > 25) s.one = true; if (s.one) { s.t = (s.t || 0) + dt; if (c.drifting && a < -18) { s.two = true; return 1; } if (s.t > 4) return 'Too slow on the change. Snap it across.'; } if (Math.hypot(c.x - PAN.x, c.z - PAN.z) > 46) return 'Out of tarmac. Flick it sooner.'; return s.one ? .6 : 0; } },

  { title: 'Dodge', say: 'Bales across the road, gaps on alternate sides. Look at the gap, not the bale. Lift off if it gets busy.', done: 'Not a straw out of place.',
    start: { x: SX, z: -100, h: 0 }, set: WALLS.flatMap(g => [0, 1, 2, 3].map(i => ({ type: 'bale', x: SX + g.s * (.9 - i * 2.15), z: g.z, a: 1.571 }))), line: street(wallLine, -92, 100, COL.line),
    policy: c => { const p = follow(c, wallLine, 12.5, 7), n = WALLS.find(g => g.z > c.z - 2); p.cue = !n ? 'STRAIGHT ON' : (n.s > 0 ? '← GAP LEFT' : 'GAP RIGHT →') + (p.brake ? ', BRAKE' : p.throttle ? '' : ', LIFT OFF'); return p; },
    check: (c, s) => { if (s.hit) return 'Clipped a bale. Aim for the gap earlier.'; if (Math.abs(c.x - SX) > 11) return 'Round the outside is cheating.'; return clamp((c.z + 60) / 145, 0, 1); } },

  { title: 'The final', say: 'One full lap of the skidpan, sideways, between the inner cones and the outer barrels. One clip is forgiven.', done: 'Licence granted. Go and annoy the neighbours.', gauge: [18, 55],
    start: { x: PAN.x + 19, z: PAN.z - 14, h: 0 }, set: [...ringProps('cone', 4.5, 6), ...ringProps('barrel', 35.5, 12)], line: ring(19, COL.line), policy: (c, s) => orbit(c, s, 19),
    check: (c, s, dt) => { if (s.hit > 1) return 'That’s more than a clip. Back to the start line.'; const a = Math.atan2(c.x - PAN.x, c.z - PAN.z); if (c.drifting) { s.lap = (s.lap || 0) + Math.abs(wrap(a - (s.last ?? a))); s.g = 0; } else if (s.lap && (s.g = (s.g || 0) + dt) > .8) return 'The slide died. Keep your foot in.'; s.last = a; if (Math.hypot(c.x - PAN.x, c.z - PAN.z) > 41) return 'Ran wide. More steering, sooner.'; return clamp((s.lap || 0) / 6.283, 0, 1); } },
];

export class Trainer {
  constructor(car) { this.car = car; this.i = 0; this.active = false; }
  get lesson() { return LESSONS[this.i]; }
  begin(i, demo = false) {
    this.i = i; this.active = true; this.demo = demo; this.s = { hit: 0 }; this.wait = 0; this.progress = 0; this.time = 0; this.stage(); const p = this.lesson.start;
    this.car.reset(p); this.hint = this.lesson.policy(this.car, this.s);
  }
  stage() { // borrow props from the map for the lesson, hide anything in the way
    const L = this.lesson, need = L.set.map(o => ({ ...o }));
    for (const p of this.car.props) {
      p.home ??= [p.x0, p.z0, p.a0, p.y0]; [p.x0, p.z0, p.a0, p.y0] = p.home;
      if (p.type === 'lamp' || p.type === 'bin') { this.car.resetProp(p); continue; }
      const k = need.findIndex(o => o.type === p.type);
      if (k >= 0) { const o = need.splice(k, 1)[0]; p.x0 = o.x; p.z0 = o.z; p.a0 = o.a; p.y0 = groundH(o.x, o.z); }
      else if (Math.abs(p.x0 - SX) < 12 && Math.abs(p.z0) < 112 || Math.hypot(p.x0 - PAN.x, p.z0 - PAN.z) < 48) p.y0 = -40;
      this.car.resetProp(p);
    }
    this.short = need.length;
  }
  end() { if (!this.active) return; this.active = false; for (const p of this.car.props) { if (p.home) [p.x0, p.z0, p.a0, p.y0] = p.home; this.car.resetProp(p); } }
  get slow() { return !this.demo && this.lesson.slow?.(this.car, this.s) ? .4 : 1; } // a moment to think
  // call before each physics step; returns 'pass', a failure message, or nothing
  step(dt) {
    if (this.wait > 0) return; const c = this.car, L = this.lesson; this.time += dt;
    this.hint = L.policy(c, this.s, dt); const r = L.check(c, this.s, dt);
    if (typeof r === 'string') { this.wait = 1; return r; }
    this.progress = r; if (r >= 1) { this.wait = 1; return 'pass'; }
  }
  touched() { if (this.s) this.s.hit++; }
}
