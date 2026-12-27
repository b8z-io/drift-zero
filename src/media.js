// What's on the screens: a very bad film, a brand reel, some abstract art, and you, live.
import * as THREE from 'three';
import { LOGO } from './brand.js';
import { hole } from './geo.js';

const W = 512, H = 288, F = (n, f = 'Barlow') => `${n}px ${f}`;
export function drawLogo(c, x, y, w, name = '#fff', seven = false) { // full colour on black or white only
  const box = seven ? 280.4 : LOGO.w, k = w / box; c.save(); c.translate(x, y); c.scale(k, k);
  for (const [p, f] of [['blue', '#50C8F0'], ['green', '#1EC350'], ['name', name]]) { if (seven && p === 'name') continue; c.fillStyle = f; c.fill(new Path2D(LOGO[p])); } c.restore();
}
const text = (c, t, x, y, n, col, al = 'center') => { c.font = F(n); c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
const tau = Math.PI * 2;

// ---- ATTACK OF THE 50-FOOT CONE (1977, colour, 48 seconds, no stars)
function cone(c, x, y, s, t) {
  const w = Math.sin(t * 5) * .06; c.save(); c.translate(x, y); c.rotate(w); c.scale(s, s);
  c.fillStyle = '#22222a'; c.fillRect(-46, -8, 92, 12); c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(-34, -8); c.lineTo(-8, -120); c.lineTo(8, -120); c.lineTo(34, -8); c.fill();
  c.fillStyle = '#fff'; for (const [a, b] of [[-44, -64], [-84, -98]]) { const q = v => 34 + (v + 8) * 26 / 112; c.beginPath(); c.moveTo(-q(a), a); c.lineTo(q(a), a); c.lineTo(q(b), b); c.lineTo(-q(b), b); c.fill(); }
  c.fillStyle = '#111'; for (const e of [-9, 9]) { c.beginPath(); c.arc(e, -74, 6, 0, tau); c.fill(); } c.strokeStyle = '#111'; c.lineWidth = 4; c.beginPath(); c.moveTo(-18, -90); c.lineTo(-4, -82); c.moveTo(18, -90); c.lineTo(4, -82); c.stroke(); c.beginPath(); c.arc(0, -48, 10, Math.PI, 0); c.stroke(); c.restore();
}
function skyline(c, off, col, base, k) { c.fillStyle = col; for (let i = -1; i < 12; i++) { const x = i * 60 - (off % 60), n = i + Math.floor(off / 60), h = 40 + Math.abs(Math.sin(n * 12.9 * k)) * 90; c.fillRect(x, base - h, 48, h); c.fillStyle = 'rgba(255,220,120,.75)'; for (let j = 0; j < 8; j++) if (Math.sin(n * 7 + j * 3.1) > .1) c.fillRect(x + 8 + (j % 2) * 20, base - h + 10 + (j >> 1) * 20, 8, 9); c.fillStyle = col; } }
function motor(c, x, y, col, t) { c.fillStyle = col; c.fillRect(x - 34, y - 18, 68, 14); c.beginPath(); c.moveTo(x - 24, y - 18); c.lineTo(x - 14, y - 32); c.lineTo(x + 12, y - 32); c.lineTo(x + 22, y - 18); c.fill(); c.fillStyle = '#111'; for (const q of [-20, 20]) { c.beginPath(); c.arc(x + q, y - 3, 8, 0, tau); c.fill(); } c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x - 44 - i * 14 - (t * 60 % 14), y - 6 - i * 3, 5 + i * 2.5, 0, tau); c.fill(); } }
const SCENES = [
  [5, (c, t) => { const n = 5 - Math.floor(t); c.fillStyle = '#b9b4a4'; c.fillRect(0, 0, W, H); c.fillStyle = '#8f8a7c'; c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, 400, -tau / 4, -tau / 4 + (t % 1) * tau); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 4; for (const r of [100, 118]) { c.beginPath(); c.arc(W / 2, H / 2, r, 0, tau); c.stroke(); } c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); text(c, n, W / 2, H / 2 + 8, 170, '#1a1a1a'); }],
  [5, (c, t) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); if (t > .3) drawLogo(c, 96, 96, 320); if (t > 1.4) text(c, 'somewhat reluctantly present', W / 2, 200, 28, '#fff'); }],
  [6, (c, t) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a0a3a'); g.addColorStop(1, '#ff7a3a'); c.fillStyle = g; c.fillRect(0, 0, W, H); cone(c, 256, 300, 1.2 + t * .12, t); skyline(c, t * 8, '#160a20', H, 1); const z = Math.min(1, t); text(c, 'ATTACK OF THE', W / 2, 54, 44 * z + 1, '#ffd21f'); text(c, '50-FOOT CONE', W / 2, 108, 72 * z + 1, '#ffd21f'); }],
  [8, (c, t) => { c.fillStyle = '#7fc4e8'; c.fillRect(0, 0, W, H); skyline(c, t * 60, '#6a7a94', 200, 1.3); skyline(c, t * 130, '#3d4a60', 214, 1); c.fillStyle = '#4a4a52'; c.fillRect(0, 212, W, 76); c.fillStyle = '#fff'; for (let i = -1; i < 8; i++) c.fillRect(i * 80 - (t * 400 % 80), 248, 44, 5); motor(c, 330 + Math.sin(t * 2) * 30, 240, '#e23b2e', t); cone(c, 90 + Math.sin(t * 3) * 14, 270 - Math.abs(Math.sin(t * 6)) * 18, 1.3, t); text(c, 'IT WAS PUT THERE FOR A REASON', W / 2, 30, 30, '#fff'); }],
  [6, (c, t) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ff9d1f' : '#ffd21f'; c.beginPath(); c.moveTo(150, 170); c.arc(150, 170, 600, i / 16 * tau + t * .3, (i + 1) / 16 * tau + t * .3); c.fill(); } cone(c, 150, 262, 1.6, t); text(c, 'YOU CAN’T', 370, 90, 48, '#1a1a1a'); text(c, 'PARK HERE', 370, 144, 56, '#1a1a1a'); if (t > 3) text(c, '“neither can Andy K”', 370, 204, 26, '#1a1a1a'); }],
  [7, (c, t) => { c.fillStyle = '#101428'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % W, (i * 53) % 150, 2, 2); c.fillStyle = '#f4f0dc'; c.beginPath(); c.arc(410, 60, 30, 0, tau); c.fill(); c.fillStyle = '#2c3348'; c.fillRect(0, 226, W, 62); const k = Math.max(0, t - 2.5); cone(c, 330 + k * 60, 246 - Math.max(0, k * 90 - k * k * 40), 1.1 - k * .06, t * (1 + k * 3)); motor(c, Math.min(268, 20 + t * 100) + k * 26, 252, '#50C8F0', t); if (t > 2.4 && t < 3) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); text(c, 'WALLOP', W / 2, H / 2, 120, '#e23b2e'); } }],
  [5, (c, t) => { c.fillStyle = '#5a0f1a'; c.fillRect(0, 0, W, H); text(c, 'INTERMISSION', W / 2, 56, 54, '#ffe9b0'); for (let i = 0; i < 4; i++) { const x = 92 + i * 110, y = 170 - Math.abs(Math.sin(t * 5 + i)) * 26; c.fillStyle = '#d9964a'; c.beginPath(); c.ellipse(x, y, 40, 17, Math.sin(t * 5 + i) * .3, 0, tau); c.fill(); c.fillStyle = '#a53a22'; c.beginPath(); c.ellipse(x, y - 6, 46, 9, Math.sin(t * 5 + i) * .3, 0, tau); c.fill(); } text(c, 'Tim, your exhaust is showing', W / 2, 246, 26, '#ffe9b0'); }],
  [6, (c, t) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); text(c, 'THE END', W / 2, 120, 84, '#fff'); text(c, 'No cones were harmed. Several were billed for.', W / 2, 196, 23, '#aaa'); }],
];
const RUN = SCENES.reduce((a, s) => a + s[0], 0);
function film(c, T) { let t = T % RUN; for (const [d, f] of SCENES) { if (t < d) { c.save(); f(c, t); c.restore(); break; } t -= d; } c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect((T * 137) % W, 0, 1, H); }
// ---- line-up patterns and logo, as seen at 2 am before every opening night
function reel(c, T) {
  const t = T % 20; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  if (t < 7) { const p = Math.min(1, t * .8); c.save(); c.beginPath(); c.rect(0, 0, W * p, H); c.clip(); drawLogo(c, 56, 100, 400); c.restore(); text(c, 'The Power Behind the Story', W / 2, 210, 27, `rgba(255,255,255,${Math.max(0, Math.min(1, t - 1.6))})`); }
  else if (t < 11) { ['#ffffff', '#F39200', '#50C8F0', '#1EC350', '#962D96', '#2369F5', '#231E23'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * W / 7, 0, W / 7 + 1, H * .72); }); for (let i = 0; i < 16; i++) { const v = i * 17; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(i * 32, H * .72, 32, 81); } c.fillStyle = '#000'; c.fillRect(150, 100, 212, 56); const f = Math.floor(T * 60) % 60, q = n => String(n).padStart(2, '0'); text(c, `10:0${Math.floor(T / 60) % 10}:${q(Math.floor(T) % 60)}:${q(f)}`, W / 2, 130, 40, '#fff'); }
  else if (t < 15) { c.strokeStyle = '#50C8F0'; c.lineWidth = 1.5; const w = Math.max(0, 13 - t) * 12; c.beginPath(); for (let i = 0; i <= 16; i++) { for (let j = 0; j <= 20; j++) { const x = i * 32 + Math.sin(j * .5 + T * 2) * w * .4, y = j * 14.4; j ? c.lineTo(x, y) : c.moveTo(x, y); } } for (let j = 0; j <= 9; j++) for (let i = 0; i <= 32; i++) { const x = i * 16, y = j * 32 + Math.sin(i * .4 + T * 2) * w * .4; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, H / 2, 120, 0, tau); c.stroke(); c.fillStyle = '#000'; c.fillRect(126, 118, 260, 52); text(c, t < 13 ? 'WARP: NEARLY' : 'WARP: THAT’LL DO', W / 2, 146, 32, '#fff'); }
  else for (const [i, k] of ['#50C8F0', '#1EC350', '#2369F5', '#962D96', '#F39200'].entries()) { c.fillStyle = k; const x = ((T * 160 + i * 150) % 800) - 150; c.beginPath(); c.moveTo(x, H); c.lineTo(x + 90, 0); c.lineTo(x + 150, 0); c.lineTo(x + 60, H); c.fill(); }
}
function art(c, T) { // a tunnel, because there's always a tunnel
  c.fillStyle = '#060410'; c.fillRect(0, 0, W, H); const K = ['#50C8F0', '#1EC350', '#2369F5', '#962D96', '#F39200'];
  for (let i = 13; i >= 0; i--) { const d = (i + 1 - (T * 1.6 % 1)) / 14, r = 26 / d, a = T * .4 + d * 3, n = Math.floor(T * 1.6) + i; c.strokeStyle = K[n % 5]; c.lineWidth = Math.min(26, 2.6 / d); c.globalAlpha = Math.min(1, (1 - d) * 1.6); c.beginPath(); for (let k = 0; k <= 6; k++) { const q = a + k / 6 * tau, x = W / 2 + Math.cos(q) * r + Math.sin(T) * 60 * (1 - d), y = H / 2 + Math.sin(q) * r * .8; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.globalAlpha = 1;
}
const make = draw => { const e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d'), tex = new THREE.CanvasTexture(e); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; return { tex, draw(t) { draw(c, t); tex.needsUpdate = true; } }; };
export const channels = { film: make(film), reel: make(reel), art: make(art) };
const rt = new THREE.WebGLRenderTarget(448, 252, { samples: 0 }); channels.live = { tex: rt.texture };
for (const k of ['film', 'reel', 'art']) channels[k].draw(6);

const tv = new THREE.PerspectiveCamera(46, 16 / 9, .5, 200), keepHole = new THREE.Vector4(); let n = 0, spots = [];
export const setSpots = s => spots = s;
// Only what you could actually see gets redrawn, and never two in one frame.
export function playMedia(now, car, look, renderer, frame) {
  const near = new Set(); for (const s of spots) if (Math.hypot(s.x - car.x, s.z - car.z) < (s.big ? 190 : 85)) near.add(s.ch);
  n++; if (look.show.finale && near.size && n % 2 === 0) channels.art.draw(now); const c = ['film', 'reel', 'art'][n % 5 >> 1]; if (n % 5 % 2 === 0 && c && near.has(c)) channels[c].draw(now);
  if (n % 5 === 3 && near.has('live')) { // roaming camera operator with no sense of danger
    const a = now * .3, y = car.y + 1.6 + Math.sin(now * .5) * .7; tv.position.set(car.x + Math.sin(a) * 8, y, car.z + Math.cos(a) * 8); tv.lookAt(car.x, car.y + .6, car.z);
    const hidden = look.show.live; hidden.forEach(m => m.visible = false); keepHole.copy(hole.value); hole.value.set(0, 0, -999, 1); const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.render(look.scene, tv); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = au; hole.value.copy(keepHole); hidden.forEach(m => m.visible = true);
  }
}
