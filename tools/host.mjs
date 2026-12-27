// The private host: game files and the car workshop from one process, for people Cloudflare Access has let in.
// Access signs every request it forwards. This checks that signature itself, so reaching the container some other way gets you nothing.
import http from 'node:http';
import { createPublicKey, verify, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createBridge } from './ollama-bridge.mjs';
import { openFleet } from './fleet.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const PUBLIC = /^\/(index\.html|style\.css|sw\.js|manifest\.webmanifest|(src|fonts|icons|vendor)\/[\w./-]+)$/; // everything else does not exist

export function accessChecker({ team, aud, fetchImpl = fetch, now = Date.now }) {
  const iss = `https://${team}`; let keys = new Map(), loaded = -Infinity, loading = null;
  const load = () => loading ||= (async () => {
    try {
      const r = await fetchImpl(`${iss}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('certs');
      keys = new Map((await r.json()).keys.filter(k => k.kty === 'RSA').map(k => [k.kid, createPublicKey({ key: k, format: 'jwk' })]));
    } finally { loaded = now(); loading = null; }
  })();
  return async token => { // the person's email, or null
    try {
      const [h, p, s, extra] = token.split('.'); if (!s || extra !== undefined) return null;
      const json = v => JSON.parse(Buffer.from(v, 'base64url').toString('utf8')), head = json(h); if (head.alg !== 'RS256') return null;
      if (!keys.has(head.kid) && now() - loaded > 30000 || now() - loaded > 6 * 36e5) await load().catch(() => {}); // keys rotate; a made-up key id can't make us hammer Cloudflare
      const key = keys.get(head.kid); if (!key || !verify('RSA-SHA256', Buffer.from(`${h}.${p}`), key, Buffer.from(s, 'base64url'))) return null;
      const c = json(p), t = now() / 1000;
      if (c.iss !== iss || ![].concat(c.aud).includes(aud) || !(c.exp > t) || c.nbf > t + 60) return null;
      return c.email || c.common_name || c.sub || null;
    } catch { return null; }
  };
}
export function createHost({ origin, ollama, model, team, aud, perHour = 20, fleet = null, fetchImpl = fetch, now = Date.now }) {
  // No login set up: just the game, same as the public copy, and no AI. Half a login is a mistake, so refuse to start.
  const login = Boolean(team && aud); if (!login && (team || aud) || login && !origin) throw new Error('For the login, set ACCESS_TEAM_DOMAIN, ACCESS_AUD and GAME_ORIGIN together. Leave the two ACCESS ones out to run the game without AI.');
  const token = randomBytes(32).toString('hex'), bridge = createBridge({ origin, ollama, model, token, fetchImpl }), who = login && accessChecker({ team, aud, fetchImpl, now }), used = new Map();
  const publicHost = origin && new URL(origin).host;
  const cars = async (req, res, path, person, send) => {
    if (!fleet) return send(404, { error: 'Not found.' });
    if (path === '/api/fleet' && req.method === 'GET') return send(200, { cars: fleet.list() });
    if (req.headers.origin !== origin) return send(403, { error: 'Origin not allowed.' }); // changes only from the game itself, not some other page you have open
    try {
      if (path === '/api/fleet' && req.method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Use JSON.' });
        let body = ''; for await (const chunk of req) { body += chunk; if (body.length > 4096) return send(413, { error: 'Too large.' }); }
        let job; try { job = fleet.add(JSON.parse(body), person); } catch { return send(400, { error: 'Invalid car.' }); }
        const car = await job; return car ? send(201, car) : send(409, { error: 'The shared fleet is full. Delete one first.' });
      }
      const id = path.match(/^\/api\/fleet\/(custom-[a-z0-9-]{1,60})$/)?.[1];
      if (id && req.method === 'DELETE') return await fleet.remove(id, person) ? send(200, { id }) : send(404, { error: 'Already gone.' });
      return send(405, { error: 'Not allowed.' });
    } catch (e) { console.error('Fleet could not be saved:', e.code || 'error'); return send(500, { error: 'The car park could not be saved.' }); }
  };
  return http.createServer(async (req, res) => {
    const send = (code, text) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(text)); };
    const path = req.url.split('?')[0]; if (path === '/healthz') return send(200, { ok: true });
    const person = login && await who(req.headers['cf-access-jwt-assertion'] || ''); if (login && !person && path === '/' && req.headers.host && req.headers.host !== publicHost) { res.writeHead(302, { Location: origin + '/', 'Cache-Control': 'no-store' }); return res.end(); } // came in by the local name: go round by the front door
    if (login && !person) return send(401, { error: 'Sign in first.' });
    if (path.startsWith('/api/')) {
      if (!person) return send(404, { error: 'Not found.' });
      if (path === '/api/fleet' || path.startsWith('/api/fleet/')) return cars(req, res, path, person, send);
      if (path === '/api/car' && req.method === 'POST') { // a fair share each, so one person can't hog the GPU
        const recent = (used.get(person) || []).filter(t => now() - t < 36e5); if (recent.length >= perHour) return send(429, { error: 'That’s your lot for this hour.' });
        if (used.size > 500) used.clear(); used.set(person, [...recent, now()]);
      }
      req.headers.authorization = `Bearer ${token}`; return bridge.emit('request', req, res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { error: 'Use GET.' });
    const file = path === '/' ? '/index.html' : path, full = resolve(ROOT, '.' + file); if (!PUBLIC.test(file) || full !== ROOT + file.replaceAll('/', sep)) return send(404, { error: 'Not found.' });
    try {
      const data = await readFile(full);
      res.writeHead(200, { 'Content-Type': TYPES[extname(full)] || 'application/octet-stream', 'Content-Length': data.length, 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'same-origin', 'Content-Security-Policy': "frame-ancestors 'none'" }); res.end(req.method === 'HEAD' ? undefined : data);
    } catch { send(404, { error: 'Not found.' }); }
  });
}
export const settings = (e = process.env) => ({ origin: e.GAME_ORIGIN, ollama: e.OLLAMA_URL || 'http://host.docker.internal:11434', model: e.OLLAMA_MODEL || '', team: (e.ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\/|\/+$/g, ''), aud: e.ACCESS_AUD || '', perHour: Number(e.DESIGNS_PER_HOUR) || 20 });
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ai = settings(), server = createHost({ ...ai, fleet: await openFleet(process.env.DATA_DIR || '/data') }); server.requestTimeout = 70000; server.headersTimeout = 10000;
  server.listen(28417, '0.0.0.0', () => console.log(`Drift Zero host is up. ${ai.aud ? 'Login on, AI ' + (ai.model ? 'on.' : 'off: no OLLAMA_MODEL.') : 'No login set up, so AI is off.'}`));
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); server.closeIdleConnections(); setTimeout(() => process.exit(0), 3000).unref(); });
}
