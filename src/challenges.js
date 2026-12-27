// Game rules independent of rendering, so clocks, rewards and replays can be tested.
export const ATTACK_SECONDS = 60;
export const MISSIONS = [
  { id: 'doors', name: 'Five Minutes to Doors', cargo: 'spare media server', time: 90, pickup: { x: -35, z: -105 }, drop: { x: 35, z: 0 }, briefing: 'Collect the spare server, then deliver it to front of house. Keep the flight case intact.' },
  { id: 'dongle', name: 'Where’s the Dongle?', cargo: 'the missing dongle', time: 75, pickup: { x: 105, z: 35 }, drop: { x: -35, z: -105 }, briefing: 'Someone left the dongle across town. Bring it back before the producer notices.' },
  { id: 'rehearsal', name: 'It Worked in Rehearsal', cargo: 'replacement show controller', time: 100, pickup: { x: -35, z: 105 }, drop: { x: -105, z: -35 }, briefing: 'The controller has given up. Collect its understudy and get to the venue.' },
];
export class Mission {
  constructor(index = 0) { this.spec = MISSIONS[index] || MISSIONS[0]; this.left = this.spec.time; this.stage = 'pickup'; this.integrity = 100; this.dwell = 0; this.done = false; }
  get target() { return this.spec[this.stage === 'pickup' ? 'pickup' : 'drop']; }
  damage(force) { if (this.stage === 'drop' && !this.done) this.integrity = Math.max(0, this.integrity - Math.max(0, force - 3) * 2); }
  update(dt, car) {
    if (this.done) return null;
    this.left = Math.max(0, this.left - dt);
    if (!this.left || !this.integrity) { this.done = true; return { type: 'failed', points: 0 }; }
    const near = Math.hypot(car.x - this.target.x, car.z - this.target.z) < 7 && car.speed < 3;
    this.dwell = near ? this.dwell + dt : 0;
    if (this.dwell < .65) return null;
    this.dwell = 0;
    if (this.stage === 'pickup') { this.stage = 'drop'; return { type: 'collected', points: 0 }; }
    this.done = true; return { type: 'delivered', points: Math.round(1000 + this.integrity * 20 + this.left * 10) };
  }
}
export function stuntTarget(s) { return s.t === 'gate' ? { x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2 } : { x: s.x, z: s.z }; }
export function stuntHint(s) { return s.t === 'gate' ? s.any ? 'Drive through the gap at speed.' : 'Slide sideways through the gap.' : s.t === 'hop' ? 'Use the ramp, clear the obstacle and land on dry ground.' : 'Complete a full drifting circle around the marker.'; }
export function replaySample(frames, time) {
  if (!Array.isArray(frames) || !frames.length || time < frames[0][0] || time > frames[frames.length - 1][0]) return null;
  let lo = 0, hi = frames.length - 1;
  while (hi - lo > 1) { const m = (hi + lo) >> 1; if (frames[m][0] <= time) lo = m; else hi = m; }
  const a = frames[lo], b = frames[hi], f = b[0] === a[0] ? 0 : (time - a[0]) / (b[0] - a[0]);
  // Resets are teleports, never interpolate a ghost through a row of buildings.
  if (Math.hypot(b[1] - a[1], b[3] - a[3]) > 12) return { x: a[1], y: a[2], z: a[3], h: a[4], speed: a[5] };
  return { x: a[1] + (b[1] - a[1]) * f, y: a[2] + (b[2] - a[2]) * f, z: a[3] + (b[3] - a[3]) * f, h: a[4] + Math.atan2(Math.sin(b[4] - a[4]), Math.cos(b[4] - a[4])) * f, speed: a[5] + (b[5] - a[5]) * f };
}
export class Recorder {
  constructor() { this.frames = []; this.next = 0; }
  add(time, c) { if (time < this.next || this.frames.length >= 1300) return; this.next = time + .05; this.frames.push([time, c.x, c.y, c.z, c.h, c.speed].map(v => Math.round(v * 1000) / 1000)); }
}
export function validReplay(value) { return Array.isArray(value) && value.length >= 2 && value.length <= 1300 && value.every((f, i) => Array.isArray(f) && f.length === 6 && f.every(Number.isFinite) && f[0] >= 0 && f[0] <= 61 && (!i || f[0] > value[i - 1][0]) && Math.abs(f[1]) < 400 && Math.abs(f[3]) < 400 && Math.abs(f[2]) < 100 && Math.abs(f[4]) < 10000 && f[5] >= 0 && f[5] < 150); }
export class FrameLock {
  constructor() { this.held = 0; this.locked = false; this.cool = 0; }
  update(dt, car, ghost) {
    this.cool = Math.max(0, this.cool - dt);
    const distance = ghost ? Math.hypot(ghost.x - car.x, ghost.z - car.z) : Infinity;
    const heading = ghost ? Math.abs(Math.atan2(Math.sin(car.h - ghost.h), Math.cos(car.h - ghost.h))) : Infinity;
    const match = distance >= 3 && distance <= 12 && ghost.speed > 6 && car.speed > 6 && Math.abs(car.speed - ghost.speed) < 3 && heading < .5;
    this.held = match ? this.held + dt : 0;
    if (this.locked && !match) { this.locked = false; return 'lost'; }
    if (this.held >= 2 && !this.locked) { this.locked = true; if (!this.cool) { this.cool = 6; return 'locked'; } }
    return null;
  }
}
export function settle(score) { const pending = score.active ? score.value : 0; if (pending >= 50) score.total += pending; score.best = Math.max(score.best, pending); score.clear(); return score.total; }
