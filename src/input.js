// Touch: slide anywhere on the left, pedals on the right. Keyboard for the desk.
export function makeInput(els) {
  const { pad, knob, track, pedals } = els, inp = { steer: 0, throttle: 0, brake: 0, hand: 0 }, keys = {}, touches = new Map(); let steerId = null, ox = 0, tx = 0;
  const RANGE = () => Math.min(95, Math.max(56, innerWidth * .085));
  const show = (x, y) => { track.style.left = x + 'px'; track.style.top = y + 'px'; track.classList.add('on'); };
  pad.addEventListener('pointerdown', e => { if (steerId !== null) return; steerId = e.pointerId; pad.setPointerCapture?.(e.pointerId); ox = e.clientX; tx = 0; track.style.setProperty('--r', RANGE() + 'px'); show(ox, e.clientY); knob.style.transform = 'translate(-50%,-50%)'; e.preventDefault(); });
  pad.addEventListener('pointermove', e => { if (e.pointerId !== steerId) return; const r = RANGE(); let d = e.clientX - ox; if (Math.abs(d) > r) { ox = e.clientX - Math.sign(d) * r; d = Math.sign(d) * r; track.style.left = ox + 'px'; } knob.style.transform = `translate(calc(-50% + ${d}px),-50%)`; const n = d / r, a = Math.max(0, Math.abs(n) - .04) / .96; tx = Math.sign(n) * (a * .65 + a * a * .35); });
  const up = e => { if (e.pointerId === steerId) { steerId = null; tx = 0; track.classList.remove('on'); track.style.left = track.style.top = ''; knob.style.transform = 'translate(-50%,-50%)'; } };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up); pad.addEventListener('lostpointercapture', up);
  // One thumb can cover two pedals: anything within reach of the touch counts as pressed.
  const btns = [...pedals.querySelectorAll('[data-k]')], press = {};
  const eval_ = () => { for (const b of btns) { const r = b.getBoundingClientRect(), R = r.width / 2 + 15; let on = false; for (const p of touches.values()) if (Math.hypot(p.x - r.left - r.width / 2, p.y - r.top - r.height / 2) < R) on = true; if (on && !press[b.dataset.k] && b.dataset.k === 'hand') navigator.vibrate?.(12); press[b.dataset.k] = on; b.classList.toggle('on', on); } };
  pedals.addEventListener('pointerdown', e => { pedals.setPointerCapture?.(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); eval_(); e.preventDefault(); });
  pedals.addEventListener('pointermove', e => { if (touches.has(e.pointerId)) { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); eval_(); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pedals.addEventListener(t, e => { if (touches.delete(e.pointerId)) eval_(); });
  addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select,dialog,button')) return; keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => keys[e.code] = false);
  inp.release = () => { touches.clear(); for (const k in keys) keys[k] = false; steerId = null; tx = 0; track.classList.remove('on'); track.style.left = track.style.top = ''; knob.style.transform = 'translate(-50%,-50%)'; eval_(); };
  inp.range = RANGE; let ks = 0;
  inp.read = dt => {
    const k = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); ks += Math.max(-dt * 5, Math.min(dt * 5, k - ks));
    inp.steer = steerId !== null ? tx : ks; inp.throttle = press.gas || keys.ArrowUp || keys.KeyW ? 1 : 0; inp.brake = press.brake || keys.ArrowDown || keys.KeyS ? 1 : 0; inp.hand = press.hand || keys.Space ? 1 : 0; return inp;
  };
  return inp;
}
