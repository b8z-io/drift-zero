import * as THREE from 'three';
import { roadH as terrainH } from './layout.js';

// ---------- tyre marks: one ring buffer, three materials ----------
export class Skids {
  constructor(n = 1800) {
    this.n = n; this.i = 0; this.last = [null, null];
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(n * 16).fill(1), 4).setUsage(THREE.DynamicDrawUsage);
    for (let i = 3; i < n * 16; i += 4) this.col.array[i] = 0;
    const idx = []; for (let i = 0; i < n; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', this.pos); this.geo.setAttribute('color', this.col); this.geo.setIndex(idx);
  }
  attach(look) {
    const s = look.skid, m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: s.color, opacity: s.opacity, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: s.glow ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -16 }));
    m.frustumCulled = false; m.renderOrder = 1; look.scene.add(m);
  }
  wheel(k, x, z, y, a) { // k: 0 left, 1 right
    const L = this.last[k];
    if (a <= .02) { this.last[k] = null; return; }
    if (!L) { this.last[k] = { x, z, y, a: 0, e: null }; return; }
    const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < .45) return;
    if (d > 6) { this.last[k] = null; return; }
    const w = .15, e = [x + dz / d * w, y, z - dx / d * w, x - dz / d * w, y, z + dx / d * w], s = L.e || [L.x + dz / d * w, L.y, L.z - dx / d * w, L.x - dz / d * w, L.y, L.z + dx / d * w];
    const i = this.i; this.pos.array.set(s, i * 12); this.pos.array.set(e, i * 12 + 6);
    const c = this.col.array; c[i * 16 + 3] = c[i * 16 + 7] = L.a; c[i * 16 + 11] = c[i * 16 + 15] = a;
    this.pos.addUpdateRange(i * 12, 12); this.col.addUpdateRange(i * 16, 16); this.pos.needsUpdate = this.col.needsUpdate = true;
    this.i = (i + 1) % this.n; this.last[k] = { x, z, y, a, e };
  }
  flushed() { this.pos.clearUpdateRanges(); this.col.clearUpdateRanges(); }
}

// ---------- smoke, dust, sparks ----------
const PAL = {
  smoke: [[.93, .92, .9], [1, 1, 1], [.1, .6, 1]], dust: [[.74, .62, .43], [.95, .8, .52], [1, .15, .65]], turf: [[.42, .4, .22], [.45, .72, .25], [.15, 1, .5]],
  glint: [[1, 1, 1], [1, 1, .85], [1, 1, 1]],
  splash: [[.75, .85, .88], [.75, .95, 1], [.1, .7, 1]],
  soot: [[.12, .12, .13], [.35, .3, .4], [.3, .3, .4]],
  spark: [[1, .75, .35], [1, .85, .1], [1, 1, 1]], bits: [[.8, .6, .35], [1, .4, .2], [1, .85, .1]],
};
export class Puffs {
  constructor(n = 420) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ t: 1, life: 1 }));
    this.geo = new THREE.BufferGeometry(); const A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(k, a); return a; };
    this.pos = A('position', 3); this.aux = A('aux', 3); this.col = A('tint', 3); this.scale = { value: 800 };
  }
  attach(look) {
    const m = new THREE.Points(this.geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: look.puff === 1, blending: look.puff === 2 ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uS: this.scale },
      vertexShader: 'attribute vec3 aux, tint; uniform float uS; varying vec3 vC; varying vec2 vA; void main(){ vC = tint; vA = aux.yz; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = aux.y <= 0. ? 0. : aux.x * uS / -p.z; }',
      fragmentShader: ['varying vec3 vC; varying vec2 vA; void main(){ vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; if (vA.x <= 0. || r > 1.) discard;',
        'float a = vA.x * (1. - smoothstep(.15, 1., r)); gl_FragColor = vec4(vC * (.8 + .25 * (.5 - q.y)), a * .55);',
        'float w = .86 + .07 * abs(sin(atan(q.y, q.x) * 3.5 + vA.y * 6.)) * 2.; if (r > w * min(1., vA.x * 2.2)) discard; float e = r / (w * min(1., vA.x * 2.2)); gl_FragColor = vec4(e > .86 ? vec3(.07,.03,.1) : (q.y > .1 ? vC * .8 : vC), 1.);',
        'vec2 b = abs(q) * 2.; float e = max(b.x, b.y); if (e > .7) discard; gl_FragColor = vec4(vC * (e > .5 ? .55 : .03) * vA.x, 1.);'].filter((_, i) => i === 0 || i === look.puff + 1).join('\n') + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.renderOrder = 3; look.scene.add(m); this.look = look;
  }
  add(kind, x, y, z, vx, vy, vz, size, life, grow = 1) { Object.assign(this.d[this.i], { kind, x, y, z, vx, vy, vz, size, life, grow, t: 0, r: Math.random(), hard: kind === 'spark' || kind === 'bits' }); this.i = (this.i + 1) % this.n; }
  burst(kind, x, y, z, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = Math.random() * v; this.add(kind, x, y, z, Math.sin(a) * s, Math.random() * v * .8 + 1, Math.cos(a) * s, .15 + Math.random() * .25, .35 + Math.random() * .5, 0); } }
  update(dt, style) {
    this.d.forEach((p, i) => {
      if (p.t >= p.life) { this.aux.array[i * 3 + 1] = 0; return; }
      p.t += dt; const k = p.t / p.life; if (p.hard) { p.vy -= 18 * dt; const g = terrainH(p.x, p.z) + .1; if (p.y < g) { p.y = g; p.vy *= -.4; } } else { const q = 1 - 2.2 * dt; p.vx *= q; p.vz *= q; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      this.pos.array.set([p.x, p.y, p.z], i * 3); this.aux.array.set([(p.size + p.grow * k) * (p.hard ? 1 : [1, .62, .3][style]), 1 - k, p.r], i * 3); this.col.array.set(PAL[p.kind][style], i * 3);
    });
    this.pos.needsUpdate = this.aux.needsUpdate = this.col.needsUpdate = true;
  }
}

// ---------- painted line on the road for training ----------
export class Guide {
  constructor() { this.geo = new THREE.BufferGeometry(); this.meshes = []; }
  attach(look) {
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: look.bloom ? .55 : .8, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }));
    m.frustumCulled = false; m.visible = false; look.scene.add(m); this.meshes.push(m);
  }
  set(pts) { // chevrons pointing the way: [x, z, colour]
    const pos = [], col = [], c = new THREE.Color(), show = !!pts && pts.length > 1; this.meshes.forEach(m => m.visible = show); if (!show) return;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x, z, k] = pts[i], [X, Z] = pts[i + 1], l = Math.hypot(X - x, Z - z) || 1, dx = (X - x) / l, dz = (Z - z) / l, y = terrainH(x, z) + .16, n = Math.max(1, Math.round(l / 2)); c.set(k);
      const P = (f, s) => pos.push(x + dx * f + dz * s, y, z + dz * f - dx * s), t = Math.min(1.1, l * .6);
      for (const s of [-1, 1]) { P(t, 0); P(t * .35, 0); P(-t * .15, s * .75); P(t, 0); P(-t * .15, s * .75); P(t * .5, s * .75); }
      for (let j = 0; j < 12; j++) col.push(c.r, c.g, c.b);
    }
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  }
}
