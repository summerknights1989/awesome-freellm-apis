import * as THREE from '../vendor/three.module.js';
import { INGREDIENTS } from './recipes.js';

/* =====================================================================
   Maison Sucre — the 3D patisserie kitchen
   World scale: 1 unit = 1 metre. Counter height 0.97 m.
   ===================================================================== */

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const texFloor = () => canvasTex(512, 512, (ctx, w, h) => {
  const n = 4, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    ctx.fillStyle = (x + y) % 2 ? '#ece2d2' : '#b6a48e';
    ctx.fillRect(x * s, y * s, s, s);
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(60,45,30,${Math.random() * 0.07})`;
      ctx.fillRect(x * s + Math.random() * s, y * s + Math.random() * s, 2, 2);
    }
    ctx.strokeStyle = 'rgba(90,75,60,0.30)'; ctx.lineWidth = 3;
    ctx.strokeRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
  }
}, 11, 11);

const texWood = () => canvasTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = `rgba(${55 + Math.random() * 55},${32 + Math.random() * 30},16,${0.10 + Math.random() * 0.22})`;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    const y = Math.random() * h;
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 14) ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 3.2);
    ctx.stroke();
  }
}, 3, 3);

const texMarble = () => canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#f7f4ef'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) {
    ctx.strokeStyle = `rgba(${148 + Math.random() * 45},${143 + Math.random() * 45},${138 + Math.random() * 45},${0.09 + Math.random() * 0.2})`;
    ctx.lineWidth = 0.6 + Math.random() * 2.6;
    ctx.beginPath();
    let x = Math.random() * w, y = Math.random() * h;
    ctx.moveTo(x, y);
    for (let s = 0; s < 28; s++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}, 2, 2);

const texTile = () => canvasTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#efe6da'; ctx.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    ctx.fillStyle = (x + y) % 2 ? '#f8f1e8' : '#e5dbca';
    ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
  }
  ctx.strokeStyle = 'rgba(140,120,100,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke();
  }
}, 7, 3);

const texRug = () => canvasTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#7d2f3c'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e2c07a'; ctx.lineWidth = 9; ctx.strokeRect(16, 16, w - 32, h - 32);
  ctx.strokeStyle = '#c9965a'; ctx.lineWidth = 3; ctx.strokeRect(36, 36, w - 72, h - 72);
  for (let i = 8; i > 0; i--) {
    ctx.fillStyle = i % 2 ? '#e2c07a' : '#5d2030';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, i * 9, 0, Math.PI * 2); ctx.fill();
  }
});

// ---------------------------------------------------------------- helpers
const MC = {};
function mat(color, rough = 0.6, metal = 0, extra) {
  const k = `${color}|${rough}|${metal}|${extra ? JSON.stringify(extra) : ''}`;
  if (!MC[k]) MC[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...(extra || {}) });
  return MC[k];
}
function box(w, h, d, m, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o;
}
function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 18, shadow = true) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o;
}
function sph(r, m, x = 0, y = 0, z = 0, seg = 14) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg >> 1)), m);
  o.position.set(x, y, z); o.castShadow = true; return o;
}
function hitbox(w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.position.set(x, y, z);
  return m;
}

export function makeLabelSprite(title, sub, accent = '#e8c07a') {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 176;
  const x = c.getContext('2d');
  const r = 34, x0 = 10, y0 = 10, bw = 620, bh = 156;
  x.beginPath();
  x.moveTo(x0 + r, y0);
  x.arcTo(x0 + bw, y0, x0 + bw, y0 + bh, r);
  x.arcTo(x0 + bw, y0 + bh, x0, y0 + bh, r);
  x.arcTo(x0, y0 + bh, x0, y0, r);
  x.arcTo(x0, y0, x0 + bw, y0, r);
  x.closePath();
  x.fillStyle = 'rgba(22,17,18,0.86)'; x.fill();
  x.lineWidth = 5; x.strokeStyle = accent; x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#fff5e4';
  x.font = '600 50px "Trebuchet MS", system-ui, sans-serif';
  x.fillText(title, 320, sub ? 64 : 88);
  if (sub) {
    x.fillStyle = accent;
    x.font = '400 32px "Trebuchet MS", system-ui, sans-serif';
    x.fillText(sub, 320, 122);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  sp.scale.set(1.7, 0.47, 1);
  sp.renderOrder = 900;
  return sp;
}

function numberTex(n) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#d4af37';
  x.beginPath(); x.arc(48, 48, 44, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3a2521';
  x.font = '900 58px "Trebuchet MS", system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n), 48, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function emojiTex(emoji, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.font = `${Math.floor(size * 0.78)}px serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(emoji, size / 2, size / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- layout
export const ROOM = { minX: -9.6, maxX: 9.6, minZ: -10.2, maxZ: 8.6 };

export const COUNTER_Y = 0.975;

const RIGHT = { cx: 8.6, z0: -4.45, z1: 5.15 };   // right-hand worktop run
const BACK = { cz: 7.75, x0: -7.2, x1: 5.2 };     // rear worktop run

const SHELF_GROUPS = {
  dry: ['flour', 'sugar', 'almonds', 'matcha', 'chocolate'],
  dairy: ['eggs', 'cream', 'butter', 'mascarpone'],
  produce: ['strawberries', 'blueberries', 'lemon'],
};

// =====================================================================
export class Kitchen {
  constructor(scene) {
    this.scene = scene;
    this.stations = [];
    this.colliders = [];
    this.interactives = [];
    this.animated = [];
    this.stationAnims = [];
    this._last = null;
  }

  addCollider(cx, cz, hx, hz) {
    this.colliders.push({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz });
  }

  registerInteractive(mesh, data) {
    mesh.userData.interactive = data;
    this.interactives.push(mesh);
  }

  addStation(appliance, anchor, hit, label, sub) {
    const st = {
      id: appliance, kind: 'appliance', appliance,
      anchor, label, sub,
      position: hit.getWorldPosition(new THREE.Vector3()),
      contents: [], state: 'idle', progress: 0, duration: 0,
      recipe: null, resultMesh: null, sprite: null, maxSlots: 3,
    };
    this.registerInteractive(hit, { type: 'appliance', stationId: appliance, station: st });
    this.stations.push(st);
    this._last = st;
    return st;
  }

  onStation(fn) { this.stationAnims.push({ st: this._last, fn }); }

  build() {
    this.buildShell();
    this.buildLights();
    this.buildDecor();
    this.buildRack();
    this.buildShelves();
    this.buildRightRun();
    this.buildBackRun();
    this.buildPass();
    this.buildFrontOfHouse();
    return {
      stations: this.stations,
      colliders: this.colliders,
      interactives: this.interactives,
      stationById: Object.fromEntries(this.stations.map((s) => [s.id, s])),
    };
  }

  update(t, dt) {
    for (const fn of this.animated) fn(t, dt);
    for (const { st, fn } of this.stationAnims) fn(t, dt, st);
  }

  // ---------------------------------------------------------------- shell
  buildShell() {
    const S = this.scene;
    const W = ROOM.maxX - ROOM.minX, D = ROOM.maxZ - ROOM.minZ;
    const wallH = 4.3, th = 0.24;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({ map: texFloor(), roughness: 0.5, metalness: 0.06 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, (ROOM.minZ + ROOM.maxZ) / 2);
    floor.receiveShadow = true;
    S.add(floor);

    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4),
      new THREE.MeshStandardMaterial({ map: texRug(), roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(-1.0, 0.014, 1.2); rug.receiveShadow = true;
    S.add(rug);

    const tileM = new THREE.MeshStandardMaterial({ map: texTile(), roughness: 0.85 });
    const cream = mat(0xf0e5d4, 0.92);
    const dado = mat(0x40604c, 0.6);

    S.add(box(W + th * 2, wallH, th, tileM, 0, wallH / 2, ROOM.maxZ + th / 2, false));
    S.add(box(th, wallH, D, cream, ROOM.minX - th / 2, wallH / 2, 0, false));
    S.add(box(th, wallH, D, cream, ROOM.maxX + th / 2, wallH / 2, 0, false));

    // front façade with tall windows
    const fz = ROOM.minZ - th / 2;
    S.add(box(W + th * 2, 1.05, th, cream, 0, wallH - 0.525, fz, false));
    S.add(box(W + th * 2, 0.95, th, cream, 0, 0.475, fz, false));
    for (const px of [-7.6, -2.6, 2.6, 7.6]) S.add(box(0.55, wallH, th + 0.02, cream, px, wallH / 2, fz, false));
    const night = new THREE.MeshBasicMaterial({ color: 0x26365e });
    for (const px of [-5.1, 0, 5.1]) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.3), night);
      g.position.set(px, 2.1, ROOM.minZ + 0.03); S.add(g);
      S.add(box(4.4, 0.07, 0.07, mat(0xf6ead6, 0.5), px, 2.1, ROOM.minZ + 0.08, false));
      S.add(box(0.07, 2.3, 0.07, mat(0xf6ead6, 0.5), px, 2.1, ROOM.minZ + 0.08, false));
      // distant city lights
      for (let i = 0; i < 22; i++) {
        const dot = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.13),
          new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xffd79a : 0x9fc4ff }));
        dot.position.set(px - 2 + Math.random() * 4, 1.2 + Math.random() * 1.7, ROOM.minZ + 0.05);
        S.add(dot);
      }
    }

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0xf4ede2, 0.96));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, wallH, (ROOM.minZ + ROOM.maxZ) / 2);
    S.add(ceil);
    for (let z = -8; z <= 8; z += 4) S.add(box(W, 0.22, 0.28, mat(0x6b4630, 0.78), 0, wallH - 0.12, z, false));

    // dado rails
    S.add(box(W, 0.1, 0.06, dado, 0, 1.08, ROOM.maxZ - 0.02, false));
    S.add(box(0.06, 0.1, D, dado, ROOM.minX + 0.02, 1.08, 0, false));
    S.add(box(0.06, 0.1, D, dado, ROOM.maxX - 0.02, 1.08, 0, false));
  }

  // ---------------------------------------------------------------- lights
  buildLights() {
    const S = this.scene;
    S.add(new THREE.HemisphereLight(0xfff1da, 0x4b3a2c, 0.8));

    const key = new THREE.DirectionalLight(0xffe6bf, 1.25);
    key.position.set(-7, 10, -5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const d = 15;
    Object.assign(key.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 0.5, far: 42 });
    key.shadow.bias = -0.0009;
    key.shadow.normalBias = 0.02;
    S.add(key);

    const fill = new THREE.DirectionalLight(0x9db6ff, 0.3);
    fill.position.set(3, 6, -13);
    S.add(fill);

    const pendant = (x, z, intensity = 20, color = 0xffcf92) => {
      const p = new THREE.PointLight(color, intensity, 10, 2);
      p.position.set(x, 2.82, z); S.add(p);
      S.add(cyl(0.012, 0.012, 1.2, mat(0x2a2320, 0.7), x, 3.7, z, 6, false));
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.3, 22, 1, true), mat(0xc8873f, 0.32, 0.78));
      shade.position.set(x, 2.98, z); shade.castShadow = true; S.add(shade);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.27, 22, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe6bb, side: THREE.BackSide }));
      inner.position.set(x, 2.97, z); S.add(inner);
      S.add(sph(0.07, new THREE.MeshBasicMaterial({ color: 0xfff3d2 }), x, 2.86, z, 12));
    };
    pendant(0, -4.9, 30, 0xffd9a4);
    pendant(-4.6, 1.2, 18);
    pendant(3.6, 1.2, 18);
    pendant(-1.0, 6.6, 16, 0xffe2b6);
  }

  // ---------------------------------------------------------------- decor
  buildDecor() {
    const S = this.scene;
    const marbleM = new THREE.MeshStandardMaterial({ map: texMarble(), roughness: 0.2, metalness: 0.06 });

    // central marble island
    const island = new THREE.Group();
    island.position.set(-1.0, 0, 1.2);
    island.add(box(3.6, 0.88, 1.6, mat(0x40604c, 0.62), 0, 0.44, 0));
    island.add(box(3.8, 0.09, 1.8, marbleM, 0, 0.925, 0));
    for (let i = -1; i <= 1; i++) island.add(box(0.55, 0.02, 1.4, mat(0x2f4a3a, 0.5), i * 1.05, 0.62, -0.81));
    for (let i = -1; i <= 1; i++) island.add(cyl(0.028, 0.028, 0.18, mat(0xd4af37, 0.3, 0.85), i * 1.05, 0.72, -0.86, 10));
    const pin = cyl(0.035, 0.035, 0.52, mat(0xc79a63, 0.62), -1.25, 0.985, -0.52, 14);
    pin.rotation.z = Math.PI / 2; pin.rotation.y = 0.45; island.add(pin);
    island.add(cyl(0.2, 0.14, 0.16, mat(0xdfe4ea, 0.22, 0.82), 1.15, 1.05, -0.5, 22));
    island.add(cyl(0.19, 0.19, 0.02, mat(0xf7e3af, 0.4), 1.15, 1.14, -0.5, 20));
    // flour dusting + dough ball
    island.add(sph(0.09, mat(0xf2e3c4, 0.85), 0.35, 1.06, -0.5, 14));
    S.add(island);
    this.addCollider(-1.0, 1.2, 1.95, 0.95);

    // hanging copper pot rack
    const rack = new THREE.Group();
    rack.position.set(-1.0, 3.0, 1.2);
    rack.add(box(2.8, 0.07, 0.07, mat(0x3a2f28, 0.5, 0.6), 0, 0, 0));
    const copper = mat(0xc87544, 0.26, 0.82);
    for (let i = 0; i < 5; i++) {
      const x = -1.1 + i * 0.55;
      rack.add(cyl(0.008, 0.008, 0.3, mat(0x3a2f28, 0.5), x, -0.19, 0, 6, false));
      const pot = new THREE.Group();
      pot.add(cyl(0.135, 0.112, 0.16, copper, 0, -0.42, 0, 18));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.013, 8, 20), copper);
      rim.rotation.x = Math.PI / 2; rim.position.y = -0.34; pot.add(rim);
      const handle = cyl(0.014, 0.014, 0.2, mat(0x2f343b, 0.4, 0.6), 0.2, -0.4, 0, 8);
      handle.rotation.z = Math.PI / 2; pot.add(handle);
      pot.position.x = x;
      pot.rotation.z = (i - 2) * 0.05;
      rack.add(pot);
    }
    S.add(rack);
    this.animated.push((t) => { rack.rotation.z = Math.sin(t * 0.45) * 0.006; });

    // chalkboard menu
    const board = new THREE.Group();
    board.position.set(-5.0, 2.35, ROOM.maxZ - 0.16);
    board.add(box(2.9, 1.85, 0.09, mat(0x5c3b22, 0.72), 0, 0, 0));
    const slateTex = canvasTex(640, 420, (ctx, w, h) => {
      ctx.fillStyle = '#22302b'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f7ead0'; ctx.font = 'italic 600 46px Georgia, serif';
      ctx.fillText('— Maison Sucre —', w / 2, 56);
      const lines = ['Fraisier Chantilly · 18', 'Crème Brûlée · 16', 'Moelleux Chocolat · 22',
        'Tiramisù della Casa · 20', 'Tarte Citron Meringuée · 19', 'Coffret Macarons · 21',
        'Gaufre de Liège · 17', 'Basque au Matcha · 20', 'Éclair au Chocolat · 19', 'Affogato al Caffè · 15'];
      lines.forEach((l, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        ctx.font = `${col ? '400' : '600'} 26px "Trebuchet MS", sans-serif`;
        ctx.fillStyle = col ? '#e0d0ac' : '#f6e9cb';
        ctx.fillText(l, col ? w * 0.73 : w * 0.27, 116 + row * 56);
      });
    });
    const slate = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 1.62),
      new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.96 }));
    slate.position.set(0, 0, -0.05); slate.rotation.y = Math.PI;
    board.add(slate);
    S.add(board);

    // plants
    const plant = (x, z, s = 1) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.add(cyl(0.26 * s, 0.2 * s, 0.42 * s, mat(0xb5643c, 0.76), 0, 0.21 * s, 0, 18));
      g.add(cyl(0.27 * s, 0.27 * s, 0.05 * s, mat(0x9c5330, 0.7), 0, 0.43 * s, 0, 18));
      const leafM = mat(0x3f7d3a, 0.82);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.95 * s, 6), leafM);
        lf.position.set(Math.cos(a) * 0.14 * s, 0.68 * s, Math.sin(a) * 0.14 * s);
        lf.rotation.set(Math.sin(a) * 0.52, 0, Math.cos(a) * -0.52);
        lf.castShadow = true; g.add(lf);
      }
      S.add(g);
      this.addCollider(x, z, 0.32 * s, 0.32 * s);
    };
    plant(8.6, -6.6, 1.2);
    plant(-8.7, 6.6, 1.05);
    plant(6.2, -9.0, 0.85);
    plant(-8.8, -8.4, 0.95);

    // pâtisserie display case
    const dc = new THREE.Group();
    dc.position.set(-6.4, 0, -4.9);
    dc.add(box(2.5, 0.88, 1.05, mat(0x4c3423, 0.62), 0, 0.44, 0));
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.98, 0.98),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 0.92, transparent: true, opacity: 0.26 }));
    glass.position.y = 1.36; dc.add(glass);
    dc.add(box(2.5, 0.07, 1.05, mat(0xd4af37, 0.3, 0.82), 0, 1.88, 0));
    dc.add(box(2.3, 0.04, 0.9, mat(0xfaf3e6, 0.4), 0, 0.9, 0));
    const cakeCols = [0xf2b6c6, 0xc79a63, 0x8fbf6a, 0xf6e0a0, 0xb98ad1];
    for (let i = 0; i < 5; i++) {
      const x = -0.9 + i * 0.45;
      dc.add(cyl(0.14, 0.14, 0.14, mat(cakeCols[i], 0.5), x, 0.99, 0.12, 18));
      dc.add(cyl(0.145, 0.145, 0.022, mat(0xfffaf0, 0.35), x, 1.07, 0.12, 18));
      dc.add(sph(0.03, mat(0xd8454f, 0.35), x, 1.1, 0.12, 10));
      dc.add(cyl(0.12, 0.12, 0.1, mat(0xe8c07a, 0.55), x, 0.97, -0.22, 16));
    }
    const cl = new THREE.PointLight(0xfff0d0, 9, 4.5, 2);
    cl.position.set(0, 1.6, 0); dc.add(cl);
    S.add(dc);
    this.addCollider(-6.4, -4.9, 1.35, 0.62);

    // decorative wall shelving with jars (rear right)
    for (let r = 0; r < 2; r++) {
      S.add(box(3.4, 0.07, 0.44, mat(0x7a5334, 0.72), 2.6, 2.05 + r * 0.66, ROOM.maxZ - 0.36));
      for (let i = 0; i < 6; i++) {
        const x = 1.2 + i * 0.56, y = 2.2 + r * 0.66, z = ROOM.maxZ - 0.36;
        S.add(cyl(0.095, 0.095, 0.24, new THREE.MeshPhysicalMaterial({
          color: 0xffffff, roughness: 0.1, transmission: 0.55, transparent: true, opacity: 0.5,
        }), x, y, z, 14));
        S.add(cyl(0.08, 0.08, 0.15, mat([0xd9a05b, 0x8b5e3c, 0xe7d8b0, 0x6a994e, 0xc0553f, 0xf0e2c0][(i + r) % 6], 0.72), x, y - 0.04, z, 12));
        S.add(cyl(0.1, 0.1, 0.04, mat(0xc8873f, 0.4, 0.6), x, y + 0.13, z, 14));
      }
    }

    // flour sacks + crates near the left wall
    const sack = (x, z, ry) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z); g.rotation.y = ry;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), mat(0xd8c7a8, 0.95));
      b.scale.set(1, 0.85, 0.8); b.position.y = 0.25; b.castShadow = true; g.add(b);
      g.add(box(0.16, 0.1, 0.12, mat(0xb9a684, 0.9), 0, 0.5, 0));
      S.add(g);
      this.addCollider(x, z, 0.34, 0.3);
    };
    sack(-8.6, 5.6, 0.3); sack(-8.0, 6.1, -0.5); sack(-8.7, 6.5, 0.9);

    // crate of produce
    const crate = new THREE.Group();
    crate.position.set(-8.4, 0, -5.4);
    crate.add(box(0.9, 0.5, 0.7, mat(0x9a7350, 0.85), 0, 0.25, 0));
    for (let i = 0; i < 5; i++) crate.add(box(0.92, 0.06, 0.05, mat(0x7d5c3d, 0.85), 0, 0.1 + i * 0.1, 0.34));
    for (let i = 0; i < 7; i++) crate.add(sph(0.08, mat([0xe63946, 0xfbe134, 0x6a994e][i % 3], 0.5), (Math.random() - 0.5) * 0.6, 0.53, (Math.random() - 0.5) * 0.4, 12));
    S.add(crate);
    this.addCollider(-8.4, -5.4, 0.5, 0.4);
  }


  // ---------------------------------------------------------------- mise-en-place rack
  buildRack() {
    const S = this.scene;
    const woodM = new THREE.MeshStandardMaterial({ map: texWood(), roughness: 0.6 });
    const brass = mat(0xd4af37, 0.3, 0.85);

    const g = new THREE.Group();
    g.position.set(-1.0, COUNTER_Y, 1.55);
    // slatted wooden tray
    g.add(box(2.3, 0.035, 0.78, woodM, 0, 0.018, 0));
    for (let i = -3; i <= 3; i++) g.add(box(2.28, 0.012, 0.05, mat(0x6b4a2c, 0.6), 0, 0.04, i * 0.11));
    g.add(box(2.34, 0.06, 0.05, brass, 0, 0.05, -0.39));
    g.add(box(2.34, 0.06, 0.05, brass, 0, 0.05, 0.39));
    // three numbered slots
    for (let i = 0; i < 3; i++) {
      const x = -0.78 + i * 0.78;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.008, 8, 30), brass);
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.05, 0);
      g.add(ring);
    }
    S.add(g);

    const slotAnchors = [-0.78, 0, 0.78].map((dx) => new THREE.Vector3(-1.0 + dx, COUNTER_Y + 0.05, 1.55));
    const anchor = new THREE.Object3D();
    anchor.position.copy(slotAnchors[1]);
    S.add(anchor);

    const hit = hitbox(2.5, 0.75, 1.0, -1.0, COUNTER_Y + 0.32, 1.55);
    S.add(hit);

    const st = this.addStation('rack', anchor, hit, 'Mise-en-place Rack', 'Park up to 3 components');
    st.kind = 'rack';
    st.slots = [null, null, null];
    st.slotAnchors = slotAnchors;

    const lab = makeLabelSprite("Mise-en-place Rack", 'Park components · 1 2 3 to take back', '#c9a227');
    lab.position.set(-1.0, 2.12, 1.55);
    S.add(lab);

    // little brass number plates
    for (let i = 0; i < 3; i++) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.13),
        new THREE.MeshBasicMaterial({ map: numberTex(i + 1), transparent: true }));
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(-0.78 + i * 0.78, COUNTER_Y + 0.06, 1.9);
      S.add(plate);
    }
  }

  // ---------------------------------------------------------------- pantry shelves
  buildShelves() {
    const woodM = new THREE.MeshStandardMaterial({ map: texWood(), roughness: 0.72 });
    const defs = [
      { id: 'shelf_dry', label: 'Dry Pantry', sub: 'Flour · Sugar · Praline · Matcha', z: -2.6, group: 'dry' },
      { id: 'shelf_dairy', label: 'Dairy Fridge', sub: 'Eggs · Cream · Butter · Cheese', z: 0.5, group: 'dairy' },
      { id: 'shelf_produce', label: 'Produce Case', sub: 'Berries · Citrus', z: 3.5, group: 'produce' },
    ];
    const cx = ROOM.minX + 0.66;

    defs.forEach((d) => {
      const g = new THREE.Group();
      g.position.set(cx, 0, d.z);
      g.rotation.y = Math.PI / 2;

      const W = 2.6, H = 2.55, Dp = 0.72;
      g.add(box(W, H, Dp, woodM, 0, H / 2, 0));
      g.add(box(W + 0.12, 0.09, Dp + 0.12, mat(0xd4af37, 0.34, 0.62), 0, H + 0.045, 0));
      g.add(box(W - 0.08, 0.06, Dp - 0.06, mat(0x9a7350, 0.7), 0, 0.96, 0.02));
      g.add(box(W - 0.08, 0.06, Dp - 0.06, mat(0x9a7350, 0.7), 0, 1.82, 0.02));
      // back panel glow strip
      g.add(box(W - 0.2, 0.03, 0.02, new THREE.MeshBasicMaterial({ color: 0xffe0aa }), 0, 2.42, 0.3));

      const items = SHELF_GROUPS[d.group];
      const per = Math.ceil(items.length / 2);
      items.forEach((itemId, i) => {
        const row = i < per ? 0 : 1;
        const col = row === 0 ? i : i - per;
        const count = row === 0 ? per : items.length - per;
        const lx = -((count - 1) * 0.66) / 2 + col * 0.66;
        const ly = row === 0 ? 0.99 : 1.85;
        const info = INGREDIENTS[itemId];

        const cont = cyl(0.16, 0.15, 0.32, new THREE.MeshPhysicalMaterial({
          color: 0xffffff, roughness: 0.1, transmission: 0.5, transparent: true, opacity: 0.55,
        }), lx, ly + 0.16, 0.02, 18);
        g.add(cont);
        g.add(cyl(0.145, 0.136, 0.22, mat(info.color, 0.6), lx, ly + 0.13, 0.02, 16));
        g.add(cyl(0.165, 0.165, 0.05, mat(0xc8873f, 0.38, 0.62), lx, ly + 0.34, 0.02, 18));

        const hit = hitbox(0.5, 0.56, 0.5, lx, ly + 0.2, 0.02);
        g.add(hit);
        this.registerInteractive(hit, { type: 'ingredient', stationId: d.id, itemId, label: d.label, mesh: hit });

        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(info.icon), transparent: true, depthTest: false }));
        tag.scale.set(0.3, 0.3, 1);
        tag.position.set(lx, ly + 0.6, 0.12);
        tag.renderOrder = 800;
        g.add(tag);

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13),
          new THREE.MeshBasicMaterial({ color: 0x2b211c, transparent: true, opacity: 0.9 }));
        plate.position.set(lx, ly - 0.02, 0.375);
        g.add(plate);
      });

      const lab = makeLabelSprite(d.label, d.sub, '#e8c07a');
      lab.position.set(0, H + 0.5, 0.2);
      g.add(lab);

      this.scene.add(g);
      this.addCollider(cx, d.z, 0.55, W / 2);
      this.stations.push({
        id: d.id, kind: 'shelf', label: d.label, sub: d.sub,
        position: new THREE.Vector3(cx + 0.8, 1.3, d.z),
      });
    });
  }

  // ---------------------------------------------------------------- right-hand run
  buildRightRun() {
    const S = this.scene;
    const marbleM = new THREE.MeshStandardMaterial({ map: texMarble(), roughness: 0.2, metalness: 0.06 });
    const cabinet = mat(0x40604c, 0.62);
    const steel = mat(0xc9ced6, 0.22, 0.88);
    const darkSteel = mat(0x454b53, 0.34, 0.72);
    const blackGlass = mat(0x121418, 0.1, 0.42);

    const len = RIGHT.z1 - RIGHT.z0;
    // continuous worktop
    S.add(box(2.0, 0.09, len, marbleM, RIGHT.cx, 0.93, (RIGHT.z0 + RIGHT.z1) / 2));
    // base cabinets, split to leave an oven bay between z = -1.9 and -0.1
    S.add(box(2.0, 0.88, 2.55, cabinet, RIGHT.cx, 0.44, -3.175));
    S.add(box(2.0, 0.88, 5.25, cabinet, RIGHT.cx, 0.44, 2.525));
    for (let i = 0; i < 8; i++) {
      const z = -4.2 + i * 1.25;
      if (z > -1.95 && z < -0.05) continue;
      S.add(box(0.02, 0.52, 0.66, mat(0x2f4a3a, 0.5), RIGHT.cx - 1.0, 0.45, z));
      S.add(cyl(0.028, 0.028, 0.16, mat(0xd4af37, 0.3, 0.85), RIGHT.cx - 0.99, 0.63, z, 10));
    }
    this.addCollider(RIGHT.cx, (RIGHT.z0 + RIGHT.z1) / 2, 1.05, len / 2);

    const AX = 8.95;            // appliance centreline (against the wall)
    const OUT_X = 7.95;         // free strip of worktop for finished output

    // ---------------- 1. STAND MIXER ----------------
    {
      const z = -3.4;
      const g = new THREE.Group();
      g.position.set(AX, COUNTER_Y, z);
      g.rotation.y = Math.PI / 2;   // local −z faces the room (−x)
      const red = mat(0xd8454f, 0.3, 0.28);
      const creamM = mat(0xf3e6d2, 0.4, 0.2);
      g.add(box(0.66, 0.13, 0.44, red, 0, 0.065, 0));
      g.add(box(0.1, 0.1, 0.4, creamM, 0, 0.16, 0));
      g.add(box(0.18, 0.66, 0.36, red, -0.24, 0.4, 0));
      g.add(box(0.7, 0.28, 0.32, red, 0.05, 0.64, 0));
      g.add(box(0.72, 0.05, 0.34, creamM, 0.05, 0.79, 0));
      g.add(cyl(0.055, 0.055, 0.2, steel, 0.1, 0.45, 0, 12));
      g.add(cyl(0.21, 0.145, 0.28, steel, 0.1, 0.25, 0, 24));
      const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.014, 8, 24), steel);
      bowlRim.rotation.x = Math.PI / 2;
      bowlRim.position.set(0.1, 0.39, 0);
      g.add(bowlRim);
      const whisk = new THREE.Group();
      whisk.position.set(0.1, 0.44, 0);
      for (let i = 0; i < 7; i++) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.008, 6, 16, Math.PI), steel);
        w.rotation.set(0, (i / 7) * Math.PI * 2, 0);
        w.position.y = -0.07;
        whisk.add(w);
      }
      g.add(whisk);
      g.add(cyl(0.05, 0.05, 0.06, darkSteel, -0.24, 0.66, 0.19, 12));
      const led = sph(0.02, new THREE.MeshBasicMaterial({ color: 0x2c6b3a }), -0.24, 0.5, 0.19, 8);
      g.add(led);
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(OUT_X, COUNTER_Y, z); S.add(anchor);
      const st = this.addStation('mixer', anchor,
        hitbox(1.2, 1.3, 1.3, 8.45, 1.5, z), 'Stand Mixer', 'Planetary dough mixer');
      const lab = makeLabelSprite('Stand Mixer', 'Batters · Doughs · Creams', '#e4696f');
      lab.position.set(OUT_X + 0.35, 2.15, z); S.add(lab);
      this.onStation((t, dt, s) => {
        if (s.state === 'running') { whisk.rotation.y += dt * 17; led.material.color.setHex(0x39d353); }
        else led.material.color.setHex(0x2c6b3a);
        g.position.y = COUNTER_Y + (s.state === 'running' ? Math.sin(t * 34) * 0.004 : 0);
      });
    }

    // ---------------- 2. CONVECTION OVEN (built under the worktop) ----------------
    {
      const z = -1.0;
      const g = new THREE.Group();
      g.position.set(AX - 0.15, 0, z);
      g.rotation.y = Math.PI / 2;
      g.add(box(1.78, 0.86, 0.84, darkSteel, 0, 0.45, 0));
      const door = new THREE.Group();
      door.position.set(0, 0.45, -0.43);
      door.add(box(1.68, 0.76, 0.06, steel, 0, 0, 0));
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.46), blackGlass);
      win.position.set(0, -0.02, -0.036); win.rotation.y = Math.PI; door.add(win);
      const glowPane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.44),
        new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0 }));
      glowPane.position.set(0, -0.02, -0.031); glowPane.rotation.y = Math.PI; door.add(glowPane);
      door.add(box(1.4, 0.055, 0.08, mat(0x22262c, 0.3, 0.8), 0, 0.33, -0.05));
      // oven racks visible through the glass
      for (let i = 0; i < 2; i++) door.add(box(1.16, 0.012, 0.012, steel, 0, -0.1 + i * 0.16, -0.02));
      g.add(door);
      g.add(box(1.78, 0.14, 0.1, steel, 0, 0.9, -0.4));
      for (let i = 0; i < 3; i++) g.add(cyl(0.038, 0.038, 0.05, darkSteel, -0.55 + i * 0.28, 0.9, -0.47, 12));
      const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), new THREE.MeshBasicMaterial({ color: 0x0f2b1e }));
      disp.position.set(0.5, 0.9, -0.452); disp.rotation.y = Math.PI; g.add(disp);
      const dispTxt = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.06), new THREE.MeshBasicMaterial({ color: 0x63e6a0 }));
      dispTxt.position.set(0.5, 0.9, -0.449); dispTxt.rotation.y = Math.PI; g.add(dispTxt);
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(OUT_X, COUNTER_Y, z); S.add(anchor);
      const st = this.addStation('oven', anchor,
        hitbox(1.5, 1.95, 2.0, 8.5, 1.0, z), 'Convection Oven', 'Fan-assisted pastry oven');
      const ovenLight = new THREE.PointLight(0xff8a2a, 0, 3.6, 2);
      ovenLight.position.set(8.2, 0.6, z); S.add(ovenLight);
      const lab = makeLabelSprite('Convection Oven', 'Bake · 180 °C fan', '#e8974a');
      lab.position.set(OUT_X + 0.35, 1.75, z); S.add(lab);
      this.onStation((t, dt, s) => {
        const target = s.state === 'running' ? 6.5 + Math.sin(t * 8) * 1.6 : 0;
        ovenLight.intensity += (target - ovenLight.intensity) * Math.min(1, dt * 5);
        glowPane.material.opacity = ovenLight.intensity / 10;
        dispTxt.material.color.setHex(s.state === 'running' ? 0xffb347 : s.state === 'done' ? 0x63e6a0 : 0x2f6b4c);
      });
    }

    // ---------------- 3. INDUCTION STOVE ----------------
    {
      const z = 1.6;
      const g = new THREE.Group();
      g.position.set(AX - 0.1, COUNTER_Y, z);
      g.rotation.y = Math.PI / 2;
      g.add(box(1.0, 0.05, 0.82, blackGlass, 0, 0.025, 0));
      const rings = [];
      for (let i = 0; i < 2; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.013, 8, 32),
          new THREE.MeshBasicMaterial({ color: 0xff4d1a, transparent: true, opacity: 0.16 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(i === 0 ? -0.24 : 0.26, 0.055, 0);
        g.add(ring); rings.push(ring);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24),
          new THREE.MeshBasicMaterial({ color: 0x1b1e23 }));
        disc.rotation.x = -Math.PI / 2;
        disc.position.set(i === 0 ? -0.24 : 0.26, 0.052, 0);
        g.add(disc);
      }
      const copperM = mat(0xc87544, 0.24, 0.84);
      const pan = new THREE.Group();
      pan.position.set(-0.24, 0.05, 0);
      pan.add(cyl(0.155, 0.135, 0.15, copperM, 0, 0.075, 0, 22));
      const panRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 8, 22), copperM);
      panRim.rotation.x = Math.PI / 2; panRim.position.y = 0.15;
      pan.add(panRim);
      const handle = cyl(0.024, 0.024, 0.3, darkSteel, 0.28, 0.12, 0, 8);
      handle.rotation.z = Math.PI / 2.3; pan.add(handle);
      const liquid = cyl(0.14, 0.14, 0.014, mat(0xf0d070, 0.2), 0, 0.145, 0, 20);
      pan.add(liquid);
      g.add(pan);
      // extractor hood
      const hood = new THREE.Group();
      hood.position.set(0, 1.5, 0);
      hood.add(box(1.2, 0.26, 0.9, steel, 0, 0, 0));
      hood.add(box(0.56, 1.0, 0.56, steel, 0, 0.62, 0.06));
      hood.add(box(1.1, 0.04, 0.8, darkSteel, 0, -0.14, 0));
      const hl = new THREE.PointLight(0xfff0cc, 7, 3.8, 2);
      hl.position.set(0, -0.3, 0); hood.add(hl);
      g.add(hood);
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(OUT_X, COUNTER_Y, z + 0.1); S.add(anchor);
      const st = this.addStation('stove', anchor,
        hitbox(1.3, 1.6, 1.4, 8.45, 1.5, z), 'Induction Stove', 'Copper saucier + extractor');
      const steam = this.makeSteam(28);
      steam.obj.position.set(8.55, 1.2, z); S.add(steam.obj);
      const lab = makeLabelSprite('Induction Stove', 'Curds · Ganache · Compote', '#d9534f');
      lab.position.set(OUT_X + 0.35, 2.55, z); S.add(lab);
      this.onStation((t, dt, s) => {
        const on = s.state === 'running';
        rings.forEach((r) => { r.material.opacity = on ? 0.5 + Math.sin(t * 6) * 0.28 : 0.14; });
        liquid.material.color.setHex(on ? (INGREDIENTS[s.contents[0]]?.color ?? 0xf0d070) : 0xd9d2c6);
        this.updateSteam(steam, dt, on ? 1 : 0.1);
      });
    }

    // ---------------- 4. WAFFLE & CRÊPE GRIDDLE ----------------
    {
      const z = 4.1;
      const g = new THREE.Group();
      g.position.set(AX - 0.05, COUNTER_Y, z);
      g.rotation.y = Math.PI / 2;
      const chrome = mat(0xb9c0c9, 0.18, 0.92);
      g.add(box(0.72, 0.18, 0.62, chrome, 0, 0.09, 0));
      g.add(box(0.66, 0.03, 0.56, mat(0x2a2d33, 0.5, 0.4), 0, 0.19, 0));
      const lid = new THREE.Group();
      lid.position.set(0, 0.19, -0.29);
      lid.add(box(0.7, 0.15, 0.6, chrome, 0, 0.075, 0.3));
      lid.add(box(0.64, 0.03, 0.54, mat(0x2a2d33, 0.5, 0.4), 0, -0.01, 0.3));
      lid.add(cyl(0.055, 0.055, 0.18, mat(0x22262c, 0.35, 0.7), 0, 0.18, 0.3, 12));
      g.add(lid);
      const led = sph(0.024, new THREE.MeshBasicMaterial({ color: 0x2c6b3a }), 0.28, 0.14, -0.22, 8);
      g.add(led);
      // crêpe spreader + syrup bottle decor
      g.add(cyl(0.012, 0.012, 0.24, mat(0x8a5a34, 0.7), -0.42, 0.13, 0.2, 8));
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(OUT_X, COUNTER_Y, z); S.add(anchor);
      const st = this.addStation('waffle', anchor,
        hitbox(1.1, 0.9, 1.1, 8.5, 1.35, z), 'Waffle Griddle', 'Liège iron + crêpe plate');
      const lab = makeLabelSprite('Waffle Griddle', 'Liège · Crêpe', '#c98b3d');
      lab.position.set(OUT_X + 0.35, 1.9, z); S.add(lab);
      this.onStation((t, dt, s) => {
        const open = s.state !== 'running';
        lid.rotation.x += ((open ? -0.95 : -0.04) - lid.rotation.x) * Math.min(1, dt * 7);
        led.material.color.setHex(s.state === 'running' ? 0xffb020 : s.state === 'done' ? 0x39d353 : 0x2c6b3a);
      });
    }
  }

  // ---------------------------------------------------------------- rear run
  buildBackRun() {
    const S = this.scene;
    const marbleM = new THREE.MeshStandardMaterial({ map: texMarble(), roughness: 0.2, metalness: 0.06 });
    const cabinet = mat(0x40604c, 0.62);
    const steel = mat(0xc9ced6, 0.22, 0.88);
    const chrome = mat(0xd6dce4, 0.13, 0.95);
    const darkSteel = mat(0x454b53, 0.34, 0.72);

    const CZ = 7.75, AX = 8.05, OUT_Z = 7.2;
    const len = BACK.x1 - BACK.x0;
    S.add(box(len, 0.88, 1.6, cabinet, (BACK.x0 + BACK.x1) / 2, 0.44, CZ));
    S.add(box(len + 0.1, 0.09, 1.7, marbleM, (BACK.x0 + BACK.x1) / 2, 0.93, CZ));
    for (let i = 0; i < 8; i++) S.add(box(0.66, 0.5, 0.02, mat(0x2f4a3a, 0.5), BACK.x0 + 0.8 + i * 1.5, 0.45, CZ - 0.8));
    this.addCollider((BACK.x0 + BACK.x1) / 2, CZ, len / 2, 0.9);

    const backSplash = box(len, 0.9, 0.06, mat(0xe6dcc9, 0.6), (BACK.x0 + BACK.x1) / 2, 1.42, ROOM.maxZ - 0.05, false);
    S.add(backSplash);

    const bx = { espresso: -6.0, whipper: -3.2, torch: -0.4, freezer: 2.6 };

    // ---------------- 5. ESPRESSO MACHINE ----------------
    {
      const x = bx.espresso;
      const g = new THREE.Group();
      g.position.set(x, COUNTER_Y, AX);
      const body = mat(0x8c1c2b, 0.28, 0.42);
      g.add(box(0.9, 0.58, 0.52, body, 0, 0.29, 0.05));
      g.add(box(0.94, 0.09, 0.56, chrome, 0, 0.62, 0.05));
      g.add(box(0.86, 0.05, 0.34, chrome, 0, 0.7, 0.1));
      for (let i = 0; i < 2; i++) {
        const hx = -0.21 + i * 0.42;
        g.add(cyl(0.075, 0.075, 0.11, chrome, hx, 0.02, -0.24, 16));
        g.add(cyl(0.036, 0.02, 0.08, darkSteel, hx, -0.06, -0.24, 10));
        g.add(cyl(0.048, 0.036, 0.065, mat(0xfdfbf7, 0.24), hx, -0.13, -0.24, 14));
      }
      const wand = cyl(0.014, 0.014, 0.26, chrome, 0.46, 0.24, -0.18, 8);
      wand.rotation.z = 0.55; g.add(wand);
      const gauge = cyl(0.065, 0.065, 0.035, mat(0xf7ecd6, 0.3), 0, 0.42, -0.22, 20);
      gauge.rotation.x = Math.PI / 2; g.add(gauge);
      const needle = box(0.005, 0.05, 0.004, mat(0x8c1c2b, 0.4), 0, 0.42, -0.245);
      needle.geometry.translate(0, 0.025, 0);
      g.add(needle);
      g.add(box(0.74, 0.035, 0.36, chrome, 0, -0.15, -0.06));
      // cups stacked on top
      for (let i = 0; i < 3; i++) g.add(cyl(0.045, 0.035, 0.06, mat(0xfdfbf7, 0.24), -0.3 + i * 0.3, 0.75, 0.1, 14));
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(x, COUNTER_Y, OUT_Z); S.add(anchor);
      const st = this.addStation('espresso', anchor,
        hitbox(1.2, 1.2, 1.1, x, 1.5, AX - 0.1), 'Espresso Machine', 'Lever machine · 9 bar');
      const steam = this.makeSteam(22);
      steam.obj.position.set(x + 0.4, 1.35, AX - 0.2); S.add(steam.obj);
      const lab = makeLabelSprite('Espresso Machine', 'Pull a fresh shot', '#c08a5e');
      lab.position.set(x, 2.2, OUT_Z); S.add(lab);
      this.onStation((t, dt, s) => {
        this.updateSteam(steam, dt, s.state === 'running' ? 1 : 0.08);
        needle.rotation.z = s.state === 'running' ? -1.1 + Math.sin(t * 5) * 0.25 : -0.2;
      });
    }

    // ---------------- 6. CREAM WHIPPER ----------------
    {
      const x = bx.whipper;
      const g = new THREE.Group();
      g.position.set(x, COUNTER_Y, AX);
      g.add(box(0.44, 0.09, 0.44, mat(0xf2e6d4, 0.42, 0.2), 0, 0.045, 0.06));
      g.add(cyl(0.09, 0.095, 0.44, chrome, 0, 0.31, 0.08, 22));
      g.add(cyl(0.055, 0.08, 0.13, chrome, 0, 0.59, 0.08, 18));
      const nozzle = cyl(0.018, 0.032, 0.12, chrome, 0, 0.62, -0.06, 10);
      nozzle.rotation.x = -0.95; g.add(nozzle);
      g.add(cyl(0.032, 0.032, 0.07, mat(0xd8454f, 0.34), 0.07, 0.66, 0.1, 10));
      const bowl = cyl(0.17, 0.115, 0.14, mat(0xfdfbf7, 0.2), 0, 0.16, -0.14, 22);
      g.add(bowl);
      const creamTop = cyl(0.155, 0.155, 0.022, mat(0xfffdf8, 0.34), 0, 0.225, -0.14, 20);
      g.add(creamTop);
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(x, COUNTER_Y, OUT_Z); S.add(anchor);
      const st = this.addStation('whipper', anchor,
        hitbox(0.9, 1.2, 1.0, x, 1.4, AX - 0.1), 'Cream Whipper', 'Nitrous chantilly siphon');
      const lab = makeLabelSprite('Cream Whipper', 'Heavy cream → Chantilly', '#f0e4d2');
      lab.position.set(x, 2.05, OUT_Z); S.add(lab);
      this.onStation((t, dt, s) => {
        const k = s.state === 'running' ? 1 + Math.sin(t * 28) * 0.045 : 1;
        g.scale.set(k, 1, k);
        creamTop.scale.y = s.state === 'running' ? 1 + s.progress * 4 : 1;
      });
    }

    // ---------------- 7. BRÛLÉE TORCH STATION ----------------
    {
      const x = bx.torch;
      const g = new THREE.Group();
      g.position.set(x, COUNTER_Y, AX);
      g.add(box(0.86, 0.045, 0.56, marbleM, 0, 0.022, 0));
      for (let i = 0; i < 2; i++) g.add(cyl(0.095, 0.078, 0.055, mat(0xfaf3e6, 0.3), -0.24 + i * 0.48, 0.072, 0.06, 18));
      const torch = new THREE.Group();
      torch.position.set(0.02, 0.05, -0.16);
      torch.add(cyl(0.038, 0.048, 0.17, mat(0x2f343b, 0.34, 0.62), 0, 0.085, 0, 14));
      torch.add(cyl(0.022, 0.03, 0.14, chrome, 0.02, 0.21, -0.02, 12));
      const nz = cyl(0.015, 0.022, 0.08, mat(0x8d949c, 0.24, 0.9), 0.035, 0.29, -0.06, 10);
      nz.rotation.x = -0.55; torch.add(nz);
      torch.rotation.z = 0.12;
      g.add(torch);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0 });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.26, 12), flameMat);
      flame.position.set(0.1, 0.44, -0.28); flame.rotation.x = -0.55; g.add(flame);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.15, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
      core.position.set(0.1, 0.41, -0.27); core.rotation.x = -0.55; g.add(core);
      const tl = new THREE.PointLight(0x66c8ff, 0, 3.0, 2);
      tl.position.set(0.1, 0.5, -0.28); g.add(tl);
      // sugar canister + tray
      g.add(cyl(0.07, 0.07, 0.12, mat(0xffffff, 0.2), -0.34, 0.1, -0.16, 14));
      S.add(g);

      const anchor = new THREE.Object3D(); anchor.position.set(x + 0.32, COUNTER_Y, OUT_Z); S.add(anchor);
      const st = this.addStation('torch', anchor,
        hitbox(1.2, 0.9, 1.1, x, 1.3, AX - 0.1), 'Brûlée Torch', 'Caramelising station');
      const lab = makeLabelSprite('Brûlée Torch', 'Caramelise · Toast meringue', '#6fb2e0');
      lab.position.set(x, 1.95, OUT_Z); S.add(lab);
      this.onStation((t, dt, s) => {
        const on = s.state === 'running';
        flameMat.opacity += ((on ? 0.88 : 0) - flameMat.opacity) * Math.min(1, dt * 14);
        core.material.opacity = flameMat.opacity;
        tl.intensity = on ? 3.4 + Math.sin(t * 32) * 1.0 : 0;
        if (on) {
          flame.scale.set(1 + Math.sin(t * 42) * 0.13, 1 + Math.cos(t * 35) * 0.18, 1);
          flame.rotation.y = t * 9;
        }
      });
    }

    // ---------------- 8. BLAST CHILLER / GELATO FREEZER ----------------
    {
      const x = bx.freezer;
      const g = new THREE.Group();
      g.position.set(x, COUNTER_Y, AX);
      // glass gelato display well
      const glassWell = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.72),
        new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: 0.05, transmission: 0.86, transparent: true, opacity: 0.3 }));
      glassWell.position.set(0, 0.22, 0.02); g.add(glassWell);
      g.add(box(1.28, 0.06, 0.8, steel, 0, 0.45, 0.02));
      g.add(box(1.28, 0.08, 0.8, steel, 0, 0.02, 0.02));
      const tubCols = [0xfff3d6, 0xf3c9d6, 0xa9cf8a, 0xd7a86e, 0xc9a2e0, 0xf6e0a0];
      for (let i = 0; i < 6; i++) {
        const tx = -0.42 + (i % 3) * 0.42, tz = -0.16 + Math.floor(i / 3) * 0.34;
        g.add(box(0.34, 0.24, 0.3, steel, tx, 0.16, tz));
        g.add(cyl(0.13, 0.13, 0.07, mat(tubCols[i], 0.44), tx, 0.3, tz, 18));
      }
      const frost = new THREE.PointLight(0x9fe4ff, 3.4, 3.6, 2);
      frost.position.set(0, 0.45, 0); g.add(frost);
      // control head
      g.add(box(0.36, 0.3, 0.3, steel, 0.78, 0.2, 0.05));
      g.add(box(0.2, 0.1, 0.03, mat(0x12222e, 0.4), 0.78, 0.26, -0.11));
      S.add(g);

      // under-counter frosted chiller door
      const doorPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.72),
        new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: 0.15, transmission: 0.5, transparent: true, opacity: 0.45 }));
      doorPanel.position.set(x, 0.46, CZ - 0.81); doorPanel.rotation.y = Math.PI; S.add(doorPanel);
      S.add(box(1.38, 0.05, 0.04, steel, x, 0.85, CZ - 0.8));

      const anchor = new THREE.Object3D(); anchor.position.set(x - 0.85, COUNTER_Y, OUT_Z); S.add(anchor);
      const st = this.addStation('freezer', anchor,
        hitbox(1.9, 1.3, 1.2, x, 1.3, AX - 0.1), 'Blast Chiller', 'Gelato freezer · −32 °C');
      const mist = this.makeSteam(20, 0xcfeeff);
      mist.obj.position.set(x, 1.4, AX - 0.2); S.add(mist.obj);
      const lab = makeLabelSprite('Blast Chiller', 'Gelato · Set · Chill', '#5fb8d6');
      lab.position.set(x, 2.15, OUT_Z); S.add(lab);
      this.onStation((t, dt, s) => {
        frost.intensity = 2.6 + Math.sin(t * 2.3) * 0.9 + (s.state === 'running' ? 3.4 : 0);
        this.updateSteam(mist, dt, s.state === 'running' ? 1 : 0.22);
      });
    }
  }

  // ---------------------------------------------------------------- pass & plating counter
  buildPass() {
    const S = this.scene;
    const woodM = new THREE.MeshStandardMaterial({ map: texWood(), roughness: 0.58 });
    const marbleM = new THREE.MeshStandardMaterial({ map: texMarble(), roughness: 0.16, metalness: 0.07 });

    const pass = new THREE.Group();
    pass.position.set(1.6, 0, -4.9);
    pass.add(box(6.4, 0.9, 1.15, woodM, 0, 0.45, 0));
    pass.add(box(6.7, 0.09, 1.35, marbleM, 0, 0.93, 0));
    pass.add(box(6.7, 0.05, 0.06, mat(0xd4af37, 0.3, 0.85), 0, 0.978, -0.68));
    for (let i = 0; i < 4; i++) pass.add(box(0.02, 0.5, 0.95, mat(0x6b4a2c, 0.62), -2.4 + i * 1.6, 0.45, -0.58));
    S.add(pass);
    this.addCollider(1.6, -4.9, 3.4, 0.7);

    // heat lamps
    for (const x of [-0.6, 1.6, 3.8]) {
      const lamp = new THREE.Group();
      lamp.position.set(x, 2.4, -4.9);
      lamp.add(cyl(0.012, 0.012, 1.5, mat(0x2a2320, 0.6), 0, 0.75, 0, 6, false));
      lamp.add(box(0.76, 0.11, 0.2, mat(0xb9c0c9, 0.24, 0.86), 0, 0, 0));
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.64, 10),
        new THREE.MeshBasicMaterial({ color: 0xff9d5c }));
      tube.rotation.z = Math.PI / 2; tube.position.y = -0.08; lamp.add(tube);
      const pl = new THREE.PointLight(0xffa86a, 6, 4.4, 2);
      pl.position.y = -0.24; lamp.add(pl);
      S.add(lamp);
    }

    // ticket rail
    S.add(box(5.6, 0.045, 0.045, mat(0xd4af37, 0.3, 0.86), 1.6, 1.78, -4.35));

    // three plating spots
    const spots = [];
    for (let i = 0; i < 3; i++) {
      const x = -0.4 + i * 2.0;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.009, 8, 34), mat(0xd4af37, 0.3, 0.82));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, COUNTER_Y + 0.004, -4.9);
      S.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.255, 30),
        new THREE.MeshStandardMaterial({ color: 0xfbf7ef, roughness: 0.2 }));
      disc.rotation.x = -Math.PI / 2; disc.position.set(x, COUNTER_Y + 0.003, -4.9);
      disc.receiveShadow = true;
      S.add(disc);
      spots.push(new THREE.Vector3(x, COUNTER_Y, -4.9));
    }
    // garnish caddies on the pass
    for (let i = 0; i < 4; i++) {
      const cx = 4.35 + (i % 2) * 0.26, cz = -4.62 + Math.floor(i / 2) * 0.26;
      S.add(cyl(0.075, 0.075, 0.11, mat(0xdfe4ea, 0.24, 0.8), cx, COUNTER_Y + 0.055, cz, 14));
      S.add(cyl(0.062, 0.062, 0.05, mat([0xe63946, 0x6a994e, 0xfbe134, 0x3f51b5][i], 0.5), cx, COUNTER_Y + 0.12, cz, 12));
    }

    const anchor = new THREE.Object3D(); anchor.position.set(1.6, COUNTER_Y, -4.9); S.add(anchor);
    const st = this.addStation('plating', anchor,
      hitbox(6.6, 0.5, 1.5, 1.6, 1.15, -4.9), 'Plating & Pass', 'Assemble · Garnish · Serve');
    st.spots = spots;
    st.maxSlots = 3;
    const lab = makeLabelSprite('Plating & Pass Counter', 'Assemble the dessert · Serve guests', '#d4af37');
    lab.position.set(1.6, 2.05, -4.9); S.add(lab);
  }

  // ---------------------------------------------------------------- front of house
  buildFrontOfHouse() {
    const S = this.scene;
    const woodM = new THREE.MeshStandardMaterial({ map: texWood(), roughness: 0.52 });

    const c = new THREE.Group();
    c.position.set(0, 0, -7.3);
    c.add(box(17.2, 1.06, 0.92, mat(0x5b3a22, 0.6), 0, 0.53, 0));
    c.add(box(17.6, 0.11, 1.2, woodM, 0, 1.115, 0));
    c.add(box(17.6, 0.05, 0.08, mat(0xd4af37, 0.3, 0.86), 0, 1.18, -0.58));
    for (let i = -11; i <= 11; i++) c.add(box(0.32, 0.86, 0.06, mat(0x6d452a, 0.66), i * 0.76, 0.5, -0.47));
    S.add(c);
    this.addCollider(0, -7.3, 8.8, 0.65);

    S.add(cyl(0.032, 0.032, 16.6, mat(0xd4af37, 0.28, 0.9), 0, 0.24, -6.72, 10, false));
    for (let i = -4; i <= 4; i++) S.add(cyl(0.028, 0.028, 0.26, mat(0xd4af37, 0.28, 0.9), i * 2.0, 0.13, -6.72, 8, false));

    // bistro tables
    for (const bx of [-6.8, -3.4, 3.4, 6.8]) {
      const t = new THREE.Group();
      t.position.set(bx, 0, -9.3);
      t.add(cyl(0.44, 0.44, 0.05, woodM, 0, 0.75, 0, 22));
      t.add(cyl(0.05, 0.05, 0.73, mat(0x2a2320, 0.4, 0.72), 0, 0.37, 0, 10));
      t.add(cyl(0.25, 0.29, 0.04, mat(0x2a2320, 0.4, 0.72), 0, 0.02, 0, 18));
      t.add(cyl(0.05, 0.075, 0.17, mat(0xf2f6fa, 0.14), 0, 0.86, 0, 12));
      t.add(sph(0.055, mat(bx < 0 ? 0xe2698a : 0xf0c05a, 0.6), 0, 0.98, 0, 10));
      S.add(t);
      this.addCollider(bx, -9.3, 0.46, 0.46);
      // chairs
      for (const s of [-1, 1]) {
        const ch = new THREE.Group();
        ch.position.set(bx + s * 0.78, 0, -9.3);
        ch.add(box(0.42, 0.05, 0.42, woodM, 0, 0.45, 0));
        ch.add(box(0.42, 0.5, 0.05, woodM, 0, 0.7, s * 0.19));
        for (const lx of [-1, 1]) for (const lz of [-1, 1]) {
          ch.add(cyl(0.022, 0.022, 0.45, mat(0x2a2320, 0.5), lx * 0.17, 0.225, lz * 0.17, 8));
        }
        S.add(ch);
      }
    }

    // entrance door
    const door = new THREE.Group();
    door.position.set(8.4, 0, ROOM.minZ + 0.06);
    door.add(box(1.6, 2.6, 0.16, mat(0x4a3221, 0.6), 0, 1.3, 0));
    door.add(box(1.28, 2.2, 0.06, mat(0x2a3b63, 0.3), 0, 1.25, -0.1));
    door.add(cyl(0.032, 0.032, 0.22, mat(0xd4af37, 0.3, 0.9), 0.5, 1.2, -0.16, 8));
    S.add(door);
    const ext = new THREE.PointLight(0xffd9a8, 10, 8, 2);
    ext.position.set(8.4, 2.0, ROOM.minZ + 1.1); S.add(ext);

    // neon sign
    const signTex = canvasTex(768, 192, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = '#ff6fa5'; ctx.shadowBlur = 34;
      ctx.fillStyle = '#ffe3ee';
      ctx.font = 'italic 700 96px Georgia, serif';
      ctx.fillText('Maison Sucre', w / 2, h / 2 - 12);
      ctx.shadowBlur = 18; ctx.shadowColor = '#ffd479';
      ctx.fillStyle = '#ffeec2';
      ctx.font = '400 30px "Trebuchet MS", sans-serif';
      ctx.fillText('· pâtisserie · since 1912 ·', w / 2, h / 2 + 58);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
    sign.position.set(-3.2, 3.15, ROOM.minZ + 0.2);
    S.add(sign);
    const sl = new THREE.PointLight(0xff6fa5, 6, 7, 2);
    sl.position.set(-3.2, 3.1, ROOM.minZ + 1.2); S.add(sl);
    this.animated.push((t) => { sign.material.opacity = 0.88 + Math.sin(t * 2.6) * 0.12; });

    // warm interior wall sconces
    for (const x of [-8.6, 8.6]) {
      const sc = new THREE.Group();
      sc.position.set(x, 2.5, -8.2);
      sc.add(box(0.16, 0.3, 0.12, mat(0xd4af37, 0.3, 0.8), 0, 0, 0));
      sc.add(sph(0.11, new THREE.MeshBasicMaterial({ color: 0xffe9c0 }), 0, 0.2, 0, 12));
      const l = new THREE.PointLight(0xffd9a0, 7, 6, 2);
      l.position.set(0, 0.2, 0.4); sc.add(l);
      S.add(sc);
    }
  }

  // ---------------------------------------------------------------- fx helpers
  makeSteam(count = 20, color = 0xffffff) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const data = [];
    for (let i = 0; i < count; i++) {
      const d = { x: (Math.random() - 0.5) * 0.18, y: Math.random() * 0.7, z: (Math.random() - 0.5) * 0.18, s: 0.35 + Math.random() * 0.85 };
      data.push(d);
      pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const obj = new THREE.Points(geo, new THREE.PointsMaterial({
      color, size: 0.14, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true,
    }));
    obj.frustumCulled = false;
    return { obj, data, geo, count };
  }

  updateSteam(s, dt, intensity) {
    const arr = s.geo.attributes.position.array;
    for (let i = 0; i < s.count; i++) {
      const d = s.data[i];
      d.y += dt * d.s * (0.3 + intensity * 0.55);
      d.x += Math.sin(d.y * 4 + i) * dt * 0.07;
      if (d.y > 0.85) { d.y = 0; d.x = (Math.random() - 0.5) * 0.18; d.z = (Math.random() - 0.5) * 0.18; }
      arr[i * 3] = d.x; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = d.z;
    }
    s.geo.attributes.position.needsUpdate = true;
    s.obj.material.opacity += (intensity * 0.4 - s.obj.material.opacity) * Math.min(1, dt * 4);
  }
}
