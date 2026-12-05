// Aim test: from every legal standing tile, does the real raycast pipeline put
// the crosshair on the station the chef is looking at? Also runs a full rush
// service and checks for scene-graph / DOM leaks.

class FakeEl {
  constructor(tag = 'div') {
    this.tagName = String(tag).toUpperCase();
    this.children = []; this.dataset = {}; this.parentNode = null;
    this._html = ''; this._text = '';
    const st = {};
    this.style = new Proxy(st, {
      get: (t, k) => (k === 'setProperty' || k === 'removeProperty' ? () => {} : (t[k] ?? '')),
      set: (t, k, v) => { t[k] = v; return true; },
    });
    this.classList = {
      _s: new Set(),
      add: (...c) => c.forEach((x) => this.classList._s.add(x)),
      remove: (...c) => c.forEach((x) => this.classList._s.delete(x)),
      toggle: (c, f) => { if (f === undefined) f = !this.classList._s.has(c); f ? this.classList._s.add(c) : this.classList._s.delete(c); return f; },
      contains: (c) => this.classList._s.has(c),
    };
  }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute() {} getAttribute() { return null; }
  addEventListener() {} removeEventListener() {}
  querySelector() { return new FakeEl(); }
  querySelectorAll() { return []; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
}
const byId = new Map();
const el = (id) => (byId.has(id) ? byId.get(id) : (byId.set(id, new FakeEl()), byId.get(id)));

const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === 'canvas') return { width: 512, height: 512 };
    if (k === 'measureText') return () => ({ width: 40 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const makeCanvas = () => ({
  width: 300, height: 150, style: {}, nodeName: 'CANVAS',
  getContext: () => ctxStub, addEventListener() {}, removeEventListener() {}, toDataURL: () => 'data:,',
});

globalThis.document = {
  createElement: (t) => (t === 'canvas' ? makeCanvas() : new FakeEl(t)),
  createElementNS: (ns, t) => (t === 'canvas' ? makeCanvas() : new FakeEl(t)),
  getElementById: el, querySelector: () => new FakeEl(), querySelectorAll: () => [],
  addEventListener() {}, removeEventListener() {},
  documentElement: new FakeEl('html'), body: new FakeEl('body'),
  exitPointerLock() {}, pointerLockElement: null, readyState: 'loading',
};
globalThis.window = {
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 0,
  AudioContext: null, webkitAudioContext: null, document: globalThis.document,
};
globalThis.self = globalThis.window;
globalThis.requestAnimationFrame = () => 0;
globalThis.HTMLCanvasElement = function () {};
globalThis.Image = function () { return { style: {} }; };

const THREE = await import('../vendor/three.module.js');
const { Game } = await import('../js/game.js');
const R = await import('../js/recipes.js');

const fail = [];
const ok = (m) => console.log('  ✔ ' + m);
const bad = (m) => { fail.push(m); console.log('  ✘ ' + m); };

const EYE = 1.62, REACH = 3.4;
const game = new Game();
game.renderer = { domElement: new FakeEl('canvas'), setSize() {}, setPixelRatio() {}, render() {}, shadowMap: {} };
game.initWorld();
game.state = 'playing';
game.day = 5;
game.dayMenu = R.DISH_LIST.slice();

const walkable = (x, z) => {
  const r = 0.34;
  if (x < -9.1 || x > 9.1 || z < -6.2 || z > 8.05) return false;
  for (const c of game.colliders) {
    if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return false;
  }
  return true;
};

function aimFrom(x, z, target) {
  game.pos.set(x, 0, z);
  const dx = target.x - x, dy = target.y - EYE, dz = target.z - z;
  game.yaw = Math.atan2(-dx, -dz);
  game.pitch = Math.max(-1.35, Math.min(1.25, Math.atan2(dy, Math.hypot(dx, dz))));
  game.updatePlayer(0);
  // the renderer normally refreshes world matrices each frame; do it by hand
  game.scene.updateMatrixWorld(true);
  game.updateFocus();
}

const box = new THREE.Box3();
const v = new THREE.Vector3();

console.log('\n=== Aiming: can the chef actually target every station? ===');
const stationHits = game.interactives.filter((m) => m.userData.interactive.type === 'appliance');
const spotFor = new Map();
for (const m of stationHits) {
  const st = m.userData.interactive.station;
  box.setFromObject(m);
  const centre = box.getCenter(new THREE.Vector3());
  let hits = 0, best = null, bestD = 1e9;
  for (let x = Math.floor((box.min.x - 3.6) * 4) / 4; x <= box.max.x + 3.6; x += 0.25) {
    for (let z = Math.floor((box.min.z - 3.6) * 4) / 4; z <= box.max.z + 3.6; z += 0.25) {
      if (!walkable(x, z)) continue;
      aimFrom(x, z, centre);
      const f = game.focus;
      if (f && f.type === 'appliance' && f.station.id === st.id && game.focusDist <= REACH) {
        hits++;
        const d = Math.hypot(centre.x - x, centre.z - z);
        if (d < bestD) { bestD = d; best = { x: +x.toFixed(2), z: +z.toFixed(2) }; }
      }
    }
  }
  if (!hits) bad(`${st.id.padEnd(9)} can NEVER be targeted from any legal standing tile`);
  else {
    spotFor.set(st.id, best);
    ok(`${st.id.padEnd(9)} targetable from ${String(hits).padStart(4)} tiles (closest ${bestD.toFixed(2)} m at ${best.x}, ${best.z})`);
  }
}

console.log('\n=== Aiming: can the chef pick up every pantry jar? ===');
const ingHits = game.interactives.filter((m) => m.userData.interactive.type === 'ingredient');
const jarSpot = new Map();
for (const m of ingHits) {
  const rec = m.userData.interactive;
  box.setFromObject(m);
  const centre = box.getCenter(new THREE.Vector3());
  let hits = 0, best = null, bestD = 1e9;
  for (let x = Math.floor((box.min.x - 3.0) * 4) / 4; x <= box.max.x + 3.0; x += 0.25) {
    for (let z = Math.floor((box.min.z - 3.0) * 4) / 4; z <= box.max.z + 3.0; z += 0.25) {
      if (!walkable(x, z)) continue;
      aimFrom(x, z, centre);
      const f = game.focus;
      if (f && f.type === 'ingredient' && f.itemId === rec.itemId) {
        hits++;
        const d = Math.hypot(centre.x - x, centre.z - z);
        if (d < bestD) { bestD = d; best = { x: +x.toFixed(2), z: +z.toFixed(2), pitch: +game.pitch.toFixed(2) }; }
      }
    }
  }
  if (!hits) bad(`${rec.itemId.padEnd(13)} can never be picked up`);
  else { jarSpot.set(rec.itemId, best); ok(`${rec.itemId.padEnd(13)} ${String(hits).padStart(3)} tiles · closest ${bestD.toFixed(2)} m`); }
}
if (jarSpot.size === 12) ok('all 12 raw ingredients are physically reachable and targetable');

console.log('\n=== Guest targeting across the pass ===');
const seated = [];
for (let i = 0; i < 5; i++) seated.push(game.patrons.spawn(5, () => {}));
for (let i = 0; i < 60 * 30; i++) game.patrons.update(1 / 60, () => {});
for (const g of seated) {
  if (g.state !== 'waiting') { bad(`${g.name} never reached seat ${g.index}`); continue; }
  let served = 0, bare = 0;
  for (let x = -4.2; x <= 5.4; x += 0.3) {
    for (let z = -5.1; z <= -2.0; z += 0.3) {
      if (!walkable(x, z)) continue;
      game.setHeld(g.dish.id);
      aimFrom(x, z, g.group.position.clone().setY(1.35));
      if (game.focus && game.focus.type === 'patron') served++;
      // with empty hands the guest must still be targetable so F can track the order
      game.setHeld(null);
      aimFrom(x, z, g.group.position.clone().setY(1.35));
      if (game.focus && game.focus.type === 'patron') bare++;
    }
  }
  if (!served) bad(`seat ${g.index} (x=${g.seat.x}) can never be served`);
  else ok(`seat ${g.index} at x=${String(g.seat.x).padStart(4)} · served from ${String(served).padStart(3)} spots, tracked from ${String(bare).padStart(3)}`);
}
game.setHeld(null);
game.patrons.clear();

console.log('\n=== Rush service: 6 guests, real frame loop, juggling two dishes ===');
const sceneCount = () => { let n = 0; game.scene.traverse(() => n++); return n; };
const before = sceneCount();

let spawned = 0, servedCount = 0, expiredCount = 0;
game.time = 0;
const frame = (dt) => {
  game.time += dt;
  game.updatePlayer(dt);
  game.updateFocus();
  game.updateStations(dt);
  game.patrons.update(dt, (pt) => { game.onPatronExpired(pt); expiredCount++; });
  game.updateHUD();
  game.kitchen.update(game.time, dt);
  game.updateEffects(dt);
  game.dayTime -= dt;
  game.scene.updateMatrixWorld(true);
};

function gotoStation(id) {
  const spot = spotFor.get(id);
  if (!spot) throw new Error('no known standing spot for ' + id);
  const m = stationHits.find((h) => h.userData.interactive.station.id === id);
  box.setFromObject(m);
  aimFrom(spot.x, spot.z, box.getCenter(v.clone()));
  if (!game.focus || game.focus.station?.id !== id) throw new Error(`walked to ${id} but the crosshair found ${game.focus?.station?.id ?? game.focus?.type ?? 'nothing'}`);
}
function gotoJar(itemId) {
  const spot = jarSpot.get(itemId);
  const m = ingHits.find((h) => h.userData.interactive.itemId === itemId);
  box.setFromObject(m);
  aimFrom(spot.x, spot.z, box.getCenter(v.clone()));
  if (!game.focus || game.focus.itemId !== itemId) throw new Error(`aimed at ${itemId} but got ${game.focus?.itemId ?? game.focus?.type ?? 'nothing'}`);
}
function runFrames(seconds) { for (let i = 0; i < Math.ceil(seconds * 60); i++) frame(1 / 60); }
function waitStation(id) {
  const s = game.stationById[id];
  let guard = 0;
  while (s.state === 'running' && guard++ < 3000) frame(1 / 60);
  if (s.state !== 'done') throw new Error(`${id} never finished (state=${s.state})`);
}
function pick(itemId) { gotoJar(itemId); if (game.held) throw new Error('hands full picking ' + itemId); game.interact(); if (game.held !== itemId) throw new Error('failed to pick ' + itemId); }
function feed(applianceId, itemId) {
  if (game.held !== itemId) pick(itemId);
  gotoStation(applianceId);
  const a = game.actionFor(game.stationById[applianceId]);
  if (!a.ok) throw new Error(`${applianceId} refused ${itemId}: ${a.text}`);
  game.interact();
}
function collect(applianceId) {
  gotoStation(applianceId);
  const s = game.stationById[applianceId];
  if (s.state !== 'done') throw new Error(`${applianceId} is not done (state=${s.state})`);
  if (game.held) park();
  game.interact();
}
function park() {
  if (!game.held) return;
  const held = game.held;
  if (R.INGREDIENTS[held] && R.INGREDIENTS[held].category === 'raw') { game.setHeld(null); return; }
  gotoStation('rack');
  game.interact();
  if (game.held) throw new Error('could not park ' + held + ' on the rack');
}
function unpark(itemId) {
  const rack = game.stationById['rack'];
  const i = rack.slots.indexOf(itemId);
  if (i === -1) return false;
  gotoStation('rack');
  game.takeRackSlot(rack, i);
  return game.held === itemId;
}
function serveGuest(guest) {
  const spot = spotFor.get('plating');
  aimFrom(spot.x, spot.z, guest.group.position.clone().setY(1.35));
  if (!game.focus || game.focus.type !== 'patron') throw new Error('could not target the guest to serve');
  const before = game.money;
  game.serve(guest);
  if (game.money <= before) throw new Error('serving paid nothing');
  servedCount++;
}

// Cook a dish for real, walking the kitchen, in the order the recipe demands.
function cookFor(guest) {
  const dish = guest.dish;
  for (const [ap, , out] of dish.steps) {
    const s = game.stationById[ap];
    const recipe = R.RECIPES_BY_APPLIANCE[ap].find((r) => r.output === out);
    const needed = recipe.inputs.filter((i) => !s.contents.includes(i));

    if (game.held && !needed.includes(game.held)) park();
    if (game.held && needed.includes(game.held)) feed(ap, game.held);

    for (const ing of recipe.inputs) {
      if (s.contents.includes(ing)) continue;
      if (game.held !== ing) {
        if (game.held) park();
        if (!unpark(ing)) pick(ing);
      }
      feed(ap, ing);
    }
    if (recipe.noInput) { gotoStation(ap); game.interact(); }
    if (s.state !== 'running') throw new Error(`${ap} did not start for ${out}`);
    waitStation(ap);
    collect(ap);
    if (game.held !== out) throw new Error(`collected ${game.held} not ${out}`);
    runFrames(0.2);
  }
  if (game.held !== dish.id) throw new Error('finished holding ' + game.held);
}

let rushError = null;
try {
  for (let wave = 0; wave < 6; wave++) {
    const guest = game.patrons.spawn(5, (pt) => { game.onPatronExpired(pt); expiredCount++; });
    if (!guest) throw new Error('no seat on wave ' + wave);
    spawned++;
    runFrames(6);                                  // guests trickle in while we cook
    if (guest.state === 'entering') runFrames(16);
    cookFor(guest);
    serveGuest(guest);
    runFrames(4);
  }
} catch (e) { rushError = e; }

if (rushError) bad('rush service failed: ' + rushError.message + '\n     ' + (rushError.stack || '').split('\n')[1]);
else ok(`6 guests cooked for and served, walking the whole kitchen (${servedCount} served, ${expiredCount} lost)`);

runFrames(200);
const after = sceneCount();
const drift = after - before;
console.log(`  scene nodes: ${before} → ${after} (${drift >= 0 ? '+' : ''}${drift})`);
if (drift > 40) bad(`scene graph grew by ${drift} nodes — likely a leak`);
else ok('no scene-graph leak after a full rush service');

const toasts = el('toasts').children.length;
if (toasts > 6) bad(`toast nodes piled up (${toasts})`);
else ok(`toast list capped (${toasts} live nodes)`);
const orders = el('ordersList').children.length;
if (orders > 6) bad(`order tickets piled up (${orders})`);
else ok(`order ticket list tidy (${orders} nodes)`);

console.log('\n=== Money, reputation and progression stayed sane ===');
if (!(game.money > 0)) bad('no money earned across 6 services');
else ok(`earned €${game.money} over 6 services`);
if (game.rep > 100 || game.rep < 0) bad('reputation out of range: ' + game.rep);
else ok(`reputation ${Math.round(game.rep)}/100`);
if (game.served !== servedCount) bad(`served counter ${game.served} != ${servedCount}`);
else ok('served counter matches');
if (game.state !== 'playing' && game.state !== 'dayend') bad('unexpected state after the rush: ' + game.state);
else ok('service state intact: ' + game.state);

console.log('\n' + (fail.length ? `❌ ${fail.length} PROBLEM(S):\n - ` + fail.join('\n - ') : '✅ AIM + RUSH SERVICE TESTS PASSED'));
process.exit(fail.length ? 1 : 0);
