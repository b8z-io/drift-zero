import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const files = JSON.parse(sw.match(/F = (\[[^;]+\]);/)[1].replace("'./'", '"./"'));
test('every precache entry exists', () => { for (const f of files) assert.ok(existsSync(new URL('../' + (f === './' ? 'index.html' : f), import.meta.url)), f); });
test('every first-party browser import is precached, including the error boundary', () => { const seen = new Set(); function walk(p) { if (seen.has(p)) return; seen.add(p); assert.ok(files.includes(p), `Missing cache entry ${p}`); const text = readFileSync(new URL('../' + p, import.meta.url), 'utf8'); for (const [, name] of text.matchAll(/(?:from\s*|import\s*\()\s*['"]\.\/([^'"]+)['"]/g)) walk('src/' + name); } walk('src/boot.js'); });
test('private API routes are never service-worker cached', () => { assert.match(sw, /url\.pathname\.includes\('\/api\/'\)/); });
