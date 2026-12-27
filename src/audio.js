import { screens } from './layout.js';
// All synthesised. No samples, no downloads.
export class Sound {
  constructor() { this.muted = false; this.volume = .75; this.oldThrottle = 0; this.popAt = 0; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination); this.master = G(this.muted ? 0 : this.volume, comp);
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.buf = buf;
    const N = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = G(0, this.master); s.connect(fl); fl.connect(g); s.start(); return { f: fl, g }; };
    this.eg = G(0, this.master); this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.Q.value = 2;
    const sh = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.6); sh.curve = cv; this.ef.connect(sh); sh.connect(this.eg);
    this.osc = [0, 1, 2].map(i => { const o = c.createOscillator(), g = G(.3, this.ef); o.connect(g); o.start(); return { o, g }; });
    this.am = c.createOscillator(); this.amg = G(0, this.eg.gain); this.am.connect(this.amg); this.am.start();
    this.sq = N('bandpass', 900, 7); this.sq2 = N('bandpass', 1500, 11); this.dirt = N('bandpass', 420, .7); this.wind = N('lowpass', 500, .5);
    this.venue = N('lowpass', 150, 1); this.pan = c.createStereoPanner?.(); if (this.pan) { this.venue.g.disconnect(); this.venue.g.connect(this.pan); this.pan.connect(this.master); }
    this.gear = 1; this.setLook(this.look || 'rally');
  }
  setCar(k) { this.car = k; this.setLook(this.look || 'rally'); }
  get voice() { return this.car === 'ev' ? 'neon' : this.car ? this.car : this.look; }
  setLook(n) {
    this.look = n; if (!this.ctx) return;
    const T = { rally: ['sawtooth', 'square', 'sawtooth'], cartoon: ['sawtooth', 'triangle', 'square'], neon: ['sine', 'triangle', 'sine'], petrol: ['sawtooth', 'triangle', 'sawtooth'], diesel: ['square', 'sawtooth', 'square'] }[this.voice];
    this.osc.forEach((o, i) => o.o.type = T[i]);
  }
  mute(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, .03); }
  preferences(p) { this.volume = p.volume; this.mute(this.muted); }
  landing(force) { this.noise(Math.min(.45, force * .025), 90, .25); this.tone(65, 28, .15, Math.min(.35, force * .018), 'sine'); }
  update(c, paused) {
    if (!this.ctx) return; const t = this.ctx.currentTime, S = (p, v, k = .05) => p.setTargetAtTime(v, t, k), v = Math.abs(c.vf);
    if (!paused && this.voice === 'rally' && this.oldThrottle && !c.throttle && this.rpm > .5 && t - this.popAt > .7) { this.noise(.16, 230, .07); this.popAt = t; }
    this.oldThrottle = c.throttle;
    let near = null, distance = 65; for (const q of screens) { const d = Math.hypot(q.x - c.x, q.z - c.z); if (d < distance) { distance = d; near = q; } }
    S(this.venue.g.gain, paused || !near ? 0 : .055 * (1 - distance / 65));
    if (near && this.pan) { const dx = near.x - c.x, dz = near.z - c.z; S(this.pan.pan, Math.max(-1, Math.min(1, (dx * Math.cos(c.h) - dz * Math.sin(c.h)) / Math.max(8, distance)))); }
    const tops = [0, 11, 19, 28, 60]; while (this.gear < 4 && v > tops[this.gear]) this.gear++; while (this.gear > 1 && v < tops[this.gear - 1] - 2.5) this.gear--;
    const lo = tops[this.gear - 1], hi = Math.min(42, tops[this.gear]); let rpm = this.gear === 1 ? v / hi : .42 + .58 * (v - lo) / (hi - lo);
    if (c.drifting) rpm = Math.min(1, rpm * .7 + .38 * c.throttle); if (!c.grounded) rpm = Math.min(1.05, rpm + .3 * c.throttle); this.rpm = Math.max(.08, rpm);
    const k = this.voice, base = k === 'diesel' ? 28 + 58 * this.rpm : k === 'petrol' ? 60 + 120 * this.rpm : k === 'cartoon' ? 34 + 72 * this.rpm : k === 'neon' ? 90 + 11 * v + 60 * c.throttle : 52 + 135 * this.rpm, mul = { rally: [1, 2.01, .5], cartoon: [1, 1.5, .5], neon: [1, 1.503, 3.01], petrol: [1, 2, .5], diesel: [1, 1.98, .5] }[k];
    this.osc.forEach((o, i) => S(o.o.frequency, base * mul[i], .04)); S(this.ef.frequency, 260 + (k === 'neon' ? 1400 : 1900) * this.rpm * (.35 + .65 * c.throttle));
    const vol = paused ? 0 : (.1 + .1 * c.throttle + .06 * this.rpm) * (k === 'neon' ? this.car === 'ev' ? .4 : .8 : 1); S(this.eg.gain, vol); S(this.am.frequency, base / (k === 'cartoon' || k === 'diesel' ? 4 : 2)); S(this.amg.gain, k === 'cartoon' || k === 'diesel' ? vol * .5 : 0);
    const sl = c.grounded && !paused ? Math.min(1, Math.abs(c.slip) * 1.6) * Math.min(1, c.speed / 12) : 0, lock = c.grounded && !paused && (c.brake && c.vf > 9 || c.hand && c.speed > 4) ? .5 : 0, tar = c.surface === 'tarmac' || (this.look !== 'rally' && c.surface === 'track');
    const q = tar ? Math.max(sl > .25 ? sl : 0, lock) : 0; S(this.sq.g.gain, q * .32); S(this.sq2.g.gain, q * .2); S(this.sq.f.frequency, 720 + c.speed * 14 + Math.sin(t * 23) * 40); S(this.sq2.f.frequency, 1300 + c.speed * 18 + Math.sin(t * 17) * 70);
    S(this.dirt.g.gain, tar || !c.grounded || paused ? 0 : Math.min(.4, c.speed * .008 + sl * .25)); S(this.wind.g.gain, paused ? 0 : Math.min(.12, c.speed * c.speed * .00008));
  }
  hit(f) { this.noise(Math.min(.9, .15 + f * .03), 500 + Math.random() * 300, .22); this.tone(90, 35, .18, Math.min(.7, f * .03), 'square'); }
  noise(v, freq, len) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.buf; f.type = 'lowpass'; f.frequency.value = freq * 3; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + len); }
  tone(a, b, len, v, type = 'square', at = 0) { if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + len); }
  bank(big) { (big ? [523, 659, 784, 1047] : [523, 784]).forEach((f, i) => this.tone(f, f, .16, .12, 'triangle', i * .07)); }
  flip(n) { const f = { rally: 220, cartoon: 330, neon: 440 }[n]; this.tone(f, f * 3, .25, .12, n === 'neon' ? 'sawtooth' : 'triangle'); this.noise(.25, 900, .2); }
}
