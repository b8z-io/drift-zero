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

- `src/layout.js`: map, hills, river, bridges, ramps, props, and the list of stunts
- `src/show.js`: truss, projectors, screens, server racks, drive-in, warehouse, river surface
- `tools/host.mjs`, `tools/fleet.mjs`: the private host and its shared cars; see `deploy/private-host`
- `src/media.js`: what plays on the screens, including the live camera on your own car
- `src/physics.js`: handling and scoring
- `src/training.js`: the coach's lessons; `node tools/train.mjs` checks it can pass them all in every car
- `src/drivers.js`: who drives what
- `src/shapes.js`: what the cars look like; side profile, glass, lights and grille for each
- `src/brand.js`: 7thSense logo artwork, a trademark of 7thSense, not covered by any licence here
- `src/looks.js`: the three scenes
- `npm run dev` serves it on port 8080; `node tools/soak.mjs` drives it like an idiot for 20 simulated minutes

If you add a file, add it to the list in `sw.js` so it works offline.

## Showtime activities

- **60s attack:** a fixed start, final-combo settlement, immediate retry and records per car. The best run and two recent runs are saved as bounded replay tracks on this device.
- **Save the show:** three delivery call sheets. Stop in the collection ring to load the kit, then deliver it before the timer ends. Impacts damage loaded kit.
- **Ghost convoy:** follow your previous attack runs. Match a ghost's heading and speed, stay 3–12 metres away for two seconds, and earn a frame-lock bonus. Record an attack first.
- **Stunt book:** hints, a guidance arrow and a target ring. Discoveries persist between sessions. Each quarter unlocks another pair of mapped façades; the complete set triggers a light-show finale that can be replayed from the book.
- **Pit settings:** graphics presets/automatic fallback, steady camera, steering sensitivity, reduced motion, audio level, optional device-voice crew commentary, ghost visibility, neon bloom, speed trails and cosmetic rain/reflections. The pause button opens settings during a run; clocks pause while a panel is open or the page is hidden.
- **Car workshop:** local procedural models and affectionate descriptions, a rotating preview, saving and share-code import/export. Six bounded body types with optional spoilers and roof racks. AI design is optional and appears only on the configured authenticated private host; see [private workshop deployment](docs/PRIVATE_WORKSHOP.md).

The public game contains no Ollama address, model name or access token. It works offline without inference. Local custom cars are stylised approximations built by the coachbuilder, not photorealistic replicas.

## Checks

`npm test` runs the game-rule and backend tests; `npm run train` runs all existing lessons in every built-in car; `npm run soak` simulates 20 minutes of driving.

For WebGL integration checks, install the optional test tool with `npm install --no-save playwright`, install its browser with `npx playwright install chromium`, then run `node tools/browser-check.mjs`. A restricted Linux runner can instead install `@sparticuz/chromium` alongside Playwright and use `DRIFT_CHROMIUM=slim node tools/browser-check.mjs`. The checks cover boot, workshop/save/share/reload, all looks, timed results, car records, ghosts, missions, guidance, phone layout and a deliberately unavailable WebGL context.

The app still has no build step and no runtime npm dependencies. The optional Node bridge stays private and is not part of the GitHub Pages deployment.
