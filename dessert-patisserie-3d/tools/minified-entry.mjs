// Entry point for the MINIFIED-BUNDLE logic check.
//
// tools/build-standalone.mjs proves the shipped file is structurally complete,
// but minification could in principle break the game logic. This module is
// bundled with esbuild using the SAME settings as the shipped build and then
// executed headlessly, so it drives the real minified three.js + minified game
// code through a complete cook-and-serve of all ten desserts.
//
// The DOM is provided by tools/_dom-banner.js (an esbuild banner), because ESM
// imports evaluate before the importer's own body.

import { Game } from '../js/game.js';
import { DISH_LIST, RECIPES_BY_APPLIANCE, INGREDIENTS } from '../js/recipes.js';
import { createItemMesh } from '../js/itemMeshes.js';

const fail = [];
const ok = (m) => console.log('  ✔ ' + m);
const bad = (m) => { fail.push(m); console.log('  ✘ ' + m); };

const game = new Game();
game.renderer = { domElement: { requestPointerLock() {} }, setSize() {}, setPixelRatio() {}, render() {}, shadowMap: {} };

try {
  game.initWorld();
  ok('minified bundle built the whole kitchen (' + game.stations.length + ' stations)');
} catch (e) {
  bad('initWorld() threw under minification: ' + e.message);
  console.log('\n❌ MINIFIED LOGIC CHECK FAILED');
  process.exit(1);
}

game.state = 'playing';
game.day = 5;
game.dayMenu = DISH_LIST.slice();

const st = (id) => game.stationById[id];

function resetWorld() {
  game.setHeld(null);
  for (const s of game.stations) {
    if (s.kind === 'rack') { s.slots = [null, null, null]; game.refreshStation(s); continue; }
    if (s.kind !== 'appliance') continue;
    s.contents = []; s.state = 'idle'; s.progress = 0; s.output = null; s.recipe = null;
    game.refreshStation(s);
  }
}
const tick = (sec) => { for (let i = 0; i < Math.ceil(sec * 60); i++) game.updateStations(1 / 60); };
const grab = (id) => game.setHeld(id);

function park() {
  if (!game.held) return true;
  const held = game.held;
  if (INGREDIENTS[held] && INGREDIENTS[held].category === 'raw') { game.setHeld(null); return true; }
  const rack = st('rack');
  if (rack.slots.indexOf(null) !== -1) {
    game.focus = { type: 'appliance', stationId: 'rack', station: rack };
    const a = game.actionFor(rack);
    if (a.kind !== 'rackstore') return false;
    game.interact();
    return !game.held;
  }
  for (const ap of ['plating', 'freezer', 'oven', 'stove', 'torch', 'waffle', 'mixer', 'whipper']) {
    const s2 = st(ap);
    if (s2.kind === 'rack' || s2.state !== 'idle') continue;
    if (RECIPES_BY_APPLIANCE[ap].some((r) => {
      const next = [...s2.contents, held];
      return next.length <= r.inputs.length && next.every((n) => r.inputs.includes(n));
    })) {
      game.focus = { type: 'appliance', stationId: ap, station: s2 };
      game.interact();
      return !game.held;
    }
  }
  return false;
}

function cook(dish) {
  for (const [ap, , out] of dish.steps) {
    const station = st(ap);
    const recipe = RECIPES_BY_APPLIANCE[ap].find((r) => r.output === out);
    if (!recipe) throw new Error(`no ${ap} recipe produces ${out}`);
    const needed = recipe.inputs.filter((i) => !station.contents.includes(i));

    if (game.held && !needed.includes(game.held) && !park()) throw new Error(`nowhere to park ${game.held}`);
    if (game.held && needed.includes(game.held)) {
      game.focus = { type: 'appliance', stationId: ap, station };
      game.interact();
    }
    for (const ing of recipe.inputs) {
      if (station.contents.includes(ing)) continue;
      if (game.held !== ing) {
        if (game.held && !park()) throw new Error(`nowhere to park ${game.held} before ${ing}`);
        const rack = st('rack');
        const ri = rack.slots.indexOf(ing);
        if (ri !== -1) { game.focus = { type: 'appliance', stationId: 'rack', station: rack }; game.takeRackSlot(rack, ri); }
        else grab(ing);
      }
      game.focus = { type: 'appliance', stationId: ap, station };
      const a = game.actionFor(station);
      if (!a.ok) throw new Error(`${ap} refused ${ing}: ${a.text}`);
      game.interact();
      if (game.held) throw new Error(`${ap} did not consume ${ing}`);
    }
    if (recipe.noInput) {
      game.focus = { type: 'appliance', stationId: ap, station };
      game.interact();
    }
    if (station.state !== 'running') throw new Error(`${ap} never started for ${out}`);
    tick(recipe.duration + 0.4);
    if (station.state !== 'done') throw new Error(`${ap} did not finish ${out}`);
    if (game.held && !park()) throw new Error(`nowhere to park ${game.held} before collecting`);
    game.focus = { type: 'appliance', stationId: ap, station };
    game.interact();
    if (game.held !== out) throw new Error(`collected ${game.held}, expected ${out}`);
  }
  return game.held;
}

console.log('\n=== Cooking all 10 desserts with the MINIFIED bundle ===');
let cooked = 0;
for (const d of DISH_LIST) {
  resetWorld();
  try {
    const made = cook(d);
    if (made !== d.id) { bad(`${d.name}: ended holding ${made}`); continue; }
    cooked++;
    ok(`${String(d.number).padStart(2)}. ${d.icon} ${d.name}`);
  } catch (e) { bad(`${d.name}: ${e.message}`); }
}
if (cooked === 10) ok('all 10 desserts cook correctly in the minified build');

console.log('\n=== Serving with the MINIFIED bundle ===');
resetWorld();
const guest = game.patrons.spawn(5, () => {});
for (let i = 0; i < 60 * 25; i++) game.patrons.update(1 / 60, () => {});
if (guest.state !== 'waiting') bad('guest never arrived: ' + guest.state);
else ok(`${guest.name} arrived wanting ${guest.dish.icon} ${guest.dish.name}`);

game.setHeld(guest.dish.id === 'creme_brulee' ? 'molten_lava_cake' : 'creme_brulee');
const m0 = game.money;
game.focus = { type: 'patron', patron: guest };
game.serve(guest);
if (game.money !== m0 || !game.held || guest.state !== 'waiting') bad('wrong-dish guard broken under minification');
else ok('wrong dessert still refused (no payout, plate kept)');

game.setHeld(guest.dish.id);
game.focus = { type: 'patron', patron: guest };
game.serve(guest);
if (game.held) bad('serving did not clear the hands');
else if (guest.state !== 'happy') bad('guest did not react: ' + guest.state);
else if (game.money <= m0) bad('no payment recorded');
else ok(`${guest.name} paid €${game.money - m0} including tip`);

console.log('\n=== Item models build under minification ===');
let models = 0;
for (const d of DISH_LIST) {
  const m = createItemMesh(d.id);
  let n = 0; m.traverse(() => n++);
  if (n < 3) bad(`${d.id} mesh is nearly empty (${n} nodes)`);
  else models++;
}
if (models === 10) ok('all 10 plated dessert models build with real geometry');

console.log('\n' + (fail.length ? `❌ ${fail.length} PROBLEM(S):\n - ` + fail.join('\n - ') : '✅ MINIFIED BUNDLE LOGIC VERIFIED'));
process.exit(fail.length ? 1 : 0);
