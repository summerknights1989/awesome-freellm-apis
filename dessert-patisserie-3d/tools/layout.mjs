/**
 * tools/layout.mjs — a headless layout audit for the touch HUD.
 *
 * There is no browser in here, so instead of eyeballing a phone screenshot this
 * parses css/style.css with a small cascade resolver (specificity, then source
 * order, then media queries), computes the rectangle every HUD element can
 * occupy on a real device size, and fails if two of them can ever overlap or if
 * one falls off screen.
 *
 * Every box is computed at its WORST CASE — widest allowed width, the full toast
 * cap on screen, the joystick anywhere its zone permits — so a pass means the
 * layout stays clear in every state the game can be in, not just the one that
 * happens to look right in a screenshot.
 *
 * Run: node tools/layout.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSS = readFileSync(join(ROOT, 'css/style.css'), 'utf8');
const TOUCH = readFileSync(join(ROOT, 'js/touch.js'), 'utf8');
const GAME = readFileSync(join(ROOT, 'js/game.js'), 'utf8');

let failures = 0;
const bad = (m) => { failures++; console.log(`  ✘ ${m}`); };
const ok = (m) => console.log(`  ✔ ${m}`);

/* ------------------------------------------------------------------ *
 * 1. a very small CSS parser
 * ------------------------------------------------------------------ */

function parseCSS(src) {
  const rules = [];
  let order = 0;
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [{ query: null }];
  const re = /([^{}@]+)\{([^{}]*)\}|@(media|supports)\s+([^{]+)\{|(\})/g;
  let m;
  while ((m = re.exec(clean))) {
    if (m[5]) { stack.pop(); continue; }
    if (m[3]) { stack.push({ query: m[3] === 'media' ? m[4].trim() : '@skip' }); continue; }
    const sel = m[1].trim().replace(/\s+/g, ' ');
    const decls = {};
    for (const part of m[2].split(';')) {
      const ci = part.indexOf(':');
      if (ci < 0) continue;
      const prop = part.slice(0, ci).trim();
      const val = part.slice(ci + 1).trim();
      if (prop) decls[prop] = val;
    }
    if (!sel || !Object.keys(decls).length) continue;
    const query = stack.map((f) => f.query).filter(Boolean).join(' and ');
    if (query.includes('@skip')) continue;
    rules.push({ query, selector: sel, decls, order: order++ });
  }
  return rules;
}

const RULES = parseCSS(CSS);

function specificity(sel) {
  const ids = (sel.match(/#/g) || []).length;
  const cls = (sel.match(/\./g) || []).length;
  const types = (sel.match(/(^|[\s>+~])(?:body|html|div|span|button|b|i|p|ul|li|kbd)\b/g) || []).length;
  return [ids, cls, types];
}
const cmpSpec = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);

function mediaMatches(query, dev) {
  if (!query) return true;
  return query.split(',').some((group) =>
    group.split(/\s+and\s+/).every((raw) => {
      const inner = raw.trim().replace(/^\(+/, '').replace(/\)+$/, '');
      const ci = inner.indexOf(':');
      if (ci < 0) return dev.features.has(inner.trim());
      const prop = inner.slice(0, ci).trim();
      const val = inner.slice(ci + 1).trim();
      const num = parseFloat(val);
      switch (prop) {
        case 'max-width': return dev.w <= num;
        case 'min-width': return dev.w >= num;
        case 'max-height': return dev.h <= num;
        case 'min-height': return dev.h >= num;
        case 'orientation': return val === (dev.w >= dev.h ? 'landscape' : 'portrait');
        case 'hover': case 'pointer': return dev.features.get(prop) === val;
        case 'prefers-reduced-motion': return false;
        default: return true;
      }
    })
  );
}

/** Resolve one property, honouring specificity then source order. */
function resolveProp(dev, names, prop) {
  let best = null;
  for (const r of RULES) {
    if (!names.includes(r.selector)) continue;
    if (!(prop in r.decls)) continue;
    if (!mediaMatches(r.query, dev)) continue;
    const spec = specificity(r.selector);
    if (!best || cmpSpec(spec, best.spec) > 0 || (cmpSpec(spec, best.spec) === 0 && r.order > best.order)) {
      best = { spec, order: r.order, value: r.decls[prop] };
    }
  }
  return best ? best.value : null;
}

/**
 * Selectors to consult for an element: the plain one, plus its body.touch twin
 * when (and only when) the device really is a touch device — the game sets that
 * class from the input mode, so a mouse user never inherits the touch layout.
 */
let TOUCH_DEVICE = false;
const T = (sel) => (TOUCH_DEVICE ? [sel, `body.touch ${sel}`] : [sel]);

/* ------------------------------------------------------------------ *
 * 2. value resolution
 * ------------------------------------------------------------------ */

function unit(tok, dev, axis) {
  if (tok == null) return null;
  tok = String(tok).trim();
  const m = /^(-?[\d.]+)(px|vw|vh|%|dvh|rem)?$/.exec(tok);
  if (!m) return null;
  const n = parseFloat(m[1]);
  switch (m[2]) {
    case 'vw': return (n / 100) * dev.w;
    case 'vh': case 'dvh': return (n / 100) * dev.h;
    case '%': return (n / 100) * (axis === 'y' ? dev.h : dev.w);
    case 'rem': return n * 16;
    default: return n;
  }
}

function px(v, dev, fallback = 0, axis = 'x') {
  if (v == null) return fallback;
  v = String(v);
  v = v.replace(/var\(--sa[trbl]\)/g, '0px');   // safe-area insets are 0 in the audit
  v = v.replace(/env\([^)]*\)/g, '0px');
  for (let i = 0; i < 6 && /[a-z]+\(/.test(v); i++) {
    v = v.replace(/(min|max)\(([^()]*)\)/g, (_, fn, args) => {
      const vals = args.split(',').map((a) => unit(a.trim(), dev, axis));
      if (vals.some((x) => x === null)) return '0px';
      return `${fn === 'min' ? Math.min(...vals) : Math.max(...vals)}px`;
    });
    v = v.replace(/calc\(([^()]*)\)/g, (_, expr) => {
      const js = expr
        .split(/([+\-*/])/)
        .map((t) => (/^[+\-*/]$/.test(t.trim()) || t.trim() === '' ? t : unit(t.trim(), dev, axis)))
        .join('');
      if (/null|NaN/.test(js)) return '0px';
      try { return `${Function(`"use strict";return (${js})`)()}px`; } catch { return '0px'; }
    });
  }
  const n = unit(v, dev, axis);
  return n === null ? fallback : n;
}
const pxY = (v, dev, fb = 0) => px(v, dev, fb, 'y');

/** "6px 13px 6px 7px" → {top,right,bottom,left} */
const box4 = (v, dev) => {
  const n = (v || '0').trim().split(/\s+/).map((p) => px(p, dev, 0));
  if (n.length === 1) return { top: n[0], right: n[0], bottom: n[0], left: n[0] };
  if (n.length === 2) return { top: n[0], right: n[1], bottom: n[0], left: n[1] };
  if (n.length === 3) return { top: n[0], right: n[1], bottom: n[2], left: n[1] };
  return { top: n[0], right: n[1], bottom: n[2], left: n[3] };
};

const borderWidth = (dev, names) => {
  const b = resolveProp(dev, names, 'border') || resolveProp(dev, names, 'border-width');
  if (!b) return 1;
  const m = /([\d.]+)px/.exec(b);
  return m ? parseFloat(m[1]) : 1;
};

const capWidth = (dev, names, natural) => {
  let out = natural;
  const w = resolveProp(dev, names, 'width');
  if (w && w.trim() !== 'auto') out = px(w, dev, out, 'x');
  const mw = resolveProp(dev, names, 'max-width');
  if (mw) out = Math.min(out, px(mw, dev, out, 'x'));
  return out;
};

/** Anchor a box from its inset declarations. */
function anchor(dev, names, w, h) {
  const left = resolveProp(dev, names, 'left');
  const right = resolveProp(dev, names, 'right');
  const top = resolveProp(dev, names, 'top');
  const bottom = resolveProp(dev, names, 'bottom');
  const tf = resolveProp(dev, names, 'transform') || '';
  const centredX = /translate\(\s*-50%/.test(tf) || /translateX\(\s*-50%/.test(tf);

  let x0, x1;
  if (left != null && /^50%$/.test(left.trim()) && centredX) {
    x0 = dev.w / 2 - w / 2; x1 = x0 + w;
  } else if (left != null && left.trim() !== 'auto') {
    x0 = px(left, dev, 0, 'x'); x1 = x0 + w;
  } else if (right != null && right.trim() !== 'auto') {
    x1 = dev.w - px(right, dev, 0, 'x'); x0 = x1 - w;
  } else {
    x0 = 0; x1 = w;
  }

  let y0, y1;
  if (top != null && top.trim() !== 'auto') {
    y0 = pxY(top, dev, 0); y1 = y0 + h;
  } else if (bottom != null && bottom.trim() !== 'auto') {
    y1 = dev.h - pxY(bottom, dev, 0); y0 = y1 - h;
  } else {
    y0 = 0; y1 = h;
  }
  return { x0, y0, x1, y1, w, h };
}

const LINE = 1.3;   // browser "normal" line-height, close enough for pill sizing

/* ------------------------------------------------------------------ *
 * 3. joystick zone config, read from the real source
 * ------------------------------------------------------------------ */
const num = (name, fallback) => {
  const m = new RegExp(`${name}:\\s*([\\d.]+)`).exec(TOUCH);
  return m ? parseFloat(m[1]) : fallback;
};
/**
 * The toast cap is enforced in js/game.js; read it from there so this audit can
 * never drift from the number of pills the game actually stacks on screen.
 */
const capSrc = /const cap = this\.isTouch \? (\d+) : (\d+);/.exec(GAME);
if (!capSrc) {
  console.log('  ✘ could not find the toast cap in js/game.js — the audit budget would be guesswork');
  process.exit(1);
}
const toastCap = { touch: Number(capSrc[1]), desktop: Number(capSrc[2]) };

const cfg = {
  zoneWidth: num('zoneWidth', 0.46),
  zoneBand: num('zoneBand', 250),
  zoneBandMax: num('zoneBandMax', 0.30),
};

/* ------------------------------------------------------------------ *
 * 4. element boxes
 * ------------------------------------------------------------------ */
function boxes(dev) {
  TOUCH_DEVICE = !!dev.touch;
  const b = {};

  /* --- top bar --- */
  const tbPad = box4(resolveProp(dev, ['#topbar'], 'padding'), dev);
  const chipPad = box4(resolveProp(dev, ['.tb-chip'], 'padding'), dev);
  const chipFont = px(resolveProp(dev, ['.tb-chip'], 'font-size'), dev, 14);
  const btnH = px(resolveProp(dev, ['.tb-btn'], 'height'), dev, 44);
  const chipH = chipPad.top + chipFont * LINE + Math.max(chipPad.bottom, 9); // clock chip has a bar
  b.topbar = { x0: 0, y0: 0, x1: dev.w, y1: tbPad.top + Math.max(chipH, btnH) + tbPad.bottom };
  b.topbar.w = dev.w; b.topbar.h = b.topbar.y1;

  /* --- toasts, at the cap the game enforces --- */
  const tPad = box4(resolveProp(dev, T('.toast'), 'padding'), dev);
  const tFont = px(resolveProp(dev, T('.toast'), 'font-size'), dev, 13.5);
  const tLh = parseFloat(resolveProp(dev, T('.toast'), 'line-height') || '1.35');
  const tGap = px(resolveProp(dev, T('#toasts'), 'gap'), dev, 7);
  const toastH = tPad.top + tFont * (isNaN(tLh) ? LINE : tLh) + tPad.bottom + 2 * borderWidth(dev, ['.toast']);
  const nToast = dev.touch ? toastCap.touch : toastCap.desktop;
  const toastsH = nToast * toastH + (nToast - 1) * tGap;
  b.toasts = anchor(dev, T('#toasts'), capWidth(dev, T('#toasts'), dev.w * 0.9), toastsH);

  /* --- prompt --- */
  const pPad = box4(resolveProp(dev, T('#prompt'), 'padding'), dev);
  const keyH = px(resolveProp(dev, ['#promptKey'], 'height'), dev, 34);
  const pText = px(resolveProp(dev, ['#promptText'], 'font-size'), dev, 15);
  const pSub = px(resolveProp(dev, ['#promptSub'], 'font-size'), dev, 11);
  const subTop = px(resolveProp(dev, ['#promptSub'], 'margin-top'), dev, 3);
  const promptH = pPad.top + Math.max(keyH, pText * LINE + pSub * LINE + subTop) + pPad.bottom
                + 2 * borderWidth(dev, T('#prompt'));
  b.prompt = anchor(dev, T('#prompt'), capWidth(dev, T('#prompt'), 400), promptH);

  /* --- held item pill --- */
  const hPad = box4(resolveProp(dev, T('#heldCard'), 'padding'), dev);
  const hIcon = px(resolveProp(dev, ['#heldIcon'], 'height'), dev, 38);
  const hName = px(resolveProp(dev, ['#heldName'], 'font-size'), dev, 15);
  const hKind = px(resolveProp(dev, ['#heldKind'], 'font-size'), dev, 10);
  const heldH = hPad.top + Math.max(hIcon, hName * 1.15 + hKind * LINE + 1) + hPad.bottom
              + 2 * borderWidth(dev, T('#heldCard'));
  b.held = anchor(dev, T('#heldCard'), capWidth(dev, T('#heldCard'), 260), heldH);

  /* --- rotate nudge (portrait only) --- */
  const rPad = box4(resolveProp(dev, T('#rotateHint'), 'padding'), dev);
  const rFont = px(resolveProp(dev, T('#rotateHint'), 'font-size'), dev, 11.5);
  const hintH = rPad.top + rFont * LINE + rPad.bottom + 2;
  const hintW = Math.min(dev.w * 0.9, 26 * rFont * 0.55 + rPad.left + rPad.right);
  b.rotateHint = anchor(dev, T('#rotateHint'), hintW, hintH);

  /* --- right-hand cluster: small buttons above the big one, wrapping in portrait --- */
  const smW = px(resolveProp(dev, T('.tbtn.sm'), 'width'), dev, 56);
  const smH = px(resolveProp(dev, T('.tbtn.sm'), 'height'), dev, 56);
  const bigW = px(resolveProp(dev, T('.tbtn.big'), 'width'), dev, 88);
  const bigH = px(resolveProp(dev, T('.tbtn.big'), 'height'), dev, 88);
  const padGap = px(resolveProp(dev, T('#actionPad'), 'gap'), dev, 9);
  const sideGap = px(resolveProp(dev, T('.tside'), 'gap'), dev, 8);
  const sideWrap = resolveProp(dev, T('.tside'), 'flex-wrap') === 'wrap';
  const sideW = px(resolveProp(dev, T('.tside'), 'width'), dev, 0, 'x');
  let padW, padH;
  if (sideWrap && sideW > 0) {
    const perRow = Math.max(1, Math.floor((sideW + sideGap) / (smW + sideGap)));
    const rows = Math.ceil(3 / perRow);
    padW = Math.max(sideW, bigW);
    padH = rows * smH + (rows - 1) * sideGap + padGap + bigH;
  } else {
    padW = Math.max(3 * smW + 2 * sideGap, bigW);
    padH = smH + padGap + bigH;
  }
  b.actionPad = anchor(dev, T('#actionPad'), padW, padH);

  /* --- rack slots --- */
  const rbW = px(resolveProp(dev, T('#rackPad .rbtn'), 'width'), dev, 46);
  const rbH = px(resolveProp(dev, T('#rackPad .rbtn'), 'height'), dev, 46);
  const rbGap = px(resolveProp(dev, T('#rackPad'), 'gap'), dev, 8);
  const labelHidden = resolveProp(dev, T('#rackPad .rack-label'), 'display') === 'none';
  // three slot buttons, their gaps, and the vertical "rack" label unless hidden
  const rackW = 3 * rbW + 2 * rbGap + (labelHidden ? 0 : rbGap + 16);
  b.rackPad = anchor(dev, T('#rackPad'), rackW, rbH);

  /* --- joystick: everywhere its zone allows the base to be DRAWN.
     TouchControls.stickMaxX() refuses to paint it under the right-hand cluster;
     this mirrors that clamp so the audit checks what the game really does. --- */
  const stickSize = px(resolveProp(dev, T('#stick'), 'width'), dev, 132);
  const half = stickSize / 2;
  const zoneW = dev.w * cfg.zoneWidth;
  const band = Math.min(cfg.zoneBand, dev.h * cfg.zoneBandMax);

  let maxX = dev.w - half - 8;
  for (const el of [b.actionPad, b.rackPad]) {
    if (el.x0 > half + 40) maxX = Math.min(maxX, el.x0 - half - 6);
  }
  maxX = Math.max(half + 8, maxX);

  const cxLo = half + 8;
  const cxHi = Math.max(cxLo, Math.min(zoneW, maxX));
  const cyLo = Math.max(dev.h - band, half + 8);
  const cyHi = Math.max(cyLo, dev.h - half - 8);
  b.stickZone = {
    x0: cxLo - half, y0: cyLo - half, x1: cxHi + half, y1: cyHi + half,
    travel: cxHi - cxLo, vTravel: cyHi - cyLo,
  };
  b.stickZone.w = b.stickZone.x1 - b.stickZone.x0;
  b.stickZone.h = b.stickZone.y1 - b.stickZone.y0;
  b.stickSize = stickSize;

  return b;
}

/* ------------------------------------------------------------------ *
 * 5. devices
 * ------------------------------------------------------------------ */
const FINGER = { hover: 'none', pointer: 'coarse' };
const MOUSE = { hover: 'hover', pointer: 'fine' };

const devices = [
  { name: 'iPhone SE   portrait', w: 375, h: 667, ...FINGER },
  { name: 'iPhone 14   portrait', w: 390, h: 844, ...FINGER },
  { name: 'Pixel 7     portrait', w: 412, h: 915, ...FINGER },
  { name: 'small phone portrait', w: 320, h: 568, ...FINGER },
  { name: 'iPad mini   portrait', w: 744, h: 1133, ...FINGER },
  { name: 'iPhone SE   landscape', w: 667, h: 375, ...FINGER },
  { name: 'iPhone 14   landscape', w: 844, h: 390, ...FINGER },
  { name: 'Pixel 7     landscape', w: 915, h: 412, ...FINGER },
  { name: 'small phone landscape', w: 568, h: 320, ...FINGER },
  { name: 'iPad mini   landscape', w: 1133, h: 744, ...FINGER },
  { name: 'desktop, portrait window', w: 800, h: 1000, ...MOUSE },
  { name: 'desktop, wide window', w: 1440, h: 900, ...MOUSE },
  { name: 'laptop, short window', w: 1280, h: 620, ...MOUSE },
].map((d) => ({
  ...d,
  touch: d.pointer === 'coarse',
  features: new Map([['hover', d.hover], ['pointer', d.pointer]]),
}));

/* ------------------------------------------------------------------ *
 * 6. the audit
 * ------------------------------------------------------------------ */
const overlap = (a, b) => a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5;
const fmt = (r) => `x ${r.x0.toFixed(0)}…${r.x1.toFixed(0)}, y ${r.y0.toFixed(0)}…${r.y1.toFixed(0)}`;
const gap = (a, b) => Math.max(b.x0 - a.x1, a.x0 - b.x1, b.y0 - a.y1, a.y0 - b.y1);

// Pairs that must never overlap. Toasts are transient, but they still must not
// cover the prompt, the held item, or a button you may need to press.
const PAIRS = [
  ['prompt', 'held'], ['prompt', 'toasts'], ['held', 'toasts'],
  ['prompt', 'topbar'], ['held', 'topbar'], ['toasts', 'topbar'],
  ['prompt', 'rackPad'], ['held', 'rackPad'], ['toasts', 'rackPad'],
  ['prompt', 'actionPad'], ['held', 'actionPad'], ['toasts', 'actionPad'],
  ['prompt', 'stickZone'], ['held', 'stickZone'], ['toasts', 'stickZone'],
  ['rackPad', 'actionPad'], ['rackPad', 'stickZone'], ['actionPad', 'stickZone'],
  ['rotateHint', 'prompt'], ['rotateHint', 'held'], ['rotateHint', 'toasts'],
  ['rotateHint', 'stickZone'], ['rotateHint', 'rackPad'], ['rotateHint', 'actionPad'],
];

// Elements that only exist in the touch build; a desktop window keeps the
// classic bottom-centre prompt and no on-screen controls at all.
const TOUCH_ONLY = new Set(['stickZone', 'rotateHint', 'rackPad', 'actionPad']);

console.log('\n=== HUD LAYOUT AUDIT ===');
console.log(`  css rules parsed   ${RULES.length}`);
console.log(`  toast budget       ${toastCap.touch} on touch / ${toastCap.desktop} on desktop (read from js/game.js)`);
console.log(`  joystick move zone left ${(cfg.zoneWidth * 100).toFixed(0)}% × bottom min(${cfg.zoneBand}px, ${(cfg.zoneBandMax * 100).toFixed(0)}% of height)\n`);

let checked = 0;
for (const dev of devices) {
  const b = boxes(dev);
  const portrait = dev.h > dev.w;
  const names = Object.keys(b).filter((k) => {
    if (k === 'stickSize') return false;
    if (TOUCH_ONLY.has(k) && !dev.touch) return false;
    if (k === 'rotateHint' && !portrait) return false;   // the game hides it in landscape
    return true;
  });
  const problems = [];

  for (const n of names) {
    const r = b[n];
    if (n === 'topbar' || n === 'stickZone') continue;   // these legitimately span the screen
    if (r.x0 < -0.5 || r.y0 < -0.5 || r.x1 > dev.w + 0.5 || r.y1 > dev.h + 0.5) {
      problems.push(`${n} falls off screen (${fmt(r)} in ${dev.w}×${dev.h})`);
    }
    if (r.w <= 0 || r.h <= 0) problems.push(`${n} collapsed to ${r.w.toFixed(0)}×${r.h.toFixed(0)}`);
  }

  // the clamp must not squeeze the move lane into something unusable
  if (dev.touch && b.stickZone.travel < 40) {
    problems.push(`the joystick clamp leaves only ${b.stickZone.travel.toFixed(0)}px of sideways travel — the move lane is too narrow`);
  }
  if (dev.touch && b.stickZone.vTravel < 30) {
    problems.push(`the joystick band leaves only ${b.stickZone.vTravel.toFixed(0)}px of vertical travel`);
  }

  for (const [p, q] of PAIRS) {
    if (!names.includes(p) || !names.includes(q)) continue;
    checked++;
    if (overlap(b[p], b[q])) {
      problems.push(`${p} overlaps ${q} — ${p} ${fmt(b[p])} vs ${q} ${fmt(b[q])}`);
    }
  }

  if (problems.length) {
    bad(`${dev.name} (${dev.w}×${dev.h})`);
    for (const p of problems) console.log(`      · ${p}`);
  } else {
    const tightest = PAIRS
      .filter(([p, q]) => names.includes(p) && names.includes(q))
      .map(([p, q]) => ({ pair: `${p}/${q}`, g: gap(b[p], b[q]) }))
      .sort((a, c) => a.g - c.g)[0];
    ok(`${dev.name.padEnd(25)} ${String(dev.w).padStart(4)}×${String(dev.h).padEnd(4)} clear — tightest gap ${tightest.g.toFixed(0)}px (${tightest.pair})`);
  }
}

/* ------------------------------------------------------------------ *
 * 7. sanity: prove the parser is really reading the stylesheet
 * ------------------------------------------------------------------ */
console.log('\n=== parser sanity ===');
{
  const port = devices.find((d) => d.name.startsWith('iPhone 14   portrait'));
  const bp = boxes(port);
  if (bp.toasts.y0 > 60) bad(`portrait toasts resolved to y=${bp.toasts.y0} — the touch placement layer was not picked up`);
  else ok(`portrait stack: toasts ${bp.toasts.y0.toFixed(0)}…${bp.toasts.y1.toFixed(0)}, held ${bp.held.y0.toFixed(0)}…${bp.held.y1.toFixed(0)}, prompt ${bp.prompt.y0.toFixed(0)}…${bp.prompt.y1.toFixed(0)}`);
  if (bp.topbar.y1 > 50) bad(`touch top bar is ${bp.topbar.y1.toFixed(0)}px tall — the compact layer is not applying to tablets`);
  else ok(`touch top bar compacts to ${bp.topbar.y1.toFixed(0)}px on a ${port.w}px-wide screen`);

  const land = devices.find((d) => d.name.startsWith('iPhone SE   landscape'));
  const bl = boxes(land);
  if (bl.prompt.x0 > 40) bad(`landscape prompt resolved to x=${bl.prompt.x0} — expected it anchored left`);
  else ok(`landscape: prompt anchored left at x ${bl.prompt.x0.toFixed(0)}, held pill right at x ${bl.held.x0.toFixed(0)}`);

  // a desktop window must keep the classic layout, not the touch one
  const desk = devices.find((d) => d.name.startsWith('desktop, portrait window'));
  const bd = boxes(desk);
  if (bd.prompt.y1 < desk.h - 100) bad(`a desktop portrait window lost its bottom-centre prompt (y ${bd.prompt.y0.toFixed(0)}…${bd.prompt.y1.toFixed(0)})`);
  else ok(`desktop portrait window keeps its bottom prompt at y ${bd.prompt.y0.toFixed(0)}`);

  // the joystick lane must stay clear of the cluster but remain usable
  const se = devices.find((d) => d.name.startsWith('iPhone SE   portrait'));
  const bs = boxes(se);
  ok(`portrait joystick lane x ${bs.stickZone.x0.toFixed(0)}…${bs.stickZone.x1.toFixed(0)} (${bs.stickZone.travel.toFixed(0)}px of travel), cluster starts at x ${bs.actionPad.x0.toFixed(0)}`);
}

console.log(`\n  ${checked} pair checks across ${devices.length} device sizes`);
if (failures) {
  console.log(`\n❌ LAYOUT AUDIT FAILED — ${failures} problem(s)\n`);
  process.exit(1);
}
console.log('\n✅ HUD LAYOUT AUDIT PASSED — no element can overlap another on any tested device\n');
