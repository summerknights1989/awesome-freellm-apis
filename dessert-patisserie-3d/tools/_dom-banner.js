// Installed as an esbuild *banner* so the DOM exists before any bundled module
// body runs (ESM imports evaluate before the importer, so the harness cannot
// stub late). Kept deliberately tiny — only what the game touches at init time.
(function () {
  const ctx2d = new Proxy({}, {
    get(t, k) {
      if (k === 'canvas') return { width: 512, height: 512 };
      if (k === 'measureText') return () => ({ width: 40 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
      if (k in t) return t[k];
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  class El {
    constructor(tag) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.children = []; this.dataset = {}; this.parentNode = null;
      this.style = new Proxy({}, {
        get: (t, k) => (k === 'setProperty' || k === 'removeProperty' ? () => {} : (t[k] ?? '')),
        set: (t, k, v) => (t[k] = v, true),
      });
      const s = new Set();
      this.classList = {
        add: (...c) => c.forEach((x) => s.add(x)),
        remove: (...c) => c.forEach((x) => s.delete(x)),
        toggle: (c, f) => { if (f === undefined) f = !s.has(c); f ? s.add(c) : s.delete(c); return f; },
        contains: (c) => s.has(c),
      };
    }
    set innerHTML(v) { this._h = v; this.children = []; }
    get innerHTML() { return this._h ?? ''; }
    set textContent(v) { this._t = String(v); }
    get textContent() { return this._t ?? ''; }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    setAttribute() {} getAttribute() { return null; }
    addEventListener() {} removeEventListener() {}
    querySelector() { return new El(); }
    querySelectorAll() { return []; }
    get firstChild() { return this.children[0] || null; }
  }
  const byId = new Map();
  const mkCanvas = () => {
    const c = new El('canvas');
    c.width = 300; c.height = 150;
    c.getContext = (k) => (k === '2d' ? ctx2d : null);
    c.toDataURL = () => 'data:,';
    return c;
  };
  globalThis.document = {
    createElement: (t) => (t === 'canvas' ? mkCanvas() : new El(t)),
    createElementNS: (ns, t) => (t === 'canvas' ? mkCanvas() : new El(t)),
    getElementById: (id) => (byId.has(id) ? byId.get(id) : (byId.set(id, new El(id)), byId.get(id))),
    querySelector: () => new El(), querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    documentElement: new El('html'), body: new El('body'),
    exitPointerLock() {}, pointerLockElement: null,
    readyState: 'loading',           // keeps the game's auto-boot deferred
    visibilityState: 'visible',
  };
  globalThis.window = {
    innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 0,
    AudioContext: null, webkitAudioContext: null, document: globalThis.document,
  };
  globalThis.self = globalThis.window;
  globalThis.requestAnimationFrame = () => 0;
  globalThis.HTMLCanvasElement = El;
  globalThis.Image = function () { return { style: {} }; };
})();
