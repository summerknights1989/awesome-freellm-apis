// Headless smoke test: builds the whole patisserie with a stubbed DOM/canvas
// so we can catch runtime errors and verify layout/reachability without a browser.
const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === 'canvas') return { width: 512, height: 512 };
    if (k === 'measureText') return () => ({ width: 40 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') {
      return () => ({ addColorStop() {} });
    }
    if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});

function makeCanvas() {
  return {
    width: 300, height: 150, style: {}, nodeName: 'CANVAS',
    getContext: () => ctxStub,
    addEventListener() {}, removeEventListener() {},
    toDataURL: () => 'data:,',
  };
}

globalThis.document = {
  createElement: (t) => (t === 'canvas' ? makeCanvas() : { style: {}, appendChild() {}, setAttribute() {} }),
  createElementNS: (ns, t) => (t === 'canvas' ? makeCanvas() : { style: {} }),
  getElementById: () => null,
  addEventListener() {}, removeEventListener() {},
  documentElement: { style: {} },
  body: { appendChild() {}, style: {} },
  exitPointerLock() {},
  pointerLockElement: null,
};
globalThis.window = {
  innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
  addEventListener() {}, removeEventListener() {},
  requestAnimationFrame: () => 0,
  AudioContext: null, webkitAudioContext: null,
};
globalThis.self = globalThis.window;
// Node 22 already provides a read-only global navigator
globalThis.requestAnimationFrame = () => 0;
globalThis.HTMLCanvasElement = function () {};
globalThis.Image = function () { return { style: {} }; };
globalThis.OffscreenCanvas = undefined;

const THREE = await import('../vendor/three.module.js');
const { Kitchen, ROOM, COUNTER_Y } = await import('../js/kitchen.js');
const { createItemMesh } = await import('../js/itemMeshes.js');
const { PatronManager } = await import('../js/patrons.js');
const R = await import('../js/recipes.js');

const fail = [];
const ok = (m) => console.log('  ✔ ' + m);
const bad = (m) => { fail.push(m); console.log('  ✘ ' + m); };

console.log('\n=== 1. Scene construction ===');
const scene = new THREE.Scene();
let kitchen, built;
try {
  kitchen = new Kitchen(scene);
  built = kitchen.build();
  ok('Kitchen built');
} catch (e) {
  bad('Kitchen build threw: ' + e.message + '\n' + e.stack);
  process.exit(1);
}

let meshes = 0, tris = 0;
scene.updateMatrixWorld(true);
scene.traverse((o) => {
  if (o.isMesh && o.geometry) {
    meshes++;
    const g = o.geometry;
    const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0);
    tris += n / 3;
  }
});
console.log(`  meshes: ${meshes}  approx triangles: ${Math.round(tris).toLocaleString()}`);
if (meshes < 300) bad('suspiciously few meshes: ' + meshes); else ok(meshes + ' meshes in the scene');

console.log('\n=== 2. Stations ===');
const want = ['mixer', 'oven', 'stove', 'waffle', 'espresso', 'whipper', 'torch', 'freezer', 'plating', 'rack'];
for (const w of want) {
  const st = built.stationById[w];
  if (!st) { bad('missing station ' + w); continue; }
  if (!st.anchor) { bad(w + ' has no output anchor'); continue; }
  const p = st.anchor.position;
  if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.z)) bad(w + ' anchor is NaN');
  ok(`${w.padEnd(9)} anchor (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})  label="${st.label}"`);
}
const shelves = built.stations.filter((s) => s.kind === 'shelf');
if (shelves.length !== 3) bad('expected 3 pantry shelves, got ' + shelves.length); else ok('3 pantry shelves');

console.log('\n=== 3. Interactives & reachability ===');
const ingHits = built.interactives.filter((m) => m.userData.interactive.type === 'ingredient');
const appHits = built.interactives.filter((m) => m.userData.interactive.type === 'appliance');
console.log(`  ingredient pick points: ${ingHits.length}   appliance hitboxes: ${appHits.length}`);
const rawCount = Object.values(R.INGREDIENTS).filter((i) => i.category === 'raw').length;
if (ingHits.length !== rawCount) bad(`expected ${rawCount} ingredient pick points, got ${ingHits.length}`);
else ok(`all ${rawCount} raw ingredients are physically pickable`);
if (appHits.length !== 10) bad('expected 10 station hitboxes, got ' + appHits.length);
else ok('10 interactive station hitboxes (9 appliances + the mise-en-place rack)');

const seen = new Set(ingHits.map((m) => m.userData.interactive.itemId));
for (const id of Object.keys(R.INGREDIENTS)) {
  if (R.INGREDIENTS[id].category === 'raw' && !seen.has(id)) bad('raw ingredient not reachable: ' + id);
}

// every appliance hitbox must be within arm's reach of walkable floor
const walk = (x, z) => {
  const r = 0.34;
  if (x < ROOM.minX + 0.5 || x > ROOM.maxX - 0.5 || z < -6.2 || z > ROOM.maxZ - 0.55) return false;
  for (const c of built.colliders.concat(
    [{ minX: -9.9, maxX: -3.4, minZ: -6.6, maxZ: -5.5 }, { minX: 5.0, maxX: 9.9, minZ: -6.6, maxZ: -5.5 }])) {
    if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return false;
  }
  return true;
};
const box = new THREE.Box3();
for (const m of appHits) {
  box.setFromObject(m);
  const st = m.userData.interactive.station;
  let reachable = false, best = 1e9;
  for (let x = Math.floor(box.min.x - 3); x <= Math.ceil(box.max.x + 3); x += 0.2) {
    for (let z = Math.floor(box.min.z - 3); z <= Math.ceil(box.max.z + 3); z += 0.2) {
      if (!walk(x, z)) continue;
      // can the player stand here and see the middle of the hitbox?
      const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
      const d = Math.hypot(cx - x, cz - z);
      if (d < best) best = d;
      if (d <= 3.4) reachable = true;
    }
  }
  if (!reachable) bad(`${st.id} is NOT reachable from any walkable tile (nearest ${best.toFixed(2)} m)`);
  else ok(`${st.id.padEnd(9)} reachable (nearest standing spot ${best.toFixed(2)} m)`);
}

console.log('\n=== 4. Spawn point is walkable ===');
if (!walk(3.0, 1.0)) bad('player spawn (3.0, 1.0) is inside geometry'); else ok('spawn (3.0, 1.0) is clear');

console.log('\n=== 5. Item meshes ===');
const all = [...Object.keys(R.INGREDIENTS), ...Object.keys(R.DISHES)];
let built3d = 0;
for (const id of all) {
  try {
    const m = createItemMesh(id);
    let n = 0; m.traverse(() => n++);
    if (n < 2) bad(`item mesh for ${id} is nearly empty (${n} nodes)`);
    built3d++;
  } catch (e) { bad(`createItemMesh('${id}') threw: ${e.message}`); }
}
ok(`${built3d}/${all.length} item meshes built`);
for (const d of R.DISH_LIST) {
  const m = createItemMesh(d.id);
  const b = new THREE.Box3().setFromObject(m);
  const size = b.getSize(new THREE.Vector3());
  if (size.y < 0.05 || size.x > 1.2) bad(`dish mesh ${d.id} has odd bounds ${size.x.toFixed(2)}x${size.y.toFixed(2)}x${size.z.toFixed(2)}`);
}
ok('all 10 plated dishes have sane bounding boxes');

console.log('\n=== 6. Patrons ===');
const pm = new PatronManager(scene);
let expired = 0;
const spawned = [];
for (let i = 0; i < 5; i++) {
  const p = pm.spawn(3, () => expired++);
  if (!p) { bad('could not spawn patron ' + i); continue; }
  spawned.push(p);
}
if (pm.spawn(3, () => {})) bad('spawned a 6th patron with only 5 seats');
else ok('seat capacity respected (5)');

// walk them in (30 s of frames)
for (let f = 0; f < 60 * 30; f++) pm.update(1 / 60, () => expired++);
const waiting = spawned.filter((p) => p.state === 'waiting');
if (waiting.length !== 5) bad(`only ${waiting.length}/5 patrons reached the counter`);
else ok('all 5 patrons walked in, turned to face the counter and are waiting');

let seatsTaken = pm.seats.filter((s) => !s.free).length;
if (seatsTaken !== 5) bad('seat bookkeeping wrong while guests wait: ' + seatsTaken);
else ok('all 5 seats marked occupied');

for (const p of spawned) {
  const v = p.group.position;
  if (!isFinite(v.x) || !isFinite(v.y) || !isFinite(v.z)) { bad('patron position went NaN'); break; }
  if (Math.abs(v.z - -8.3) > 0.05) { bad(`patron stopped at z=${v.z.toFixed(2)}, expected the counter line -8.30`); break; }
}
ok('patrons stand on the guest side of the counter, transforms finite');

// serve one guest exactly the way the game does
const lucky = waiting[0];
const quality = lucky.serve();
if (lucky.state !== 'happy') bad('serve() did not put the patron in the happy state');
else ok(`serve() works (patience quality ${(quality * 100).toFixed(0)}%)`);
for (let f = 0; f < 60 * 6; f++) pm.update(1 / 60, () => expired++);
if (pm.seats[lucky.index].free !== false && lucky.state !== 'leaving') bad('served patron vanished without walking out');
else ok('served patron celebrates, then walks to the door');

// now let everybody else time out
for (let f = 0; f < 60 * 130; f++) pm.update(1 / 60, () => expired++);
if (pm.patrons.length !== 0) bad(`${pm.patrons.length} patrons still in the room after they should all have left`);
else ok('every patron eventually leaves and is disposed');
seatsTaken = pm.seats.filter((s) => !s.free).length;
if (seatsTaken !== 0) bad(`seats leaked: ${seatsTaken} still marked occupied`);
else ok('all seats released when the room empties');
if (expired < 4) bad(`expiry callback only fired ${expired} times, expected at least 4`);
else ok(`patience-expiry callback fired ${expired} times`);

// a fresh guest must be able to sit down again
const again = pm.spawn(4, () => {});
if (!again) bad('could not seat a new guest after the room emptied');
else ok('seating recycles correctly for the next guest');

console.log('\n=== 7. Serving flow (recipe → dish → patron match) ===');
for (const d of R.DISH_LIST) {
  const last = d.steps[d.steps.length - 1];
  const rec = R.RECIPES_BY_APPLIANCE[last[0]].find((x) => x.output === d.id);
  if (!rec) { bad(`${d.id}: final step produces nothing`); continue; }
  if (!rec.isDish) bad(`${d.id}: final recipe is not flagged isDish`);
}
ok('every dish is produced by a flagged final recipe');

console.log('\n=== 8. Ambiguity audit ===');
let amb = 0;
for (const [ap, list] of Object.entries(R.RECIPES_BY_APPLIANCE)) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = [...list[i].inputs].sort().join(','), b = [...list[j].inputs].sort().join(',');
    if (a === b) { bad(`${ap}: ${a} maps to two outputs`); amb++; }
    const sa = new Set(list[i].inputs), sb = new Set(list[j].inputs);
    if (sa.size < sb.size && [...sa].every((x) => sb.has(x))) { bad(`${ap}: partial "${a}" is a subset of "${b}"`); amb++; }
    if (sb.size < sa.size && [...sb].every((x) => sa.has(x))) { bad(`${ap}: partial "${b}" is a subset of "${a}"`); amb++; }
  }
}
if (!amb) ok('no two recipes on the same appliance can ever be confused');

console.log('\n=== 9. Kitchen animation pass ===');
try {
  for (const st of built.stations) {
    if (st.kind !== 'appliance') continue;
    st.contents = R.RECIPES_BY_APPLIANCE[st.id][0].inputs.slice();
    st.state = 'running'; st.progress = 0.5; st.output = R.RECIPES_BY_APPLIANCE[st.id][0].output;
  }
  for (let f = 0; f < 180; f++) kitchen.update(f / 60, 1 / 60);
  for (const st of built.stations) {
    if (st.kind !== 'appliance') continue;
    st.state = 'done'; st.progress = 1;
  }
  for (let f = 0; f < 120; f++) kitchen.update(f / 60, 1 / 60);
  ok('every appliance animated through running → done without throwing');
} catch (e) { bad('kitchen.update threw: ' + e.message + '\n' + e.stack); }

console.log('\n=== 10. Disposal ===');
try {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => { if (m.map && m.map.dispose) m.map.dispose(); m.dispose && m.dispose(); });
    }
  });
  ok('geometry/material disposal ran clean');
} catch (e) { bad('disposal threw: ' + e.message); }

console.log('\n' + (fail.length ? `❌ ${fail.length} PROBLEM(S):\n - ` + fail.join('\n - ') : '✅ ALL SMOKE TESTS PASSED'));
process.exit(fail.length ? 1 : 0);
