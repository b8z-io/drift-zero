import test from 'node:test';
import assert from 'node:assert/strict';
import { readPreferences, qualityProfile, DEFAULTS } from '../src/preferences.js';
test('preferences recover from missing or corrupted saved values', () => { for (const raw of [null, 'oops', { graphics: 'ultra', volume: 'loud', camera: 'free', motion: 'yes' }]) assert.deepEqual(readPreferences({ get: () => raw }), DEFAULTS); });
test('steering and volume are bounded', () => { const p = readPreferences({ get: () => ({ sensitivity: 20, volume: -1, motion: true }) }); assert.equal(p.sensitivity, 1.6); assert.equal(p.volume, 0); assert.equal(p.motion, true); });
test('low quality removes expensive features and supports subnative resolution', () => { const q = qualityProfile('low', 3); assert.equal(q.shadows, false); assert.equal(q.bloom, false); assert.equal(q.ratio, .8); assert.ok(q.media < qualityProfile('high', 3).media); });
