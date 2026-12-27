import * as THREE from 'three';
import { localDesign, validateSpec } from './workshop-spec.js';
import { registerCar } from './workshop-model.js';
import { makeCar } from './carmodel.js';

const $ = id => document.getElementById(id);
export function loadFleet(store) {
  const saved = store.get('fleet', []), fleet = [];
  if (Array.isArray(saved)) for (const entry of saved.slice(0, 24)) {
    try { if (fleet.some(e => e.id === entry.id)) continue; fleet.push({ id: entry.id, spec: registerCar(entry.id, entry.spec) }); } catch { /* ignore corrupt designs */ }
  }
  return fleet;
}
export function setupWorkshop({ store, fleet, onFleet, onDrive }) {
  let design = null, preview = null, renderer, scene, camera, turn = 0, request = null;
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
  function list() {
    $('custom-fleet').replaceChildren();
    for (const e of fleet) {
      const row = document.createElement('div'), label = document.createElement('span'), drive = document.createElement('button'), share = document.createElement('button');
      row.className = 'fleet-row'; label.textContent = `${e.spec.name} · ${e.spec.car}`; drive.textContent = 'Drive'; share.textContent = 'Share';
      drive.onclick = () => { $('workshop').close(); onDrive(e.id); };
      share.onclick = () => { $('car-share').value = JSON.stringify(e.spec); $('car-share').closest('details').open = true; status('Share code ready. Copy it to send this car to someone.'); };
      row.append(label, drive, share); $('custom-fleet').append(row);
    }
  }
  form.addEventListener('submit', e => { e.preventDefault(); try { show(localDesign(values())); status('Local design ready. Add it to the fleet or adjust the form and build again.'); } catch (e) { status(e.message); } });
  $('save-car').onclick = () => {
    if (!design) return;
    if (fleet.length >= 24) return status('The custom fleet is full (24 cars). Your existing designs are safe.');
    const id = 'custom-' + (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
    const spec = registerCar(id, design); fleet.push({ id, spec }); const saved = store.set('fleet', fleet); onFleet(id); list(); $('save-car').disabled = true; status(saved ? `${spec.name}’s ${spec.car} is in the fleet on this device.` : 'Added for this visit only: browser storage is unavailable or full. Copy a share code to keep this car.');
  };
  $('share-car').onclick = () => { if (!design) return status('Build or import a car first.'); $('car-share').value = JSON.stringify(design); status('Share code ready. Copy the text to share your design.'); };
  $('import-car').onclick = () => { try { const text = $('car-share').value; if (text.length > 4096) throw new Error('Share code is too large.'); show(validateSpec(JSON.parse(text))); status('Imported design ready to preview and add to your fleet.'); } catch (e) { status(`Couldn’t import: ${e.message}`); } };
  // Optional same-origin route, authenticated by the host. No infrastructure settings or tokens in the game.
  const api = name => new URL('./api/' + name, document.baseURI).href;
  $('workshop').addEventListener('dz-open', async () => {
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
    } catch (e) { status(e.name === 'AbortError' ? 'Design cancelled or timed out. You can still use Build preview.' : `${e.message} Build preview is still available.`); }
    finally { request = null; $('ai-build').disabled = false; }
  };
  $('workshop').addEventListener('close', () => request?.abort()); list();
  return { render(dt) { if (!$('workshop').open || !renderer || !preview) return; const c = $('car-preview'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) turn += dt * .35; preview.root.rotation.y = turn; renderer.render(scene, camera); } };
}
