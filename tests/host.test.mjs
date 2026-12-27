import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createHost, settings } from '../tools/host.mjs';
import { openFleet, MAX_CARS } from '../tools/fleet.mjs';
const good = generateKeyPairSync('rsa', { modulusLength: 2048 }), evil = generateKeyPairSync('rsa', { modulusLength: 2048 });
const team = 'acme.cloudflareaccess.com', aud = 'app-aud', origin = 'https://drift.example', b = v => Buffer.from(JSON.stringify(v)).toString('base64url');
const jwt = (claims = {}, key = good.privateKey, head = {}) => { const t = `${b({ alg: 'RS256', kid: 'k1', ...head })}.${b({ iss: `https://${team}`, aud: [aud], exp: Date.now() / 1000 + 600, email: 'a@acme.test', ...claims })}`; return `${t}.${sign('RSA-SHA256', Buffer.from(t), key).toString('base64url')}`; };
const brief = { name: 'Batesy', car: 'Mercedes EQC', body: 'suv', colour: '#112233', sound: 'ev', quirks: '' };
async function up(t, o = {}) {
  const seen = { ollama: 0, certs: 0, bodies: [] };
  const fetchImpl = async (u, q) => { u = String(u); if (u.endsWith('/cdn-cgi/access/certs')) { seen.certs++; return new Response(JSON.stringify({ keys: [{ ...good.publicKey.export({ format: 'jwk' }), kid: 'k1' }] })); } seen.ollama++; const body = JSON.parse(q.body); seen.bodies.push(body); if (o.noThink && 'think' in body) return new Response('{}', { status: 400 }); return new Response(JSON.stringify({ message: { content: JSON.stringify({ ...brief, colour: '#ffffff', note: 'Late.' }) } })); };
  const s = createHost({ team, aud, origin, model: 'm', ollama: 'http://ollama', fetchImpl, ...o }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.closeAllConnections(); s.close(); });
  const go = (path, token, opt = {}) => new Promise((done, fail) => { const q = http.request({ port: s.address().port, path, method: opt.method || 'GET', headers: { host: 'drift.example', ...(token ? { 'cf-access-jwt-assertion': token } : {}), ...opt.headers } }, async m => { let d = ''; for await (const x of m) d += x; done({ status: m.statusCode, text: d, headers: m.headers }); }); q.on('error', fail); q.end(opt.body); });
  return { go, seen, car: tok => go('/api/car', tok, { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(brief) }) };
}
test('nothing is served without a valid Access login', async t => {
  const { go, car, seen } = await up(t); const [h, p, s] = jwt().split('.');
  const bad = { none: '', junk: 'a.b.c', forged: jwt({}, evil.privateKey), expired: jwt({ exp: 1 }), 'no expiry': jwt({ exp: undefined }), 'other app': jwt({ aud: ['x'] }), 'other team': jwt({ iss: 'https://evil.cloudflareaccess.com' }), 'alg none': `${b({ alg: 'none', kid: 'k1' })}.${p}.`, tampered: `${h}.${b({ iss: `https://${team}`, aud, exp: 9e9, email: 'x' })}.${s}`, 'unknown key': jwt({}, good.privateKey, { kid: 'k2' }) };
  for (const [n, tok] of Object.entries(bad)) { for (const path of ['/', '/src/main.js', '/api/workshop']) assert.equal((await go(path, tok)).status, 401, n + path); assert.equal((await car(tok)).status, 401, n); }
  assert.equal(seen.ollama, 0); assert.ok(seen.certs <= 2); assert.equal((await go('/healthz')).status, 200);
});
test('a bearer token from outside is not a way in', async t => { const { go } = await up(t); assert.equal((await go('/api/workshop', '', { headers: { authorization: 'Bearer anything' } })).status, 401); });
test('signed-in players get the game, and only the game', async t => {
  const { go } = await up(t), k = jwt(); for (const p of ['/', '/index.html', '/src/main.js?v=1', '/sw.js', '/manifest.webmanifest', '/icons/icon-192.png']) assert.equal((await go(p, k)).status, 200, p);
  for (const p of ['/package.json', '/tools/host.mjs', '/deploy/private-host/.env', '/deploy/private-host/.env.example', '/.git/config', '/src/../package.json', '/src/../../etc/passwd', '/src/%2e%2e/package.json', '/docs/PRIVATE_WORKSHOP.md', '//etc/passwd', '/src/']) assert.equal((await go(p, k)).status, 404, p);
  assert.match((await go('/', k)).text, /crossorigin="use-credentials"/);
});
test('signed-in player gets a design in the paint they picked', async t => { const { go, car, seen } = await up(t), k = jwt(); assert.deepEqual(JSON.parse((await go('/api/workshop', k)).text), { enabled: true }); const r = await car(k); assert.equal(r.status, 200); assert.equal(JSON.parse(r.text).colour, '#112233'); assert.equal(seen.bodies[0].think, false); });
test('models that refuse the thinking switch still work', async t => { const { car, seen } = await up(t, { noThink: true }); assert.equal((await car(jwt())).status, 200); assert.equal(seen.ollama, 2); });
test('designs are rationed per person', async t => { const { car } = await up(t, { perHour: 1 }); await car(jwt()); const r = await car(jwt()); assert.equal(r.status, 429); assert.match(r.text, /hour/); assert.doesNotMatch((await car(jwt({ email: 'b@acme.test' }))).text, /this hour/); });
test('without a login it serves the game but never the AI', async t => { const { go, car, seen } = await up(t, { team: '', aud: '' }); assert.equal((await go('/')).status, 200); assert.equal((await go('/package.json')).status, 404); for (const tok of ['', jwt()]) { assert.equal((await go('/api/workshop', tok)).status, 404); assert.equal((await car(tok)).status, 404); } assert.equal(seen.ollama, 0); });
test('will not start with half a login', () => { for (const e of [{ ACCESS_AUD: 'x', GAME_ORIGIN: origin }, { ACCESS_TEAM_DOMAIN: team, GAME_ORIGIN: origin }, { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: 'x' }]) assert.throws(() => createHost(settings(e)), /login/); });

const json = { 'content-type': 'application/json', origin };
test('one person adds a car, another sees it and deletes it, and it survives a restart', async t => {
  const dir = await mkdtemp(tmpdir() + '/dz-'), { go } = await up(t, { fleet: await openFleet(dir) }), a = jwt(), b2 = jwt({ email: 'b@acme.test' });
  const made = await go('/api/fleet', a, { method: 'POST', headers: json, body: JSON.stringify({ ...brief, evil: 1 }) }); assert.equal(made.status, 201); const id = JSON.parse(made.text).id;
  const seen = await go('/api/fleet', b2); assert.equal(JSON.parse(seen.text).cars[0].id, id); assert.doesNotMatch(seen.text, /acme|evil/);
  assert.equal((await openFleet(dir)).list().length, 1);
  assert.equal((await go('/api/fleet/' + id, b2, { method: 'DELETE', headers: { origin } })).status, 200); assert.equal((await go('/api/fleet/' + id, b2, { method: 'DELETE', headers: { origin } })).status, 404);
  assert.equal((await openFleet(dir)).list().length, 0); assert.equal(JSON.parse(await readFile(dir + '/fleet.json', 'utf8')).removed[0].removedBy, 'b@acme.test');
});
test('strangers and other websites cannot touch the shared cars', async t => {
  const fleet = await openFleet(await mkdtemp(tmpdir() + '/dz-')), { id } = await fleet.add(brief, 'x'), { go } = await up(t, { fleet }), body = JSON.stringify(brief);
  assert.equal((await go('/api/fleet')).status, 401); assert.equal((await go('/api/fleet', '', { method: 'POST', headers: json, body })).status, 401); assert.equal((await go('/api/fleet/' + id, '', { method: 'DELETE', headers: { origin } })).status, 401);
  for (const headers of [{ 'content-type': 'application/json' }, { ...json, origin: 'https://evil.example' }]) { assert.equal((await go('/api/fleet', jwt(), { method: 'POST', headers, body })).status, 403); assert.equal((await go('/api/fleet/' + id, jwt(), { method: 'DELETE', headers })).status, 403); }
  assert.equal((await go('/api/fleet', jwt(), { method: 'POST', headers: json, body: '{}' })).status, 400); assert.equal((await go('/api/fleet', jwt(), { method: 'POST', headers: json, body: 'x'.repeat(5000) })).status, 413); assert.equal(fleet.list().length, 1);
  const open = await up(t, { team: '', aud: '', fleet }); assert.equal((await open.go('/api/fleet')).status, 404);
});
test('simultaneous adds all land, up to the limit, and a damaged file is never overwritten', async () => {
  const dir = await mkdtemp(tmpdir() + '/dz-'), f = await openFleet(dir), r = await Promise.all(Array.from({ length: MAX_CARS + 5 }, () => f.add(brief, 'x'))); assert.equal(r.filter(Boolean).length, MAX_CARS); assert.equal((await openFleet(dir)).list().length, MAX_CARS);
  await writeFile(dir + '/fleet.json', '{broken'); await assert.rejects(openFleet(dir)); assert.equal(await readFile(dir + '/fleet.json', 'utf8'), '{broken');
});
test('the local name sends you to the front door, and the front door never loops', async t => { const { go } = await up(t); const r = await go('/', '', { headers: { host: 'drift.local.example' } }); assert.equal(r.status, 302); assert.equal(r.headers.location, origin + '/'); assert.equal((await go('/', '', { headers: { host: 'drift.example' } })).status, 401); });
