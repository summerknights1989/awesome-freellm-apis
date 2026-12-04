import * as THREE from '../vendor/three.module.js';
import { DISH_LIST } from './recipes.js';

// =====================================================================
//  Stylised patisserie patrons
// =====================================================================

const NAMES = ['Amélie', 'Théo', 'Colette', 'Marcel', 'Yuki', 'Rosa', 'Henri', 'Inès',
  'Gaspard', 'Noor', 'Lucien', 'Sana', 'Émile', 'Priya', 'Bastien', 'Mira',
  'Odette', 'Rafael', 'Camille', 'Diego', 'Fleur', 'Kenji', 'Zara', 'Olivier'];

const COATS = [0x6d8bc9, 0xc96d7a, 0x7ab889, 0xd8b25c, 0x9b7fc4, 0xe08a54, 0x5aa9b5, 0xb8657f, 0x8f9bb3, 0xc9a06d];
const SKINS = [0xf6d5b8, 0xe8b48c, 0xc98d63, 0x9c6644, 0x6f4529, 0xfbe3cd, 0xd9a077];
const HAIRS = [0x2b1d16, 0x4a2f1d, 0x7d5231, 0xb8863b, 0xd8cfc4, 0x8c2f39, 0x1d1a1a, 0x5b4b8a];
const TROUSERS = [0x2f3542, 0x4a3b30, 0x233240, 0x54443c, 0x37323f, 0x6a5a48];

function rand(a) { return a[Math.floor(Math.random() * a.length)]; }
function stdMat(c, r = 0.62) { return new THREE.MeshStandardMaterial({ color: c, roughness: r }); }

function makeOrderBubble(dish) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.55, 0.78, 1);
  sp.renderOrder = 950;
  return { canvas: c, ctx: c.getContext('2d'), tex, sprite: sp, lastPatience: -1 };
}

function drawBubble(b, dish, patience, flash) {
  const { ctx, canvas } = b;
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // speech card
  const x0 = 14, y0 = 12, bw = w - 28, bh = h - 74;
  const r = 30;
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.arcTo(x0 + bw, y0, x0 + bw, y0 + bh, r);
  ctx.arcTo(x0 + bw, y0 + bh, x0, y0 + bh, r);
  ctx.arcTo(x0, y0 + bh, x0, y0, r);
  ctx.arcTo(x0, y0, x0 + bw, y0, r);
  ctx.closePath();
  ctx.fillStyle = flash ? 'rgba(60,20,26,0.94)' : 'rgba(22,17,20,0.9)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = dish.accent;
  ctx.stroke();

  // tail
  ctx.beginPath();
  ctx.moveTo(w / 2 - 26, y0 + bh - 2);
  ctx.lineTo(w / 2, y0 + bh + 34);
  ctx.lineTo(w / 2 + 26, y0 + bh - 2);
  ctx.closePath();
  ctx.fillStyle = flash ? 'rgba(60,20,26,0.94)' : 'rgba(22,17,20,0.9)';
  ctx.fill();

  // dish icon
  ctx.font = '88px serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(dish.icon, 42, 84);

  // text
  ctx.fillStyle = '#fff4e2';
  ctx.font = '600 40px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(dish.name, 152, 62);
  ctx.fillStyle = 'rgba(255,244,226,0.62)';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText(dish.frenchName, 152, 104);

  // patience meter
  const mx = 42, my = 148, mw = w - 84, mh = 22;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, mh / 2); ctx.fill();
  const p = Math.max(0, Math.min(1, patience));
  const col = p > 0.55 ? '#7ed957' : p > 0.28 ? '#f7c948' : '#ff5d5d';
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(mx, my, mw * p, mh, mh / 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, mh / 2); ctx.stroke();

  b.tex.needsUpdate = true;
}

class Patron {
  constructor(scene, seat, index, allowedDishes, patienceSec) {
    this.scene = scene;
    this.seat = seat;
    this.index = index;
    this.state = 'entering';   // entering | waiting | happy | angry | leaving
    this.t = Math.random() * 10;
    this.patienceMax = patienceSec;
    this.patience = patienceSec;
    this.dish = rand(allowedDishes);
    this.name = rand(NAMES);
    this.servedQuality = 0;
    this.flashT = 0;

    this.group = new THREE.Group();
    this.buildBody();

    // spawn by the door, then walk along the counter to their seat
    this.spawnPos = new THREE.Vector3(8.4, 0, -9.7);
    this.waypoints = [
      new THREE.Vector3(8.4, 0, -8.6),
      new THREE.Vector3(seat.x + 0.4, 0, -8.6),
      seat.clone(),
    ];
    this.wpIndex = 0;
    this.group.position.copy(this.spawnPos);
    this.walkSpeed = 1.5 + Math.random() * 0.4;
    scene.add(this.group);

    // order bubble
    this.bubble = makeOrderBubble(this.dish);
    this.bubble.sprite.position.set(0, 2.42, 0);
    this.bubble.sprite.visible = false;
    this.group.add(this.bubble.sprite);
    this.bubble.lastDraw = -1;

    // interaction hitbox
    this.hit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.95), new THREE.MeshBasicMaterial({ visible: false }));
    this.hit.position.y = 1.0;
    this.group.add(this.hit);
    this.hit.userData.interactive = { type: 'patron', patron: this };

    // reaction emoji pop
    this.reactSprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, opacity: 0 }));
    this.reactSprite.scale.set(0.8, 0.8, 1);
    this.reactSprite.position.set(0.55, 2.0, 0);
    this.reactSprite.renderOrder = 960;
    this.group.add(this.reactSprite);
  }

  buildBody() {
    const coat = stdMat(rand(COATS), 0.72);
    const skin = stdMat(rand(SKINS), 0.55);
    const hair = stdMat(rand(HAIRS), 0.85);
    const trouser = stdMat(rand(TROUSERS), 0.8);
    const shoe = stdMat(0x241d1a, 0.45);

    this.parts = {};

    // legs
    const legs = new THREE.Group();
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.72, 12), trouser);
      leg.position.set(s * 0.11, 0.4, 0); leg.castShadow = true;
      legs.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.26), shoe);
      foot.position.set(s * 0.11, 0.045, 0.05); foot.castShadow = true;
      legs.add(foot);
    }
    this.group.add(legs);
    this.parts.legs = legs;

    // torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.2, 0.62, 16), coat);
    torso.position.y = 1.05; torso.castShadow = true;
    this.group.add(torso);
    this.parts.torso = torso;

    // scarf / collar accent
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 18), stdMat(rand(COATS), 0.8));
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.33;
    this.group.add(scarf);

    // arms
    this.parts.arms = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(s * 0.27, 1.28, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.34, 10), coat);
      upper.position.y = -0.17; upper.castShadow = true;
      arm.add(upper);
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.3, 10), coat);
      fore.position.y = -0.45; fore.castShadow = true;
      arm.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skin);
      hand.position.y = -0.61;
      arm.add(hand);
      this.group.add(arm);
      this.parts.arms.push(arm);
    }

    // head
    const headG = new THREE.Group();
    headG.position.y = 1.52;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 16), skin);
    head.position.y = 0.16; head.castShadow = true;
    headG.add(head);
    // hair
    const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
    hairMesh.position.y = 0.185;
    headG.add(hairMesh);
    if (Math.random() < 0.35) { // bun
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), hair);
      bun.position.set(0, 0.24, -0.17);
      headG.add(bun);
    }
    if (Math.random() < 0.3) { // beret
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.055, 18), stdMat(rand([0x8c1c2b, 0x2f3542, 0x3f5b4a]), 0.8));
      beret.position.set(0.03, 0.32, 0); beret.rotation.z = 0.18;
      headG.add(beret);
    }
    // eyes
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x201a18 });
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), eyeM);
      e.position.set(s * 0.062, 0.17, 0.16);
      headG.add(e);
    }
    // smile
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 6, 12, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x8c3b3b }));
    mouth.position.set(0, 0.1, 0.157); mouth.rotation.z = Math.PI;
    headG.add(mouth);
    this.parts.mouth = mouth;
    this.group.add(headG);
    this.parts.head = headG;

    // handbag / cane accessory
    if (Math.random() < 0.5) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.07), stdMat(rand([0x6b4630, 0x2f3542, 0x8c1c2b]), 0.5));
      bag.position.set(0.34, 0.78, 0.04); bag.castShadow = true;
      this.group.add(bag);
    }
  }

  showReaction(emoji, color) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.font = '96px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(emoji, 64, 70);
    this.reactSprite.material.map = new THREE.CanvasTexture(c);
    this.reactSprite.material.map.colorSpace = THREE.SRGBColorSpace;
    this.reactSprite.material.needsUpdate = true;
    this.reactT = 0;
    this.reactSprite.material.opacity = 1;
  }

  update(dt, onExpire) {
    this.t += dt;
    if (this.reactT !== undefined) {
      this.reactT += dt;
      this.reactSprite.position.y = 2.0 + Math.min(0.75, this.reactT * 1.3);
      this.reactSprite.material.opacity = Math.max(0, 1 - this.reactT / 1.5);
    }

    if (this.state === 'entering') {
      const target = this.waypoints[this.wpIndex];
      const dir = new THREE.Vector3().subVectors(target, this.group.position);
      dir.y = 0;
      const dist = dir.length();
      if (dist < 0.08) {
        this.wpIndex++;
        if (this.wpIndex >= this.waypoints.length) {
          this.state = 'waiting';
          this.group.rotation.y = 0;   // model front is +z → faces the counter
          this.bubble.sprite.visible = true;
          this.bubble.lastDraw = -1;
        }
      } else {
        dir.normalize();
        this.group.position.addScaledVector(dir, this.walkSpeed * dt);
        const want = Math.atan2(dir.x, dir.z);
        let d = want - this.group.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        this.group.rotation.y += d * Math.min(1, dt * 8);
        // walk cycle
        const s = Math.sin(this.t * 9);
        this.parts.legs.rotation.x = s * 0.35;
        this.parts.arms[0].rotation.x = -s * 0.5;
        this.parts.arms[1].rotation.x = s * 0.5;
        this.group.position.y = Math.abs(Math.sin(this.t * 9)) * 0.035;
      }
      return;
    }

    if (this.state === 'waiting') {
      this.patience -= dt;
      // idle breathing / sway
      this.parts.torso.scale.y = 1 + Math.sin(this.t * 2.1) * 0.012;
      this.parts.head.rotation.y = Math.sin(this.t * 0.7) * 0.22;
      this.parts.head.rotation.z = Math.sin(this.t * 1.3) * 0.04;
      this.parts.arms[0].rotation.x = Math.sin(this.t * 1.6) * 0.06 - 0.1;
      this.parts.arms[1].rotation.x = Math.sin(this.t * 1.6 + 1) * 0.06 - 0.1;
      this.group.position.y = Math.sin(this.t * 2.1) * 0.012;

      const p = this.patience / this.patienceMax;
      if (p < 0.3) {
        this.parts.head.rotation.z = Math.sin(this.t * 8) * 0.05;
        this.parts.mouth.rotation.z = 0; // frown
      } else {
        this.parts.mouth.rotation.z = Math.PI;
      }

      if (Math.abs(p - this.bubble.lastDraw) > 0.012) {
        drawBubble(this.bubble, this.dish, p, this.flashT > 0);
        this.bubble.lastDraw = p;
      }
      this.bubble.sprite.position.y = 2.42 + Math.sin(this.t * 2.4) * 0.035;

      if (this.patience <= 0) {
        this.state = 'angry';
        this.angryT = 0;
        this.bubble.sprite.visible = false;
        this.showReaction('💢');
        onExpire && onExpire(this);
      }
    } else if (this.state === 'happy') {
      this.happyT += dt;
      this.group.position.y = Math.abs(Math.sin(this.happyT * 9)) * 0.16 * Math.max(0, 1 - this.happyT / 1.5);
      this.parts.arms[0].rotation.x = -2.2 + Math.sin(this.happyT * 12) * 0.3;
      this.parts.arms[1].rotation.x = -2.2 + Math.sin(this.happyT * 12 + 0.6) * 0.3;
      this.parts.head.rotation.z = Math.sin(this.happyT * 8) * 0.1;
      if (this.happyT > 1.5) this.state = 'leaving';
    } else if (this.state === 'angry') {
      this.angryT += dt;
      this.group.rotation.y = Math.PI + Math.sin(this.angryT * 22) * 0.16;
      this.parts.head.rotation.z = Math.sin(this.angryT * 18) * 0.12;
      if (this.angryT > 1.1) this.state = 'leaving';
    } else if (this.state === 'leaving') {
      const exit = new THREE.Vector3(8.6, 0, -10.0);
      const dir = new THREE.Vector3().subVectors(exit, this.group.position);
      dir.y = 0;
      if (dir.length() < 0.25) { this.dead = true; return; }
      dir.normalize();
      this.group.position.addScaledVector(dir, this.walkSpeed * 1.25 * dt);
      const want = Math.atan2(dir.x, dir.z);
      let d = want - this.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.group.rotation.y += d * Math.min(1, dt * 8);
      const s = Math.sin(this.t * 11);
      this.parts.legs.rotation.x = s * 0.4;
      this.parts.arms[0].rotation.x = -s * 0.6;
      this.parts.arms[1].rotation.x = s * 0.6;
      this.group.position.y = Math.abs(Math.sin(this.t * 11)) * 0.04;
      this.bubble.sprite.visible = false;
    }

    if (this.flashT > 0) this.flashT -= dt;
  }

  serve() {
    this.state = 'happy';
    this.happyT = 0;
    this.bubble.sprite.visible = false;
    const p = this.patience / this.patienceMax;
    this.servedQuality = p;
    this.showReaction(p > 0.6 ? '😍' : p > 0.3 ? '😊' : '🙂');
    return p;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}

export class PatronManager {
  constructor(scene) {
    this.scene = scene;
    this.patrons = [];
    this.seats = [];
    for (let i = 0; i < 5; i++) {
      this.seats.push({ pos: new THREE.Vector3(-6.0 + i * 3.0, 0, -8.3), free: true });
    }
    this.interactives = [];
  }

  spawn(day, onExpire) {
    const freeSeat = this.seats.find((s) => s.free);
    if (!freeSeat) return null;
    freeSeat.free = false;

    const count = Math.min(DISH_LIST.length, 2 + day * 2);
    const allowed = DISH_LIST.slice(0, count);
    const patience = Math.max(38, 92 - day * 6);
    const p = new Patron(this.scene, freeSeat.pos, this.seats.indexOf(freeSeat), allowed, patience);
    p.seatRef = freeSeat;
    this.patrons.push(p);
    this.interactives.push(p.hit);
    return p;
  }

  release(patron) {
    if (patron.seatRef) patron.seatRef.free = true;
  }

  waitingCount() {
    return this.patrons.filter((p) => p.state === 'waiting' || p.state === 'entering').length;
  }

  freeSeatCount() {
    return this.seats.filter((s) => s.free).length;
  }

  update(dt, onExpire) {
    for (const p of this.patrons) p.update(dt, onExpire);
    for (let i = this.patrons.length - 1; i >= 0; i--) {
      const p = this.patrons[i];
      if (p.dead) {
        this.release(p);
        const idx = this.interactives.indexOf(p.hit);
        if (idx >= 0) this.interactives.splice(idx, 1);
        p.dispose();
        this.patrons.splice(i, 1);
      }
    }
  }

  clear() {
    for (const p of this.patrons) { this.release(p); p.dispose(); }
    this.patrons = [];
    this.interactives = [];
    this.seats.forEach((s) => (s.free = true));
  }
}
