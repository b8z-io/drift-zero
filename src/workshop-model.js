import { DRIVERS } from './drivers.js';
import { SHAPES, FACES } from './shapes.js';
import { validateSpec } from './workshop-spec.js';

// Reuse the coachbuilder, with bounded proportions and a fixed set of cosmetic parts.
// The LLM supplies a design brief, never JavaScript, shaders or unbounded meshes.
// In Neon the paint is the light, so a near-black car gets a pale outline instead of vanishing
const glow = c => { const v = parseInt(c.slice(1), 16); return Math.max(v >> 16, v >> 8 & 255, v & 255) < 70 ? 0xc8d4ec : v; };
export function registerCar(id, raw) {
  if (!/^custom-[a-z0-9-]{1,60}$/.test(id)) throw new Error('Invalid custom car identifier.');
  const d = validateSpec(raw), base = { hatchback: 'luke', saloon: 'andyk', estate: 'dan', suv: 'andy', coupe: 'andyk', van: 'tim' }[d.body];
  const s = SHAPES[base], z = d.length / s.L, h = d.height / Math.max(...s.cab.map(p => p[1]));
  SHAPES[id] = { ...s, L: d.length, W: d.width, zf: s.zf * z, zr: s.zr * z,
    top: s.top.map(([a, b]) => [a * z, b]), cab: s.cab.map(([a, b]) => [a * z, Math.max(1.03, b * h)]),
    dlo: s.dlo.map(([a, b]) => [a * z, b]), pil: s.pil.map(([a, b]) => [a * z, b]),
    rails: d.roofRack ? 0xc9cdd3 : undefined,
  };
  FACES[id] = (k, rect, wide) => {
    const w = d.width * .4;
    k.front(wide(w * .5, .42, .66), 0x15161a, { one: true });
    k.front(rect(w * .65, w, .7, .82), 0xf4f8ff);
    k.lamp(rect(w * .55, w, .82, .98)); k.back(wide(w, .32, .43), 0x15161a, { one: true });
    if (d.spoiler) { for (const g of [-1, 1]) k.b.box(g * w * .65, k.R - .1, -k.H + .5, .06, .3, .16, k.ink(0x15161a)); k.b.box(0, k.R + .18, -k.H + .5, w * 1.9, .07, .38, k.P); }
    if (d.roofRack) for (const a of [-.7, .1]) k.b.box(0, k.R + .08, a, d.width * .8, .06, .1, k.ink(0xc9cdd3));
  };
  DRIVERS[id] = { name: d.name, car: d.car, note: d.note, plate: d.plate, paint: parseInt(d.colour.slice(1), 16), neon: glow(d.colour), pow: d.pow, grip: d.grip, top: d.top, sound: d.sound, soft: d.body === 'van' ? 1.7 : d.body === 'suv' ? 1.3 : .9, custom: true };
  return d;
}
