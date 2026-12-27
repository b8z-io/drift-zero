import * as THREE from 'three';
import { buildings, groundH, screens } from './layout.js';

// A small number of shared materials and bounded buffers, rather than per-frame meshes.
export class Showtime {
  constructor(looks) {
    this.show = { value: 0 }; this.time = { value: 0 }; this.energy = { value: 0 }; this.stage = 0; this.finale = 0; this.trailIndex = 0;
    this.groups = {}; this.ghosts = {}; this.facades = {}; this.markers = {};
    this.trailPos = new THREE.BufferAttribute(new Float32Array(160 * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this.trailGeo = new THREE.BufferGeometry(); this.trailGeo.setAttribute('position', this.trailPos); this.trailGeo.setDrawRange(0, 0);
    for (const look of Object.values(looks)) {
      const group = this.groups[look.name] = new THREE.Group(); look.scene.add(group);
      const mapped = this.facades[look.name] = [];
      const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
        uniforms: { t: this.time, energy: this.energy, show: this.show }, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 v; uniform float t,energy,show; void main(){float band=.5+.5*sin(v.x*18.+v.y*12.-t);vec3 c=mix(vec3(.03,.7,1.),vec3(.08,1.,.28),band);c=mix(c,vec3(.8,.08,1.),show*(.5+.5*sin(t*.22)));float grid=step(.16,fract(v.x*14.))*step(.2,fract(v.y*8.));gl_FragColor=vec4(c*(.4+energy*.5+show*.4),grid*(.22+.2*band));}' });
      // Buildings bordering the central car park: two mapped faces each.
      const chosen = buildings.filter(b => Math.hypot(b.x, b.z) < 100).slice(0, 8);
      chosen.forEach((b, i) => {
        const h = look.name === 'rally' ? 5.6 + Math.floor(b.k * 2.2) * 2.8 : look.name === 'cartoon' ? 3.5 * (2 + Math.floor(b.k * 6)) : 9 + Math.floor(b.k * 7) * 4;
        const face = new THREE.Group();
        for (const axis of [0, 1]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry((axis ? b.d : b.w) * .92, h * .8), material);
          m.position.set(axis ? b.x - Math.sign(b.x || 1) * (b.w / 2 + .025) : b.x, h * .47 + .2, axis ? b.z : b.z - Math.sign(b.z || 1) * (b.d / 2 + .025));
          m.rotation.y = axis ? -Math.sign(b.x || 1) * Math.PI / 2 : b.z > 0 ? Math.PI : 0; face.add(m);
        }
        face.userData.unlock = Math.floor(i / 2) + 1; group.add(face); mapped.push(face);
      });
      const ghostList = this.ghosts[look.name] = [];
      for (let i = 0; i < 3; i++) {
        const root = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: [0x50c8f0, 0x1ec350, 0xf99cff][i], transparent: true, opacity: .25 - i * .04, depthWrite: false, wireframe: true, toneMapped: false });
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, .65, 4.2), mat), cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, .6, 2.1), mat); body.position.y = .65; cab.position.set(0, 1.2, -.2); root.add(body, cab); group.add(root); ghostList.push(root); root.visible = false;
      }
      const marker = new THREE.Mesh(new THREE.RingGeometry(5.8, 6.4, 40), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); marker.rotation.x = -Math.PI / 2; marker.visible = false; group.add(marker); this.markers[look.name] = marker;
      if (look.name === 'neon') {
        this.trail = new THREE.LineSegments(this.trailGeo, new THREE.LineBasicMaterial({ color: 0x50c8f0, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); this.trail.frustumCulled = false; group.add(this.trail);
        this.rainPositions = new Float32Array(480 * 3); for (let i = 0; i < 480; i++) this.rainPositions.set([(Math.random() - .5) * 80, Math.random() * 30, (Math.random() - .5) * 80], i * 3);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3).setUsage(THREE.DynamicDrawUsage));
        this.rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xa8d9ff, size: .10, transparent: true, opacity: .45, depthWrite: false })); this.rain.frustumCulled = false; group.add(this.rain);
        // Stylised reflected light ribbons on the town's road surface, not expensive mirror rendering.
        this.reflections = new THREE.Group();
        for (const s of screens.filter(s => Math.abs(s.x) < 112 && Math.abs(s.z) < 112)) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w * .8, 16, 1, 1), material); m.rotation.x = -Math.PI / 2; m.rotation.z = -s.a; m.position.set(s.x + Math.sin(s.a) * 9, .17, s.z + Math.cos(s.a) * 9); this.reflections.add(m);
        }
        group.add(this.reflections);
      }
    }
    this.trailCount = 0; this.lastTrail = null;
  }
  unlock(count, total) { const old = this.stage; this.stage = Math.min(4, Math.floor(count / Math.max(1, total) * 4)); if (this.stage === 4 && old < 4) this.finale = 25; return this.stage > old; }
  pulse(reduced) { if (!reduced) this.energy.value = 1; }
  clearTrails() { this.lastTrail = null; this.trailCount = this.trailIndex = 0; this.trailGeo.setDrawRange(0, 0); }
  update(dt, car, look, prefs, target, samples, active, low) {
    this.time.value += prefs.motion ? 0 : dt * (this.finale > 0 ? 1.4 : .6); this.energy.value *= Math.exp(-dt * 3); this.finale = Math.max(0, this.finale - dt); this.show.value = this.finale > 0 ? 1 : 0; look.show.finale = this.finale > 0;
    for (const [name, facades] of Object.entries(this.facades)) for (const f of facades) f.visible = f.userData.unlock <= this.stage || this.finale > 0;
    const gs = this.ghosts[look.name]; gs.forEach((g, i) => { const s = samples[i]; g.visible = !!s && active && prefs.ghosts; if (s) { g.position.set(s.x, s.y + .1, s.z); g.rotation.y = s.h; } });
    const marker = this.markers[look.name]; marker.visible = !!target && active;
    if (target) marker.position.set(target.x, groundH(target.x, target.z) + .2, target.z);
    this.trail.visible = active && look.name === 'neon' && prefs.trails && !prefs.motion;
    if (this.trail.visible && car.speed > 10) {
      const p = { x: car.x, y: car.y + .7, z: car.z }, a = this.lastTrail;
      if (a && Math.hypot(p.x - a.x, p.z - a.z) < 5 && Math.hypot(p.x - a.x, p.z - a.z) > .25) {
        this.trailPos.array.set([a.x, a.y, a.z, p.x, p.y, p.z], this.trailIndex * 6); this.trailPos.needsUpdate = true; this.trailIndex = (this.trailIndex + 1) % 160; this.trailCount = Math.min(160, this.trailCount + 1); this.trailGeo.setDrawRange(0, this.trailCount * 2); this.lastTrail = p;
      } else if (!a || Math.hypot(p.x - a.x, p.z - a.z) >= 5) this.lastTrail = p;
      this.trail.material.opacity = Math.min(.65, car.speed / 65);
    } else this.lastTrail = null;
    this.rain.visible = look.name === 'neon' && prefs.rain && !prefs.motion && !low;
    this.reflections.visible = look.name === 'neon' && prefs.rain;
    if (this.rain.visible) { this.rain.position.set(car.x, car.y, car.z); for (let i = 0; i < 480; i++) { const p = i * 3 + 1; this.rainPositions[p] -= dt * 22; if (this.rainPositions[p] < 0) this.rainPositions[p] += 30; } this.rain.geometry.attributes.position.needsUpdate = true; }
  }
}
