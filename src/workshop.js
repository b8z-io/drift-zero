import * as THREE from 'three';
import { localDesign, validateSpec } from './workshop-spec.js';
import { registerCar } from './workshop-model.js';
import { makeCar } from './carmodel.js';

const $ = id => document.getElementById(id);
const api = name => new URL('./api/' + name, document.baseURI).href;
export function loadFleet(store) { // shared cars are remembered from last time, so they're there at once and offline
  const fleet = [];
  for (const [key, shared, max] of [['fleet', false, 24], ['shared-fleet', true, 40]]) { const saved = store.get(key, []); if (Array.isArray(saved)) for (const entry of saved.slice(0, max)) {
    try { if (fleet.some(e => e.id === entry.id)) continue; fleet.push({ id: entry.id, spec: registerCar(entry.id, entry.spec), shared }); } catch { /* ignore corrupt designs */ }
  } }
  return fleet;
}
export function setupWorkshop({ store, fleet, onFleet, onDrive, onGone }) {
  let design = null, preview = null, renderer, scene, camera, turn = 0, request = null, together = false, busy = false;
  const form = $('car-form'), status = text => $('workshop-status').textContent = text;
  const values = () => { const f = new FormData(form); return { name: f.get('name'), car: f.get('car'), body: f.get('body'), colour: f.get('colour'), sound: f.get('sound'), quirks: f.get('quirks'), spoiler: f.has('spoiler'), roofRack: f.has('roofRack') }; };
  const dispose = model => { if (!model) return; const geometries = new Set(), materials = new Set(); model.root.traverse(o => { if (o.geometry) geometries.add(o.geometry); for (const m of o.material ? Array.isArray(o.material) ? o.material : [o.material] : []) materials.add(m); }); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); scene.remove(model.root); };
  function show(raw) {
    design = registerCar('custom-preview', raw); $('car-preview').hidden = false; $('design-description').textContent = `${design.name}’s ${design.car}. ${design.note}`; $('save-car').disabled = false;
    try {
      if (!renderer) {
        renderer = new THREE.WebGLRenderer({ canvas: $('car-preview'), antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xd5efff, 0x293348, 2.5)); const light = new THREE.DirectionalLight(0xffffff, 3); light.position.set(3, 5, 4); scene.add(light);
        camera = new THREE.PerspectiveCamera(38, 1, .1, 30); camera.position.set(5, 3.2, 6); camera.lookAt(0, .9, 0);
      }
      dispose(preview); preview = makeCar('rally', { body: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40 }) }, 'custom-preview'); scene.add(preview.root); turn = 0;
    } catch { status('Preview graphics unavailable. You can still save this design and drive it in a compatible browser.'); }
  }
  const keep = () => { const plain = shared => fleet.filter(e => e.shared === shared).map(({ id, spec }) => ({ id, spec })); store.set('shared-fleet', plain(true)); return store.set('fleet', plain(false)); };
  async function call(path, method, body) { // shared car park, only on the hosted game
    let r; try { r = await fetch(api(path), { method, credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000), ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); }
    catch { throw new Error('Couldn’t reach the shared fleet. If you’ve been signed out, reload the page.'); }
    if (!r.ok) { const e = new Error(r.status === 409 ? 'The shared fleet is full. Delete one first.' : r.status === 401 ? 'You’ve been signed out. Reload the page.' : 'The shared fleet couldn’t be changed.'); e.status = r.status; throw e; } return r.json();
  }
  async function refresh() {
    if (busy) return; let cars; try { cars = (await call('fleet', 'GET')).cars; if (!Array.isArray(cars)) return; } catch { together = false; list(); return; }
    if (busy) return; together = true; const had = fleet.filter(e => e.shared).map(e => e.id), now = [];
    for (const c of cars.slice(0, 40)) try { const old = fleet.find(e => e.shared && e.id === c.id); now.push(old || { id: c.id, spec: registerCar(c.id, c.spec), shared: true }); } catch { /* skip a bad one */ }
    const local = fleet.filter(e => !e.shared); fleet.splice(0, fleet.length, ...local, ...now); keep(); onFleet(); list(); for (const id of had) if (!now.some(e => e.id === id)) onGone(id);
  }
  async function change(job) { if (busy) return; busy = true; list(); try { await job(); keep(); onFleet(); } catch (e) { status(e.message); } finally { busy = false; list(); } }
  const drop = e => { const i = fleet.indexOf(e); if (i >= 0) fleet.splice(i, 1); onGone(e.id); };
  const publish = (spec, local) => change(async () => { const car = await call('fleet', 'POST', spec); if (local) drop(local); fleet.push({ id: car.id, spec: registerCar(car.id, car.spec), shared: true }); $('save-car').disabled = true; status(`${spec.name}’s ${spec.car} is in the car park for everyone.`); });
  const paint = () => $('paints').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.paint === form.elements.colour.value)));
  $('paints').onclick = e => { const b = e.target.closest('[data-paint]'); if (b) { form.elements.colour.value = b.dataset.paint; paint(); } }; form.elements.colour.addEventListener('input', paint);
  function list() {
    $('custom-fleet').replaceChildren();
    for (const e of fleet) {
      const row = document.createElement('div'), label = document.createElement('span'), where = document.createElement('small'), name = `${e.spec.name}’s ${e.spec.car}`;
      const button = (text, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.disabled = busy; b.onclick = () => f(b); row.append(b); };
      row.className = 'fleet-row'; label.textContent = `${e.spec.name} · ${e.spec.car}`; where.textContent = e.shared ? 'Everyone' : 'This device only'; label.append(where); row.append(label);
      button('Drive', () => { $('workshop').close(); onDrive(e.id); });
      if (together && !e.shared) button('Give to everyone', () => publish(e.spec, e));
      button('Share', () => { $('car-share').value = JSON.stringify(e.spec); $('car-share').closest('details').open = true; status('Share code ready. Copy it to send this car to someone.'); });
      if (!e.shared || together) button('Delete', b => {
        if (b.dataset.sure !== 'yes') { b.dataset.sure = 'yes'; b.textContent = e.shared ? 'Delete for everyone?' : 'Really delete?'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Delete'; } }, 4000); return; }
        change(async () => { if (e.shared) try { await call('fleet/' + e.id, 'DELETE'); } catch (x) { if (x.status !== 404) throw x; } drop(e); status(`${name} has been towed.`); });
      });
      $('custom-fleet').append(row);
    }
  }
  form.addEventListener('submit', e => { e.preventDefault(); try { show(localDesign(values())); status('Local design ready. Add it to the fleet or adjust the form and build again.'); } catch (e) { status(e.message); } });
  $('save-car').onclick = () => {
    if (!design) return;
    if (together) { publish(design); return; }
    if (fleet.filter(e => !e.shared).length >= 24) return status('The custom fleet is full (24 cars). Your existing designs are safe.');
    const id = 'custom-' + (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
    const spec = registerCar(id, design); fleet.push({ id, spec, shared: false }); const saved = keep(); onFleet(id); list(); $('save-car').disabled = true; status(saved ? `${spec.name}’s ${spec.car} is in the fleet on this device.` : 'Added for this visit only: browser storage is unavailable or full. Copy a share code to keep this car.');
  };
  $('share-car').onclick = () => { if (!design) return status('Build or import a car first.'); $('car-share').value = JSON.stringify(design); status('Share code ready. Copy the text to share your design.'); };
  $('import-car').onclick = () => { try { const text = $('car-share').value; if (text.length > 4096) throw new Error('Share code is too large.'); show(validateSpec(JSON.parse(text))); status('Imported design ready to preview and add to your fleet.'); } catch (e) { status(`Couldn’t import: ${e.message}`); } };
  // Optional same-origin route, authenticated by the host. No infrastructure settings or tokens in the game.
  $('workshop').addEventListener('dz-open', async () => {
    refresh();
    try { const response = await fetch(api('workshop'), { credentials: 'same-origin', cache: 'no-store', redirect: 'error' }); if (response.ok && (await response.json()).enabled === true) $('ai-build').hidden = false; } catch { /* public/offline game: local builder only */ }
  });
  $('ai-build').onclick = async () => {
    if (!form.reportValidity() || request) return;
    try {
      const input = values(); localDesign(input); // validate before transmission
      request = new AbortController(); $('ai-build').disabled = true; status('Designing your motor…');
      const timeout = setTimeout(() => request?.abort(), 65000);
      try {
        const response = await fetch(api('car'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: request.signal, credentials: 'same-origin', redirect: 'error' });
        if (!response.ok) throw new Error(response.status === 401 ? 'Sign in to the private workshop first.' : response.status === 429 ? 'The workshop is busy. Try again shortly.' : 'The design service is unavailable.');
        const text = await response.text(); if (text.length > 8192) throw new Error('The service returned an oversized design.'); show(validateSpec(JSON.parse(text))); status('AI design ready. Check the preview and description before adding it.');
      } finally { clearTimeout(timeout); }
    } catch (e) { status(e.name === 'AbortError' ? 'Design cancelled or timed out. You can still use Build preview.' : `${e instanceof TypeError ? 'Couldn’t reach the design service. If you’ve been signed out, reload the page.' : e.message} Build preview is still available.`); }
    finally { request = null; $('ai-build').disabled = false; }
  };
  $('workshop').addEventListener('close', () => request?.abort()); list(); if (location.protocol.startsWith('http')) refresh();
  return { render(dt) { if (!$('workshop').open || !renderer || !preview) return; const c = $('car-preview'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) turn += dt * .35; preview.root.rotation.y = turn; renderer.render(scene, camera); } };
}
