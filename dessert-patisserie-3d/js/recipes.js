// ============================================================
//  Maison Sucre — Pantry, Prep Items, Appliances & 10 Dishes
// ============================================================

export const INGREDIENTS = {
  // ---- Raw pantry (12) ----
  flour:        { id: 'flour',        name: 'Pastry Flour',      short: 'Flour',      icon: '🌾', color: 0xf2e8d5, category: 'raw' },
  eggs:         { id: 'eggs',         name: 'Farm Eggs',         short: 'Eggs',       icon: '🥚', color: 0xf5d6a7, category: 'raw' },
  cream:        { id: 'cream',        name: 'Heavy Cream',       short: 'Cream',      icon: '🥛', color: 0xfffaf0, category: 'raw' },
  sugar:        { id: 'sugar',        name: 'Caster Sugar',      short: 'Sugar',      icon: '🍬', color: 0xffffff, category: 'raw' },
  butter:       { id: 'butter',       name: 'Cultured Butter',   short: 'Butter',     icon: '🧈', color: 0xf9e076, category: 'raw' },
  chocolate:    { id: 'chocolate',    name: 'Dark Chocolate',    short: 'Chocolate',  icon: '🍫', color: 0x3d1f14, category: 'raw' },
  strawberries: { id: 'strawberries', name: 'Strawberries',      short: 'Berries',    icon: '🍓', color: 0xe63946, category: 'raw' },
  blueberries:  { id: 'blueberries',  name: 'Blueberries',       short: 'Blueberry',  icon: '🫐', color: 0x3f51b5, category: 'raw' },
  lemon:        { id: 'lemon',        name: 'Amalfi Lemon',      short: 'Lemon',      icon: '🍋', color: 0xfbe134, category: 'raw' },
  matcha:       { id: 'matcha',       name: 'Ceremonial Matcha', short: 'Matcha',     icon: '🍵', color: 0x6a994e, category: 'raw' },
  mascarpone:   { id: 'mascarpone',   name: 'Mascarpone',        short: 'Mascarpone', icon: '🧀', color: 0xfaf0dc, category: 'raw' },
  almonds:      { id: 'almonds',      name: 'Almond Praline',    short: 'Almond',     icon: '🌰', color: 0xdcc3a1, category: 'raw' },

  // ---- Small-appliance outputs ----
  espresso_shot: { id: 'espresso_shot', name: 'Espresso Shot',  short: 'Espresso', icon: '☕', color: 0x2b170e, category: 'prep' },
  whipped_cream: { id: 'whipped_cream', name: 'Chantilly Cream',short: 'Chantilly',icon: '🍦', color: 0xffffff, category: 'prep' },

  // ---- Stand-mixer batters & creams ----
  sponge_batter:     { id: 'sponge_batter',     name: 'Vanilla Sponge Batter',  short: 'Sponge Batter', icon: '🥣', color: 0xf7e3af, category: 'prep' },
  custard_base:      { id: 'custard_base',      name: 'Vanilla Custard Base',   short: 'Custard Base',  icon: '🥣', color: 0xfce694, category: 'prep' },
  lava_batter:       { id: 'lava_batter',       name: 'Molten Chocolate Batter',short: 'Lava Batter',   icon: '🥣', color: 0x4b281a, category: 'prep' },
  tiramisu_cream:    { id: 'tiramisu_cream',    name: 'Mascarpone Sabayon',     short: 'Sabayon',       icon: '🥣', color: 0xf5ead0, category: 'prep' },
  tart_dough:        { id: 'tart_dough',        name: 'Sweet Tart Dough',       short: 'Tart Dough',    icon: '🥧', color: 0xe9c893, category: 'prep' },
  macaron_batter:    { id: 'macaron_batter',    name: 'Rose Macaron Batter',    short: 'Macaron Batter',icon: '🥣', color: 0xf4a6b8, category: 'prep' },
  waffle_batter:     { id: 'waffle_batter',     name: 'Liège Waffle Batter',    short: 'Waffle Batter', icon: '🥣', color: 0xf2d492, category: 'prep' },
  cheesecake_batter: { id: 'cheesecake_batter', name: 'Matcha Cream Batter',    short: 'Matcha Batter', icon: '🥣', color: 0x8ab86c, category: 'prep' },
  choux_dough:       { id: 'choux_dough',       name: 'Pâte à Choux',           short: 'Choux Dough',   icon: '🥣', color: 0xedd094, category: 'prep' },

  // ---- Oven outputs ----
  baked_sponge:      { id: 'baked_sponge',      name: 'Golden Sponge Cake',   short: 'Sponge Cake',  icon: '🍰', color: 0xe8b468, category: 'baked' },
  baked_custard:     { id: 'baked_custard',     name: 'Set Ramekin Custard',  short: 'Custard',      icon: '🍮', color: 0xf6db79, category: 'baked' },
  baked_lava:        { id: 'baked_lava',        name: 'Warm Lava Cake',       short: 'Lava Cake',    icon: '🍫', color: 0x321910, category: 'baked' },
  baked_tart_shell:  { id: 'baked_tart_shell',  name: 'Crisp Tart Shell',     short: 'Tart Shell',   icon: '🥧', color: 0xdba865, category: 'baked' },
  macaron_shells:    { id: 'macaron_shells',    name: 'Rose Macaron Shells',  short: 'Macarons',     icon: '🌸', color: 0xf497b0, category: 'baked' },
  baked_matcha_base: { id: 'baked_matcha_base', name: 'Warm Matcha Cake',     short: 'Matcha Cake',  icon: '🍵', color: 0x76a856, category: 'baked' },
  eclair_shell:      { id: 'eclair_shell',      name: 'Hollow Éclair Pastry', short: 'Éclair Shell', icon: '🥖', color: 0xd9a15b, category: 'baked' },

  // ---- Stovetop outputs ----
  lemon_curd:    { id: 'lemon_curd',    name: 'Silky Lemon Curd',   short: 'Lemon Curd', icon: '🍋', color: 0xf9d71c, category: 'cooked' },
  choco_ganache: { id: 'choco_ganache', name: 'Velvet Ganache',     short: 'Ganache',    icon: '🍫', color: 0x2c150d, category: 'cooked' },
  berry_compote: { id: 'berry_compote', name: 'Ruby Berry Compote', short: 'Compote',    icon: '🫐', color: 0x8e1b46, category: 'cooked' },

  // ---- Griddle output ----
  warm_waffle: { id: 'warm_waffle', name: 'Crisp Liège Waffle', short: 'Waffle', icon: '🧇', color: 0xd99646, category: 'baked' },

  // ---- Chiller / freezer outputs ----
  vanilla_gelato:     { id: 'vanilla_gelato',     name: 'Vanilla Bean Gelato',  short: 'Gelato',     icon: '🍨', color: 0xfff8e1, category: 'chilled' },
  unmolded_tiramisu:  { id: 'unmolded_tiramisu',  name: 'Chilled Tiramisu Block',short:'Tiramisu Block',icon: '🍰', color: 0xd6b588, category: 'chilled' },
  lemon_tart_filled:  { id: 'lemon_tart_filled',  name: 'Filled Lemon Tart',    short: 'Lemon Tart', icon: '🥧', color: 0xfce043, category: 'prep' },
};

// ============================================================
//  THE 10 SIGNATURE DESSERTS
// ============================================================
export const DISHES = {
  strawberry_shortcake: {
    id: 'strawberry_shortcake', number: 1, name: 'Strawberry Shortcake',
    frenchName: 'Fraisier Chantilly', price: 18, icon: '🍓', accent: '#ff6b8b',
    steps: [
      ['mixer', 'Flour + Eggs + Sugar', 'sponge_batter'],
      ['oven', 'Bake the sponge batter', 'baked_sponge'],
      ['whipper', 'Whip heavy cream', 'whipped_cream'],
      ['plating', 'Sponge + Chantilly + Strawberries', 'strawberry_shortcake'],
    ],
  },
  creme_brulee: {
    id: 'creme_brulee', number: 2, name: 'Crème Brûlée',
    frenchName: 'Crème Brûlée à la Vanille', price: 16, icon: '🍮', accent: '#f4b942',
    steps: [
      ['mixer', 'Cream + Eggs + Sugar', 'custard_base'],
      ['oven', 'Bake in ramekins', 'baked_custard'],
      ['torch', 'Caramelise the sugar crust', 'creme_brulee'],
    ],
  },
  molten_lava_cake: {
    id: 'molten_lava_cake', number: 3, name: 'Molten Lava Cake',
    frenchName: 'Moelleux au Chocolat', price: 22, icon: '🍫', accent: '#8d553a',
    steps: [
      ['mixer', 'Chocolate + Butter + Flour', 'lava_batter'],
      ['oven', 'Bake until just set', 'baked_lava'],
      ['freezer', 'Cream + Sugar → gelato', 'vanilla_gelato'],
      ['plating', 'Lava cake + gelato scoop', 'molten_lava_cake'],
    ],
  },
  classic_tiramisu: {
    id: 'classic_tiramisu', number: 4, name: 'Classic Tiramisu',
    frenchName: 'Tiramisù della Casa', price: 20, icon: '☕', accent: '#b07d56',
    steps: [
      ['mixer', 'Mascarpone + Cream', 'tiramisu_cream'],
      ['espresso', 'Pull a fresh shot', 'espresso_shot'],
      ['freezer', 'Sabayon + Espresso → chill', 'unmolded_tiramisu'],
      ['plating', 'Tiramisu + cocoa dust', 'classic_tiramisu'],
    ],
  },
  lemon_meringue_tart: {
    id: 'lemon_meringue_tart', number: 5, name: 'Lemon Meringue Tart',
    frenchName: 'Tarte au Citron Meringuée', price: 19, icon: '🍋', accent: '#f7d426',
    steps: [
      ['mixer', 'Flour + Butter + Sugar', 'tart_dough'],
      ['oven', 'Blind-bake the shell', 'baked_tart_shell'],
      ['stove', 'Lemon + Sugar → curd', 'lemon_curd'],
      ['plating', 'Shell + lemon curd', 'lemon_tart_filled'],
      ['torch', 'Toast the meringue peaks', 'lemon_meringue_tart'],
    ],
  },
  raspberry_macaron_tower: {
    id: 'raspberry_macaron_tower', number: 6, name: 'Rose Macaron Box',
    frenchName: 'Coffret de Macarons Roses', price: 21, icon: '🌸', accent: '#f283a7',
    steps: [
      ['mixer', 'Almond + Sugar + Strawberries', 'macaron_batter'],
      ['oven', 'Pipe & bake the shells', 'macaron_shells'],
      ['whipper', 'Whip heavy cream', 'whipped_cream'],
      ['plating', 'Shells + Chantilly filling', 'raspberry_macaron_tower'],
    ],
  },
  belgian_berry_waffle: {
    id: 'belgian_berry_waffle', number: 7, name: 'Liège Berry Waffle',
    frenchName: 'Gaufre de Liège aux Fruits', price: 17, icon: '🧇', accent: '#e09346',
    steps: [
      ['mixer', 'Flour + Cream + Butter', 'waffle_batter'],
      ['waffle', 'Press on the griddle', 'warm_waffle'],
      ['stove', 'Blueberries + Sugar → compote', 'berry_compote'],
      ['plating', 'Waffle + berry compote', 'belgian_berry_waffle'],
    ],
  },
  matcha_basque_cheesecake: {
    id: 'matcha_basque_cheesecake', number: 8, name: 'Matcha Basque Cheesecake',
    frenchName: 'Gâteau Basque au Matcha', price: 20, icon: '🍵', accent: '#78ab56',
    steps: [
      ['mixer', 'Mascarpone + Matcha + Eggs', 'cheesecake_batter'],
      ['oven', 'Burnt-top bake', 'baked_matcha_base'],
      ['freezer', 'Blast-chill to set', 'matcha_basque_cheesecake'],
    ],
  },
  chocolate_eclair: {
    id: 'chocolate_eclair', number: 9, name: 'Chocolate Éclair',
    frenchName: 'Éclair au Chocolat Noir', price: 19, icon: '🥖', accent: '#613624',
    steps: [
      ['mixer', 'Flour + Butter + Eggs', 'choux_dough'],
      ['oven', 'Pipe & bake éclairs', 'eclair_shell'],
      ['stove', 'Chocolate + Cream → ganache', 'choco_ganache'],
      ['plating', 'Shell + ganache glaze', 'chocolate_eclair'],
    ],
  },
  affogato_al_caffe: {
    id: 'affogato_al_caffe', number: 10, name: 'Affogato al Caffè',
    frenchName: 'Affogato Nocciola & Espresso', price: 15, icon: '🍨', accent: '#c89b6e',
    steps: [
      ['freezer', 'Cream + Sugar → gelato', 'vanilla_gelato'],
      ['espresso', 'Pull a hot shot', 'espresso_shot'],
      ['plating', 'Gelato + Espresso + Almond', 'affogato_al_caffe'],
    ],
  },
};

export const DISH_LIST = Object.values(DISHES);

// ============================================================
//  APPLIANCE RECIPES
// ============================================================
export const APPLIANCE_META = {
  mixer:    { name: 'Stand Mixer',            icon: '🌀', verb: 'Mix',   gerund: 'Mixing',   color: '#e4696f' },
  oven:     { name: 'Convection Oven',        icon: '🔥', verb: 'Bake',  gerund: 'Baking',   color: '#e8974a' },
  stove:    { name: 'Induction Stove',        icon: '🍳', verb: 'Cook',  gerund: 'Reducing', color: '#d9534f' },
  waffle:   { name: 'Waffle & Crêpe Griddle', icon: '🧇', verb: 'Press', gerund: 'Pressing', color: '#c98b3d' },
  freezer:  { name: 'Blast Chiller / Gelato', icon: '❄️', verb: 'Chill', gerund: 'Chilling', color: '#5fb8d6' },
  espresso: { name: 'Espresso Machine',       icon: '☕', verb: 'Brew',  gerund: 'Brewing',  color: '#9a6b45' },
  whipper:  { name: 'Cream Whipper',          icon: '🍦', verb: 'Whip',  gerund: 'Whipping', color: '#f0e4d2' },
  torch:    { name: 'Brûlée Torch Station',   icon: '🔦', verb: 'Torch', gerund: 'Caramelising', color: '#6fb2e0' },
  plating:  { name: 'Plating & Pass Counter', icon: '🍽️', verb: 'Plate', gerund: 'Plating',  color: '#d4af37' },
  rack:     { name: 'Mise-en-place Rack',     icon: '🧺', verb: 'Stage', gerund: 'Staging',  color: '#c9a227' },
};

export const RECIPES_BY_APPLIANCE = {
  mixer: [
    { inputs: ['flour', 'eggs', 'sugar'],            output: 'sponge_batter',     duration: 3.0 },
    { inputs: ['cream', 'eggs', 'sugar'],            output: 'custard_base',      duration: 2.8 },
    { inputs: ['chocolate', 'butter', 'flour'],      output: 'lava_batter',       duration: 3.2 },
    { inputs: ['mascarpone', 'cream'],               output: 'tiramisu_cream',    duration: 2.6 },
    { inputs: ['flour', 'butter', 'sugar'],          output: 'tart_dough',        duration: 2.8 },
    { inputs: ['almonds', 'sugar', 'strawberries'],  output: 'macaron_batter',    duration: 3.2 },
    { inputs: ['flour', 'cream', 'butter'],          output: 'waffle_batter',     duration: 2.8 },
    { inputs: ['mascarpone', 'matcha', 'eggs'],      output: 'cheesecake_batter', duration: 3.0 },
    { inputs: ['flour', 'butter', 'eggs'],           output: 'choux_dough',       duration: 3.0 },
  ],
  oven: [
    { inputs: ['sponge_batter'],     output: 'baked_sponge',      duration: 4.4 },
    { inputs: ['custard_base'],      output: 'baked_custard',     duration: 4.2 },
    { inputs: ['lava_batter'],       output: 'baked_lava',        duration: 4.6 },
    { inputs: ['tart_dough'],        output: 'baked_tart_shell',  duration: 4.0 },
    { inputs: ['macaron_batter'],    output: 'macaron_shells',    duration: 4.2 },
    { inputs: ['cheesecake_batter'], output: 'baked_matcha_base', duration: 4.8 },
    { inputs: ['choux_dough'],       output: 'eclair_shell',      duration: 4.2 },
  ],
  stove: [
    { inputs: ['lemon', 'sugar'],        output: 'lemon_curd',    duration: 3.0 },
    { inputs: ['chocolate', 'cream'],    output: 'choco_ganache', duration: 3.0 },
    { inputs: ['blueberries', 'sugar'],  output: 'berry_compote', duration: 2.8 },
  ],
  waffle: [
    { inputs: ['waffle_batter'], output: 'warm_waffle', duration: 3.6 },
  ],
  freezer: [
    { inputs: ['cream', 'sugar'],               output: 'vanilla_gelato',            duration: 3.4 },
    { inputs: ['tiramisu_cream', 'espresso_shot'], output: 'unmolded_tiramisu',      duration: 3.8 },
    { inputs: ['baked_matcha_base'],            output: 'matcha_basque_cheesecake',  duration: 3.6, isDish: true },
  ],
  espresso: [
    { inputs: [], output: 'espresso_shot', duration: 2.4, noInput: true, label: 'Pull a fresh espresso shot' },
  ],
  whipper: [
    { inputs: ['cream'], output: 'whipped_cream', duration: 2.0 },
  ],
  torch: [
    { inputs: ['baked_custard'],    output: 'creme_brulee',       duration: 2.6, isDish: true },
    { inputs: ['lemon_tart_filled'],output: 'lemon_meringue_tart',duration: 2.6, isDish: true },
  ],
  rack: [],
  plating: [
    { inputs: ['baked_sponge', 'whipped_cream', 'strawberries'], output: 'strawberry_shortcake',    duration: 1.7, isDish: true },
    { inputs: ['baked_lava', 'vanilla_gelato'],                  output: 'molten_lava_cake',        duration: 1.7, isDish: true },
    { inputs: ['unmolded_tiramisu', 'chocolate'],                output: 'classic_tiramisu',        duration: 1.7, isDish: true },
    { inputs: ['baked_tart_shell', 'lemon_curd'],                output: 'lemon_tart_filled',       duration: 1.7 },
    { inputs: ['macaron_shells', 'whipped_cream'],               output: 'raspberry_macaron_tower', duration: 1.7, isDish: true },
    { inputs: ['warm_waffle', 'berry_compote'],                  output: 'belgian_berry_waffle',    duration: 1.7, isDish: true },
    { inputs: ['eclair_shell', 'choco_ganache'],                 output: 'chocolate_eclair',        duration: 1.7, isDish: true },
    { inputs: ['vanilla_gelato', 'espresso_shot', 'almonds'],    output: 'affogato_al_caffe',       duration: 1.7, isDish: true },
  ],
};

function sameSet(a, b) {
  if (a.length !== b.length) return false;
  const x = [...a].sort(), y = [...b].sort();
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}

export function findMatchingRecipe(applianceType, items) {
  const list = RECIPES_BY_APPLIANCE[applianceType] || [];
  for (const r of list) if (sameSet(r.inputs, items)) return r;
  return null;
}

export function canAddIngredient(applianceType, items, candidate) {
  const list = RECIPES_BY_APPLIANCE[applianceType] || [];
  const next = [...items, candidate];
  return list.some((r) => {
    if (r.noInput) return false;
    if (next.length > r.inputs.length) return false;
    const pool = [...r.inputs];
    for (const it of next) {
      const i = pool.indexOf(it);
      if (i === -1) return false;
      pool.splice(i, 1);
    }
    return true;
  });
}

export function validIngredientsFor(applianceType) {
  const set = new Set();
  (RECIPES_BY_APPLIANCE[applianceType] || []).forEach((r) => r.inputs.forEach((i) => set.add(i)));
  return [...set];
}

export function getItemInfo(id) {
  if (DISHES[id]) return { ...DISHES[id], isDish: true, category: 'dish' };
  if (INGREDIENTS[id]) return { ...INGREDIENTS[id], isDish: false };
  return { id, name: id, short: id, icon: '🍽️', color: 0xffffff, isDish: false, category: 'prep' };
}

// Which dishes are unlocked at a given day
export function unlockedDishes(day) {
  return DISH_LIST.filter((d) => d.number <= 2 + day * 2).slice(0, 10);
}
