export const DEFAULTS = { graphics: 'auto', camera: 'cinematic', sensitivity: 1, motion: false, bloom: true, rain: false, trails: true, ghosts: true, commentary: false, volume: .75 };
export function readPreferences(store) {
  const raw = store.get('preferences', {}), p = { ...DEFAULTS };
  if (['auto', 'low', 'medium', 'high'].includes(raw?.graphics)) p.graphics = raw.graphics;
  if (['cinematic', 'steady'].includes(raw?.camera)) p.camera = raw.camera;
  for (const k of ['motion', 'bloom', 'rain', 'trails', 'ghosts', 'commentary']) if (typeof raw?.[k] === 'boolean') p[k] = raw[k];
  if (Number.isFinite(raw?.sensitivity)) p.sensitivity = Math.max(.6, Math.min(1.6, raw.sensitivity));
  if (Number.isFinite(raw?.volume)) p.volume = Math.max(0, Math.min(1, raw.volume));
  return p;
}
export function qualityProfile(level, dpr = 1) {
  const q = { low: { scale: .8, shadows: false, bloom: false, media: 8, particles: .35 }, medium: { scale: 1.25, shadows: true, bloom: false, media: 15, particles: .65 }, high: { scale: 2, shadows: true, bloom: true, media: 30, particles: 1 } }[level] || qualityProfile('high', dpr);
  return { ...q, ratio: Math.min(Math.max(1, dpr), q.scale) };
}

// Change response around the centre without taking away full steering lock.
export function steeringResponse(value, sensitivity) { return Math.sign(value) * Math.pow(Math.min(1, Math.abs(value)), 1 / Math.max(.6, Math.min(1.6, sensitivity))); }
