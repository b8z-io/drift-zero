// The shared car park: one JSON file, written whole or not at all. Deleted cars are kept in it for a while, so a mistake can be undone by hand.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { validateSpec } from '../src/workshop-spec.js';
export const MAX_CARS = 40;
export async function openFleet(dir) {
  await mkdir(dir, { recursive: true }); const file = join(dir, 'fleet.json'); let cars = [], removed = [], queue = Promise.resolve();
  try { const d = JSON.parse(await readFile(file, 'utf8')); cars = d.cars; removed = d.removed || []; if (!Array.isArray(cars)) throw new Error(`${file} is damaged`); } catch (e) { if (e.code !== 'ENOENT') throw e; } // never start empty over a file we can't read
  // one change at a time; memory only changes once the file has
  const change = fn => { const run = queue.then(async () => { const next = fn({ cars, removed }); if (!next) return null; await writeFile(file + '.tmp', JSON.stringify(next.state, null, 1)); await rename(file + '.tmp', file); ({ cars, removed } = next.state); return next.result; }); queue = run.catch(() => {}); return run; };
  return {
    list: () => cars.map(({ id, spec }) => ({ id, spec })),
    add: (raw, by) => { const spec = validateSpec(raw); return change(s => { if (s.cars.length >= MAX_CARS) return null; const car = { id: 'custom-' + randomUUID(), spec, by, at: new Date().toISOString() }; return { state: { cars: [...s.cars, car], removed: s.removed }, result: { id: car.id, spec } }; }); },
    remove: (id, by) => change(s => { const car = s.cars.find(c => c.id === id); return car && { state: { cars: s.cars.filter(c => c !== car), removed: [...s.removed, { ...car, removedBy: by, removedAt: new Date().toISOString() }].slice(-50) }, result: { id } }; }),
  };
}
