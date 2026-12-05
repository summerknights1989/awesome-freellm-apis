// =====================================================================
//  TouchControls — floating joystick + drag-to-look + tap-to-use
//
//  Kept free of DOM-layout assumptions so it can be unit tested: it only
//  reads canvas dimensions and writes transforms to elements it is given.
//
//  Touch model (multi-touch, tracked by identifier):
//    · a touch that begins in the movement zone drives the joystick
//    · any other touch drags the camera
//    · a camera touch that barely moved and ended quickly is a TAP → use
// =====================================================================

export const TOUCH_DEFAULTS = {
  lookSensitivity: 0.0045,   // radians per pixel of drag
  stickRadius: 56,           // px of travel before the stick saturates
  stickHalf: 66,             // half the base's on-screen size, for edge clamping
  tapMaxMove: 11,            // px — beyond this a touch is a drag, not a tap
  tapMaxMs: 260,             // ms — beyond this a touch is a drag, not a tap
  deadzone: 0.12,            // ignore tiny stick deflections (thumb rest)
  zoneWidth: 0.46,           // left fraction of the screen that is "move"
  zoneBand: 250,             // px up from the bottom edge that is also "move"…
  zoneBandMax: 0.30,         // …but never more than this fraction of the height, so
                             //    a short landscape screen keeps its top band free
                             //    for the prompt, the held pill and the toasts
};

export class TouchControls {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.ui = opts.ui || {};                 // { stick, knob, runBtn, rackPad, rackSlots[] }
    this.onLook = opts.onLook || (() => {});
    this.onTap = opts.onTap || (() => {});
    this.cfg = { ...TOUCH_DEFAULTS, ...(opts.config || {}) };

    this.moveId = null;      // identifier of the touch driving the joystick
    this.lookId = null;      // identifier of the touch driving the camera
    this.moveX = 0;          // −1 … 1  (right is +)
    this.moveY = 0;          // −1 … 1  (forward is +)
    this.running = false;    // sprint toggle
    this.stickOrigin = { x: 0, y: 0 };
    this.lookLast = { x: 0, y: 0 };
    this.lookStart = { x: 0, y: 0, t: 0, moved: 0 };
    this.enabled = false;
    this.active = 0;         // how many touches are currently down

    this._onStart = this._onStart.bind(this);
    this._onMove = this._onMove.bind(this);
    this._onEnd = this._onEnd.bind(this);
    this._onCancel = this._onEnd.bind(this);
  }

  // ---------------------------------------------------------------- lifecycle
  attach() {
    if (this.enabled) return;
    const c = this.canvas;
    c.addEventListener('touchstart', this._onStart, { passive: false });
    c.addEventListener('touchmove', this._onMove, { passive: false });
    c.addEventListener('touchend', this._onEnd, { passive: false });
    c.addEventListener('touchcancel', this._onCancel, { passive: false });
    this.enabled = true;
  }

  detach() {
    if (!this.enabled) return;
    const c = this.canvas;
    c.removeEventListener('touchstart', this._onStart);
    c.removeEventListener('touchmove', this._onMove);
    c.removeEventListener('touchend', this._onEnd);
    c.removeEventListener('touchcancel', this._onCancel);
    this.enabled = false;
    this.releaseAll();
  }

  releaseAll() {
    this.moveId = null;
    this.lookId = null;
    this.moveX = 0;
    this.moveY = 0;
    this.active = 0;
    this._renderStick(false);
  }

  // ---------------------------------------------------------------- geometry
  size() {
    // Prefer the real viewport; fall back to the canvas attribute size so this
    // still works when the DOM is stubbed in tests.
    const w = (typeof window !== 'undefined' && window.innerWidth) || this.canvas.width || 1280;
    const h = (typeof window !== 'undefined' && window.innerHeight) || this.canvas.height || 800;
    return { w, h };
  }

  /** Is a touch-down at (x, y) in the movement zone (left, and not too high)? */
  /** Half the base's on-screen size; measured when the DOM allows it. */
  stickHalf() {
    const el = this.ui.stick;
    const w = el && el.offsetWidth;
    return w > 0 ? w / 2 : this.cfg.stickHalf;
  }

  /**
   * Furthest right the base may be drawn. Without this a thumb landing at the
   * right edge of the move zone would paint the joystick underneath the button
   * cluster, hiding it exactly when you are about to press something.
   */
  stickMaxX() {
    const { w } = this.size();
    const half = this.stickHalf();
    let max = w - half - 8;
    for (const el of [this.ui.actionPad, this.ui.rackPad]) {
      if (!el || typeof el.getBoundingClientRect !== 'function') continue;
      const r = el.getBoundingClientRect();
      // ignore unmeasured stubs, and anything too close to the left edge to matter
      if (r && r.width > 0 && r.left > half + 40) max = Math.min(max, r.left - half - 6);
    }
    return Math.max(half + 8, max);
  }

  /** Height of the bottom band that belongs to the thumbstick. */
  moveBand() {
    const { h } = this.size();
    return Math.min(this.cfg.zoneBand, h * this.cfg.zoneBandMax);
  }

  /**
   * The move zone is the bottom-left corner: the left `zoneWidth` of the screen,
   * below the top `moveBand()` pixels. Everything else is "look", so the HUD
   * strip and the whole upper screen can never steal the joystick.
   */
  isMoveZone(x, y) {
    const { w, h } = this.size();
    if (y < h - this.moveBand()) return false;
    return x < w * this.cfg.zoneWidth;
  }

  // ---------------------------------------------------------------- handlers
  _onStart(e) {
    if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) {
      this.active++;
      if (this.moveId === null && this.isMoveZone(t.clientX, t.clientY)) {
        this.moveId = t.identifier;
        this.stickOrigin = { x: t.clientX, y: t.clientY };
        this.moveX = 0; this.moveY = 0;
        this._renderStick(true);
      } else if (this.lookId === null) {
        this.lookId = t.identifier;
        this.lookLast = { x: t.clientX, y: t.clientY };
        this.lookStart = { x: t.clientX, y: t.clientY, t: now(), moved: 0 };
      }
    }
  }

  _onMove(e) {
    if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === this.moveId) {
        this._updateStick(t.clientX, t.clientY);
      } else if (t.identifier === this.lookId) {
        const dx = t.clientX - this.lookLast.x;
        const dy = t.clientY - this.lookLast.y;
        this.lookLast = { x: t.clientX, y: t.clientY };
        this.lookStart.moved += Math.hypot(dx, dy);
        this.onLook(dx * this.cfg.lookSensitivity, dy * this.cfg.lookSensitivity);
      }
    }
  }

  _onEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === this.moveId) {
        this.moveId = null;
        this.moveX = 0; this.moveY = 0;
        this._renderStick(false);
      } else if (t.identifier === this.lookId) {
        this.lookId = null;
        const dt = now() - this.lookStart.t;
        if (this.lookStart.moved <= this.cfg.tapMaxMove && dt <= this.cfg.tapMaxMs) {
          this.onTap();
        }
      }
      this.active = Math.max(0, this.active - 1);
    }
  }

  // ---------------------------------------------------------------- joystick
  /** Convert a finger position into a normalised −1…1 movement vector. */
  computeStick(x, y) {
    const dx = x - this.stickOrigin.x;
    const dy = y - this.stickOrigin.y;
    const r = this.cfg.stickRadius;
    let nx = clamp(dx / r, -1, 1);
    let ny = clamp(dy / r, -1, 1);
    const mag = Math.hypot(nx, ny);
    if (mag > 1) { nx /= mag; ny /= mag; }
    // screen +y is down; forward on the stick is up, so invert
    let fx = nx, fy = -ny;
    if (Math.hypot(fx, fy) < this.cfg.deadzone) { fx = 0; fy = 0; }
    return { x: fx, y: fy };
  }

  _updateStick(x, y) {
    const v = this.computeStick(x, y);
    this.moveX = v.x;
    this.moveY = v.y;
    if (this.ui.knob) {
      const dx = clamp(x - this.stickOrigin.x, -this.cfg.stickRadius, this.cfg.stickRadius);
      const dy = clamp(y - this.stickOrigin.y, -this.cfg.stickRadius, this.cfg.stickRadius);
      this.ui.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  }

  _renderStick(show) {
    const { stick, knob } = this.ui;
    if (stick) {
      stick.classList.toggle('active', show);
      if (show) {
        // CSS centres the base on (left, top) with a negative margin, so these
        // ARE the finger coordinates — clamped only to keep it fully on screen.
        const half = this.stickHalf();
        const { h } = this.size();
        const maxX = this.stickMaxX();
        stick.style.left = `${clamp(this.stickOrigin.x, half + 8, maxX)}px`;
        stick.style.top = `${clamp(this.stickOrigin.y, half + 8, Math.max(half + 8, h - half - 8))}px`;
      }
    }
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  }

  // ---------------------------------------------------------------- buttons
  setRunning(on) {
    this.running = !!on;
    if (this.ui.runBtn) this.ui.runBtn.classList.toggle('on', this.running);
  }

  toggleRunning() { this.setRunning(!this.running); }

  setRackVisible(on) {
    if (this.ui.rackPad) this.ui.rackPad.classList.toggle('show', !!on);
  }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function now() {
  return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
}

/** Does this device need the touch UI at all? */
export function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const maxTouch = (navigator.maxTouchPoints || 0) > 0;
  return !!(coarse || ('ontouchstart' in window) || maxTouch);
}
