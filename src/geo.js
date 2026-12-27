import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const col = new THREE.Color();
// Triangle soup with flat normals, vertex colours and uvs. Everything in the game is made of this.
export class Builder {
  constructor() { this.p = []; this.u = []; this.c = []; }
  tri(a, b, c, color, ua = [0, 0], ub = [1, 0], uc = [0, 1]) {
    this.p.push(...a, ...b, ...c); this.u.push(...ua, ...ub, ...uc);
    col.set(color); for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b);
    return this;
  }
  quad(a, b, c, d, color, w = 1, h = 1) { // a..d counter-clockwise seen from outside
    this.tri(a, b, c, color, [0, 0], [w, 0], [w, h]); return this.tri(a, c, d, color, [0, 0], [w, h], [0, h]);
  }
  box(x, y, z, w, h, d, color, o = {}) { // y is the base
    const { a = 0, uw = 0, uh = 0, top = true, topColor = color, taper = 1 } = o, s = Math.sin(a), c = Math.cos(a);
    const P = (i, j, k) => { const q = j ? taper : 1, lx = i * w / 2 * q, lz = k * d / 2 * q; return [x + lx * c + lz * s, y + j * h, z - lx * s + lz * c]; };
    const U = (l, t) => t ? Math.max(1, Math.round(l / t)) : 1, vh = U(h, uh);
    this.quad(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), color, U(w, uw), vh);
    this.quad(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), color, U(w, uw), vh);
    this.quad(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), color, U(d, uw), vh);
    this.quad(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), color, U(d, uw), vh);
    if (top) this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), topColor);
    return this;
  }
  cone(x, y, z, r0, r1, h, n, color, capColor = color, rot = 0) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832 + rot, b = (i + 1) / n * 6.2832 + rot;
      const p = (t, r, yy) => [x + Math.sin(t) * r, yy, z + Math.cos(t) * r];
      if (r1 > 0) { this.quad(p(a, r0, y), p(b, r0, y), p(b, r1, y + h), p(a, r1, y + h), color); this.tri(p(a, r1, y + h), p(b, r1, y + h), [x, y + h, z], capColor); }
      else this.tri(p(a, r0, y), p(b, r0, y), [x, y + h, z], color, [0, 0], [1, 0], [.5, 1]);
    }
    return this;
  }
  loft(rings, color) { // rings back to front, each [z, [[x,y]...]] going anticlockwise seen from the front
    const n = rings[0][1].length, cf = typeof color === 'function' ? color : () => color, V = (r, i) => [r[1][i % n][0], r[1][i % n][1], r[0]];
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
      const A = rings[k], B = rings[k + 1]; this.quad(V(A, i), V(A, i + 1), V(B, i + 1), V(B, i), cf(k, i));
    }
    const f = rings[rings.length - 1], b = rings[0];
    for (let i = 1; i < n - 1; i++) { this.tri(V(f, 0), V(f, i), V(f, i + 1), cf(rings.length - 1, i)); this.tri(V(b, 0), V(b, i + 1), V(b, i), cf(-1, i)); }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); return g;
  }
}
// same shape, welded, for inverted-hull outlines
export function hull(g) {
  const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position.clone());
  const m = mergeVertices(h, .01); m.computeVertexNormals(); return m;
}
export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}

// ---- see-through hole so scenery never hides the car. (x,y in px, view depth, radius px)
export const hole = { value: new THREE.Vector4(0, 0, 1, 1) };
export function holey(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r); s.uniforms.uHole = hole;
    s.fragmentShader = 'uniform vec4 uHole;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float vd = 1. / gl_FragCoord.w;
        if (vd < uHole.z - 2.5) {
          float r = length(gl_FragCoord.xy - uHole.xy) / uHole.w;
          vec2 g = floor(mod(gl_FragCoord.xy, 4.)); float b = fract(dot(g, vec2(.5, .3125)) + mod(g.x * g.y, 3.) * .21);
          if (r < .7 + b * .5 || vd < 5. + b * 3.) discard;
        } }`);
  };
  mat.customProgramCacheKey = () => 'hole' + (prev ? prev.toString().length : 0);
  return mat;
}
export function outlineMat(color, px) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
    #ifdef USE_INSTANCING
      float od = -(viewMatrix * modelMatrix * instanceMatrix * vec4(transformed, 1.)).z;
    #else
      float od = -(modelViewMatrix * vec4(transformed, 1.)).z;
    #endif
    transformed += normal * ${px.toFixed(4)} * clamp(od, 4., 90.);
    #include <project_vertex>`); };
  return m;
}
