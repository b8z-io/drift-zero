import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { Builder, hull, outlineMat } from './geo.js';

const GLASS = 0x141c26, BLACK = 0x15161a;
// ring helper: symmetric cross-section, lower width/height, waist, shoulder
const ring = (z, wb, yb, wm, ym, wt, yt) => [z, [[-wb, yb], [wb, yb], [wm, ym], [wt, yt], [-wt, yt], [-wm, ym]]];

export function carBody(kind, paint, accent = 0xffffff) {
  const b = new Builder();
  if (kind === 'rally') { // boxy 90s homologation special
    b.loft([ring(-2.02, .8, .42, .86, .7, .8, .98), ring(-1.75, .86, .3, .92, .68, .84, 1.04), ring(-.9, .88, .26, .93, .68, .84, 1.02), ring(.75, .88, .26, .93, .66, .84, .98), ring(1.7, .86, .28, .92, .62, .8, .86), ring(2.08, .76, .36, .84, .56, .72, .74)], paint);
    b.loft([ring(-1.72, .8, 1.0, .77, 1.12, .7, 1.14), ring(-1.3, .82, 1.0, .74, 1.3, .64, 1.5), ring(.1, .82, .96, .74, 1.3, .64, 1.52), ring(.95, .8, .92, .76, .96, .7, .97)], (k, i) => i === 3 && k === 1 ? paint : i === 0 ? BLACK : GLASS);
    for (const s of [-1, 1]) { b.box(s * .71, .98, -1.32, .09, .5, .12, paint, { taper: .9 }); b.box(s * .71, .98, -.5, .1, .5, .1, paint, { taper: .92 }); b.box(s * .7, .96, .12, .09, .53, .09, paint, { taper: .92 }); }
    b.box(0, 1.52, -.55, .5, .1, .5, BLACK, { taper: .8 });           // roof scoop
    for (const s of [-1, 1]) b.box(s * .6, 1.04, -1.86, .06, .36, .3, paint);
    b.box(0, 1.38, -1.92, 1.66, .06, .42, paint); b.box(0, 1.43, -2.1, 1.66, .07, .05, accent); // the wing
    b.box(0, .985, 1.2, .3, .03, 1.0, accent); b.box(0, 1.515, -.1, .3, .03, .45, accent); b.box(0, 1.0, 1.05, .7, .06, .35, BLACK);
    for (const s of [-1, 1]) { b.box(s * .935, .42, -.1, .03, .16, 1.7, accent); b.box(s * .945, .62, -.15, .02, .34, .62, 0xf4f4f0); b.box(s * .955, .68, -.15, .015, .22, .1, BLACK); }
    for (const x of [-.48, -.16, .16, .48]) { b.box(x, .74, 2.02, .27, .27, .12, BLACK); b.box(x, .765, 2.09, .21, .21, .03, 0xfff3c0); }
    b.box(0, .2, -2.02, 1.3, .22, .1, BLACK);
    for (const s of [-1, 1]) b.box(s * .86, .02, -1.72, .26, .3, .03, 0xb3202a); // mud flaps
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

export function makeCar(kind, mats) { // mats: {body, line}
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = { rally: 0x1746b8, cartoon: 0xff4a1c, neon: 0x090618 }[kind], accent = { rally: 0xffcf1a, cartoon: 0xfff4e0, neon: 0 }[kind];
  const g = carBody(kind, paint, accent), wg = wheelGeo(kind);
  const mesh = new THREE.Mesh(g, mats.body); mesh.castShadow = true; body.add(mesh);
  if (kind === 'cartoon') body.add(new THREE.Mesh(hull(g), outlineMat(0x120818, .0028)));
  if (kind === 'neon') body.add(edgesOf(g, 24, mats.line));
  // lights
  const lampGeo = new THREE.BoxGeometry(kind === 'neon' ? .62 : .4, kind === 'neon' ? .07 : .17, .06), tail = new THREE.MeshBasicMaterial({ color: 0x8a0d12, fog: false });
  const yz = { rally: [.82, -2.02], cartoon: [.8, -2.29], neon: [.74, -2.24] }[kind];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(lampGeo, tail); m.position.set(s * (kind === 'neon' ? .42 : .56), yz[0], yz[1]); body.add(m); }
  const wheels = [], [wx, zf, zr] = WB[kind];
  for (const [x, z] of [[wx, zf], [-wx, zf], [wx, zr], [-wx, zr]]) {
    const pivot = new THREE.Group(), spin = new THREE.Mesh(wg, mats.body); spin.castShadow = true; pivot.position.set(x, .36, z); if (x < 0) spin.scale.x = -1;
    pivot.add(spin); if (kind === 'neon') spin.add(edgesOf(wg, 40, mats.line2)); if (kind === 'cartoon') pivot.add(new THREE.Mesh(hull(wg), outlineMat(0x120818, .0022)));
    root.add(pivot); wheels.push({ pivot, spin, front: z > 0 });
  }
  let roll = 0;
  return {
    root,
    update(c, dt) {
      root.position.set(c.x, c.y + .1, c.z);
      root.rotation.set(c.slopeP + (c.grounded ? 0 : c.pitch * .6), c.h, c.slopeR, 'YXZ');
      body.rotation.set(c.pitch, 0, c.roll); body.position.y = Math.abs(c.roll) * .25;
      roll += (c.hand && c.grounded ? 0 : c.vf) * dt / .36;
      const steer = -c.steer * .58 * (c.drifting ? .3 : 1) + (c.drifting ? Math.max(-.42, Math.min(.42, c.slip * .6)) : 0);
      for (const w of wheels) { w.spin.rotation.x = roll + (!w.front && c.drifting ? roll * .4 : 0); if (w.front) w.pivot.rotation.y = steer; }
      tail.color.set(c.brake || c.hand ? (kind === 'neon' ? 0xff2050 : 0xff2a22) : (kind === 'neon' ? 0x90103a : 0x7a0d12));
    },
  };
}
