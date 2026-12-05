// Full headless playthrough: drives the REAL Game class through cooking and
// serving every one of the 10 desserts, using only stubbed DOM/canvas/WebGL.

// ------------------------------------------------------------------ DOM stub
class FakeEl {
  constructor(tag = 'div') {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.dataset = {};
    this.parentNode = null;
    this._html = ''; this._text = '';
    const st = {};
    this.style = new Proxy(st, {
      get: (t, k) => (k === 'setProperty' ? () => {} : k === 'removeProperty' ? () => {} : (t[k] ?? '')),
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
  focus() {} click() {}
}

const byId = new Map();
function el(id) {
  if (!byId.has(id)) byId.set(id, new FakeEl());
  return byId.get(id);
}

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
  getElementById: (id) => el(id),
  querySelector: () => new FakeEl(),
  querySelectorAll: () => [],
  addEventListener() {}, removeEventListener() {},
  documentElement: new FakeEl('html'), body: new FakeEl('body'),
  exitPointerLock() {}, pointerLockElement: null,
  // keep the module's auto-boot deferred: the harness builds its own Game
  readyState: 'loading',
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

// ------------------------------------------------------------------ harness
const THREE = await import('../vendor/three.module.js');
const { Game } = await import('../js/game.js');
const R = await import('../js/recipes.js');

const fail = [];
const ok = (m) => console.log('  ✔ ' + m);
const bad = (m) => { fail.push(m); console.log('  ✘ ' + m); };

const game = new Game();
// fake renderer (WebGL is not available headless)
game.renderer = {
  domElement: new FakeEl('canvas'),
  setSize() {}, setPixelRatio() {}, render() {},
  shadowMap: {}, capabilities: {},
};
game.initWorld();
game.state = 'playing';
game.day = 1;
game.dayMenu = R.DISH_LIST.slice(0, 4);
game.updateHUD();
ok('Game world built headlessly (' + game.stations.length + ' stations)');

const st = (id) => game.stationById[id];
if (!st('rack')) bad('rack station missing'); else ok("mise-en-place rack present with " + st('rack').slots.length + ' slots');

function focusStation(id) { game.focus = { type: 'appliance', stationId: id, station: st(id) }; }
function tick(seconds) {
  const n = Math.ceil(seconds * 60);
  for (let i = 0; i < n; i++) game.updateStations(1 / 60);
}
const grab = (itemId) => game.setHeld(itemId);

// A competent chef: raw ingredients are free to bin, but a prepared component
// gets parked on the rack (or dropped into a machine that still wants it).
function parkHeld() {
  if (!game.held) return true;
  const held = game.held;
  if (R.INGREDIENTS[held] && R.INGREDIENTS[held].category === 'raw') {
    game.setHeld(null);           // walk back to the pantry, it costs nothing
    return true;
  }
  const rack = st('rack');
  if (rack.slots.indexOf(null) !== -1) {
    focusStation('rack');
    const a = game.actionFor(rack);
    if (a.kind !== 'rackstore') return false;
    game.interact();
    return !game.held;
  }
  for (const ap of ['plating', 'freezer', 'oven', 'stove', 'torch', 'waffle', 'mixer', 'whipper']) {
    const s2 = st(ap);
    if (s2.kind === 'rack' || s2.state !== 'idle') continue;
    if (R.canAddIngredient(ap, s2.contents, held)) {
      focusStation(ap);
      game.interact();
      return !game.held;
    }
  }
  return false;
}

function takeFromRack(itemId) {
  const rack = st('rack');
  const i = rack.slots.indexOf(itemId);
  if (i === -1) return false;
  focusStation('rack');
  game.takeRackSlot(rack, i);
  return game.held === itemId;
}

function resetWorld() {
  game.setHeld(null);
  for (const s2 of game.stations) {
    if (s2.kind === 'rack') { s2.slots = [null, null, null]; game.refreshStation(s2); continue; }
    if (s2.kind !== 'appliance') continue;
    s2.contents = []; s2.state = 'idle'; s2.progress = 0; s2.output = null; s2.recipe = null;
    game.refreshStation(s2);
  }
}

// ------------------------------------------------------------------ cook one dish
function cookDish(dish) {
  for (const [ap, , out] of dish.steps) {
    const station = st(ap);
    const recipe = R.RECIPES_BY_APPLIANCE[ap].find((r) => r.output === out);
    if (!recipe) throw new Error(`no ${ap} recipe produces ${out}`);

    const needed = recipe.inputs.filter((i) => !station.contents.includes(i));

    // put down anything this machine does not want
    if (game.held && !needed.includes(game.held) && !parkHeld()) {
      throw new Error(`nowhere to park ${game.held} before ${ap}:${out}`);
    }
    // ...but if we are already carrying something it does want, load that first
    if (game.held && needed.includes(game.held)) {
      focusStation(ap);
      const a = game.actionFor(station);
      if (!a.ok) throw new Error(`${ap} refused ${game.held}: ${a.text}`);
      game.interact();
      if (game.held) throw new Error(`${ap} did not take ${game.held}`);
    }

    for (const ing of recipe.inputs) {
      if (station.contents.includes(ing)) continue;
      if (game.held !== ing) {
        if (game.held && !parkHeld()) throw new Error(`nowhere to park ${game.held} before picking ${ing}`);
        if (!takeFromRack(ing)) grab(ing);
        if (game.held !== ing) throw new Error(`could not get hold of ${ing}`);
      }
      focusStation(ap);
      const a = game.actionFor(station);
      if (!a.ok) throw new Error(`${ap} refused ${ing}: ${a.text}`);
      game.interact();
      if (game.held) throw new Error(`${ap} did not consume ${ing}`);
    }

    if (recipe.noInput) {
      focusStation(ap);
      const a = game.actionFor(station);
      if (!a.ok) throw new Error(`${ap} refused to run: ${a.text}`);
      game.interact();
    }

    if (station.state !== 'running') throw new Error(`${ap} never started (state=${station.state}) for ${out}`);
    if (station.output !== out) throw new Error(`${ap} is producing ${station.output}, expected ${out}`);

    tick(recipe.duration + 0.4);
    if (station.state !== 'done') throw new Error(`${ap} did not finish ${out}`);

    if (game.held && !parkHeld()) throw new Error(`nowhere to park ${game.held} before collecting ${out}`);
    focusStation(ap);
    const ca = game.actionFor(station);
    if (ca.kind !== 'collect') throw new Error('collect prompt wrong: ' + ca.kind);
    game.interact();
    if (game.held !== out) throw new Error(`collected ${game.held}, expected ${out}`);
    if (station.state !== 'idle' || station.contents.length) throw new Error(`${ap} did not reset after collecting`);
  }
  return game.held;
}

console.log('\n=== Cooking all 10 desserts the way a player would ===');
for (const d of R.DISH_LIST) {
  resetWorld();
  try {
    const made = cookDish(d);
    if (made !== d.id) { bad(`${d.name}: ended holding ${made}`); continue; }
    if (!R.DISHES[made]) bad(`${d.name}: result is not a dish`);
    ok(`${String(d.number).padStart(2)}. ${d.icon} ${d.name.padEnd(26)} cooked & plated`);
  } catch (e) { bad(`${d.name}: ${e.message}`); }
}
resetWorld();
if (st('rack').slots.some(Boolean)) bad('rack leaked items after all dishes were cooked');
else ok('the rack drains cleanly between dishes');
if (st('plating').contents.length) bad('the pass leaked components');
else ok('the pass drains cleanly between dishes');

// ------------------------------------------------------------------ serving
console.log('\n=== In-world status sprites ===');
{
  const rack = st('rack');
  game.refreshStation(rack);
  if (!rack.sprite.visible) bad('the rack status sprite is hidden while empty');
  else ok('rack sprite shows its 3 empty slots');
  game.setHeld('baked_sponge');
  game.focus = { type: 'appliance', stationId: 'rack', station: rack };
  game.interact();
  if (rack.slots[0] !== 'baked_sponge') bad('rack did not store the sponge');
  else ok('rack stores a parked component in slot 1');
  game.focus = { type: 'appliance', stationId: 'rack', station: rack };
  const ra = game.actionFor(rack);
  if (ra.kind !== 'racktake' || ra.slot !== 0) bad('rack take prompt wrong: ' + ra.kind);
  else ok('empty-handed at the rack offers "Take Golden Sponge Cake"');
  game.interact();
  if (game.held !== 'baked_sponge' || rack.slots[0] !== null) bad('rack did not hand the sponge back');
  else ok('rack returns the parked component and frees the slot');
  game.setHeld(null);

  const oven = st('oven');
  game.refreshStation(oven);
  if (oven.sprite.visible) bad('an idle empty oven still shows a status card');
  else ok('idle empty appliances show no status card');
  oven.contents = ['sponge_batter'];
  oven.state = 'running'; oven.progress = 0.4; oven.output = 'baked_sponge'; oven.duration = 4.4;
  game.drawStationSprite(oven);
  if (!oven.sprite.visible) bad('a running oven shows no progress card');
  else ok('a running oven shows its progress card');
  oven.state = 'done';
  game.drawStationSprite(oven);
  if (!oven.sprite.visible) bad('a finished oven shows no ready card');
  else ok('a finished oven shows "ready to collect"');
  game.resetStation(oven);
}

console.log('\n=== Service: guests, tickets, tips, patience ===');
const p1 = game.patrons.spawn(1, (p) => game.onPatronExpired(p));
if (!p1) bad('could not spawn a guest');
for (let i = 0; i < 60 * 20; i++) game.patrons.update(1 / 60, (p) => game.onPatronExpired(p));
if (p1.state !== 'waiting') bad('guest never reached the counter: ' + p1.state);
else ok(`${p1.name} walked in and ordered ${p1.dish.icon} ${p1.dish.name}`);

// wrong dish must be refused, without losing it or paying out
game.setHeld(p1.dish.id === 'creme_brulee' ? 'molten_lava_cake' : 'creme_brulee');
const moneyBefore = game.money, repBefore = game.rep;
game.focus = { type: 'patron', patron: p1 };
game.serve(p1);
if (game.money !== moneyBefore) bad('serving the WRONG dish paid out money');
else if (!game.held) bad('serving the wrong dish destroyed the dessert');
else if (p1.state !== 'waiting') bad('serving the wrong dish changed the guest state');
else ok('a wrong dessert is refused — no money, no lost plate');

// right dish pays, tips and clears the hands
game.setHeld(p1.dish.id);
game.focus = { type: 'patron', patron: p1 };
game.serve(p1);
if (game.held) bad('serving did not clear the chef\'s hands');
else if (p1.state !== 'happy') bad('guest did not react happily: ' + p1.state);
else if (game.money <= moneyBefore) bad('no payment recorded');
else ok(`${p1.name} paid €${game.money - moneyBefore} (dish €${p1.dish.price} + tip)`);
if (game.rep <= repBefore) bad('reputation did not rise on a good serve');
else ok(`reputation ${Math.round(repBefore)} → ${Math.round(game.rep)}`);
if (game.served !== 1) bad('served counter wrong: ' + game.served);

// letting the clock run out must cost reputation
for (let i = 0; i < 60 * 200; i++) game.patrons.update(1 / 60, (p) => game.onPatronExpired(p));
if (p1.state !== 'leaving' && !p1.dead) bad('served guest never walked out');
else ok('served guest celebrates then leaves');

const p2 = game.patrons.spawn(1, (p) => game.onPatronExpired(p));
const rep2 = game.rep;
for (let i = 0; i < 60 * 200; i++) game.patrons.update(1 / 60, (p) => game.onPatronExpired(p));
if (game.rep >= rep2) bad('an ignored guest did not cost reputation');
else ok(`ignoring ${p2.name} cost ${Math.round(rep2 - game.rep)} reputation`);
if (game.missed !== 1) bad('missed counter wrong: ' + game.missed);

// ------------------------------------------------------------------ station guards
console.log('\n=== Station guards ===');
const mixer = st('mixer');
game.setHeld('flour');
focusStation('mixer');
if (!game.actionFor(mixer).ok) bad('mixer refused flour');
game.interact();
game.setHeld('strawberries');
focusStation('mixer');
if (game.actionFor(mixer).ok) bad('mixer accepted strawberries (no such recipe)');
else ok('mixer rejects an ingredient that belongs to no mixer recipe');
game.setHeld('strawberry_shortcake');
focusStation('oven');
if (game.actionFor(st('oven')).ok) bad('oven accepted a finished dessert');
else ok('appliances refuse a finished dessert');
game.setHeld('flour');
focusStation('mixer');
game.interact();
game.setHeld('flour');
focusStation('mixer');
if (game.actionFor(mixer).ok) bad('mixer accepted a duplicate ingredient');
else ok('the same ingredient cannot be added twice');
// Q clears a half-built station
game.focus = { type: 'appliance', stationId: 'mixer', station: mixer };
game.discard();
if (mixer.contents.length) bad('Q did not empty the half-built mixer');
else ok('Q empties a half-built station');

// torch dishes are produced at the torch, not the pass
focusStation('torch');
game.setHeld('baked_custard');
game.interact();
tick(3.2);
if (st('torch').state !== 'done' || st('torch').output !== 'creme_brulee') bad('torch did not finish the brûlée');
else ok('torch caramelises custard into a finished Crème Brûlée');
game.setHeld(null); game.interact();
if (game.held !== 'creme_brulee') bad('could not collect the brûlée');
else ok('finished brûlée collected');
game.setHeld(null);

// ------------------------------------------------------------------ day flow
console.log('\n=== Day flow ===');
game.rep = 70; game.dayTime = 0.01; game.day = 1; game.money = 0;
game.dayServed = 3; game.dayMissed = 1; game.dayEarned = 60;
game.endDay();
if (game.state !== 'dayend') bad('endDay did not switch state: ' + game.state);
else ok('day ends and the summary opens');
if (!game.money) bad('end-of-day reputation bonus was not paid');
else ok(`reputation bonus paid (€${game.money})`);
game.nextDay();
if (game.day !== 2 || game.state !== 'playing') bad('nextDay did not advance');
else ok('day 2 opens');
if (game.dayMenu.length !== 6) bad(`day 2 menu should have 6 dishes, got ${game.dayMenu.length}`);
else ok('menu grows with the day (6 desserts on day 2)');
game.day = 5; game.startDay();
if (game.dayMenu.length !== 10) bad('day 5 should unlock all 10 desserts, got ' + game.dayMenu.length);
else ok('all 10 desserts unlock by day 5');

// ------------------------------------------------------------------ game over
console.log('\n=== Reputation floor ===');
game.rep = 5;
const p3 = game.patrons.spawn(6, (p) => game.onPatronExpired(p));
for (let i = 0; i < 60 * 200; i++) game.patrons.update(1 / 60, (p) => game.onPatronExpired(p));
if (game.state !== 'over') bad('hitting 0 reputation did not end the run (state=' + game.state + ')');
else ok('reputation hitting zero closes the pâtisserie');

console.log('\n' + (fail.length ? `❌ ${fail.length} PROBLEM(S):\n - ` + fail.join('\n - ') : '✅ FULL PLAYTHROUGH PASSED'));
process.exit(fail.length ? 1 : 0);
