// Packs the whole game into one HTML file: node tools/onefile.mjs <path to esbuild module> <out.html>
import { readFileSync as rd, writeFileSync } from 'node:fs'; import { resolve } from 'node:path';
const { build } = await import(resolve(process.argv[2])); const b64 = f => rd(f).toString('base64');
const r = await build({ entryPoints: ['src/boot.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'inline', plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three($|\/addons\/)/ }, a => ({ path: resolve(a.path === 'three' ? 'vendor/three/three.module.js' : a.path.replace('three/addons', 'vendor/three/addons')) })); } }] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css = rd('style.css', 'utf8').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
let h = rd('index.html', 'utf8');
h = h.replace(/<link rel="manifest"[^>]*>/, '').replace(/href="icons\/icon-192.png"/, () => `href="data:image/png;base64,${b64('icons/icon-192.png')}"`).replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/<script type="importmap">.*?<\/script>/s, '').replace(/<script type="module" src="[^"]*"><\/script>/, () => `<script type="module">${js}</script>`);
writeFileSync(process.argv[3], h); console.log((h.length / 1e6).toFixed(2) + ' MB');
