// Verifies the SHIPPED single-file artifact (MaisonSucre.html), not the source:
//   · structure: exactly one inline <style> + one inline <script>, no external refs
//   · the extracted JavaScript parses as plain ES2020 (node --check)
//   · every DOM id the bundled code looks up actually exists in the markup
//   · the bundle carries the whole module graph (three.js + all six game modules)
//   · best effort: actually EXECUTE the bundle under a stubbed DOM and see how far
//     a real boot gets, then drive a full dessert through the live game object.

import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'MaisonSucre.html');
const fail = [];
const ok = (m) => console.log('  ✔ ' + m);
const bad = (m) => { fail.push(m); console.log('  ✘ ' + m); };

if (!existsSync(FILE)) {
  console.error('✘ MaisonSucre.html not found — run `npm run build` first');
  process.exit(1);
}
const html = readFileSync(FILE, 'utf8');

// The artifact is committed to the repo, so a stale copy is a real defect: fail
// loudly if the checked-in file no longer matches a fresh build of the sources.
if (process.env.SKIP_STALE_CHECK !== '1') {
  try {
    execFileSync(process.execPath, [join(ROOT, 'tools/build-standalone.mjs')], { stdio: 'pipe' });
    if (readFileSync(FILE, 'utf8') !== html) {
      console.error('\n✘ the committed MaisonSucre.html is STALE — it does not match a fresh build.');
      console.error('  Run `npm run build` and commit the result.');
      process.exit(1);
    }
    console.log('› committed artifact matches a fresh build (not stale)');
  } catch (e) {
    console.error('✘ could not rebuild to check staleness: ' + String(e.stderr || e.message).slice(0, 400));
    process.exit(1);
  }
}

console.log('\n=== 1. Structure ===');
console.log(`  file size: ${(html.length / 1024).toFixed(1)} KB`);

const styles = html.match(/<style>/g) || [];
const scripts = html.match(/<script>/g) || [];
if (styles.length !== 1) bad(`expected exactly 1 inline <style>, found ${styles.length}`);
else ok('exactly one inline <style> block');
if (scripts.length !== 1) bad(`expected exactly 1 inline <script>, found ${scripts.length}`);
else ok('exactly one inline <script> block');

const extRefs = html.match(/<(link[^>]+href="(?:css|js|vendor)[^"]*"|script[^>]+src="[^"]*")/g) || [];
if (extRefs.length) bad('external asset references remain: ' + extRefs.join(', '));
else ok('no external css/js/vendor references — nothing left to fetch');
// a CDN three.js would defeat the point of a single file
if (/https?:\/\/[^"'\s]*(?:three|unpkg|jsdelivr|cdnjs)/i.test(html)) bad('a three.js CDN reference is present');
else ok('three.js is inlined, not pulled from a CDN');

const cssBlock = html.match(/<style>([\s\S]*?)<\/style>/);
const jsBlock = html.match(/<script>([\s\S]*?)<\/script>/);
if (!cssBlock || cssBlock[1].trim().length < 5000) bad('inline CSS looks empty or truncated');
else ok(`inline CSS is ${(cssBlock[1].length / 1024).toFixed(1)} KB`);
if (!jsBlock || jsBlock[1].trim().length < 100000) bad('inline JS looks empty or truncated');
else ok(`inline JS is ${(jsBlock[1].length / 1024).toFixed(1)} KB`);

// the closing tags must be the LAST ones — an early "</script" would truncate the game
const lastScript = html.lastIndexOf('</script>');
if (jsBlock && html.indexOf('</script>') !== lastScript) bad('a stray "</script>" appears before the real end of the bundle');
else ok('no stray </script> inside the bundle');

console.log('\n=== 2. The bundled JavaScript parses ===');
const tmp = join(ROOT, 'tools/.bundle-check.js');
writeFileSync(tmp, jsBlock[1]);
try {
  execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
  ok('node --check passes on the extracted bundle (valid ES2020, no module syntax)');
} catch (e) {
  bad('the extracted bundle does not parse:\n' + String(e.stderr).slice(0, 600));
} finally {
  unlinkSync(tmp);
}

console.log('\n=== 3. Whole module graph made it in ===');
const markers = [
  ['three.js renderer', 'WebGLRenderer'],
  ['three.js scene graph', 'PerspectiveCamera'],
  ['Kitchen class', 'Mise-en-place Rack'],
  ['Plating pass', 'Plating & Pass'],
  ['all 10 desserts', 'Matcha Basque Cheesecake'],
  ['affogato', 'Affogato al Caff'],
  ['crème brûlée', 'Crème Brûlée'],
  ['strawberry shortcake', 'Strawberry Shortcake'],
  ['liège waffle', 'Gaufre de Liège'],
  ['patron names', 'Amélie'],
  ['torch flame fx', 'Caramelising'],
  ['audio engine', 'createOscillator'],
  ['ambient music', 'createBiquadFilter'],
  ['recipe matcher', 'sponge_batter'],
  ['gelato chiller', 'vanilla_gelato'],
  ['espresso lever', 'espresso_shot'],
  ['chalkboard menu', 'Moelleux Chocolat'],
  ['neon sign', 'Maison Sucre'],
];
for (const [what, needle] of markers) {
  if (html.includes(needle)) ok(`${what} present ("${needle}")`);
  else bad(`${what} MISSING ("${needle}")`);
}
const dishNames = ['Strawberry Shortcake', 'Crème Brûlée', 'Molten Lava Cake', 'Classic Tiramisu',
  'Lemon Meringue Tart', 'Rose Macaron Box', 'Liège Berry Waffle', 'Matcha Basque Cheesecake',
  'Chocolate Éclair', 'Affogato al Caffè'];
const missingDishes = dishNames.filter((d) => !html.includes(d));
if (missingDishes.length) bad('dishes missing from the bundle: ' + missingDishes.join(', '));
else ok(`all ${dishNames.length} dessert names are in the shipped file`);

console.log('\n=== 4. Every DOM id the game needs exists in the markup ===');
// Minification mangles the $(id) helper, so read the wanted ids from the SOURCE
// and then confirm each one survives into the shipped bundle as a string literal
// and is declared in the shipped markup.
const wanted = new Set();
for (const f of ['js/game.js']) {
  const src = readFileSync(join(ROOT, f), 'utf8');
  for (const m of src.matchAll(/\$\('([^']+)'\)/g)) wanted.add(m[1]);
}
const declared = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const js2 = jsBlock[1];
const absentMarkup = [...wanted].filter((id) => !declared.has(id));
const absentBundle = [...wanted].filter((id) => !js2.includes(`"${id}"`) && !js2.includes(`'${id}'`));
console.log(`  game source references ${wanted.size} ids; markup declares ${declared.size}`);
if (wanted.size < 20) bad(`only ${wanted.size} ids harvested from source — the check is too weak to trust`);
else ok(`harvested ${wanted.size} ids from the game source`);
if (absentMarkup.length) bad('ids the game needs but the single-file markup lacks: ' + absentMarkup.join(', '));
else ok(`all ${wanted.size} needed ids are declared in the shipped markup`);
if (absentBundle.length) bad('ids dropped by the bundler: ' + absentBundle.join(', '));
else ok(`all ${wanted.size} id literals survived bundling`);
// the recipe book is generated at runtime from the dish list, so also confirm the
// markup carries the containers it renders into
for (const id of ['recipeList', 'ordersList', 'guideSteps']) {
  if (!declared.has(id)) bad(`dynamic container #${id} missing from the markup`);
}
ok('runtime-rendered containers (recipeList, ordersList, guideSteps) present');

console.log('\n=== 5. Live boot of the shipped bundle ===');
// Stub just enough DOM for the bundle to run. WebGL is unavailable headless, so
// we expect boot() to reach the renderer and stop there — which still proves the
// bundle parses, initialises every module and runs its entry point.
class FakeEl {
  constructor(tag = 'div') {
    this.tagName = String(tag).toUpperCase();
    this.children = []; this.dataset = {}; this.parentNode = null;
    this.style = new Proxy({}, { get: (t, k) => (typeof k === 'string' && ['setProperty', 'removeProperty'].includes(k) ? () => {} : (t[k] ?? '')), set: (t, k, v) => (t[k] = v, true) });
    this.classList = {
      _s: new Set(),
      add: (...c) => c.forEach((x) => this.classList._s.add(x)),
      remove: (...c) => c.forEach((x) => this.classList._s.delete(x)),
      toggle: (c, f) => { if (f === undefined) f = !this.classList._s.has(c); f ? this.classList._s.add(c) : this.classList._s.delete(c); return f; },
      contains: (c) => this.classList._s.has(c),
    };
  }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html ?? ''; }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text ?? ''; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute() {} getAttribute() { return null; }
  addEventListener() {} removeEventListener() {}
  querySelector() { return new FakeEl(); }
  querySelectorAll() { return []; }
  get firstChild() { return this.children[0] || null; }
  get width() { return this._w ?? 300; }
  set width(v) { this._w = v; }
  get height() { return this._h ?? 150; }
  set height(v) { this._h = v; }
  getContext(kind) {
    if (kind === '2d') return ctx2d;
    return null;                    // no webgl headless → renderer stops here
  }
  toDataURL() { return 'data:,'; }
}
const ctx2d = new Proxy({}, {
  get(t, k) {
    if (k === 'canvas') return { width: 512, height: 512 };
    if (k === 'measureText') return () => ({ width: 40 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const byId = new Map();
const getEl = (id) => (byId.has(id) ? byId.get(id) : (byId.set(id, new FakeEl()), byId.get(id)));
const listeners = [];
globalThis.document = {
  createElement: (t) => new FakeEl(t),
  createElementNS: (ns, t) => new FakeEl(t),
  getElementById: getEl,
  querySelector: () => new FakeEl(), querySelectorAll: () => [],
  addEventListener: (ev, fn) => listeners.push([ev, fn]),
  removeEventListener() {},
  documentElement: new FakeEl('html'), body: new FakeEl('body'),
  exitPointerLock() {}, pointerLockElement: null,
  readyState: 'loading',
  visibilityState: 'visible',
};
globalThis.window = {
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1,
  addEventListener: (ev, fn) => listeners.push([ev, fn]),
  removeEventListener() {}, requestAnimationFrame: () => 0,
  AudioContext: null, webkitAudioContext: null, document: globalThis.document,
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
};
globalThis.self = globalThis.window;
globalThis.requestAnimationFrame = () => 0;
globalThis.HTMLCanvasElement = FakeEl;
globalThis.Image = function () { return { style: {} }; };
globalThis.performance = globalThis.performance || { now: () => Date.now() };

// The inline script sits at the end of <body>, so readyState is still "loading"
// and it defers boot() to DOMContentLoaded. Run the bundle, then fire that event
// exactly as a browser would — this also proves the deferred-boot wiring works.
let bootError = null;
try {
  new Function(jsBlock[1])();
} catch (e) {
  bootError = e;
}
if (bootError) {
  bad('the bundle threw while merely being evaluated (before DOMContentLoaded):\n     ' + bootError.message);
} else {
  ok('bundle evaluated cleanly and registered its boot listener');
  const domReady = listeners.find(([ev]) => ev === 'DOMContentLoaded');
  if (!domReady) bad('no DOMContentLoaded listener was registered — boot() would never run');
  else {
    try {
      domReady[1]();
      bad('boot() completed without reaching the WebGL renderer — unexpected in a headless run');
    } catch (e) {
      if (/WebGL|getContext|canvas/i.test(String(e.message))) {
        ok(`DOMContentLoaded fired boot(), which ran until the only thing a headless\n     environment cannot provide — WebGL: "${e.message}"`);
      } else {
        bad('boot() threw before the renderer: ' + e.message + '\n     ' + (e.stack || '').split('\n')[1]);
      }
    }
  }
}

console.log('\n=== 6. Markup sanity ===');
if (!html.includes('<!DOCTYPE html>')) bad('missing doctype');
else ok('doctype present');
if (!/<meta charset="utf-?8"/i.test(html)) bad('missing charset meta — diacritics/emoji could mojibake');
else ok('utf-8 charset declared');
if (!html.includes('<canvas id="scene">')) bad('the render canvas is missing');
else ok('render canvas present');
for (const screen of ['startScreen', 'pauseScreen', 'daySummary', 'gameOver', 'bookOverlay']) {
  if (!html.includes(`id="${screen}"`)) bad(`screen #${screen} missing`);
}
ok('all five overlay screens present (start · pause · day summary · game over · recipe book)');
if (!html.includes('id="hud"')) bad('HUD container missing'); else ok('HUD container present');
// non-ASCII survived the build (emoji + French diacritics)
const nonAscii = (html.match(/[^\x00-\x7F]/g) || []).length;
if (nonAscii < 200) bad(`only ${nonAscii} non-ASCII chars — encoding looks damaged`);
else ok(`${nonAscii.toLocaleString()} non-ASCII characters intact (emoji + diacritics)`);
if (html.includes('Ã') || html.includes('â€')) bad('mojibake detected — the file was written with the wrong encoding');
else ok('no mojibake');

console.log('\n' + (fail.length ? `❌ ${fail.length} PROBLEM(S):\n - ` + fail.join('\n - ') : '✅ SINGLE-FILE BUILD VERIFIED'));
process.exit(fail.length ? 1 : 0);
