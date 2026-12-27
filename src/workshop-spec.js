// Data only: shared by the browser and the optional Ollama bridge. Never execute model output.
export const BODY_TYPES = ['hatchback', 'saloon', 'estate', 'suv', 'coupe', 'van'];
export const SOUNDS = ['petrol', 'diesel', 'ev', 'rally'];
const clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n) : '';
const bounded = (v, lo, hi, fallback) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;
export function validateSpec(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('A car design must be an object.');
  const name = clean(raw.name, 32), car = clean(raw.car, 60);
  if (!name || !car) throw new Error('Enter a driver name and a car.');
  if (!BODY_TYPES.includes(raw.body)) throw new Error('Choose a supported body style.');
  if (!/^#[0-9a-f]{6}$/i.test(raw.colour || '')) throw new Error('Choose a six-digit paint colour.');
  return {
    version: 1, name, car, body: raw.body, colour: raw.colour.toLowerCase(),
    note: clean(raw.note, 180) || 'Arrived for rehearsals. Left sideways.',
    plate: (clean(raw.plate, 10) || name).toUpperCase(),
    sound: SOUNDS.includes(raw.sound) ? raw.sound : 'petrol',
    length: bounded(raw.length, 3.4, 5.2, 4.2), width: bounded(raw.width, 1.65, 2.05, 1.82),
    height: bounded(raw.height, 1.25, 1.95, raw.body === 'van' ? 1.9 : raw.body === 'suv' ? 1.7 : 1.45),
    pow: bounded(raw.pow, .88, 1.1, 1), grip: bounded(raw.grip, .93, 1.06, 1), top: bounded(raw.top, .84, 1.04, 1),
    spoiler: raw.spoiler === true, roofRack: raw.roofRack === true,
  };
}
export function localDesign(input) {
  const quirks = clean(input.quirks, 160);
  const lines = [
    `Carries ${quirks || 'a suspicious number of spare cables'}. Brakes for neither cones nor rehearsal notes.`,
    `${quirks || 'Early to soundcheck'}. Still somehow five minutes from doors.`,
    `Factory fitted with ${quirks || 'optimism'}. Frame lock sold separately.`,
  ];
  const seed = [...(input.name || '') + (input.car || '')].reduce((s, c) => s + c.charCodeAt(0), 0);
  return validateSpec({ ...input, note: lines[seed % lines.length] });
}
export const CAR_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['name', 'car', 'body', 'colour', 'note', 'sound', 'length', 'width', 'height', 'spoiler', 'roofRack'],
  properties: {
    name: { type: 'string', maxLength: 32 }, car: { type: 'string', maxLength: 60 },
    body: { type: 'string', enum: BODY_TYPES }, colour: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
    note: { type: 'string', maxLength: 180 }, sound: { type: 'string', enum: SOUNDS },
    length: { type: 'number', minimum: 3.4, maximum: 5.2 }, width: { type: 'number', minimum: 1.65, maximum: 2.05 },
    height: { type: 'number', minimum: 1.25, maximum: 1.95 }, spoiler: { type: 'boolean' }, roofRack: { type: 'boolean' },
  },
};
