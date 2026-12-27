import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Car, Score, SPAWN } from './physics.js';
import { groundH, roads, stunts, screens, inShed, DRIVEIN } from './layout.js';
import { playMedia } from './media.js';
import { rally, cartoon, neon } from './looks.js';
import { hole } from './geo.js';
import { Skids, Puffs, Guide } from './fx.js';
import { DRIVERS, HOUSE, parked } from './drivers.js';
import { Trainer, LESSONS } from './training.js';
import { Sound } from './audio.js';
import { makeInput } from './input.js';

const $ = id => document.getElementById(id), ORDER = ['rally', 'cartoon', 'neon'];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('dz-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('dz-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const canvas = $('game'), wipe = $('wipe');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(50, 1, 1, 620);

await Promise.all(['Barlow', 'Bangers', 'Oxanium'].map(f => document.fonts.load(`40px ${f}`).catch(() => 0)));
const car = new Car(), score = new Score(store.get('best', 0)), sound = new Sound(), skids = new Skids(), puffs = new Puffs(), guide = new Guide(), coach = new Trainer(car);
const looks = { rally: rally(car.props), cartoon: cartoon(car.props), neon: neon(car.props) };
for (const k of ORDER) { skids.attach(looks[k]); puffs.attach(looks[k]); guide.attach(looks[k]); }
let look = looks[store.get('look', 'rally')] || looks.rally, who = store.get('who', null); if (!DRIVERS[who]) who = null;
function setCar(id) { who = DRIVERS[id] ? id : null; for (const k of ORDER) looks[k].cars.use(who); car.spec = DRIVERS[who] || { pow: 1, grip: 1, top: 1 }; sound.setCar(car.spec.sound); store.set('who', who); showCar(); }
function showCar() {
  const d = DRIVERS[who], h = HOUSE[look.name]; document.querySelectorAll('[data-car]').forEach(b => b.setAttribute('aria-pressed', b.dataset.car === (who || 'house')));
  $('carname').textContent = d ? `${d.name}’s ${d.car}` : h.name === '7thSense' ? '7thSense rally car' : h.car; $('carnote').textContent = d ? d.note : HOUSE.note; $('housecar').textContent = h.name === '7thSense' ? '7thSense' : 'House';
}

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const rp = new RenderPass(looks.neon.scene, camera), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .38, .2); composer.addPass(rp); composer.addPass(bloom); composer.addPass(new OutputPass());

let W = 0, H = 0, quality = Math.min(devicePixelRatio || 1, 2);
function resize() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(quality); renderer.setSize(W, H, false); composer.setPixelRatio(quality); composer.setSize(W, H);
  bloom.setSize(W * quality * .6, H * quality * .6);
  camera.aspect = W / H; const hf = 52 * Math.PI / 180; // keep a sane width of view on tall screens
  camera.fov = Math.min(74, Math.max(W / H > 1.7 ? 42 : 48, 2 * Math.atan(Math.tan(hf / 2) / camera.aspect) * 180 / Math.PI)); camera.updateProjectionMatrix();
  puffs.scale.value = H * quality / 2 / Math.tan(camera.fov * Math.PI / 360);
}
addEventListener('resize', resize); resize();

// ---------- camera: three-quarters rear, looking down ----------
const cam = { a: 0, d: 13, h: 10.5, x: 0, y: 0, z: 0, shake: 0, up: 0 }, V = new THREE.Vector3();
function moveCam(dt, snap) {
  const v = car.speed, back = car.vf < -1, dir = v > 4 && !back ? Math.atan2(car.vx, car.vz) : car.h;
  const mix = car.drifting ? .35 : .5; let want = dir + Math.atan2(Math.sin(car.h - dir), Math.cos(car.h - dir)) * mix;
  const k = snap ? 1 : 1 - Math.exp(-dt * (car.drifting ? .5 + 2.5 * Math.min(1, Math.max(0, (v - 7) / 6)) : 3.8)); cam.a += Math.atan2(Math.sin(want - cam.a), Math.cos(want - cam.a)) * k;
  const p = snap ? 1 : 1 - Math.exp(-dt * 2.2), f = Math.min(1, v / 40); cam.d += (11.5 + f * 4.5 - cam.d) * p; cam.h += (9.4 + f * 3.2 - cam.h) * p;
  const q = snap ? 1 : 1 - Math.exp(-dt * 9); cam.y += (car.y - cam.y) * q; cam.shake *= Math.exp(-dt * 7);
  // near something worth looking up at, drop the camera and lift its chin
  let up = !playing || training ? 0 : slowmo > 0 ? .9 : inShed(car.x, car.z) ? .62 : 0;
  if (playing && !training) for (const q of screens) { // facing one, and it's facing us
    const dx = q.x - car.x, dz = q.z - car.z, d = Math.hypot(dx, dz) || 1, R = q.big ? 85 : 42; if (d > R) continue;
    const see = (dx * Math.sin(cam.a) + dz * Math.cos(cam.a)) / d, front = -(dx * Math.sin(q.a) + dz * Math.cos(q.a)) / d; if (see > .55 && front > .2) up = Math.max(up, Math.min(1, (see - .55) * 4) * Math.min(1, (R - d) / 12) * (q.big ? 1 : .8));
  }
  cam.up += (up - cam.up) * (snap ? 1 : 1 - Math.exp(-dt * 2.4));
  const s = Math.sin(cam.a), c = Math.cos(cam.a), j = () => (Math.random() - .5) * cam.shake, cx = car.x - s * cam.d, cz = car.z - c * cam.d;
  camera.position.set(cx + j(), Math.max(cam.y + cam.h * (1 - .48 * cam.up), groundH(cx, cz, car.y + 3) + 2.4 + 1.6 * (1 - cam.up)) + j(), cz + j());
  const ahead = 3.2 + f * 3.5; const m = playing ? 0 : 1, side = m * Math.min(4.2, 3.4 * camera.aspect), ah = m ? -2.4 : ahead + cam.up * 7;
  camera.lookAt(car.x + s * ah + c * side, cam.y + .6 + cam.up * 2.6, car.z + c * ah - s * side);
  camera.updateMatrixWorld(); V.set(car.x, car.y + .8, car.z).applyMatrix4(camera.matrixWorldInverse); const depth = -V.z; V.applyMatrix4(camera.projectionMatrix);
  const pr = renderer.getPixelRatio(); hole.value.set((V.x * .5 + .5) * W * pr, (V.y * .5 + .5) * H * pr, depth, puffs.scale.value * 5.2 / depth);
}

function render() {
  renderer.toneMapping = look.tone; renderer.toneMappingExposure = look.exposure;
  if (look.bloom) composer.render(); else { renderer.setRenderTarget(null); renderer.render(look.scene, camera); }
}

// ---------- mode switch: freeze the old frame, wipe it off the new one ----------
const wc = wipe.getContext('2d');
function setLook(n, instant) {
  if (!instant) {
    render(); wipe.width = canvas.width; wipe.height = canvas.height; wc.drawImage(canvas, 0, 0);
    wipe.getAnimations().forEach(a => a.cancel()); wipe.style.display = 'block';
    wipe.animate([{ clipPath: 'polygon(0 0,130% 0,100% 100%,0 100%)' }, { clipPath: 'polygon(0 0,0 0,-30% 100%,0 100%)' }], { duration: 480, easing: 'cubic-bezier(.6,0,.3,1)' }).onfinish = () => wipe.style.display = 'none';
    sound.flip(n); navigator.vibrate?.(18);
  }
  look = looks[n]; showCar(); document.body.dataset.look = n; sound.setLook(n); store.set('look', n);
  document.querySelector('meta[name=theme-color]').content = { rally: '#c9c3b0', cartoon: '#ff9d7a', neon: '#0a0320' }[n];
}
const next = () => setLook(ORDER[(ORDER.indexOf(look.name) + 1) % 3]);

// ---------- hud ----------
const hud = { spd: $('spd'), total: $('total'), best: $('best'), run: $('run'), pts: $('pts'), mul: $('mul'), bar: $('bar'), say: $('say') }, last = {};
const put = (k, v) => { if (last[k] !== v) { last[k] = v; hud[k].textContent = v; } }, fmt = n => n.toLocaleString('en-GB');
let sayT; const say = (t, cls = '') => { hud.say.textContent = t; hud.say.className = cls; void hud.say.offsetWidth; hud.say.classList.add('pop'); clearTimeout(sayT); sayT = setTimeout(() => hud.say.className = '', 1500); };
const PRAISE = { rally: ['TIDY', 'SIDEWAYS', 'FLAT OUT', 'PROPER JOB'], cartoon: ['NICE ONE!', 'WALLOP!', 'FILTHY!', 'ABSOLUTE SCENES!'], neon: ['CLEAN', 'VECTORED', 'OVERDRIVE', 'TRANSCENDENT'] };
const NAMES = { cone: 'CONE', barrel: 'BARREL', crate: 'SERVER DOWN', tyre: 'TYRES', bin: 'BIN', bale: 'BALE', lamp: 'LAMP POST', car: '' };

const WET = ['WARRANTY VOID', 'GONE SWIMMING', 'THAT’S A FORD', 'IP67, IS IT?', 'WET CELL'];
const inp = makeInput({ pad: $('pad'), knob: $('knob'), track: $('track'), pedals: $('pedals') });
let playing = false, training = false, lastHit = 0, rate = 0, pacc = 0;
const auto = { steer: 0, throttle: 0, brake: 0, hand: 0 };
function attract(t) { auto.throttle = car.speed < 15 ? 1 : .55; auto.steer = car.drifting ? .72 : .9; auto.hand = !car.drifting && car.speed > 9 ? 1 : 0; return auto; }

function events(now) {
  for (const e of car.events) {
    if (e.t === 'crash' && now - lastHit > 250) {
      lastHit = now; sound.hit(e.f); cam.shake = Math.min(1.6, e.f * .06); if (playing) navigator.vibrate?.(Math.min(80, e.f * 4)); if (e.x) puffs.burst('spark', e.x, car.y + .6, e.z, Math.min(26, 6 + e.f | 0), 9);
      if (training && e.f > 5) coach.touched();
      if (e.f > 7 && playing) { const lost = score.bust(); if (lost > 100) say(`${car.spec.bust || 'BINNED IT'} −${fmt(lost)}`, 'bad'); }
    } else if (e.t === 'smash') {
      sound.hit(e.f * .6); puffs.burst('bits', e.x, car.y + .5, e.z, 12, 8); cam.shake = Math.max(cam.shake, e.f * .02);
      if (training) coach.touched();
      if (e.first && playing && !training) { score.bonus(e.type === 'car' ? 200 : 50); if (!score.active) say(`${e.type === 'car' ? DRIVERS[parked(e.c)].name.toUpperCase() + '’S ' + DRIVERS[parked(e.c)].car.split(' ').slice(1).join(' ').toUpperCase() : NAMES[e.type]} +${e.type === 'car' ? 200 : 50}`); }
    } else if (e.t === 'splash') {
      sound.hit(8 + e.f * .4); cam.shake = Math.max(cam.shake, .6); puffs.burst('splash', car.x, -2.6, car.z, 26, 9); if (playing) { score.bust(); say(WET[Math.random() * WET.length | 0], 'bad'); }
    } else if (e.t === 'land') {
      if (e.air > .45 && playing && !training) { const n = Math.round(e.air * 30) * 10; score.bonus(n); say(`AIR ${e.air.toFixed(1)}s +${n}`); }
      if (e.air > .15) { sound.hit(e.f * .8); cam.shake = Math.min(.9, e.f * .06); for (let i = 0; i < 10; i++) puffs.add(car.surface === 'tarmac' ? 'smoke' : 'dust', car.x, car.y + .2, car.z, (Math.random() - .5) * 9, 1, (Math.random() - .5) * 9, .8, .6, 1.6); }
    }
  }
  car.events.length = 0;
}
// ---------- stunts: gaps, orbits and things to fly over ----------
let slowmo = 0, zone = ''; const st8 = stunts.map(() => ({ a: null, sum: 0, cool: 0, done: false }));
function stunt(i, n) { const s = stunts[i], q = st8[i], first = !q.done; q.done = true; q.cool = 5; slowmo = s.big || s.t === 'gate' ? .9 : .5; score.bonus(first ? n * 2 : n); sound.bank(first); navigator.vibrate?.([15, 30, 15]); const left = st8.filter(k => !k.done).length; say(`${s.n} +${fmt(first ? n * 2 : n)}`, 'good'); if (first) { clearTimeout(tally); tally = setTimeout(() => playing && say(left ? `${stunts.length - left}/${stunts.length} STUNTS` : 'FULL SEND. ALL OF THEM.', 'good'), 1600); } }
let tally, px = 0, pz = 0;
function runStunts(dt) {
  const { x, z } = car; stunts.forEach((s, i) => {
    const q = st8[i]; q.cool -= dt; if (q.cool > 0) { q.a = null; q.sum = 0; return; }
    if (s.t === 'gate') { const vert = s.x0 === s.x1, k = vert ? (px - s.x0) * (x - s.x0) < 0 && z > s.z0 && z < s.z1 : (pz - s.z0) * (z - s.z0) < 0 && x > s.x0 && x < s.x1; if (k && Math.abs(x - px) + Math.abs(z - pz) < 4 && (s.any ? car.speed > 12 : car.drifting && Math.abs(car.slip) > .2)) stunt(i, s.any ? 400 : 500); }
    else if (s.t === 'hop') { // over it counts for nothing until you've landed on something dry
      if (!car.grounded && car.speed > 9 && Math.hypot(x - s.x, z - s.z) < s.r) { if (!q.over && s.big) slowmo = .6; q.over = true; q.vx = car.vx; q.vz = car.vz; }
      else if (q.over && car.grounded) { q.over = false; if (car.surface !== 'water' && (x - s.x) * q.vx + (z - s.z) * q.vz > 0 && car.speed > 6) stunt(i, s.big ? 1000 : 600); }
    }
    else { const d = Math.hypot(x - s.x, z - s.z); if (d < s.r && car.drifting && car.grounded) { const a = Math.atan2(x - s.x, z - s.z); if (q.a !== null) q.sum += Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)); q.a = a; q.lost = 0; if (Math.abs(q.sum) > 6.283) stunt(i, 500); } else if ((q.lost = (q.lost || 0) + dt) > .8) { q.a = null; q.sum = 0; } }
  }); px = x; pz = z;
  const now = inShed(x, z) || (x > -184 && x < -110 && z > -124 && z < -86) ? 'GYMKHANA' : Math.hypot(x - DRIVEIN.x, z - DRIVEIN.z) < DRIVEIN.r ? 'NOW SHOWING' : ''; if (now && now !== zone && !score.active) say(now); zone = now;
}
function tyres(dt) {
  const s = Math.sin(car.h), c = Math.cos(car.h), sl = Math.abs(car.slip), hard = car.grounded && ((car.speed > 2.5 && sl > .16) || (car.hand && car.speed > 3) || (car.brake && car.vf > 8) || (car.throttle && car.vf > -.5 && car.vf < 5));
  const track = car.surface !== 'tarmac' && car.grounded && car.speed > 3, a = hard ? Math.min(1, .45 + sl) : track && look.name === 'rally' ? .22 : 0;
  for (const k of [0, 1]) { const o = k ? -.8 : .8, x = car.x - s * 1.3 + c * o, z = car.z - c * 1.3 - s * o; skids.wheel(k, x, z, groundH(x, z, car.y + 1) + .13, car.surface === 'water' ? 0 : a); }
  pacc += dt * (hard ? 26 + car.speed : track ? car.speed * .8 : 0); const kind = car.surface === 'water' ? 'splash' : car.surface === 'tarmac' ? 'smoke' : car.surface === 'track' ? (look.name === 'cartoon' ? 'smoke' : 'dust') : 'turf';
  while (pacc > 1) { pacc--; const o = Math.random() < .5 ? .8 : -.8, x = car.x - s * 1.4 + c * o, z = car.z - c * 1.4 - s * o; puffs.add(kind, x, car.y + .3, z, car.vx * .25 + (Math.random() - .5) * 2, .8 + Math.random() * 1.4, car.vz * .25 + (Math.random() - .5) * 2, .6 + Math.random() * .5, .5 + Math.random() * .6, hard ? 2.6 : 1.3); }
}

// ---------- training ----------
const HOLD = { steer: 0, throttle: 0, brake: 1, hand: 1 }, peds = [['gas', 'throttle'], ['brake', 'brake'], ['hand', 'hand']].map(([k, f]) => [document.querySelector(`[data-k=${k}]`), f]);
let nextT, cueWas = '';
function startLesson(i, demo = false) {
  clearTimeout(nextT); coach.begin(i, demo); const L = coach.lesson; guide.set(L.line); cam.a = L.start.h; moveCam(0, true); skids.last = [null, null]; acc = 0;
  $('ltitle').textContent = `${i + 1}/${LESSONS.length} ${L.title}`; $('lsay').textContent = demo ? 'Watch the controls. Your turn next.' : L.say; $('gauge').hidden = !L.gauge; document.body.classList.toggle('demo', demo);
  if (L.gauge) { $('zone').style.left = L.gauge[0] / .9 + '%'; $('zone').style.width = (L.gauge[1] - L.gauge[0]) / .9 + '%'; }
}
function lessonOver(r) {
  const i = coach.i, demo = coach.demo; clearTimeout(nextT);
  if (r === 'pass') { if (demo) { say('YOUR GO', 'good'); nextT = setTimeout(() => startLesson(i), 1100); return; } say('PASSED', 'good'); sound.bank(true); navigator.vibrate?.([20, 40, 20]); $('lsay').textContent = coach.lesson.done; store.set('lesson', i + 1); nextT = setTimeout(() => i + 1 < LESSONS.length ? startLesson(i + 1) : toMenu(), i + 1 < LESSONS.length ? 2200 : 3500); }
  else { say(demo ? 'EVEN I DO THAT' : 'AGAIN', 'bad'); $('lsay').textContent = r; nextT = setTimeout(() => startLesson(i, demo), 2400); }
}
const leaveTraining = () => { if (!training) return; training = false; clearTimeout(nextT); coach.end(); guide.set(null); document.body.classList.remove('training', 'demo'); peds.forEach(([b]) => b.classList.remove('want', 'drop', 'demo')); };
function toMenu() { leaveTraining(); inp.release(); playing = false; score.clear(); document.body.classList.remove('playing'); car.reset({ x: -212, z: 188, h: 1.57 }); cam.a = 1.57; moveCam(0, true); }
function drawCoach(mine) { // pulse what you should press, strike what you shouldn't
  const h = coach.hint, live = coach.wait === 0;
  for (const [b, f] of peds) { b.classList.toggle('want', live && !coach.demo && !!h[f] && !mine[f]); b.classList.toggle('drop', live && !coach.demo && !h[f] && !!mine[f] && (f !== 'throttle' || !!h.brake || /LIFT/.test(h.cue))); b.classList.toggle('demo', live && coach.demo && !!h[f]); }
  $('ghost').style.transform = `translate(calc(-50% + ${(live ? h.steer : 0) * inp.range()}px),-50%)`;
  const cue = live ? h.cue : ''; if (cue !== cueWas) { cueWas = cue; $('cue').textContent = cue; }
  $('lbar').style.transform = `scaleX(${coach.progress})`; if (coach.lesson.gauge) $('needle').style.left = Math.min(100, Math.abs(car.slip) * 57.3 / .9) + '%';
}

// ---------- loop: fixed 120 Hz physics, whatever-you've-got rendering ----------
let prev = performance.now(), acc = 0, ft = 16, slow = 0, frames = 0, freeze = false;
function tick(dt, now) {
  const mine = playing ? inp.read(dt) : attract(now); acc = Math.min(acc + dt * (training ? coach.slow : slowmo > 0 ? .3 : 1), .1); slowmo -= dt;
  while (acc >= 1 / 120) {
    acc -= 1 / 120; const i = training && coach.demo ? coach.hint : mine;
    if (training) { const r = coach.step(1 / 120); if (r) lessonOver(r); }
    car.step(1 / 120, coach.wait > 0 && training ? HOLD : i);
    if (playing && !training) { const r = score.update(1 / 120, car, say); if (r && r.banked >= 50) { const p = PRAISE[look.name][r.banked > 8000 ? 3 : r.banked > 3000 ? 2 : r.banked > 900 ? 1 : 0]; say(r.record && r.banked > 500 ? `NEW BEST ${fmt(r.banked)}` : `${p} +${fmt(r.banked)}`, 'good'); sound.bank(r.record); store.set('best', score.best); } }
  }
  events(now); if (playing && !training) runStunts(dt); tyres(dt); puffs.update(dt, look.puff); if (training) drawCoach(mine);
  if (car.spec.smoke && Math.random() < dt * (4 + car.throttle * 14)) { const s = Math.sin(car.h), c = Math.cos(car.h); puffs.add('soot', car.x - s * 2.3 - c * .5, car.y + .4, car.z - c * 2.3 + s * .5, car.vx * .4, .7, car.vz * .4, .35, .9, 1.3); }
  if (car.spec.shine && Math.random() < dt * 5) puffs.add('glint', car.x + (Math.random() - .5) * 2.4, car.y + 1 + Math.random() * .6, car.z + (Math.random() - .5) * 2.4, car.vx, .2, car.vz, .5, .3, -.4);
  look.cars.car.update(car, dt); look.props(); look.sun(car.x, car.y, car.z); look.tick?.(now / 1000, car); moveCam(dt); sound.update(car, !playing);
  if ((frames++ & 3) === 0) { put('spd', Math.round(car.speed * 2.9)); put('total', fmt(score.total)); put('best', fmt(score.best)); }
  hud.run.classList.toggle('on', score.active && score.run > 15); if (score.active) { put('pts', fmt(Math.round(score.run))); put('mul', '×' + score.mult); hud.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, score.grace / 1.3))})`; }
}
function frame(now) {
  requestAnimationFrame(frame); if (freeze) return;
  const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (document.hidden) return;
  tick(dt, now); playMedia(now / 1000, car, look, renderer); render(); skids.flushed();
  // drop resolution if the GPU is sweating; never below 1
  ft += (dt * 1000 - ft) * .05; slow = playing && ft > 21 ? slow + dt : 0; if (slow > 2 && quality > 1) { quality = Math.max(1, quality - .25); slow = 0; ft = 16; resize(); }
}

// ---------- buttons ----------
const full = () => { const d = document, e = d.documentElement; if (d.fullscreenElement) return; e.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => 0); };
let lock; const awake = () => navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => 0);
const respawn = () => { if (training) { startLesson(coach.i); return; } let p = SPAWN, best = 1e9; if (playing) roads.forEach(r => r.pts.forEach((q, i) => { const d = Math.hypot(q[0] - car.x, q[1] - car.z), n = r.pts[(i + 1) % r.pts.length]; if (d < best && i < r.pts.length - 1) { best = d; p = { x: q[0], z: q[1], h: Math.atan2(n[0] - q[0], n[1] - q[1]) }; } })); if (Math.max(Math.abs(car.x), Math.abs(car.z)) < 112) p = SPAWN; car.reset(p); score.clear(); skids.last = [null, null]; moveCam(0, true); cam.a = p.h; };
// 'click' only fires for the first finger down, so in-game buttons listen for the press itself.
const tap = (id, f, ev = 'pointerdown') => { const b = $(id); b.addEventListener(ev, e => { e.preventDefault(); f(); }); b.addEventListener('click', e => { if (e.detail === 0) f(); b.blur(); }); };
for (const [id, f] of [['ldemo', () => startLesson(coach.i, !coach.demo)], ['lskip', () => coach.i + 1 < LESSONS.length ? startLesson(coach.i + 1) : toMenu()], ['lback', () => startLesson(Math.max(0, coach.i - 1))]]) tap(id, f);
tap('mode', next); tap('reset', respawn); tap('menubtn', toMenu, 'pointerup');
const setMute = m => { sound.mute(m); $('mute').classList.toggle('off', m); $('mute').setAttribute('aria-pressed', m); store.set('mute', m); }; tap('mute', () => setMute(!sound.muted)); setMute(store.get('mute', false));
const enter = () => { full(); sound.start(); awake(); playing = true; document.body.classList.add('playing'); };
$('train').addEventListener('click', () => { enter(); training = true; document.body.classList.add('training'); const d = store.get('lesson', 0); startLesson(d < LESSONS.length ? d : 0); });
$('go').addEventListener('click', () => { leaveTraining(); enter(); car.reset(); car.props.forEach(p => car.resetProp(p)); score.clear(); score.total = 0; st8.forEach(q => q.done = false); cam.a = SPAWN.h; moveCam(0, true); });
document.querySelectorAll('[data-car]').forEach(b => b.addEventListener('click', () => setCar(b.dataset.car)));
document.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { if (b.dataset.pick !== look.name) setLook(b.dataset.pick); }));
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyM') next(); if (e.code === 'KeyR') respawn(); if (e.code === 'Enter' && !playing) $('go').click(); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => inp.release());
document.addEventListener('visibilitychange', () => { if (document.hidden) { inp.release(); sound.ctx?.suspend(); } else { prev = performance.now(); if (playing) { sound.ctx?.resume(); awake(); } } });
if (document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => 0);

// warm every look up now so the first tap on MODE doesn't hitch
setCar(who); const first = look.name; car.reset({ x: -212, z: 188, h: 1.57 }); cam.a = 1.57; moveCam(0, true);
for (const n of ORDER) { setLook(n, true); look.cars.car.update(car, .01); look.props(); look.tick?.(0, car); look.sun(car.x, car.y, car.z); render(); } setLook(first, true);
document.body.classList.add('ready');
window.dz = { st8, media: () => playMedia(performance.now() / 1000, car, look, renderer), moveCam, shot(x, y, z) { camera.position.set(car.x + x, car.y + y, car.z + z); camera.lookAt(car.x, car.y + .7, car.z); camera.updateMatrixWorld(); render(); }, coach, setCar, startLesson, car, score, looks, setLook, tick, render, renderer, inp, cam, get look() { return look; }, set freeze(v) { freeze = v; } };
requestAnimationFrame(t => { prev = t; frame(t); });
