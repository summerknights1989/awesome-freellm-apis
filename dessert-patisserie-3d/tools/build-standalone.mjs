// Builds MaisonSucre.html — the entire game as ONE self-contained HTML file.
//
//   css/style.css        →  inlined <style>
//   js/*.js + three.js   →  bundled to a single IIFE by esbuild, inlined <script>
//
// Because the bundle is a plain IIFE (no ES-module imports left), the output
// runs directly from file:// with no web server — unlike the multi-file build.
//
//   node tools/build-standalone.mjs   (or: npm run build)

import { build } from 'esbuild';
import { readFileSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'MaisonSucre.html');

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

// ---------------------------------------------------------------- 1. bundle JS
console.log('› bundling js/game.js + three.js …');
const bundle = await build({
  entryPoints: [join(ROOT, 'js/game.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  charset: 'utf8',          // keep the emoji/diacritics literal rather than escaped
  legalComments: 'none',
  logLevel: 'warning',
  write: false,
});
const js = bundle.outputFiles[0].text;
console.log(`  ${kb(js.length)} of JavaScript`);

// sanity: an inline <script> ends at the first "</script" — a literal occurrence
// in a dependency would silently truncate the bundle, so refuse to ship it.
if (js.toLowerCase().includes('</script')) {
  console.error('✘ the bundled JavaScript contains a literal "</script" which would terminate the inline tag');
  process.exit(1);
}

// sanity: no module syntax may survive into a file:// page
const leftovers = js.match(/\bfrom\s*["'][^"']+["']|\bimport\s*\(|\bexport\s*\{|import\.meta/g);
if (leftovers) {
  console.error('✘ module syntax survived bundling:', [...new Set(leftovers)].slice(0, 8));
  process.exit(1);
}

// ---------------------------------------------------------------- 2. read CSS + HTML
const css = readFileSync(join(ROOT, 'css/style.css'), 'utf8');
if (css.toLowerCase().includes('</style')) {
  console.error('✘ the CSS contains a literal "</style" which would terminate the inline tag');
  process.exit(1);
}
console.log(`  ${kb(css.length)} of CSS`);
let html = readFileSync(join(ROOT, 'index.html'), 'utf8');

// ---------------------------------------------------------------- 3. inline assets
const styleTag = `<style>\n${css}\n</style>`;
const scriptTag = `<script>\n${js}\n</script>`;

const before = html;
html = html.replace(
  /<link rel="stylesheet" href="css\/style\.css">/,
  () => styleTag,
);
html = html.replace(
  /<script type="module" src="js\/game\.js"><\/script>/,
  () => scriptTag,
);

if (html === before) {
  console.error('✘ nothing was replaced — check that index.html still references css/style.css and js/game.js');
  process.exit(1);
}
if (/<link rel="stylesheet" href="css|<script type="module" src="js/.test(html)) {
  console.error('✘ an external css/js reference is still present');
  process.exit(1);
}

// mark the build so the single file is easy to recognise
html = html.replace(
  '<title>Maison Sucre — 3D Patisserie · First-Person Dessert Kitchen</title>',
  `<title>Maison Sucre — 3D Patisserie · First-Person Dessert Kitchen</title>
<!-- Single-file build: the whole game (three.js, kitchen, recipes, audio) is
     inlined below. Open it directly from disk — no web server required. -->`,
);

writeFileSync(OUT, html, 'utf8');
const size = statSync(OUT).size;

// ---------------------------------------------------------------- 4. report
console.log(`› wrote ${OUT.replace(ROOT + '/', '')}`);
console.log(`  inline CSS   ${kb(css.length)}`);
console.log(`  inline JS    ${kb(js.length)}`);
console.log(`  total file   ${kb(size)}  (${size.toLocaleString()} bytes)`);
if (size > 6 * 1024 * 1024) {
  console.error('✘ unexpectedly large — aborting');
  process.exit(1);
}
console.log('✔ open MaisonSucre.html directly in a browser (file:// works)');
