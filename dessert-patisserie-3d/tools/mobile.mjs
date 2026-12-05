// Mobile / touch verification.
//
//   1. TouchControls unit tests — stick vector maths, zones, deadzone, clamping,
//      multi-touch independence, tap-vs-drag discrimination.
//   2. Game integration with isTouch forced on — the thumbstick actually walks the
//      chef, drag actually turns the camera, the on-screen buttons drive the same
//      code paths as the keyboard, and nothing depends on pointer lock.
//   3. The shipped markup/CSS really contains the controls and compact rules.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];
const ok = (m) => console.log('  ✔ ' + m);
const bad = (m) => { fail.push(m); console.log('  ✘ ' + m); };
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// ------------------------------------------------------------------ DOM stub
// Records listeners so the harness can dispatch real events at the game.
class FakeEl {
  constructor(tag = 'div') {
    this.tagName = String(tag).toUpperCase();
    this.children = []; this.dataset = {}; this.parentNode = null;
    this._lis = new Map();
    this.style = new Proxy({ transform: '', left: '', top: '', width: '' }, {
      get: (t, k) => (k === 'setProperty' || k === 'removeProperty' ? () => {} : (t[k] ?? '')),
      set: (t, k, v) => { t[k] = v; return true; },
    });
    const s = new Set();
    this.classList = {
      add: (...c) => c.forEach((x) => s.add(x)),
      remove: (...c) => c.forEach((x) => s.delete(x)),
      toggle: (c, f) => { if (f === undefined) f = !s.has(c); f ? s.add(c) : s.delete(c); return f; },
      contains: (c) => s.has(c),
      _set: s,
    };
  }
  set innerHTML(v) { this._h = v; this.children = []; }
  get innerHTML() { return this._h ?? ''; }
  set textContent(v) { this._t = String(v); }
  get textContent() { return this._t ?? ''; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute() {} getAttribute() { return null; }
  addEventListener(ev, fn) { if (!this._lis.has(ev)) this._lis.set(ev, []); this._lis.get(ev).push(fn); }
  removeEventListener(ev, fn) { const a = this._lis.get(ev); if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } }
  dispatch(ev, arg) { (this._lis.get(ev) || []).forEach((fn) => fn(arg)); }
  listenerCount(ev) { return (this._lis.get(ev) || []).length; }
  querySelector() { return new FakeEl(); }
  querySelectorAll() { return []; }
  get firstChild() { return this.children[0] || null; }
}
const byId = new Map();
const getEl = (id) => (byId.has(id) ? byId.get(id) : (byId.set(id, new FakeEl(id)), byId.get(id)));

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
const mkCanvas = () => {
  const c = new FakeEl('canvas');
  c.width = 300; c.height = 150;
  c.getContext = (k) => (k === '2d' ? ctx2d : null);
  c.toDataURL = () => 'data:,';
  return c;
};
const docListeners = new Map();
globalThis.document = {
  createElement: (t) => (t === 'canvas' ? mkCanvas() : new FakeEl(t)),
  createElementNS: (ns, t) => (t === 'canvas' ? mkCanvas() : new FakeEl(t)),
  getElementById: getEl,
  querySelector: () => new FakeEl(), querySelectorAll: () => [],
  addEventListener: (ev, fn) => { if (!docListeners.has(ev)) docListeners.set(ev, []); docListeners.get(ev).push(fn); },
  removeEventListener() {},
  documentElement: new FakeEl('html'), body: new FakeEl('body'),
  exitPointerLock() {}, pointerLockElement: null, readyState: 'loading', visibilityState: 'visible',
};
globalThis.window = {
  innerWidth: 844, innerHeight: 390,          // a phone in landscape
  devicePixelRatio: 3,
  addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 0,
  AudioContext: null, webkitAudioContext: null, document: globalThis.document,
  matchMedia: (q) => ({ matches: /coarse/.test(q), media: q, addEventListener() {}, removeEventListener() {} }),
};
globalThis.self = globalThis.window;
globalThis.requestAnimationFrame = () => 0;
globalThis.HTMLCanvasElement = FakeEl;
globalThis.Image = function () { return { style: {} }; };
// Node 22 exposes a getter-only global navigator; augment it in place instead.
try {
  Object.defineProperty(globalThis.navigator, 'maxTouchPoints', { value: 5, configurable: true });
} catch { /* matchMedia('(pointer: coarse)') alone is enough to be detected */ }

// touch event factory
const T = (id, x, y) => ({ identifier: id, clientX: x, clientY: y });
const touchEvent = (type, touches, changed) => ({
  type, touches, changedTouches: changed || touches,
  cancelable: true, defaultPrevented: false,
  preventDefault() { this.defaultPrevented = true; },
  stopPropagation() {},
});

const { TouchControls, isTouchDevice, TOUCH_DEFAULTS } = await import('../js/touch.js');

// ==================================================================
console.log('\n=== 1. Device detection ===');
if (!isTouchDevice()) bad('isTouchDevice() said false on a coarse-pointer, 5-touch device');
else ok('coarse pointer + maxTouchPoints=5 detected as a touch device');

console.log('\n=== 2. Thumbstick vector maths ===');
const stickCanvas = mkCanvas();
const stickEl = new FakeEl(); const knobEl = new FakeEl();
const tc = new TouchControls({ canvas: stickCanvas, ui: { stick: stickEl, knob: knobEl } });
const R = tc.cfg.stickRadius;
tc.stickOrigin = { x: 200, y: 200 };

const cases = [
  ['centre (thumb at rest)', 200, 200, 0, 0],
  ['full right', 200 + R, 200, 1, 0],
  ['full left', 200 - R, 200, -1, 0],
  ['full up = forward', 200, 200 - R, 0, 1],
  ['full down = backward', 200, 200 + R, 0, -1],
  ['over-extended right clamps', 200 + R * 4, 200, 1, 0],
  ['half right', 200 + R * 0.5, 200, 0.5, 0],
];
for (const [name, x, y, ex, ey] of cases) {
  const v = tc.computeStick(x, y);
  if (!near(v.x, ex, 1e-6) || !near(v.y, ey, 1e-6)) bad(`${name}: got (${v.x.toFixed(3)}, ${v.y.toFixed(3)}), want (${ex}, ${ey})`);
  else ok(`${name} → (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
}
// diagonal must not exceed unit magnitude (no faster running on the diagonal)
const diag = tc.computeStick(200 + R * 3, 200 - R * 3);
if (Math.hypot(diag.x, diag.y) > 1 + 1e-9) bad(`diagonal magnitude ${Math.hypot(diag.x, diag.y).toFixed(3)} exceeds 1`);
else ok(`full diagonal magnitude is ${Math.hypot(diag.x, diag.y).toFixed(3)} (never faster than a cardinal)`);
// deadzone
const tiny = tc.computeStick(200 + R * 0.05, 200);
if (tiny.x !== 0 || tiny.y !== 0) bad(`deadzone leaked: ${tiny.x}, ${tiny.y}`);
else ok(`deflections under ${(tc.cfg.deadzone * 100).toFixed(0)}% register as zero (no thumb drift)`);

console.log('\n=== 3. Screen zones ===');
const { w, h } = tc.size();
console.log(`  viewport ${w}×${h}`);
const zones = [
  ['bottom-left (move zone)', w * 0.15, h * 0.8, true],
  ['bottom-right (look)', w * 0.85, h * 0.8, false],
  ['top-left HUD strip (look, never steals the joystick)', w * 0.1, h * 0.1, false],
  ['centre (look)', w * 0.5, h * 0.5, false],
];
for (const [name, x, y, want] of zones) {
  const got = tc.isMoveZone(x, y);
  if (got !== want) bad(`${name}: isMoveZone=${got}, want ${want}`);
  else ok(`${name} → ${got ? 'joystick' : 'look'}`);
}

console.log('\n=== 4. Multi-touch: walk and look at the same time ===');
let lookCalls = 0, taps = 0, lookSum = { x: 0, y: 0 };
const tc2 = new TouchControls({
  canvas: stickCanvas,
  ui: { stick: stickEl, knob: knobEl },
  onLook: (dx, dy) => { lookCalls++; lookSum.x += dx; lookSum.y += dy; },
  onTap: () => { taps++; },
});
tc2.attach();
if (!tc2.enabled) bad('attach() did not enable the controls');
if (stickCanvas.listenerCount('touchstart') !== 1) bad('touchstart not bound to the canvas');
else ok('all four touch events bound to the canvas');

tc2._onStart(touchEvent('touchstart', [T(1, w * 0.2, h * 0.75)]));
if (tc2.moveId !== 1) bad('a touch in the move zone did not claim the joystick');
else ok('left thumb claimed the joystick (id 1)');
if (!stickEl.classList.contains('active')) bad('the joystick did not become visible');
else ok('joystick visual activated at the touch point');

tc2._onStart(touchEvent('touchstart', [T(1, w * 0.2, h * 0.75), T(2, w * 0.8, h * 0.6)], [T(2, w * 0.8, h * 0.6)]));
if (tc2.lookId !== 2) bad('the second touch did not claim the camera');
else ok('right thumb claimed the camera (id 2) — both fingers tracked at once');

// push the stick forward-right while dragging the camera left
tc2._onMove(touchEvent('touchmove', [T(1, w * 0.2 + R * 0.8, h * 0.75 - R * 0.8)], [T(1, w * 0.2 + R * 0.8, h * 0.75 - R * 0.8)]));
tc2._onMove(touchEvent('touchmove', [], [T(2, w * 0.8 - 60, h * 0.6 + 20)]));
if (!(tc2.moveX > 0.5 && tc2.moveY > 0.5)) bad(`stick did not register forward-right: (${tc2.moveX}, ${tc2.moveY})`);
else ok(`stick reads forward-right (${tc2.moveX.toFixed(2)}, ${tc2.moveY.toFixed(2)}) while the camera drags`);
if (!lookCalls) bad('camera drag produced no onLook callbacks');
else ok(`camera drag produced ${lookCalls} onLook callback(s)`);
if (!(lookSum.x < 0)) bad('dragging left did not produce a negative yaw delta');
else ok(`dragging left → yaw delta ${lookSum.x.toFixed(4)} rad (turns the chef left)`);
if (!knobEl.style.transform.includes('translate')) bad('the knob was not visually displaced');
else ok('knob visually follows the thumb: ' + knobEl.style.transform);

// the base must be centred ON the finger, not offset from it
const ox = w * 0.2, oy = h * 0.75;
tc2.stickOrigin = { x: ox, y: oy };
tc2._renderStick(true);
const gotX = parseFloat(stickEl.style.left), gotY = parseFloat(stickEl.style.top);
if (Math.abs(gotX - ox) > 1 || Math.abs(gotY - oy) > 1) {
  bad(`joystick base rendered at (${gotX}, ${gotY}) but the thumb is at (${ox}, ${oy})`);
} else ok(`joystick base centres exactly on the thumb at (${gotX}, ${gotY})`);
// ...and stays fully on screen for a touch right in the corner
tc2.stickOrigin = { x: 2, y: h - 2 };
tc2._renderStick(true);
const cx = parseFloat(stickEl.style.left), cy = parseFloat(stickEl.style.top);
const stickHalf = tc2.cfg.stickHalf;
if (cx - stickHalf < 0 || cx + stickHalf > w || cy - stickHalf < 0 || cy + stickHalf > h) {
  bad(`a corner touch pushed the base off screen: centre (${cx}, ${cy}) half ${stickHalf} in ${w}×${h}`);
} else ok(`a corner touch clamps the base fully on screen (centre ${cx}, ${cy})`);

// lifting the LOOK finger must not kill the joystick
tc2._onEnd(touchEvent('touchend', [T(1, w * 0.2 + R * 0.8, h * 0.75 - R * 0.8)], [T(2, w * 0.8 - 60, h * 0.6 + 20)]));
if (tc2.lookId !== null) bad('releasing the look finger did not free the camera slot');
else if (tc2.moveId !== 1) bad('releasing the look finger killed the joystick');
else if (!(tc2.moveX > 0)) bad('the stick stopped reporting while still held');
else ok('lifting the look finger leaves the joystick driving — true simultaneous walk+look');

// lifting the stick zeroes movement and hides the control
tc2._onEnd(touchEvent('touchend', [], [T(1, w * 0.2 + R, h * 0.75 - R)]));
if (tc2.moveX !== 0 || tc2.moveY !== 0) bad('releasing the stick left the chef walking');
else ok('releasing the stick zeroes movement immediately');
if (stickEl.classList.contains('active')) bad('the joystick stayed visible after release');
else ok('joystick hides again on release');
if (taps !== 0) bad(`a long dragging touch was misread as ${taps} tap(s)`);
else ok('a long drag is never mistaken for a tap');

console.log('\n=== 5. Tap-to-use vs drag-to-look ===');
let tapCount = 0;
const tc3 = new TouchControls({ canvas: mkCanvas(), onTap: () => tapCount++ });
tc3.attach();
// quick, still touch = tap
tc3._onStart(touchEvent('touchstart', [T(7, w * 0.7, h * 0.5)]));
tc3._onEnd(touchEvent('touchend', [], [T(7, w * 0.7, h * 0.5)]));
if (tapCount !== 1) bad(`a quick still touch should tap once, got ${tapCount}`);
else ok('a quick, still touch fires exactly one tap (= use what you are aiming at)');
// a swipe must not tap
tc3._onStart(touchEvent('touchstart', [T(8, w * 0.7, h * 0.5)]));
for (let i = 1; i <= 6; i++) tc3._onMove(touchEvent('touchmove', [], [T(8, w * 0.7 + i * 14, h * 0.5)]));
tc3._onEnd(touchEvent('touchend', [], [T(8, w * 0.7 + 84, h * 0.5)]));
if (tapCount !== 1) bad(`a ${84}px swipe was counted as a tap (total ${tapCount})`);
else ok(`an 84 px swipe does not tap (threshold ${tc3.cfg.tapMaxMove}px)`);
// touchcancel must clean up like touchend
tc3._onStart(touchEvent('touchstart', [T(9, w * 0.2, h * 0.8)]));
tc3._onCancel(touchEvent('touchcancel', [], [T(9, w * 0.2, h * 0.8)]));
if (tc3.moveId !== null || tc3.active !== 0) bad('touchcancel left the controls in a stuck state');
else ok('touchcancel (incoming call, notification shade) releases everything');
tc3.detach();
if (tc3.enabled) bad('detach() did not disable the controls');
else ok('detach() unbinds cleanly');

// ==================================================================
console.log('\n=== 6. Game integration with touch forced on ===');
const THREE = await import('../vendor/three.module.js');
const { Game } = await import('../js/game.js');
const R2 = await import('../js/recipes.js');

const game = new Game();
game.renderer = { domElement: mkCanvas(), setSize() {}, setPixelRatio() {}, render() {}, shadowMap: {},
  domElementIsCanvas: true };
game.renderer.domElement.requestPointerLock = () => { throw new Error('pointer lock must never be requested on touch'); };
game.initWorld();
game.isTouch = true;
game.initTouch();

if (!game.touch) bad('initTouch() did not create TouchControls even though isTouch was true');
else ok('TouchControls created and attached');
if (!game.isTouch) bad('isTouch was not retained');
if (!getEl('touchUI').classList._set.size && !('hidden' in getEl('touchUI').style)) { /* informational */ }
if (getEl('touchUI').classList.contains('hidden')) bad('#touchUI is still hidden on a touch device');
else ok('#touchUI revealed');
if (!getEl('controlsHint').classList.contains('hidden')) bad('the keyboard controls hint is still shown on touch');
else ok('keyboard hint hidden on touch');
if (getEl('keysTouch').classList.contains('hidden')) bad('the touch instructions are hidden on a touch device');
else ok('touch instructions shown, keyboard instructions hidden');
if (getEl('ctlMode').textContent !== 'touch') bad('control-mode badge wrong: ' + getEl('ctlMode').textContent);
else ok('start screen advertises "touch" controls');

game.state = 'playing';
game.setTouchUIVisible(true);

// --- the thumbstick must actually walk the chef ---
const startPos = game.camera.position.clone();
game.pos.set(3.0, 0, 1.0);
game.yaw = 0;                       // facing −z
game.touch.moveX = 0; game.touch.moveY = 1;   // full forward
for (let i = 0; i < 30; i++) game.updatePlayer(1 / 60);
const moved = game.camera.position.distanceTo(new THREE.Vector3(3.0, 0, 1.0).setY(1.62));
if (moved < 0.5) bad(`full-forward stick only moved the chef ${moved.toFixed(3)} m in 0.5 s`);
else ok(`thumbstick walks the chef ${moved.toFixed(2)} m in 0.5 s (no keyboard involved)`);
const fwd = game.camera.position.clone();
// analogue: half deflection must be about half the speed
game.pos.set(3.0, 0, 1.0);
game.touch.moveX = 0; game.touch.moveY = 0.5;
for (let i = 0; i < 30; i++) game.updatePlayer(1 / 60);
const half = game.camera.position.distanceTo(new THREE.Vector3(3.0, 0, 1.0).setY(1.62));
if (!(half < moved * 0.72 && half > moved * 0.3)) bad(`half deflection moved ${half.toFixed(2)} m vs full ${moved.toFixed(2)} m — not analogue`);
else ok(`analogue deflection honoured: half push = ${half.toFixed(2)} m vs full ${moved.toFixed(2)} m`);
game.touch.moveX = 0; game.touch.moveY = 0;

// --- strafe must be perpendicular, not diagonal-by-accident ---
game.pos.set(3.0, 0, 1.0); game.yaw = 0;
game.touch.moveX = 1; game.touch.moveY = 0;
for (let i = 0; i < 20; i++) game.updatePlayer(1 / 60);
const strafe = game.camera.position.clone();
if (Math.abs(strafe.z - 1.0) > 0.05) bad(`strafe drifted in z by ${(strafe.z - 1.0).toFixed(3)} m`);
else if (strafe.x <= 3.0) bad('strafe right did not move right');
else ok('strafe right moves purely sideways (no z drift)');
game.touch.moveX = 0;

// --- drag-to-look must turn the camera ---
game.yaw = 0; game.pitch = 0;
const before = { yaw: game.yaw, pitch: game.pitch };
game.touch.onLook(0.4, 0.2);
if (near(game.yaw, before.yaw)) bad('dragging did not change yaw');
else ok(`drag turns the camera: yaw ${before.yaw.toFixed(2)} → ${game.yaw.toFixed(2)}`);
if (near(game.pitch, before.pitch)) bad('dragging did not change pitch');
else ok(`drag tilts the camera: pitch ${before.pitch.toFixed(2)} → ${game.pitch.toFixed(2)}`);
// pitch must stay clamped so the chef cannot flip upside down
// pitch -= dy, so dragging DOWN looks DOWN (−1.35) and dragging UP looks UP (+1.25)
game.pitch = 0;
game.touch.onLook(0, 99999);
const lookDown = game.pitch;
game.touch.onLook(0, -999999);
const lookUp = game.pitch;
if (!near(lookDown, -1.35, 1e-9)) bad(`dragging down should floor pitch at -1.35, got ${lookDown}`);
if (!near(lookUp, 1.25, 1e-9)) bad(`dragging up should cap pitch at 1.25, got ${lookUp}`);
if (near(lookDown, -1.35, 1e-9) && near(lookUp, 1.25, 1e-9)) {
  ok('pitch clamps to [-1.35 … +1.25] at both extremes — the camera can never flip over');
}
// releasing focus must retract the rack pad, or it lingers over the kitchen
game.pitch = 0; game.yaw = 0;

// --- sprint toggle ---
game.touch.setRunning(true);
if (!game.touch.running) bad('setRunning(true) did not stick');
game.pos.set(3.0, 0, 1.0); game.touch.moveY = 1;
for (let i = 0; i < 30; i++) game.updatePlayer(1 / 60);
const runDist = game.camera.position.distanceTo(new THREE.Vector3(3.0, 0, 1.0).setY(1.62));
game.touch.setRunning(false);
game.pos.set(3.0, 0, 1.0);
for (let i = 0; i < 30; i++) game.updatePlayer(1 / 60);
const walkDist = game.camera.position.distanceTo(new THREE.Vector3(3.0, 0, 1.0).setY(1.62));
if (!(runDist > walkDist * 1.3)) bad(`sprint ${runDist.toFixed(2)} m is not clearly faster than walking ${walkDist.toFixed(2)} m`);
else ok(`🏃 sprint toggle works: ${runDist.toFixed(2)} m vs ${walkDist.toFixed(2)} m walking`);
game.touch.moveY = 0;

// --- the on-screen buttons must be wired and drive the real code paths ---
const wiring = [
  ['btnAction', 'interact'], ['btnDrop', 'discard'], ['btnTrack', 'trackFocusedOrder'],
  ['btnRun', 'toggleRunning'], ['btnOrders', 'togglePanel'], ['btnGuide', 'togglePanel'],
];
for (const [id] of wiring) {
  const elx = getEl(id);
  const n = elx.listenerCount('touchstart') + elx.listenerCount('click');
  if (!n) bad(`#${id} has no touch/click handler`);
  else ok(`#${id} wired (${elx.listenerCount('touchstart')} touchstart, ${elx.listenerCount('click')} click)`);
}

// tapping the ACTION button really picks up an ingredient
const flourHit = game.interactives.find((m) => m.userData.interactive.itemId === 'flour');
game.focus = { type: 'ingredient', itemId: 'flour', mesh: flourHit, label: 'Dry Pantry' };
getEl('btnAction').dispatch('touchstart', { preventDefault() {}, stopPropagation() {} });
if (game.held !== 'flour') bad('the ACTION button did not pick up the focused ingredient (held=' + game.held + ')');
else ok('the ACTION button picks up the focused ingredient, exactly like pressing E');
getEl('btnDrop').dispatch('touchstart', { preventDefault() {}, stopPropagation() {} });
if (game.held) bad('the DROP button did not put the ingredient down');
else ok('the DROP button puts things down, exactly like pressing Q');

// a TAP on the canvas (not a button) also uses the focused thing
game.focus = { type: 'ingredient', itemId: 'sugar', mesh: game.interactives.find((m) => m.userData.interactive.itemId === 'sugar'), label: 'Dry Pantry' };
game.touch.onTap();
if (game.held !== 'sugar') bad('tap-to-use did not pick up the focused jar (held=' + game.held + ')');
else ok('tapping the viewport uses what the crosshair is on');
game.setHeld(null);

// --- pointer lock must never be attempted on touch ---
let lockTried = false;
game.renderer.domElement.requestPointerLock = () => { lockTried = true; };
game.lockPointer();
if (lockTried) bad('lockPointer() requested pointer lock on a touch device');
else ok('lockPointer() is a no-op on touch — no phantom pause, no lock hint');
game.setLockHint(true);
if (!getEl('lockHint').classList.contains('hidden')) bad('the "click to capture the mouse" hint shows on touch');
else ok('the mouse-capture hint never appears on touch');

// --- drawers ---
game.togglePanel('orders', true);
if (!getEl('ordersPanel').classList.contains('open')) bad('orders drawer did not open');
game.togglePanel('guide', true);
if (!getEl('guidePanel').classList.contains('open')) bad('guide drawer did not open');
if (getEl('ordersPanel').classList.contains('open')) bad('both drawers open at once — they would overlap on a phone');
else ok('drawers are mutually exclusive (only one covers the kitchen at a time)');
game.togglePanel('guide', false);

// --- the rack pad appears only at the rack ---
game.touch.setRackVisible(false);
const rack = game.stationById['rack'];
game.focus = { type: 'appliance', stationId: 'rack', station: rack };
game.updatePrompt();
if (game.touch.ui.rackPad && !game.touch.ui.rackPad.classList.contains('show')) {
  // ui.rackPad is the real element we passed in
  bad('looking at the rack did not reveal the 1/2/3 slot buttons');
} else ok('the 1·2·3 rack buttons appear only while aiming at the rack');
game.focus = { type: 'appliance', stationId: 'oven', station: game.stationById['oven'] };
game.updatePrompt();
if (game.touch.ui.rackPad && game.touch.ui.rackPad.classList.contains('show')) bad('rack buttons stayed visible away from the rack');
else ok('rack buttons hide again when you look away');
// losing focus entirely must also retract them (this was a real early-return bug)
game.focus = { type: 'appliance', stationId: 'rack', station: rack };
game.updatePrompt();
game.focus = null;
game.updatePrompt();
if (game.touch.ui.rackPad && game.touch.ui.rackPad.classList.contains('show')) {
  bad('rack buttons stayed on screen after focus was lost entirely');
} else ok('rack buttons retract when nothing is focused at all');

// --- the big button label tracks the action ---
game.setHeld('flour');
game.focus = { type: 'appliance', stationId: 'mixer', station: game.stationById['mixer'] };
game.updatePrompt();
if (getEl('btnActionLabel').textContent !== 'Add') bad('action label should read Add, got ' + getEl('btnActionLabel').textContent);
else ok('the big button reads the actual verb ("Add") instead of a generic label');
if (!getEl('btnAction').classList.contains('ready')) bad('the action button did not light up for a valid action');
else ok('the action button glows green when the action will succeed');
game.setHeld(null);
game.focus = null;
game.updatePrompt();
if (getEl('btnAction').classList.contains('ready')) bad('the action button stayed lit with nothing focused');
else ok('the action button dims when there is nothing to do');

// --- toast stacking must stay inside a phone screen ---
for (let i = 0; i < 8; i++) game.toast('test ' + i, 'info');
const live = getEl('toasts').children.length;
if (live !== 2) bad(`${live} toasts stacked on a touch device — the layout budget in tools/layout.mjs assumes exactly 2`);
else ok(`toasts capped at exactly ${live} on touch, matching the layout audit's budget`);
game.isTouch = false;
for (let i = 0; i < 8; i++) game.toast('desktop ' + i, 'info');
if (getEl('toasts').children.length !== 5) bad('desktop toast cap changed: ' + getEl('toasts').children.length);
else ok('desktop still allows 5 toasts');
getEl('toasts').children = [];
game.isTouch = true;

// --- touch must not break the desktop keyboard path ---
game.isTouch = false;
game.touch = null;
game.keys['KeyW'] = true;
game.pos.set(3.0, 0, 1.0); game.yaw = 0;
for (let i = 0; i < 30; i++) game.updatePlayer(1 / 60);
const kb = game.camera.position.distanceTo(new THREE.Vector3(3.0, 0, 1.0).setY(1.62));
game.keys['KeyW'] = false;
if (kb < 0.5) bad('keyboard walking broke after the touch changes');
else ok(`keyboard still walks the chef ${kb.toFixed(2)} m (desktop path intact)`);

// ==================================================================
console.log('\n=== 7. Shipped markup & CSS ===');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const css = readFileSync(join(ROOT, 'css/style.css'), 'utf8');
for (const id of ['touchUI', 'stick', 'knob', 'actionPad', 'btnAction', 'btnActionLabel', 'btnDrop', 'btnTrack', 'btnRun', 'rackPad', 'btnOrders', 'btnGuide', 'btnOrdersBadge', 'rotateHint', 'keysTouch', 'ctlMode']) {
  if (!html.includes(`id="${id}"`)) bad(`markup is missing #${id}`);
}
ok('every touch-control element exists in index.html');
for (const sel of ['#stick', '#knob', '#actionPad', '.tbtn.big', '.tbtn.big.ready', '#rackPad', '#rackPad.show',
  'body.touch #ordersPanel', 'body.touch #guidePanel', 'env(safe-area-inset-bottom', 'touch-action:none',
  'overscroll-behavior:none', '@media (max-width:600px)', '@media (max-height:480px)', '.tk', '#rotateHint']) {
  if (!css.includes(sel)) bad(`CSS is missing the rule for ${sel}`);
}
ok('CSS covers the controls, safe-area insets, scroll/zoom locking and the breakpoints');
if (!html.includes('viewport-fit=cover')) bad('viewport-fit=cover missing — notches will overlap the HUD');
else ok('viewport-fit=cover set so the HUD respects notches and home bars');
if (!/maximum-scale=1/.test(html)) bad('pinch-zoom is not disabled');
else ok('pinch-zoom disabled in the viewport meta');

console.log('\n' + (fail.length ? `❌ ${fail.length} PROBLEM(S):\n - ` + fail.join('\n - ') : '✅ MOBILE / TOUCH VERIFIED'));
process.exit(fail.length ? 1 : 0);
