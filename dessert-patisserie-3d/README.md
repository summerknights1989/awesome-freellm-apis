# 🍰 Maison Sucre — a first-person 3D dessert patisserie

An aesthetic, fully-3D **HTML5 first-person cooking & serving game** built on
[three.js](https://threejs.org/). You are the chef of a Parisian pâtisserie: walk a
complete appliance kitchen, cook **ten signature desserts** from raw ingredients, plate
them on the pass, and serve the guests at the counter before their patience runs out.

Everything — the kitchen, the appliances, the food, the guests, the sound effects and the
background music — is generated procedurally in code. No image, model or audio assets.

**[▶ Play it live](https://summerknights1989.github.io/awesome-freellm-apis/dessert-patisserie-3d/)** ·
open `index.html` through any static server and click **Begin Service**.

---

## 🎮 Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` / arrows | Walk the kitchen |
| `Shift` | Run |
| `Mouse` | Look around (pointer lock) |
| `E` / left click | Take · add · start · collect · serve — whatever the prompt says |
| `Q` / right click | Put down what you are carrying · empty a half-built machine |
| `1` `2` `3` | Take a specific slot off the mise-en-place rack |
| `F` | Track the order you are looking at in the on-screen recipe guide |
| `Tab` | Recipe book (all ten desserts, live step tracking) |
| `M` | Mute · `Esc` pause · `Enter` confirm on menus |

The crosshair turns **green** when the action will succeed and **red** when it will not,
and a pulsing ring on the floor marks whatever you are aiming at.

---

## 🍽️ The ten desserts

| # | Dessert | Path through the kitchen | € |
|---|---|---|---|
| 1 | 🍓 Strawberry Shortcake | Mixer → Oven → Whipper → Pass | 18 |
| 2 | 🍮 Crème Brûlée | Mixer → Oven → Brûlée Torch | 16 |
| 3 | 🍫 Molten Chocolate Lava Cake | Mixer → Oven · Gelato Freezer → Pass | 22 |
| 4 | ☕ Classic Tiramisu | Mixer · Espresso → Chiller → Pass | 20 |
| 5 | 🍋 Lemon Meringue Tart | Mixer → Oven · Stove → Pass → Torch | 19 |
| 6 | 🌸 Rose Macaron Box | Mixer → Oven · Whipper → Pass | 21 |
| 7 | 🧇 Liège Berry Waffle | Mixer → Griddle · Stove → Pass | 17 |
| 8 | 🍵 Matcha Basque Cheesecake | Mixer → Oven → Blast Chiller | 20 |
| 9 | 🥖 Chocolate Éclair | Mixer → Oven · Stove → Pass | 19 |
| 10 | 🍨 Affogato al Caffè | Gelato Freezer · Espresso → Pass | 15 |

Two new desserts join the menu each day; all ten are live from **day 5**.

---

## 🔥 The kitchen

**Nine working appliances plus a staging rack**, each with its own modelled body, moving
parts, light and sound:

- **Stand Mixer** — a planetary mixer whose whisk spins up while it works. Nine batters,
  creams and doughs; every combination is unambiguous, so the machine always knows what
  you meant.
- **Convection Oven** — built under the worktop with a glass door that glows amber and
  flickers while it bakes. Seven bakes.
- **Induction Stove** — copper saucier under an extractor hood, glowing burner rings and
  rising steam. Lemon curd, ganache, berry compote.
- **Waffle & Crêpe Griddle** — a chrome Liège iron whose lid physically opens when the
  waffle is ready.
- **Espresso Machine** — lever machine with a twitching pressure gauge, portafilters and a
  steam wand. Needs no ingredients, so you can pull a shot with your hands full.
- **Cream Whipper** — nitrous siphon that shakes while it whips chantilly.
- **Brûlée Torch Station** — a real blue flame cone with a flickering point light; it
  caramelises custard and toasts meringue.
- **Blast Chiller / Gelato Freezer** — a glass gelato well with six tubs, frost light and
  vapour. Sets cheesecake, churns gelato, chills tiramisu.
- **Plating & Pass Counter** — marble pass under heat lamps with three gold-ringed plate
  spots; this is where components become a finished dessert.
- **Mise-en-place Rack** — a slatted tray on the central island with three numbered slots
  to park half-finished components while you juggle several orders at once.

Plus three **pantry stations** holding all twelve raw ingredients as physical jars you
walk up to and pick off the shelf: pastry flour, farm eggs, heavy cream, caster sugar,
cultured butter, dark chocolate, strawberries, blueberries, Amalfi lemon, ceremonial
matcha, mascarpone and almond praline.

The room itself is dressed: checkered tile floor, tiled kitchen walls, ceiling beams, a
marble island under a hanging copper pot rack, a chalkboard menu, a lit pâtisserie display
case, flour sacks, produce crates, plants, pendant lighting, a neon sign, tall windows
onto a night city, and a front-of-house with a brass-railed counter, bistro tables and an
entrance door.

---

## 🧑‍🍳 Service

Guests walk in through the door, take one of five seats along the counter and raise a
speech bubble with their order and a draining patience meter. Serve them and you are paid
the menu price **plus a tip scaled by how much patience they had left**; ignore them and
they storm out, costing reputation.

- **Day** lasts 2:50. Guests arrive faster and lose patience quicker as the days go on.
- **Reputation** (0–100, shown as stars) rises on a good plate and falls on every lost
  guest. Hit zero and the pâtisserie closes.
- **End of day** pays a reputation bonus and unlocks the next desserts.

Every plated dessert is a hand-built 3D model — a six-swirl fraisier, a ramekin of brûlée
with a cracked amber crust and burnt spots, a lava cake bleeding chocolate onto slate
beside a gelato scoop, a five-layer tiramisu dusted with cocoa, a meringue tart with nine
torched peaks, a pyramid of rose macarons, a ridged waffle under ruby compote, a
burnt-sided matcha Basque, a glazed éclair with gold pearls, and a coupe of affogato with
espresso pooling around vanilla gelato.

---

## 🏗️ Structure

```
dessert-patisserie-3d/
├── index.html            markup + all HUD/menu screens
├── css/style.css         pâtisserie UI theme
├── vendor/three.module.js  three.js r170 (vendored — no CDN at runtime)
├── js/
│   ├── game.js           engine, first-person controller, interaction, service loop
│   ├── kitchen.js        room, lighting, appliances, pantry, pass, front-of-house
│   ├── itemMeshes.js     procedural 3D models for all 47 ingredients & dishes
│   ├── patrons.js        stylised guests: walk-in, orders, patience, reactions
│   ├── recipes.js        ingredients, appliances, recipes, the 10 dishes
│   └── audio.js          procedural WebAudio SFX + ambient café waltz
└── tools/                headless test harnesses (no browser required)
```

### Run it

```bash
npm start          # static server on http://0.0.0.0:8080
```

Any static file server works (`python3 -m http.server`, `npx serve`, …) — ES modules
need `http://`, not `file://`.

### Test it

```bash
npm test
```

Three headless suites drive the real game code against a stubbed DOM/canvas:

- **`smoke.mjs`** — builds the kitchen, counts geometry, checks every station's output
  anchor, and proves all 12 ingredient jars and all 10 stations are physically reachable
  from a walkable tile within arm's reach.
- **`playthrough.mjs`** — cooks **all ten desserts** through the real interaction code,
  then verifies tips, wrong-dish refusal, patience expiry, station guards, day
  progression and the reputation floor.
- **`service.mjs`** — raycasts from every legal standing tile to confirm the crosshair
  actually lands on each station, each jar and each of the five guest seats, then runs a
  six-guest rush service through the full frame loop and asserts no scene-graph or DOM
  leaks.

The recipe graph is also audited for ambiguity: no two recipes on the same appliance may
share an input set, and no partial combination may be a strict subset of another, so a
machine can never guess wrong about what you are making.

---

## 🧰 Notes

- three.js is **vendored** into `vendor/` so the game runs offline with zero runtime
  network requests (the only external fetch is the optional Google Fonts stylesheet,
  which degrades to system fonts).
- Shadows come from a single directional key light plus a cool window fill; every other
  lamp is an emissive material or a cheap point light, so it stays smooth on integrated
  GPUs. The whole scene is ~640 meshes / ~29k triangles.
- All audio is synthesised at runtime with `WebAudio` — no files. The background loop is
  a gentle eight-chord café waltz.
