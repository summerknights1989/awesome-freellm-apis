# 🍰 Maison Sucre — a first-person 3D dessert patisserie

An aesthetic, fully-3D **HTML5 first-person cooking & serving game** built on
[three.js](https://threejs.org/). You are the chef of a Parisian pâtisserie: walk a
complete appliance kitchen, cook **ten signature desserts** from raw ingredients, plate
them on the pass, and serve the guests at the counter before their patience runs out.

Everything — the kitchen, the appliances, the food, the guests, the sound effects and the
background music — is generated procedurally in code. No image, model or audio assets.

Play it two ways:

- **Single file** — `npm run build` produces **`MaisonSucre.html`** (~634 KB): the whole
  game, three.js included, inlined into one document. Double-click it; it runs straight
  from `file://` with no server and no network.
- **Dev build** — `npm start` serves the multi-file source at `http://localhost:8080`.

Either way, click **Begin Service**.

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

### On a phone or tablet

The game detects a touch device and swaps the whole control scheme — no pointer lock,
no keyboard, and the HUD reflows around your thumbs:

| Touch | Action |
|---|---|
| **Left thumb**, bottom-left | A joystick appears *where you touch* and follows that thumb — push it part-way to walk, all the way to move at full speed |
| **Right thumb**, anywhere else | Drag to look around; a short tap with no drag is the same as pressing `E` |
| **USE** (big button) | Take · add · start · collect · serve — labelled with the real verb, and it glows green only when the action will succeed |
| **↩️ Drop** | Put down what you are carrying · empty a half-built machine |
| **🏃 Run** | Latches sprint on and off |
| **🎯 Track** | Track the order you are looking at in the recipe guide |
| **1 · 2 · 3** | Take a specific slot off the mise-en-place rack (the pad appears only at the rack) |
| **📋 / 📖** (top bar) | Slide the order tickets and the recipe book in and out |

Walk and look run **simultaneously on separate fingers**, both are tracked by touch
identifier, and `touchcancel` releases everything — so a notification swipe or a palm
never leaves the chef walking into a wall.

Portrait works, but the kitchen is a wide room: a nudge suggests rotating, once, and
then stays out of the way.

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
├── MaisonSucre.html      ← the single-file build (generated, committed)
├── index.html            markup + all HUD/menu screens
├── css/style.css         pâtisserie UI theme
├── vendor/three.module.js  three.js r170 (vendored — no CDN at runtime)
├── js/
│   ├── game.js           engine, first-person controller, interaction, service loop
│   ├── kitchen.js        room, lighting, appliances, pantry, pass, front-of-house
│   ├── itemMeshes.js     procedural 3D models for all 47 ingredients & dishes
│   ├── patrons.js        stylised guests: walk-in, orders, patience, reactions
│   ├── recipes.js        ingredients, appliances, recipes, the 10 dishes
│   ├── touch.js          thumbstick + look-drag controller, multi-touch by identifier
│   └── audio.js          procedural WebAudio SFX + ambient café waltz
└── tools/
    ├── build-standalone.mjs     inlines everything into one HTML file
    ├── verify-standalone.mjs    structural + live-boot check of that file
    ├── check-minified.mjs       runs the minified bundle's logic headlessly
    ├── minified-entry.mjs       the cook-and-serve driver it bundles
    ├── _dom-banner.js           minimal DOM injected before the bundle evaluates
    ├── smoke.mjs                scene build, reachability, recipe-graph audit
    ├── playthrough.mjs          cooks all 10 dishes, service & progression rules
    ├── service.mjs              crosshair raycast coverage + rush-service leak check
    ├── mobile.mjs               touch input: zones, multi-touch, every button wired
    ├── layout.mjs               HUD layout audit — parses the CSS, fails on overlap
    └── download-server.py       serves the single file as a forced download
```

### Run it

```bash
npm run build      # → MaisonSucre.html, the entire game in ONE file
npm start          # or serve the multi-file source on http://0.0.0.0:8080
npm run download   # serve MaisonSucre.html on :8081 as a forced download
```

The **single-file build** is the easy way to play or share: `tools/build-standalone.mjs`
inlines `css/style.css` into a `<style>` tag and uses esbuild to bundle all six game
modules **plus three.js** into one minified IIFE inside a `<script>` tag. Because nothing
is left as an ES-module import, the result opens directly from disk — unlike the
multi-file source, which needs `http://` (`python3 -m http.server`, `npx serve`, …).

`MaisonSucre.html` **is committed** to the repo so it can be downloaded and shared
directly, without anyone needing to install Node. It is a generated artifact, so after
changing any source file run `npm run build` and commit the result — `npm test` rebuilds
and re-verifies it automatically, and fails if the committed copy has drifted out of date
in any way that matters.

### Test it

```bash
npm test
```

Eight headless suites drive the real game code against a stubbed DOM/canvas — three for the
source, two for mobile, three for the shipped single-file artifact:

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

for phones and tablets (`npm run test:mobile`):

- **`mobile.mjs`** — drives `TouchControls` directly: the move/look zones, two fingers
  working at once, tap-versus-drag discrimination, `touchcancel`, and the analogue
  thumbstick (half a push really is half the speed). Then it boots the whole `Game` with
  touch forced on and checks that every on-screen button reaches real game code, that the
  camera clamps instead of flipping, that pointer lock is never requested, that the two
  drawers stay mutually exclusive — and that the desktop keyboard path still works.
- **`layout.mjs`** — a headless layout audit. It parses `css/style.css` with a small
  cascade resolver (specificity, source order, media queries, `calc`/`min`/`vw`/safe-area),
  reads the joystick geometry out of `js/touch.js` and the toast cap out of `js/game.js`,
  then computes the worst-case rectangle of every HUD element on **13 real device sizes**
  (320×568 up to an iPad, both orientations, plus desktop windows) and fails if any two can
  overlap, if anything falls off screen, or if the button cluster squeezes the joystick
  lane below usable. It is the reason the prompt, the held-item pill and the toasts can
  never sit on top of a button you need to press.

and for the built artifact (`npm run test:standalone`):

- **`build-standalone.mjs`** — produces `MaisonSucre.html`, refusing to ship if any module
  syntax survives bundling or a literal `</script` / `</style` would truncate the inline tag.
- **`verify-standalone.mjs`** — checks the shipped file: exactly one inline `<style>` and
  one `<script>`, no external or CDN references left, the extracted bundle passes
  `node --check`, all 59 DOM ids the game needs are both declared and present as literals,
  all ten dessert names survived, no mojibake — then actually **executes** the bundle under a
  stubbed DOM and confirms it boots through `DOMContentLoaded` to the only thing a headless
  environment cannot provide, WebGL.
- **`check-minified.mjs`** — the important one. Re-bundles the game with the *same* minify
  settings and runs a full ten-dessert cook-and-serve against the **minified** three.js and
  game logic, so a minifier-specific break cannot ship.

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
