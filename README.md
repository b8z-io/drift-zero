# Drift Zero

Free-roam arcade drifting for a phone browser. Three looks, one tap apart: rally, cartoon city, neon vector.

No build step: it is plain ES modules, with three.js 0.188.0 in `vendor/`. GitHub Pages serves the `main` branch root.

| | Touch | Keyboard |
|---|---|---|
| Steer | slide left thumb | arrows or A/D |
| Go, brake/reverse | Go, Brake | up/down or W/S |
| Handbrake | Handbrake | space |
| Change look | Mode | M |
| Back on the road | loop arrow | R |

- `src/layout.js`: map, hills, ramps, props
- `src/physics.js`: handling and scoring
- `src/looks.js`: the three scenes
- `npm run dev` serves it on port 8080; `node tools/soak.mjs` drives it like an idiot for 20 simulated minutes

If you add a file, add it to the list in `sw.js` so it works offline.
