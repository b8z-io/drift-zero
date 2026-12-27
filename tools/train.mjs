// Can the coach pass its own lessons, in every car?
import { Car } from '../src/physics.js';
import { Trainer, LESSONS } from '../src/training.js';
import { DRIVERS } from '../src/drivers.js';
let bad = 0;
for (const [who, spec] of [['house', { pow: 1, grip: 1, top: 1 }], ...Object.entries(DRIVERS)]) {
  const c = new Car(), t = new Trainer(c); c.spec = spec; let o = '';
  LESSONS.forEach((L, i) => { t.begin(i, true); let r, k = 0; while (!r && k++ < 120 * 60) { r = t.step(1 / 120); if (r) break; c.step(1 / 120, t.hint); for (const e of c.events) if (e.t === 'smash') t.touched(); c.events = []; }
    if (r !== 'pass' || t.short) { bad++; console.log(who, L.title, '->', r, 'short of props:', t.short, 'at', c.x.toFixed(0), c.z.toFixed(0), 'v', c.speed.toFixed(0), 'progress', t.progress.toFixed(2)); } else o += ` ${L.title} ${(k / 120).toFixed(1)}s |`; });
  t.end(); console.log(who.padEnd(8), o);
}
console.log(bad ? bad + ' FAILED' : 'all pass'); process.exit(bad ? 1 : 0);
