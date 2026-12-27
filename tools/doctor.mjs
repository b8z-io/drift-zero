// Run inside the container: says what works, what doesn't, and what to do about it.
import http from 'node:http';
import { settings } from './host.mjs';
import { createBridge } from './ollama-bridge.mjs';
const c = settings(); let bad = 0; const ok = m => console.log('OK    ' + m), no = (m, fix) => { bad++; console.log(`FIX   ${m}\n      ${fix}`); };
for (const [k, v] of [['GAME_ORIGIN', c.origin], ['ACCESS_TEAM_DOMAIN', c.team], ['ACCESS_AUD', c.aud]]) v ? ok(k + ' is set') : no(k + ' is empty', 'Fill it in in .env');
if (c.team) try { const r = await fetch(`https://${c.team}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(8000) }); if (!r.ok || !(await r.json()).keys?.length) throw 0; ok('Cloudflare Access keys found for that team'); } catch { no('No Access keys at ' + c.team, 'Check the team domain: Cloudflare Zero Trust, Settings. It ends .cloudflareaccess.com'); }
let models = null;
try { const r = await fetch(new URL('/api/tags', c.ollama), { signal: AbortSignal.timeout(5000) }); models = (await r.json()).models.map(m => m.name); ok(`Ollama answers. Installed: ${models.join(', ') || 'nothing'}`); }
catch { no('Cannot reach Ollama at ' + c.ollama, 'If Ollama runs straight on the server, it is probably listening on 127.0.0.1 only, which a container cannot see.\n      If it is a container, join its network and use its name. See deploy/private-host/README.md'); }
if (models && !c.model) no('OLLAMA_MODEL is empty', 'Pick one of the installed models above');
else if (models && !models.some(m => m === c.model || m === c.model + ':latest')) no(`${c.model} is not installed`, 'Pick one of the installed models above');
else if (models) { // three real designs, through the same code players use
  const s = createBridge({ origin: 'http://doctor', ollama: c.ollama, model: c.model, token: 'doctor' }); await new Promise(r => s.listen(0, '127.0.0.1', r));
  for (const [name, car, quirks] of [['Test', 'Ford Transit', 'full of cable'], ['Test', 'Mini Cooper', 'never on time'], ['Test', 'Tesla Model 3', 'talks about range']]) {
    const t = Date.now(), r = await new Promise((done, fail) => { const q = http.request({ port: s.address().port, path: '/api/car', method: 'POST', headers: { 'Content-Type': 'application/json', authorization: 'Bearer doctor' } }, async m => { let b = ''; for await (const x of m) b += x; done({ code: m.statusCode, b: JSON.parse(b) }); }); q.on('error', fail); q.end(JSON.stringify({ name, car, quirks, body: 'hatchback', colour: '#3b8dff', sound: 'petrol' })); });
    const took = ((Date.now() - t) / 1000).toFixed(1) + 's'; r.code === 200 ? ok(`${car} in ${took}: ${r.b.body}, ${r.b.sound}. "${r.b.note}"`) : no(`${car} failed after ${took}: ${r.b.error}`, 'Try a different installed model'); await new Promise(r => setTimeout(r, 2100));
  }
  s.close(); s.closeAllConnections();
}
console.log(bad ? `\n${bad} thing${bad > 1 ? 's' : ''} to fix.` : '\nAll good. Now sign in from a browser and press AI design.'); process.exit(bad ? 1 : 0);
