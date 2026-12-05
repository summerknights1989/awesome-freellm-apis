import * as THREE from '../vendor/three.module.js';
import { Kitchen, ROOM, COUNTER_Y } from './kitchen.js';
import { PatronManager } from './patrons.js';
import { createItemMesh } from './itemMeshes.js';
import { sound } from './audio.js';
import { TouchControls, isTouchDevice } from './touch.js';
import {
  INGREDIENTS, DISHES, DISH_LIST, APPLIANCE_META, RECIPES_BY_APPLIANCE,
  getItemInfo, findMatchingRecipe, canAddIngredient, validIngredientsFor,
} from './recipes.js';

const EYE = 1.62;
const WALK = 2.7;
const RUN = 4.6;
const RADIUS = 0.34;
const REACH = 3.4;
const SERVE_REACH = 9.0;
const DAY_LENGTH = 170;

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ HUD helpers
function starString(rep) {
  const full = Math.round((Math.max(0, Math.min(100, rep)) / 100) * 5);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ==================================================================
export class Game {
  constructor() {
    this.state = 'menu';        // menu | playing | paused | dayend | over
    this.clock = new THREE.Clock();
    this.time = 0;
    this.keys = {};
    this.yaw = 0;
    this.pitch = -0.05;
    this.pos = new THREE.Vector3(3.0, 0, 1.0);
    this.vel = new THREE.Vector3();
    this.bob = 0;
    this.held = null;
    this.focus = null;
    this.focusDist = 0;
    this.trackedDish = null;

    this.money = 0;
    this.day = 1;
    this.rep = 70;
    this.dayTime = DAY_LENGTH;
    this.spawnTimer = 3;
    this.served = 0;
    this.missed = 0;
    this.dayEarned = 0;
    this.dayServed = 0;
    this.dayMissed = 0;
    this.effects = [];

    this.isTouch = false;
    this.touch = null;
    this.promptVerb = 'Use';
    this.panels = { orders: false, guide: false };
    this._verbEnabled = null;
  }

  // ---------------------------------------------------------------- setup
  init() {
    this.initRenderer();
    this.initWorld();
    this.bindInput();
    this.initTouch();
    this.updateHUD();
    this.hideLoader();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initRenderer() {
    const canvas = $('scene');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    return this.renderer;
  }

  initWorld() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x120d10);
    this.scene.fog = new THREE.Fog(0x2a1d1c, 16, 40);

    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 90);
    this.camera.position.copy(this.pos).setY(EYE);
    this.scene.add(this.camera);

    this.kitchen = new Kitchen(this.scene);
    const built = this.kitchen.build();
    this.stations = built.stations;
    this.stationById = built.stationById;
    this.colliders = built.colliders;
    this.interactives = built.interactives;
    // Seal the guest corridor end to end: the chef works behind the pass and can
    // never squeeze into the 70 cm gap between the pass and the guest counter.
    this.colliders.push({ minX: -10, maxX: 10, minZ: -6.7, maxZ: -5.4 });

    this.patrons = new PatronManager(this.scene);

    this.buildViewModel();
    this.buildFocusRing();
    this.buildStationSprites();
    this.buildRecipeBook();

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = SERVE_REACH;
    this.center = new THREE.Vector2(0, 0);

    this.scene.updateMatrixWorld(true);
    return this.scene;
  }

  buildViewModel() {
    this.heldGroup = new THREE.Group();
    this.heldGroup.position.set(0.30, -0.30, -0.56);
    this.camera.add(this.heldGroup);

    // chef's hands
    const skin = new THREE.MeshStandardMaterial({ color: 0xeec39c, roughness: 0.68 });
    const cuff = new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.8 });
    this.hands = new THREE.Group();
    for (const s of [-1, 1]) {
      const h = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), skin);
      palm.scale.set(1.0, 0.55, 1.25);
      h.add(palm);
      for (let f = 0; f < 4; f++) {
        const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.045, 4, 8), skin);
        fg.position.set(-0.028 + f * 0.019, 0.005, -0.075);
        fg.rotation.x = 0.85;
        h.add(fg);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.035, 4, 8), skin);
      thumb.position.set(s * 0.045, 0.012, -0.04);
      thumb.rotation.set(0.6, 0, s * 0.7);
      h.add(thumb);
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.07, 14), cuff);
      sl.position.set(0, 0.005, 0.075);
      sl.rotation.x = Math.PI / 2;
      h.add(sl);
      h.position.set(s * 0.115, -0.045, 0.055);
      h.rotation.set(-0.42, s * 0.3, s * 0.22);
      this.hands.add(h);
    }
    this.heldGroup.add(this.hands);

    this.itemHolder = new THREE.Group();
    this.itemHolder.position.set(0, 0.03, -0.03);
    this.heldGroup.add(this.itemHolder);
    this.hands.visible = false;
  }

  buildFocusRing() {
    this.focusRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.014, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd88a, transparent: true, opacity: 0, depthTest: false })
    );
    this.focusRing.rotation.x = Math.PI / 2;
    this.focusRing.renderOrder = 940;
    this.focusRing.visible = false;
    this.scene.add(this.focusRing);
  }

  buildStationSprites() {
    for (const st of this.stations) {
      if (st.kind !== 'appliance' && st.kind !== 'rack') continue;
      const c = document.createElement('canvas');
      c.width = 512; c.height = 176;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(1.15, 0.4, 1);
      sp.renderOrder = 920;
      sp.visible = false;
      const p = st.anchor.position.clone();
      sp.position.set(p.x, p.y + (st.id === 'plating' ? 0.78 : st.kind === 'rack' ? 0.92 : 0.66), p.z);
      this.scene.add(sp);
      st.sprite = sp;
      st.spriteCtx = c.getContext('2d');
      st.spriteTex = tex;
      st.contentMeshes = [];
    }
  }

  buildRecipeBook() {
    const wrap = $('recipeList');
    wrap.innerHTML = '';
    DISH_LIST.forEach((d) => {
      const card = document.createElement('div');
      card.className = 'recipe-card';
      card.dataset.dish = d.id;
      card.style.setProperty('--accent', d.accent);
      card.innerHTML = `
        <div class="rc-head">
          <span class="rc-num">${String(d.number).padStart(2, '0')}</span>
          <span class="rc-icon">${d.icon}</span>
          <div class="rc-titles">
            <div class="rc-name">${d.name}</div>
            <div class="rc-french">${d.frenchName}</div>
          </div>
          <div class="rc-price">€${d.price}</div>
        </div>
        <ol class="rc-steps">
          ${d.steps.map(([ap, txt, out]) => `
            <li data-out="${out}">
              <span class="rc-ap" style="background:${APPLIANCE_META[ap].color}">${APPLIANCE_META[ap].icon}</span>
              <span class="rc-step-name">${APPLIANCE_META[ap].name}</span>
              <span class="rc-step-txt">${txt}</span>
              <span class="rc-check">✓</span>
            </li>`).join('')}
        </ol>`;
      wrap.appendChild(card);
    });
  }

  // ---------------------------------------------------------------- input
  bindInput() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    document.addEventListener('keydown', (e) => {
      const k = e.code;
      this.keys[k] = true;
      if (k === 'Tab') { e.preventDefault(); this.toggleBook(); }
      if (this.state !== 'playing') {
        const advance = k === 'Escape' || k === 'Enter' || k === 'Space';
        if (!advance) return;
        e.preventDefault();
        if (this.state === 'paused') this.resume();
        else if (this.state === 'dayend') this.nextDay();
        else if (this.state === 'over') this.restart();
        else if (this.state === 'menu' && !this.bookOpenFromMenu) this.beginGame();
        else if (this.bookOpenFromMenu) this.closeBook();
        return;
      }
      if (k === 'KeyE' || k === 'Space') { e.preventDefault(); this.interact(); }
      if (k === 'KeyQ') this.discard();
      if (k === 'Digit1' || k === 'Digit2' || k === 'Digit3') {
        const st = this.focus && this.focus.station;
        if (st && st.kind === 'rack') this.takeRackSlot(st, Number(k.slice(-1)) - 1);
      }
      if (k === 'KeyF') this.trackFocusedOrder();
      if (k === 'Escape') this.pause();
      if (k === 'KeyM') {
        const m = sound.toggleMute();
        $('btnHudMute').textContent = m ? '🔇' : '🔊';
        this.toast(m ? '🔇 Sound muted' : '🔊 Sound on', 'info');
      }
    });
    document.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.renderer.domElement) return;
      if (this.state !== 'playing') return;
      const s = 0.0022;
      this.yaw -= e.movementX * s;
      this.pitch -= e.movementY * s;
      this.pitch = Math.max(-1.35, Math.min(1.25, this.pitch));
    });

    document.addEventListener('pointerlockchange', () => {
      if (this.isTouch) return;    // never fires meaningfully on mobile
      const locked = document.pointerLockElement === this.renderer.domElement;
      if (!locked && this.state === 'playing') this.pause();
      this.setLockHint(!locked && this.state === 'playing');
    });

    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (this.isTouch) return;    // touch has its own handlers; don't double-fire
      if (this.state !== 'playing') return;
      if (document.pointerLockElement !== this.renderer.domElement) { this.lockPointer(); return; }
      if (e.button === 0) this.interact();
      if (e.button === 2) this.discard();
    });
    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    $('btnStart').addEventListener('click', () => this.beginGame());
    $('btnResume').addEventListener('click', () => this.resume());
    $('btnRestartPause').addEventListener('click', () => this.restart());
    $('btnNextDay').addEventListener('click', () => this.nextDay());
    $('btnRestartEnd').addEventListener('click', () => this.restart());
    $('btnHowTo').addEventListener('click', () => {
      $('startScreen').classList.add('hidden');
      $('bookOverlay').classList.remove('hidden');
      this.bookOpenFromMenu = true;
    });
    $('btnCloseBook').addEventListener('click', () => this.closeBook());
    $('btnHudBook').addEventListener('click', () => this.toggleBook());
    $('btnHudPause').addEventListener('click', () => this.pause());
    $('btnHudMute').addEventListener('click', () => {
      const m = sound.toggleMute();
      $('btnHudMute').textContent = m ? '🔇' : '🔊';
      this.toast(m ? '🔇 Sound muted' : '🔊 Sound on', 'info');
    });

    // start-screen menu preview
    const grid = $('startDishGrid');
    grid.innerHTML = '';
    DISH_LIST.forEach((d) => {
      const pill = document.createElement('div');
      pill.className = 'dish-pill' + (d.number > 4 ? ' locked' : '');
      pill.style.setProperty('--accent', d.accent);
      pill.innerHTML = `<span class="dp-ico">${d.icon}</span>
        <span><span class="dp-n">${d.name}</span><br><span class="dp-f">${d.frenchName}</span></span>
        <span class="dp-p">€${d.price}</span>`;
      grid.appendChild(pill);
    });
  }

  // ---------------------------------------------------------------- touch UI
  initTouch() {
    this.isTouch = isTouchDevice();
    document.body.classList.toggle('touch', this.isTouch);
    document.body.classList.toggle('no-touch', !this.isTouch);

    const touchUI = $('touchUI');
    if (touchUI) touchUI.classList.toggle('hidden', !this.isTouch);
    const hint = $('controlsHint');
    if (hint && this.isTouch) hint.classList.add('hidden');
    const mode = $('ctlMode');
    if (mode) mode.textContent = this.isTouch ? 'touch' : 'keyboard & mouse';
    const kd = $('keysDesktop'), kt = $('keysTouch');
    if (kd && kt) { kd.classList.toggle('hidden', this.isTouch); kt.classList.toggle('hidden', !this.isTouch); }

    // stop the page itself from scrolling, rubber-banding or zooming under us
    const block = (e) => { if (e.cancelable) e.preventDefault(); };
    document.addEventListener('gesturestart', block);
    document.addEventListener('gesturechange', block);
    document.addEventListener('touchmove', (e) => {
      // let the menus scroll, but never the game viewport
      if (this.state === 'playing' && e.cancelable) e.preventDefault();
    }, { passive: false });
    document.addEventListener('contextmenu', (e) => {
      if (this.isTouch) e.preventDefault();   // no long-press callout mid-service
    });
    // a double-tap on iOS zooms; the viewport meta handles most of it, this is the rest
    let lastTap = 0;
    document.addEventListener('touchend', (e) => {
      const t = Date.now();
      if (t - lastTap < 330 && e.cancelable) e.preventDefault();
      lastTap = t;
    }, { passive: false });

    if (!this.isTouch) return;

    this.touch = new TouchControls({
      canvas: this.renderer.domElement,
      ui: {
        stick: $('stick'),
        knob: $('knob'),
        runBtn: $('btnRun'),
        rackPad: $('rackPad'),
        actionPad: $('actionPad'),
      },
      onLook: (dyaw, dpitch) => {
        if (this.state !== 'playing') return;
        this.yaw -= dyaw;
        this.pitch -= dpitch;
        this.pitch = Math.max(-1.35, Math.min(1.25, this.pitch));
      },
      onTap: () => { if (this.state === 'playing') this.interact(); },
    });
    this.touch.attach();

    const press = (id, fn) => {
      const el = $(id);
      if (!el) return;
      // touchstart fires immediately; click would lag ~300 ms on some browsers
      el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }, { passive: false });
      el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
    };

    press('btnAction', () => { if (this.state === 'playing') this.interact(); });
    press('btnDrop', () => { if (this.state === 'playing') this.discard(); });
    press('btnTrack', () => { if (this.state === 'playing') this.trackFocusedOrder(); });
    press('btnRun', () => { this.touch.toggleRunning(); sound.pickup(); });
    press('btnOrders', () => this.togglePanel('orders'));
    press('btnGuide', () => this.togglePanel('guide'));
    for (const btn of document.querySelectorAll('#rackPad .rbtn')) {
      const slot = Number(btn.dataset.slot);
      const act = () => {
        if (this.state !== 'playing') return;
        const rack = this.stationById['rack'];
        if (rack) this.takeRackSlot(rack, slot);
      };
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); act(); }, { passive: false });
      btn.addEventListener('click', (e) => { e.stopPropagation(); act(); });
    }

    // portrait is playable but cramped — nudge once, then stay out of the way
    const orient = () => {
      const rh = $('rotateHint');
      if (!rh) return;
      const portrait = window.innerHeight > window.innerWidth;
      rh.classList.toggle('hidden', !portrait || this.state !== 'playing');
    };
    window.addEventListener('resize', orient);
    window.addEventListener('orientationchange', () => setTimeout(orient, 250));
    this._orientCheck = orient;

    // panels start closed on a phone so the kitchen is visible
    this.togglePanel('orders', true);
  }

  togglePanel(name, forceOpen) {
    if (!this.isTouch) {
      // on desktop the panels are always visible; the buttons just flash them
      return;
    }
    const open = forceOpen === undefined ? !this.panels[name] : !!forceOpen;
    this.panels[name] = open;
    const panel = name === 'orders' ? $('ordersPanel') : $('guidePanel');
    const btn = name === 'orders' ? $('btnOrders') : $('btnGuide');
    if (panel) panel.classList.toggle('open', open);
    if (btn) btn.classList.toggle('on', open);
    if (open) {
      // only one drawer at a time — screen space is precious
      const other = name === 'orders' ? 'guide' : 'orders';
      this.panels[other] = false;
      const op = other === 'orders' ? $('ordersPanel') : $('guidePanel');
      const ob = other === 'orders' ? $('btnOrders') : $('btnGuide');
      if (op) op.classList.remove('open');
      if (ob) ob.classList.remove('on');
    }
    sound.place();
  }

  hideLoader() {
    const l = $('loader');
    if (!l) return;
    l.classList.add('gone');
    setTimeout(() => l.remove(), 700);
  }

  lockPointer() {
    if (this.isTouch) return;      // mobile has no pointer lock; drag-to-look instead
    const el = this.renderer.domElement;
    const attempt = () => {
      try {
        const r = el.requestPointerLock && el.requestPointerLock();
        if (r && typeof r.catch === 'function') r.catch(() => {});
      } catch (e) { /* the browser may still be in its lock cooldown */ }
    };
    attempt();
    setTimeout(() => {
      if (this.state === 'playing' && document.pointerLockElement !== el) attempt();
    }, 260);
  }

  setLockHint(on) {
    const el = $('lockHint');
    if (el) el.classList.toggle('hidden', !on || this.isTouch);
  }

  /** Thumb controls must not float on top of a menu. */
  setTouchUIVisible(on) {
    const el = $('touchUI');
    if (el && this.isTouch) el.classList.toggle('hidden', !on);
    if (this.touch && !on) this.touch.releaseAll();
    if (this._orientCheck) this._orientCheck();
  }

  // ---------------------------------------------------------------- flow
  beginGame() {
    sound.init();
    $('startScreen').classList.add('hidden');
    $('hud').classList.remove('hidden');
    this.state = 'playing';
    this.money = 0; this.day = 1; this.rep = 70;
    this.startDay();
    this.setTouchUIVisible(true);
    this.lockPointer();
    this.toast(this.isTouch
      ? '👨‍🍳 Left thumb to walk, right thumb to look. Tap what you want to use.'
      : '👨‍🍳 Service begins! Read the orders, cook, and plate.', 'good');
  }

  restart() {
    this.patrons.clear();
    for (const st of this.stations) if (st.kind === 'appliance') this.resetStation(st);
    this.setHeld(null);
    this.money = 0; this.day = 1; this.rep = 70;
    this.served = 0; this.missed = 0;
    $('pauseScreen').classList.add('hidden');
    $('daySummary').classList.add('hidden');
    $('gameOver').classList.add('hidden');
    $('startScreen').classList.add('hidden');
    $('hud').classList.remove('hidden');
    this.state = 'playing';
    this.startDay();
    this.lockPointer();
  }

  startDay() {
    this.dayTime = DAY_LENGTH;
    this.spawnTimer = 2.0;
    this.dayEarned = 0; this.dayServed = 0; this.dayMissed = 0;
    this.dayMenu = DISH_LIST.slice(0, Math.min(10, 2 + this.day * 2));
    $('dayBannerText').textContent = `Day ${this.day}`;
    $('dayBannerMenu').textContent = this.dayMenu.map((d) => d.icon).join(' ');
    $('dayBanner').classList.remove('hidden');
    setTimeout(() => $('dayBanner').classList.add('hidden'), 3200);
    this.toast(`📅 Day ${this.day} — ${this.dayMenu.length} desserts on the menu`, 'info');
    sound.doorBell();
    this.updateHUD();
  }

  nextDay() {
    $('daySummary').classList.add('hidden');
    this.day++;
    this.state = 'playing';
    this.startDay();
    this.setTouchUIVisible(true);
    this.lockPointer();
  }

  endDay() {
    this.state = 'dayend';
    this.setTouchUIVisible(false);
    document.exitPointerLock && document.exitPointerLock();
    // remaining guests drift away without penalty
    for (const p of this.patrons.patrons) if (p.state === 'waiting' || p.state === 'entering') p.state = 'leaving';

    const bonus = Math.round(this.dayServed * 6 + this.rep * 0.8);
    this.money += bonus;
    $('sumDay').textContent = this.day;
    $('sumServed').textContent = this.dayServed;
    $('sumMissed').textContent = this.dayMissed;
    $('sumEarned').textContent = `€${this.dayEarned}`;
    $('sumBonus').textContent = `€${bonus}`;
    $('sumRep').textContent = `${starString(this.rep)}  ${Math.round(this.rep)}/100`;
    $('sumNextDay').textContent = String(this.day + 1);
    const nextNew = DISH_LIST.filter((d) => d.number <= 2 + (this.day + 1) * 2 && d.number > 2 + this.day * 2);
    $('sumUnlock').innerHTML = nextNew.length
      ? `New on the menu tomorrow: ${nextNew.map((d) => `${d.icon} <b>${d.name}</b>`).join(', ')}`
      : '🏆 The full ten-dessert menu is now live!';
    $('daySummary').classList.remove('hidden');
    sound.ding();
  }

  gameOver() {
    this.state = 'over';
    this.setTouchUIVisible(false);
    document.exitPointerLock && document.exitPointerLock();
    $('goDay').textContent = this.day;
    $('goMoney').textContent = `€${this.money}`;
    $('goServed').textContent = this.served;
    this.rep = 0;
    $('gameOver').classList.remove('hidden');
    sound.error();
    this.updateHUD();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.setTouchUIVisible(false);
    document.exitPointerLock && document.exitPointerLock();
    $('pDay').textContent = this.day;
    $('pMoney').textContent = `€${this.money}`;
    $('pServed').textContent = this.served;
    $('pRep').textContent = `${Math.round(this.rep)}/100`;
    $('pauseScreen').classList.remove('hidden');
  }

  resume() {
    if (this.bookOpenFromMenu) { this.closeBook(); return; }
    $('pauseScreen').classList.add('hidden');
    $('bookOverlay').classList.add('hidden');
    this.bookOpen = false;
    this.state = 'playing';
    this.setLockHint(false);
    this.setTouchUIVisible(true);
    this.lockPointer();
  }

  toggleBook() {
    if (this.state === 'menu') {
      if (this.bookOpenFromMenu) this.closeBook();
      return;
    }
    this.bookOpen = !this.bookOpen;
    $('bookOverlay').classList.toggle('hidden', !this.bookOpen);
    if (this.bookOpen) this.setTouchUIVisible(false); else this.setTouchUIVisible(this.state === 'playing');
    if (this.bookOpen) this.refreshBookChecks();
  }

  closeBook() {
    this.bookOpen = false;
    this.bookOpenFromMenu = false;
    $('bookOverlay').classList.add('hidden');
    if (this.state === 'menu') $('startScreen').classList.remove('hidden');
    else this.setTouchUIVisible(this.state === 'playing');
  }

  // ---------------------------------------------------------------- player
  collides(x, z) {
    if (x < ROOM.minX + 0.5 || x > ROOM.maxX - 0.5) return true;
    if (z < -6.2 || z > ROOM.maxZ - 0.55) return true;
    for (const c of this.colliders) {
      if (x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS) return true;
    }
    return false;
  }

  updatePlayer(dt) {
    const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    let mx = 0, mz = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) mz += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) mz -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
    // no key held → fall back to the thumbstick, which is already analogue
    if (!mx && !mz && this.touch) { mx = this.touch.moveX; mz = this.touch.moveY; }
    let len = Math.hypot(mx, mz);
    const running = this.keys['ShiftLeft'] || this.keys['ShiftRight'] || (this.touch && this.touch.running);
    const speed = (running ? RUN : WALK) * (this.held ? 0.94 : 1);

    if (len > 0) {
      // normalise a keyboard diagonal, but keep the stick's partial deflection
      // so a gentle push walks slowly instead of snapping to full speed
      if (len > 1) { mx /= len; mz /= len; len = 1; }
      const dir = new THREE.Vector3().addScaledVector(f, mz).addScaledVector(r, mx);
      const nx = this.pos.x + dir.x * speed * dt;
      const nz = this.pos.z + dir.z * speed * dt;
      if (!this.collides(nx, this.pos.z)) this.pos.x = nx;
      if (!this.collides(this.pos.x, nz)) this.pos.z = nz;
      this.bob += dt * (running ? 13 : 8.6) * (0.55 + 0.45 * Math.min(1, len));
    } else {
      this.bob += dt * 1.6;
    }

    const walking = len > 0;
    const bobAmp = walking ? (0.35 + 0.65 * Math.min(1, len)) : 0;
    const bobY = Math.sin(this.bob) * (walking ? (running ? 0.055 : 0.035) * bobAmp : 0.008);
    const bobX = Math.cos(this.bob * 0.5) * (walking ? 0.022 * bobAmp : 0.006);
    this.camera.position.set(this.pos.x + bobX * 0.4, EYE + bobY, this.pos.z);
    this.camera.rotation.set(0, 0, 0);
    this.camera.rotateY(this.yaw);
    this.camera.rotateX(this.pitch);
    this.camera.rotateZ(bobX * 0.16);

    // held-item sway
    const targetSway = walking ? Math.sin(this.bob) * 0.02 : Math.sin(this.time * 1.4) * 0.006;
    this.heldGroup.position.y = -0.30 + targetSway * 0.7;
    this.heldGroup.position.x = 0.30 + Math.cos(this.bob * 0.5) * (walking ? 0.012 : 0.004);
    this.heldGroup.rotation.z = targetSway * 0.4;
  }

  // ---------------------------------------------------------------- focus
  updateFocus() {
    // the player just moved; refresh the camera matrix so the crosshair ray is
    // aimed from this frame's pose rather than last frame's render
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.center, this.camera);
    const stHits = this.raycaster.intersectObjects(this.interactives, false);
    const paHits = this.raycaster.intersectObjects(this.patrons.interactives, false);

    let focus = null, dist = Infinity, point = null;
    const st = stHits.find((h) => h.distance <= REACH);
    const pa = paHits.find((h) => h.distance <= SERVE_REACH && h.object.userData.interactive.patron.state === 'waiting');

    if (st) { focus = st.object.userData.interactive; dist = st.distance; point = st.point; }
    if (pa) {
      const holdingDish = this.held && DISHES[this.held];
      if (holdingDish || !focus || pa.distance < dist - 0.6) {
        focus = pa.object.userData.interactive; dist = pa.distance; point = pa.point;
      }
    }
    this.focus = focus;
    this.focusDist = dist;
    this.focusPoint = point;
    this.updatePrompt();
    this.updateFocusRing();
  }

  updateFocusRing() {
    const ring = this.focusRing;
    if (!this.focus) { ring.visible = false; return; }
    ring.visible = true;
    let p, scale, color = 0xffd88a;

    if (this.focus.type === 'patron') {
      const pt = this.focus.patron;
      p = new THREE.Vector3(pt.group.position.x, 0.03, pt.group.position.z);
      scale = 1.25;
      const holdingDish = this.held && DISHES[this.held];
      color = holdingDish ? (this.held === pt.dish.id ? 0x6ee06e : 0xff6b6b) : 0xffd88a;
    } else if (this.focus.type === 'ingredient') {
      const v = new THREE.Vector3();
      this.focus.mesh.getWorldPosition(v);
      p = v; p.y -= 0.2;
      scale = 0.72;
      color = this.held ? 0xff8f6b : 0x8ef0a0;
    } else {
      const st = this.focus.station;
      p = st.anchor.position.clone();
      scale = st.id === 'plating' ? 1.5 : 0.95;
      const info = this.actionFor(st);
      color = info.ok ? 0x8ef0a0 : info.blocked ? 0xff6b6b : 0xffd88a;
    }
    if (!p) { ring.visible = false; return; }
    ring.position.lerp(p, 0.45);
    const s = scale * (1 + Math.sin(this.time * 5) * 0.045);
    ring.scale.set(s, s, s);
    ring.material.color.setHex(color);
    ring.material.opacity = 0.5 + Math.sin(this.time * 5) * 0.26;
  }

  // Decide what pressing E will do at a station
  actionFor(st) {
    const held = this.held;
    const heldIsDish = held && !!DISHES[held];

    if (st.kind === 'rack') {
      if (held) {
        const free = st.slots.indexOf(null);
        if (free === -1) return { ok: false, blocked: true, kind: 'rackfull', text: 'The rack is full — take something off first', icon: '🧺' };
        return { ok: true, kind: 'rackstore', slot: free, text: `Set ${getItemInfo(held).name} on the rack`, icon: getItemInfo(held).icon };
      }
      const occ = st.slots.findIndex((x) => x);
      if (occ === -1) return { ok: false, kind: 'rackempty', text: 'Mise-en-place rack is empty', icon: '🧺' };
      return { ok: true, kind: 'racktake', slot: occ, text: `Take ${getItemInfo(st.slots[occ]).name}`, icon: getItemInfo(st.slots[occ]).icon };
    }

    if (st.state === 'done') {
      return { ok: true, kind: 'collect', verb: 'Collect', text: `Collect ${getItemInfo(st.output).name}`, icon: getItemInfo(st.output).icon };
    }
    if (st.state === 'running') {
      const meta = APPLIANCE_META[st.id];
      return { ok: false, kind: 'busy', verb: meta.gerund.slice(0, 6), text: `${meta.gerund}… ${Math.round(st.progress * 100)}%`, icon: meta.icon };
    }
    // idle — a lever machine needs no ingredients, so it runs even with full hands
    const noInput = (RECIPES_BY_APPLIANCE[st.id] || []).find((r) => r.noInput);
    if (noInput) {
      return { ok: true, kind: 'start', verb: APPLIANCE_META[st.id].verb, text: noInput.label || `${APPLIANCE_META[st.id].verb} — no ingredients needed`, icon: getItemInfo(noInput.output).icon };
    }
    if (!held) {
      if (st.contents.length) {
        return { ok: false, kind: 'peek', verb: 'Empty', text: `${st.contents.map((c) => getItemInfo(c).icon).join(' + ')}  ·  ${this.isTouch ? 'tap Drop to empty' : 'Q to empty'}`, icon: APPLIANCE_META[st.id].icon };
      }
      const needs = validIngredientsFor(st.id);
      return { ok: false, kind: 'empty', verb: 'Add', text: needs.length ? `Accepts ${needs.slice(0, 4).map((n) => getItemInfo(n).icon).join(' ')}${needs.length > 4 ? ' …' : ''}` : 'Ready', icon: APPLIANCE_META[st.id].icon };
    }
    if (heldIsDish) {
      return { ok: false, blocked: true, kind: 'nodish', text: 'A finished dessert belongs on the pass', icon: '🚫' };
    }
    if (st.contents.includes(held)) {
      return { ok: false, blocked: true, kind: 'dup', text: `Already added ${getItemInfo(held).name}`, icon: '🚫' };
    }
    if (canAddIngredient(st.id, st.contents, held)) {
      return { ok: true, kind: 'add', verb: 'Add', text: `Add ${getItemInfo(held).name}`, icon: getItemInfo(held).icon };
    }
    return { ok: false, blocked: true, kind: 'reject', text: `${APPLIANCE_META[st.id].name} can't use ${getItemInfo(held).name}`, icon: '🚫' };
  }

  updatePrompt() {
    const el = $('prompt');
    const sub = $('promptSub');
    const cross = $('crosshair');
    cross.className = 'crosshair';
    if (!this.focus) {
      el.classList.remove('show');
      this.setPromptVerb('Use', false);
      if (this.touch) this.touch.setRackVisible(false);
      return;
    }
    el.classList.add('show');
    if (this.focus.type === 'ingredient') {
      const info = getItemInfo(this.focus.itemId);
      if (this.held) {
        $('promptKey').textContent = '';
        $('promptText').textContent = `Hands full — ${info.name}`;
        sub.textContent = this.isTouch ? 'Tap Drop to set down what you are carrying' : 'Press Q to set down what you are carrying';
        cross.classList.add('bad');
        this.setPromptVerb('Drop', false);
      } else {
        $('promptKey').textContent = 'E';
        $('promptText').textContent = `Take ${info.name}`;
        sub.textContent = this.focus.label;
        cross.classList.add('good');
        this.setPromptVerb('Take', true);
      }
    } else if (this.focus.type === 'patron') {
      const p = this.focus.patron;
      const heldIsDish = this.held && DISHES[this.held];
      if (heldIsDish && this.held === p.dish.id) {
        $('promptKey').textContent = 'E';
        $('promptText').textContent = `Serve ${p.dish.name} to ${p.name}`;
        sub.textContent = `${Math.ceil(p.patience)}s left · ${this.isTouch ? '🎯 = recipe' : 'F = recipe'}`;
        cross.classList.add('good');
        this.setPromptVerb('Serve', true);
      } else if (heldIsDish) {
        $('promptKey').textContent = '';
        $('promptText').textContent = `${p.name} ordered ${p.dish.icon} ${p.dish.name}`;
        sub.textContent = `You are holding ${getItemInfo(this.held).icon} ${getItemInfo(this.held).name}`;
        cross.classList.add('bad');
        this.setPromptVerb('Serve', false);
      } else {
        $('promptKey').textContent = 'F';
        $('promptText').textContent = `${p.name} · waiting for ${p.dish.icon} ${p.dish.name}`;
        sub.textContent = this.isTouch ? 'Tap 🎯 to track this order in the guide' : 'Press F to track this order in the guide';
        this.setPromptVerb('Track', true);
      }
    } else {
      const st = this.focus.station;
      const a = this.actionFor(st);
      $('promptKey').textContent = a.ok ? 'E' : '';
      $('promptText').textContent = a.text;
      const meta = APPLIANCE_META[st.id];
      const carried = (st.contents || []).length && st.state !== 'done'
        ? ' — ' + st.contents.map((c) => getItemInfo(c).icon).join(' ') : '';
      sub.textContent = `${meta.icon} ${st.label}${carried}`;
      cross.classList.add(a.ok ? 'good' : a.blocked ? 'bad' : '');
      this.setPromptVerb(a.verb || (a.ok ? 'Use' : '—'), a.ok);
    }
    if (this.touch) {
      const st = this.focus.type === 'appliance' ? this.focus.station : null;
      this.touch.setRackVisible(!!(st && st.kind === 'rack'));
    }
  }

  setPromptVerb(verb, enabled) {
    if (this.promptVerb === verb && this._verbEnabled === enabled) return;
    this.promptVerb = verb;
    this._verbEnabled = enabled;
    const lbl = $('btnActionLabel');
    const btn = $('btnAction');
    if (lbl) lbl.textContent = verb;
    if (btn) btn.classList.toggle('ready', !!enabled);
  }

  // ---------------------------------------------------------------- interaction
  interact() {
    if (!this.focus) { sound.error(); return; }
    if (this.focus.type === 'ingredient') {
      if (this.held) { sound.error(); this.toast('Your hands are full — press Q first', 'bad'); return; }
      this.setHeld(this.focus.itemId);
      sound.pickup();
      return;
    }
    if (this.focus.type === 'patron') {
      this.serve(this.focus.patron);
      return;
    }
    const st = this.focus.station;
    const a = this.actionFor(st);
    if (!a.ok) { sound.error(); if (a.blocked) this.toast(a.text, 'bad'); return; }

    if (a.kind === 'rackstore') {
      const id = this.held;
      this.setHeld(null);
      st.slots[a.slot] = id;
      sound.place();
      this.refreshStation(st);
      this.toast(`🧺 Parked ${getItemInfo(id).name} on the rack (slot ${a.slot + 1})`, 'info');
      return;
    }
    if (a.kind === 'racktake') { this.takeRackSlot(st, a.slot); return; }
    if (a.kind === 'collect') { this.collect(st); return; }
    if (a.kind === 'add' || a.kind === 'start') {
      if (a.kind === 'add') {
        const adding = this.held;
        this.setHeld(null);
        st.contents.push(adding);
        sound.place();
      }
      const recipe = findMatchingRecipe(st.id, st.contents);
      if (recipe) this.beginProcess(st, recipe);
      this.refreshStation(st);
      return;
    }
  }

  beginProcess(st, recipe) {
    st.recipe = recipe;
    st.output = recipe.output;
    st.duration = recipe.duration || 1.7;
    st.progress = 0;
    st.state = 'running';
    sound.applianceStart(st.id);
    this.toast(`${APPLIANCE_META[st.id].icon} ${APPLIANCE_META[st.id].gerund} ${getItemInfo(recipe.output).name}…`, 'info');
  }

  collect(st) {
    const out = st.output;
    if (this.held) { sound.error(); this.toast('Hands full — set something down first', 'bad'); return; }
    this.setHeld(out);
    this.resetStation(st);
    sound.pickup();
    if (DISHES[out]) {
      this.toast(`✨ ${DISHES[out].name} is ready to serve!`, 'good');
      sound.ding();
    }
  }

  takeRackSlot(st, i) {
    const id = st.slots[i];
    if (!id) { sound.error(); return; }
    if (this.held) { sound.error(); this.toast('Hands full — set something down first', 'bad'); return; }
    st.slots[i] = null;
    this.setHeld(id);
    sound.pickup();
    this.refreshStation(st);
  }

  resetStation(st) {
    if (st.kind === 'rack') { st.slots = [null, null, null]; this.refreshStation(st); return; }
    st.contents = [];
    st.state = 'idle';
    st.progress = 0;
    st.recipe = null;
    st.output = null;
    this.refreshStation(st);
  }

  discard() {
    if (this.focus && this.focus.type === 'appliance') {
      const st = this.focus.station;
      if (st.kind === 'rack') { this.takeRackSlot(st, st.slots.findIndex((x) => x)); return; }
      if (st.state === 'idle' && st.contents.length) {
        this.toast(`Cleared ${st.label}`, 'info');
        this.resetStation(st);
        sound.place();
        return;
      }
    }
    if (this.held) {
      const info = getItemInfo(this.held);
      if (DISHES[this.held]) { this.toast('You cannot bin a finished dessert!', 'bad'); sound.error(); return; }
      this.setHeld(null);
      this.toast(`Discarded ${info.icon} ${info.name}`, 'info');
      sound.place();
    }
  }

  trackFocusedOrder() {
    if (this.focus && this.focus.type === 'patron') {
      this.trackedDish = this.focus.patron.dish.id;
      this.toast(`📋 Tracking: ${DISHES[this.trackedDish].name}`, 'info');
      this.refreshBookChecks();
      this.updateHUD();
      sound.pickup();
    }
  }

  // ---------------------------------------------------------------- stations
  refreshStation(st) {
    if (st.kind === 'rack') {
      for (const m of st.contentMeshes || []) {
        this.scene.remove(m);
        m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      }
      st.contentMeshes = [];
      st.slots.forEach((itemId, i) => {
        if (!itemId) return;
        const m = createItemMesh(itemId);
        m.position.copy(st.slotAnchors[i]);
        m.scale.setScalar(0.8);
        m.rotation.y = (i - 1) * 0.35;
        this.scene.add(m);
        st.contentMeshes.push(m);
      });
      this.drawStationSprite(st);
      return;
    }
    // content meshes (only the pass shows its components physically)
    for (const m of st.contentMeshes || []) {
      this.scene.remove(m);
      m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    st.contentMeshes = [];
    if (st.resultMesh) {
      this.scene.remove(st.resultMesh);
      st.resultMesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      st.resultMesh = null;
    }

    if (st.id === 'plating') {
      st.contents.forEach((itemId, i) => {
        const spot = st.spots[i % st.spots.length];
        const m = createItemMesh(itemId);
        m.position.copy(spot);
        m.scale.setScalar(0.86);
        this.scene.add(m);
        st.contentMeshes.push(m);
        m.scale.setScalar(0.01);
        m.userData.pop = 0;
      });
    }

    if (st.state === 'done' && st.output) {
      const m = createItemMesh(st.output);
      m.position.copy(st.anchor.position);
      const s = DISHES[st.output] ? 0.92 : 0.95;
      m.scale.setScalar(s);
      m.userData.baseScale = s;
      m.userData.pop = 0;
      this.scene.add(m);
      st.resultMesh = m;
    }
    this.drawStationSprite(st);
  }

  drawStationSprite(st) {
    if (!st.sprite) return;
    const ctx = st.spriteCtx;
    const w = 512, h = 176;
    ctx.clearRect(0, 0, w, h);
    const meta = APPLIANCE_META[st.id];

    if (st.kind === 'rack') {
      st.sprite.visible = true;
      const used = st.slots.filter(Boolean).length;
      roundRect(ctx, 12, 14, w - 24, h - 30, 26);
      ctx.fillStyle = 'rgba(20,15,17,0.9)'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = used ? '#c9a227' : 'rgba(255,246,232,0.25)'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe9c4';
      ctx.font = '600 30px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(`🧺 Mise-en-place · ${used}/3`, w / 2, 48);
      for (let i = 0; i < 3; i++) {
        const sx = 128 + i * 128;
        roundRect(ctx, sx - 52, 78, 104, 62, 14);
        ctx.fillStyle = st.slots[i] ? 'rgba(255,214,138,0.16)' : 'rgba(255,255,255,0.06)';
        ctx.fill();
        ctx.strokeStyle = st.slots[i] ? 'rgba(255,214,138,0.6)' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 3; ctx.stroke();
        ctx.font = '38px serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(st.slots[i] ? getItemInfo(st.slots[i]).icon : '·', sx, 104);
        ctx.font = '800 20px "Trebuchet MS", sans-serif';
        ctx.fillStyle = 'rgba(255,233,196,0.6)';
        ctx.fillText(String(i + 1), sx, 132);
      }
      st.spriteTex.needsUpdate = true;
      return;
    }

    const hasContents = st.contents.length > 0;
    if (st.state === 'idle' && !hasContents) { st.sprite.visible = false; return; }
    st.sprite.visible = true;

    const accent = st.state === 'done' ? '#7ee08a' : st.state === 'running' ? '#ffc46b' : meta.color;
    roundRect(ctx, 12, 14, w - 24, h - 30, 26);
    ctx.fillStyle = 'rgba(20,15,17,0.9)'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = accent; ctx.stroke();

    ctx.textBaseline = 'middle';
    if (st.state === 'done') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7ee08a';
      ctx.font = '600 42px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(`✓  ${getItemInfo(st.output).icon} ${getItemInfo(st.output).name}`, w / 2, 58);
      ctx.fillStyle = 'rgba(255,244,226,0.7)';
      ctx.font = '400 28px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText('Press E to collect', w / 2, 112);
    } else if (st.state === 'running') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9c4';
      ctx.font = '600 34px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(`${meta.icon}  ${meta.gerund}…  ${Math.round(st.progress * 100)}%`, w / 2, 50);
      const bw = w - 130, bx = 65, by = 92;
      roundRect(ctx, bx, by, bw, 24, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
      roundRect(ctx, bx, by, bw * Math.min(1, st.progress), 24, 12);
      ctx.fillStyle = accent; ctx.fill();
      ctx.fillStyle = 'rgba(255,244,226,0.62)';
      ctx.font = '400 26px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(st.contents.map((c) => getItemInfo(c).icon).join(' ') + ' → ' + getItemInfo(st.output).icon, w / 2, 142);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff4e2';
      ctx.font = '44px serif';
      ctx.fillText(st.contents.map((c) => getItemInfo(c).icon).join('   '), w / 2, 62);
      ctx.fillStyle = 'rgba(255,244,226,0.6)';
      ctx.font = '400 27px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillText(st.contents.map((c) => getItemInfo(c).short).join(' + '), w / 2, 116);
    }
    st.spriteTex.needsUpdate = true;
  }

  updateStations(dt) {
    for (const st of this.stations) {
      if (st.kind !== 'appliance') continue;
      if (st.state === 'running') {
        st.progress += dt / st.duration;
        if (st.progress >= 1) {
          st.progress = 1;
          st.state = 'done';
          this.refreshStation(st);
          sound.ding();
          const info = getItemInfo(st.output);
          this.toast(`${APPLIANCE_META[st.id].icon} ${info.name} is ready at the ${st.label}`, 'good');
        } else if (Math.floor(st.progress * 20) !== Math.floor((st.progress - dt / st.duration) * 20)) {
          this.drawStationSprite(st);
        }
      }
      if (st.resultMesh) {
        st.resultMesh.userData.pop = Math.min(1, (st.resultMesh.userData.pop || 0) + dt * 3.4);
        const p = st.resultMesh.userData.pop;
        const e = 1 - Math.pow(1 - p, 3);
        const bs = st.resultMesh.userData.baseScale || 1;
        st.resultMesh.scale.setScalar(bs * (0.35 + e * 0.65) * (1 + Math.sin(this.time * 3) * 0.012));
        st.resultMesh.rotation.y += dt * (DISHES[st.output] ? 0.45 : 0.2);
      }
      for (const m of st.contentMeshes) {
        m.userData.pop = Math.min(1, (m.userData.pop || 0) + dt * 4);
        const e = 1 - Math.pow(1 - m.userData.pop, 3);
        m.scale.setScalar(0.86 * (0.3 + e * 0.7));
      }
    }
  }

  // ---------------------------------------------------------------- held item
  setHeld(itemId) {
    if (this.heldMesh) {
      this.itemHolder.remove(this.heldMesh);
      this.heldMesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      this.heldMesh = null;
    }
    this.held = itemId;
    if (itemId) {
      const m = createItemMesh(itemId);
      const isDish = !!DISHES[itemId];
      m.scale.setScalar(isDish ? 0.6 : 0.68);
      m.position.y = isDish ? -0.02 : -0.04;
      this.itemHolder.add(m);
      this.heldMesh = m;
    }
    this.hands.visible = true;
    this.updateHUD();
  }

  // ---------------------------------------------------------------- patrons / serving
  serve(patron) {
    if (!this.held || !DISHES[this.held]) {
      sound.error();
      this.toast('You must be holding a finished dessert to serve', 'bad');
      return;
    }
    if (this.held !== patron.dish.id) {
      sound.error();
      this.toast(`${patron.name} ordered ${patron.dish.icon} ${patron.dish.name}`, 'bad');
      return;
    }
    const q = patron.serve();
    const dish = patron.dish;
    const base = dish.price;
    const tip = Math.round(base * (0.15 + q * 0.65));
    const total = base + tip;
    this.money += total;
    this.dayEarned += total;
    this.served++; this.dayServed++;
    this.rep = Math.min(100, this.rep + 3 + q * 7);
    this.setHeld(null);
    sound.serveSuccess();
    this.spawnSparkles(patron.group.position.clone().setY(1.4), dish.accent);
    this.spawnFloatText(patron.group.position.clone().setY(2.0), `+€${total}`, '#ffe08a');
    if (tip > base * 0.5) this.spawnFloatText(patron.group.position.clone().setY(2.5), 'Generous tip!', '#8ef0a0');
    const msg = q > 0.66 ? `😍 ${patron.name} is delighted!` : q > 0.33 ? `😊 ${patron.name} enjoyed it.` : `🙂 Served just in time.`;
    this.toast(`${dish.icon} ${msg}  +€${total}`, 'good');
    this.updateHUD();
    if (this.trackedDish === dish.id) this.refreshBookChecks();
  }

  onPatronExpired(patron) {
    this.missed++; this.dayMissed++;
    this.rep = Math.max(0, this.rep - 9);
    this.toast(`💢 ${patron.name} left without their ${patron.dish.icon} ${patron.dish.name}`, 'bad');
    this.spawnFloatText(patron.group.position.clone().setY(2.0), '−rep', '#ff7a7a');
    sound.error();
    this.updateHUD();
    if (this.rep <= 0) this.gameOver();
  }

  // ---------------------------------------------------------------- effects
  spawnFloatText(pos, text, color) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const x = c.getContext('2d');
    x.font = '700 66px "Trebuchet MS", system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,0.55)';
    x.strokeText(text, 256, 68);
    x.fillStyle = color; x.fillText(text, 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    sp.scale.set(1.5, 0.375, 1);
    sp.position.copy(pos);
    sp.renderOrder = 990;
    this.scene.add(sp);
    this.effects.push({ obj: sp, t: 0, life: 1.7, kind: 'text' });
  }

  spawnSparkles(pos, colorHex) {
    const n = 46;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y; arr[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2;
      vel.push(new THREE.Vector3(Math.cos(a) * (0.6 + Math.random()), 1.6 + Math.random() * 2.2 + e, Math.sin(a) * (0.6 + Math.random())));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: new THREE.Color(colorHex), size: 0.075, transparent: true, opacity: 1, depthWrite: false,
    }));
    pts.frustumCulled = false;
    this.scene.add(pts);
    this.effects.push({ obj: pts, t: 0, life: 1.5, kind: 'spark', vel, geo });
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.t += dt;
      if (e.kind === 'text') {
        e.obj.position.y += dt * 0.75;
        e.obj.material.opacity = Math.max(0, 1 - e.t / e.life);
      } else {
        const arr = e.geo.attributes.position.array;
        for (let j = 0; j < e.vel.length; j++) {
          e.vel[j].y -= 6.4 * dt;
          arr[j * 3] += e.vel[j].x * dt;
          arr[j * 3 + 1] += e.vel[j].y * dt;
          arr[j * 3 + 2] += e.vel[j].z * dt;
        }
        e.geo.attributes.position.needsUpdate = true;
        e.obj.material.opacity = Math.max(0, 1 - e.t / e.life);
      }
      if (e.t >= e.life) {
        this.scene.remove(e.obj);
        if (e.obj.material.map) e.obj.material.map.dispose();
        e.obj.material.dispose();
        if (e.geo) e.geo.dispose();
        this.effects.splice(i, 1);
      }
    }
  }

  // ---------------------------------------------------------------- HUD
  toast(msg, kind = 'info') {
    const wrap = $('toasts');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => {
      el.classList.remove('in');
      setTimeout(() => el.remove(), 420);
    }, 3400);
    // A phone has room for two transient pills before they reach the play view
    const cap = this.isTouch ? 2 : 5;
    while (wrap.children.length > cap) wrap.firstChild.remove();
  }

  updateHUD() {
    $('money').textContent = `€${this.money}`;
    $('dayNum').textContent = `Day ${this.day}`;
    $('repStars').textContent = starString(this.rep);
    $('repStars').className = this.rep > 60 ? 'stars good' : this.rep > 30 ? 'stars warn' : 'stars bad';

    const mins = Math.floor(Math.max(0, this.dayTime) / 60);
    const secs = Math.floor(Math.max(0, this.dayTime) % 60);
    $('clock').textContent = `${mins}:${String(secs).padStart(2, '0')}`;
    $('clockFill').style.width = `${Math.max(0, Math.min(100, (this.dayTime / DAY_LENGTH) * 100))}%`;

    // held card
    const hc = $('heldCard');
    if (this.held) {
      const info = getItemInfo(this.held);
      hc.classList.add('show');
      hc.style.setProperty('--accent', info.accent || '#e8c07a');
      $('heldIcon').textContent = info.icon;
      $('heldName').textContent = info.name;
      const kindLabel = {
        dish: 'Finished dessert — serve it!',
        raw: 'Raw pantry ingredient',
        prep: 'Preparation',
        baked: 'From the oven',
        cooked: 'From the stove',
        chilled: 'From the chiller',
      }[info.category] || 'Ingredient';
      $('heldKind').textContent = kindLabel;
    } else {
      hc.classList.remove('show');
    }

    // order tickets
    const op = $('ordersList');
    const waiting = this.patrons.patrons.filter((p) => p.state === 'waiting' || p.state === 'entering');
    if (op.children.length !== waiting.length || this._orderSig !== waiting.map((p) => p.name + p.dish.id + (p.state === 'waiting' ? '' : 'x')).join('|')) {
      this._orderSig = waiting.map((p) => p.name + p.dish.id + (p.state === 'waiting' ? '' : 'x')).join('|');
      op.innerHTML = '';
      if (!waiting.length) {
        op.innerHTML = '<div class="orders-empty">No guests waiting — enjoy the calm 🌿</div>';
      }
      waiting.forEach((p) => {
        const card = document.createElement('div');
        card.className = 'order-card' + (p.state === 'entering' ? ' arriving' : '');
        if (this.trackedDish === p.dish.id) card.classList.add('tracked');
        card.style.setProperty('--accent', p.dish.accent);
        card.innerHTML = `
          <div class="oc-icon">${p.dish.icon}</div>
          <div class="oc-body">
            <div class="oc-top"><span class="oc-name">${p.name}</span><span class="oc-dish">${p.dish.name}</span></div>
            <div class="oc-bar"><i style="width:${p.state === 'waiting' ? Math.max(0, (p.patience / p.patienceMax) * 100) : 100}%"></i></div>
          </div>`;
        card.dataset.patron = p.name;
        op.appendChild(card);
      });
    } else {
      [...op.children].forEach((card, i) => {
        const p = waiting[i];
        if (!p) return;
        const bar = card.querySelector('.oc-bar i');
        if (bar) {
          const v = p.state === 'waiting' ? Math.max(0, (p.patience / p.patienceMax) * 100) : 100;
          bar.style.width = `${v}%`;
          bar.style.background = v > 55 ? 'linear-gradient(90deg,#7ed957,#b6f08a)' : v > 28 ? 'linear-gradient(90deg,#f7c948,#ffe08a)' : 'linear-gradient(90deg,#ff5d5d,#ff9d7a)';
        }
        card.classList.toggle('tracked', this.trackedDish === p.dish.id);
      });
    }
    $('ordersCount').textContent = waiting.length;
    const badge = $('btnOrdersBadge');
    if (badge) {
      badge.textContent = waiting.length;
      badge.classList.toggle('alert', waiting.length > 0 && waiting.some(
        (p) => p.state === 'waiting' && p.patience / p.patienceMax < 0.3));
    }
    // re-apply drawer state, since updateHUD rebuilds the orders list
    if (this.isTouch) {
      const op = $('ordersPanel');
      if (op) op.classList.toggle('open', this.panels.orders);
    }

    // recipe guide (tracked order)
    const gp = $('guidePanel');
    if (this.trackedDish && DISHES[this.trackedDish]) {
      const d = DISHES[this.trackedDish];
      gp.classList.add('show');
      gp.style.setProperty('--accent', d.accent);
      if (this._guideId !== d.id) {
        this._guideId = d.id;
        $('guideTitle').innerHTML = `${d.icon} ${d.name}`;
        $('guideSteps').innerHTML = d.steps.map(([ap, txt], i) => `
          <li data-ap="${ap}">
            <span class="gs-idx">${i + 1}</span>
            <span class="gs-ap" style="background:${APPLIANCE_META[ap].color}">${APPLIANCE_META[ap].icon}</span>
            <span class="gs-txt"><b>${APPLIANCE_META[ap].name}</b><br>${txt}</span>
            <span class="gs-check">✓</span>
          </li>`).join('');
      }
      this.refreshGuideChecks(d);
    } else {
      gp.classList.remove('show');
    }
  }

  refreshGuideChecks(d) {
    const items = $('guideSteps').children;
    for (let i = 0; i < items.length; i++) {
      const out = d.steps[i][2];
      items[i].classList.toggle('done', this.itemExists(out));
    }
  }

  refreshBookChecks() {
    document.querySelectorAll('#recipeList .recipe-card').forEach((card) => {
      const d = DISHES[card.dataset.dish];
      if (!d) return;
      card.classList.toggle('tracked', this.trackedDish === d.id);
      card.querySelectorAll('li').forEach((li, i) => {
        li.classList.toggle('done', this.itemExists(d.steps[i][2]));
      });
    });
  }

  itemExists(itemId) {
    if (this.held === itemId) return true;
    for (const st of this.stations) {
      if (st.kind === 'rack') { if (st.slots.includes(itemId)) return true; continue; }
      if (st.kind !== 'appliance') continue;
      if (st.contents.includes(itemId)) return true;
      if (st.state === 'done' && st.output === itemId) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- loop
  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.time += dt;

    if (this.state === 'playing') {
      this.updatePlayer(dt);
      this.updateFocus();
      this.updateStations(dt);

      this.dayTime -= dt;
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.patrons.freeSeatCount() > 0 && this.dayTime > 18) {
        const p = this.patrons.spawn(this.day, (pt) => this.onPatronExpired(pt));
        if (p) {
          sound.doorBell();
          this.toast(`🔔 ${p.name} arrives — wants ${p.dish.icon} ${p.dish.name}`, 'info');
          this._orderSig = null;
        }
        this.spawnTimer = Math.max(5.5, 15.5 - this.day * 1.25) * (0.75 + Math.random() * 0.5);
      }
      this.patrons.update(dt, (pt) => this.onPatronExpired(pt));
      if (this.dayTime <= 0 && this.patrons.waitingCount() === 0) this.endDay();
      else if (this.dayTime <= -25) this.endDay();
      this.updateHUD();
      if (this.bookOpen) this.refreshBookChecks();
    } else {
      // gentle orbit on the menus
      if (this.state === 'menu' || this.state === 'over') {
        const a = this.time * 0.09;
        this.camera.position.set(Math.sin(a) * 7.4, 2.5 + Math.sin(this.time * 0.3) * 0.3, 2.2 + Math.cos(a) * 5.4);
        this.camera.lookAt(0, 1.3, 1.0);
      }
      this.patrons.update(dt, () => {});
    }

    this.hands.visible = this.state === 'playing';
    this.kitchen.update(this.time, dt);
    this.updateEffects(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

// ==================================================================
const game = new Game();
function boot() {
  game.init();
  window.__game = game;
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
else boot();
