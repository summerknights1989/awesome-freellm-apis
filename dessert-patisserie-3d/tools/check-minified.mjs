// Bundles tools/minified-entry.mjs with the SAME esbuild settings as the shipped
// single-file build (minify, iife, es2020), then executes it headlessly. This is
// the only test that exercises the minified three.js + minified game logic.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const banner = readFileSync(join(ROOT, 'tools/_dom-banner.js'), 'utf8');

const res = await build({
  entryPoints: [join(ROOT, 'tools/minified-entry.mjs')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  charset: 'utf8',
  legalComments: 'none',
  banner: { js: banner },
  logLevel: 'warning',
  write: false,
});
const code = res.outputFiles[0].text;
console.log(`› minified test bundle: ${(code.length / 1024).toFixed(1)} KB (iife, minify on)`);
const tmp = join(ROOT, 'tools/.minified-check.cjs');
writeFileSync(tmp, code);
let status = 0;
try {
  execFileSync(process.execPath, [tmp], { stdio: 'inherit' });
} catch (e) {
  status = e.status ?? 1;
} finally {
  unlinkSync(tmp);
}
process.exit(status);
