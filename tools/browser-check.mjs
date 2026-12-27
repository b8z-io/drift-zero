// Integration checks against a temporary local server. npm install --no-save playwright
// npx playwright install chromium; node tools/browser-check.mjs
// DRIFT_CHROMIUM=slim supports @sparticuz/chromium in restricted Linux runners.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium } from 'playwright';
const root = resolve(import.meta.dirname, '..');
const server = http.createServer(async (req, res) => {
  try {
    const p = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'));
    if (!p.startsWith(root + '/') || p.includes('/.git/')) throw Error();
    const data = await readFile(p); res.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.png': 'image/png' }[extname(p)] || 'application/octet-stream' }); res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
let browser;
try {
  const slim = process.env.DRIFT_CHROMIUM === 'slim' ? (await import('@sparticuz/chromium')).default : null;
  browser = await chromium.launch(slim ? { executablePath: await slim.executablePath(), args: slim.args, headless: true } : { headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /THREE|shader|WebGL|TypeError|ReferenceError/.test(m.text())) errors.push(m.text()); });
  const url = `http://127.0.0.1:${server.address().port}`;
  await page.goto(url); await page.waitForFunction(() => document.body.classList.contains('ready'), { timeout: 30000 });
  console.log('PASS WebGL startup and all three look warmups');
  await page.locator('[data-car=andy]').focus(); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => window.dz.session), null); assert.match(await page.locator('#carname').innerText(), /Andy/);
  await page.locator('[data-car=house]').click(); console.log('PASS keyboard car selection without starting a run');
  await page.locator('#workshop-open').click();
  await page.locator('[name=name]').fill('Sam'); await page.locator('[name=car]').fill('Volvo 240 estate'); await page.locator('[name=body]').selectOption('estate'); await page.locator('[name=quirks]').fill('always brings spare cables');
  assert.equal(await page.locator('#bridge-url').count(), 0); assert.equal(await page.locator('#bridge-token').count(), 0); assert.equal(await page.locator('#ai-build').isVisible(), false);
  await page.getByRole('button', { name: 'Build preview', exact: true }).click(); assert.match(await page.locator('#design-description').innerText(), /Sam.*Volvo/);
  await page.locator('#save-car').click(); assert.equal(await page.locator('#custom-fleet .fleet-row').count(), 1);
  await page.locator('#workshop summary').click(); await page.locator('#share-car').click(); const share = await page.locator('#car-share').inputValue(); assert.equal(JSON.parse(share).name, 'Sam');
  await page.locator('#car-share').fill('{"name":"oops"}'); await page.locator('#import-car').click(); assert.match(await page.locator('#workshop-status').innerText(), /Couldn’t import/);
  await page.locator('#car-share').fill(share); await page.locator('#import-car').click();
  const frame = await page.locator('#car-preview').evaluate(c => c.getBoundingClientRect().width); assert.ok(frame > 100);
  await page.screenshot({ path: '/tmp/drift-workshop.png' });
  await page.locator('[data-close=workshop]').click(); await page.reload(); await page.waitForFunction(() => document.body.classList.contains('ready'));
  assert.equal(await page.locator('#cars [data-custom]').count(), 1); await page.locator('#cars [data-custom]').click();
  for (const look of ['rally', 'cartoon', 'neon']) await page.locator(`[data-pick=${look}]`).click();
  await page.evaluate(async () => {
    const { registerCar } = await import('/src/workshop-model.js'), { coachwork } = await import('/src/shapes.js');
    for (const body of ['hatchback', 'saloon', 'estate', 'suv', 'coupe', 'van']) {
      const id = 'custom-check-' + body; registerCar(id, { name: 'Test', car: body, body, colour: '#123456', length: 5.2, width: 1.65, height: 1.95, spoiler: true, roofRack: true });
      for (const neon of [false, true]) { const g = coachwork(id, 0x123456, neon).body; if (!g.attributes.position.array.every(Number.isFinite)) throw Error('Non-finite ' + body + ' geometry'); g.dispose(); }
    }
  });
  console.log('PASS custom design, preview, save, sharing, invalid import and reload across every look');
  await page.locator('[data-activity=attack]').click(); await page.locator('#go').click();
  await page.evaluate(() => { window.dz.freeze = true; window.dz.score.run = 300; window.dz.score.mult = 2; window.dz.score.active = true; for (let i = 0; i < 1202; i++) window.dz.tick(.05, i * 50); });
  assert.equal(await page.locator('#results').evaluate(e => e.open), true); assert.match(await page.locator('#result-stats').innerText(), /600/);
  const custom = await page.locator('#cars [data-custom]').getAttribute('data-car');
  assert.ok(await page.evaluate(id => JSON.parse(localStorage.getItem('dz-replays-' + id))[0].frames.length > 100, custom));
  await page.locator('#result-menu').click(); await page.locator('[data-car=andy]').click(); assert.match(await page.locator('#car-record').innerText(), /60s attack 0/);
  await page.locator(`#cars [data-car="${custom}"]`).click(); assert.match(await page.locator('#car-record').innerText(), /60s attack 600/);
  console.log('PASS timed run end, final combo settlement, replay saving and isolated car records');
  await page.locator('[data-activity=convoy]').click(); await page.locator('#go').click();
  assert.equal(await page.evaluate(() => window.dz.session.ghosts.length), 1);
  await page.evaluate(() => { window.dz.tick(.05, 0); window.dz.render(); });
  assert.equal(await page.evaluate(() => window.dz.theatre.ghosts[window.dz.look.name][0].visible), true);
  await page.locator('#menubtn').click(); assert.equal(await page.locator('#settings').evaluate(e => e.open), true);
  await page.locator('#pref-graphics').selectOption('low'); await page.locator('#pref-camera').selectOption('steady'); await page.locator('#pref-motion').check(); await page.locator('#settings-garage').click();
  console.log('PASS replay ghost rendering and in-game settings');
  await page.locator('[data-activity=mission]').click(); await page.locator('#go').click();
  await page.evaluate(() => { const d = window.dz; Object.assign(d.car, d.session.mission.target, { speed: 0, vx: 0, vz: 0 }); for (let i = 0; i < 16; i++) d.tick(.05, i * 50); });
  assert.equal(await page.evaluate(() => window.dz.session.mission.stage), 'drop');
  await page.evaluate(() => { const d = window.dz; Object.assign(d.car, d.session.mission.target, { speed: 0, vx: 0, vz: 0 }); for (let i = 0; i < 16; i++) d.tick(.05, i * 50); });
  assert.equal(await page.locator('#result-title').innerText(), 'SHOW SAVED'); await page.locator('#result-menu').click();
  console.log('PASS mission pickup and delivery integration');
  await page.locator('#stunts-menu').click(); await page.locator('#stunt-list button').first().click(); await page.evaluate(() => window.dz.tick(.05, 0)); assert.equal(await page.locator('#navigation').isVisible(), true);
  await page.locator('#menubtn').click(); await page.locator('#settings-garage').click();
  await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen(); });
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => { window.dz.freeze = false; });
  await page.screenshot({ path: '/tmp/drift-mobile.png' });
  await page.locator('#workshop-open').click(); await page.screenshot({ path: '/tmp/drift-workshop-mobile.png' });
  assert.equal(await page.locator('#workshop').evaluate(e => e.scrollWidth <= e.clientWidth + 1), true);
  console.log('PASS stunt guidance and phone layout');
  await page.locator('[data-close=workshop]').click();
  await page.evaluate(() => {
    const d = window.dz; d.freeze = true; d.theatre.unlock(d.st8.length, d.st8.length);
    for (const name of ['rally', 'cartoon', 'neon']) {
      d.setLook(name, true); d.car.reset({ x: 0, z: -20, h: 0 }); d.cam.a = 0; d.moveCam(0, true); d.look.cars.car.update(d.car, .016);
      d.theatre.update(.016, d.car, d.look, { ...d.prefs, rain: true, motion: false }, null, [], true, false); d.look.tick(10, d.car); d.render();
      if (!d.theatre.facades[name].every(f => f.visible)) throw Error('Missing unlocked facade');
    }
    if (!d.theatre.rain.visible || !d.theatre.reflections.visible) throw Error('Missing rain effects');
  });
  await page.screenshot({ path: '/tmp/drift-showtime.png' }); console.log('PASS six body geometries, mapped finale, screen takeover and neon rain');
  assert.deepEqual(errors, []); console.log('PASS no uncaught game errors or shader compilation failures');
  const failed = await browser.newPage(); await failed.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/i.test(type) ? null : original.call(this, type, ...args); }; });
  await failed.goto(url); await failed.waitForFunction(() => document.querySelector('#load').classList.contains('failed')); assert.match(await failed.locator('#load').innerText(), /WebGL/); console.log('PASS readable WebGL failure state');
} finally { await browser?.close(); await new Promise(r => server.close(r)); }
