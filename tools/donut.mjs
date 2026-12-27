// How tight is a donut? Path radius = speed / rate the direction of travel turns.
import { Car } from '../src/physics.js';
function go(name, v0, secs, f, at = { x: -212, z: 200, h: 0 }) {
  const c = new Car(); c.props = []; c.reset(at); c.vx = Math.sin(at.h) * v0; c.vz = Math.cos(at.h) * v0; let o = '', turns = 0, box = null, first = 0;
  for (let k = 0; k < secs * 120; k++) {
    const t = k / 120; c.step(1 / 120, { steer: 0, throttle: 0, brake: 0, hand: 0, ...f(t) }); turns += c.yaw / 120 / 6.283; if (c.drifting && !first) first = t;
    if (t > secs - 3) { box ||= [c.x, c.x, c.z, c.z]; box = [Math.min(box[0], c.x), Math.max(box[1], c.x), Math.min(box[2], c.z), Math.max(box[3], c.z)]; }
    if (k % 60 === 59 && t < 5) o += ` ${c.speed.toFixed(0)}@${(c.slip * 57.3).toFixed(0)}`;
  }
  console.log(name.padEnd(26), 'slides at', first.toFixed(2) + 's', 'turns', Math.abs(turns).toFixed(1), 'last-3s footprint', (box[1] - box[0]).toFixed(1) + 'x' + (box[3] - box[2]).toFixed(1) + 'm', '| v@slip', o);
}
go('standstill, full lock', 0, 8, () => ({ steer: 1, throttle: 1 }));
go('standstill, left', 0, 8, () => ({ steer: -1, throttle: 1 }));
go('rolling 8, handbrake', 8, 8, t => ({ steer: 1, throttle: 1, hand: t < .4 ? 1 : 0 }));
go('fast 25, full lock', 25, 8, t => ({ steer: 1, throttle: 1, hand: t < .4 ? 1 : 0 }));
go('fast 25, 60% steer', 25, 5, t => ({ steer: .6, throttle: 1, hand: t < .4 ? 1 : 0 }));
go('donut then straighten', 0, 8, t => ({ steer: t < 5 ? 1 : 0, throttle: 1 }));
go('pull away, half steer', 0, 4, () => ({ steer: .5, throttle: 1 }));
go('grass standstill', 0, 8, () => ({ steer: 1, throttle: 1 }), { x: -212, z: 262, h: 0 });
