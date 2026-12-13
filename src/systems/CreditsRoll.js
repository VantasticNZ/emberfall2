// =============================================================================
// CreditsRoll — the reusable scrolling CREDITS screen (after the ending in OverworldScene; Title > Credits).
// A full-screen cover with the rows of src/data/credits.js rising at a reading pace. Scene-agnostic, one system,
// two callers (like CardSequence).
//
//   const roll = new CreditsRoll(scene, rows, { depth, onDone, register })
//     rows    : creditRows() output — { text, kind: 'head' | 'name' | 'detail' | 'gap' }
//     register: optional fn(container) — OverworldScene passes _registerUIPanel so the roll draws on its zoom-1
//               screen camera (a scrollFactor-0 object on the zoomed world camera is pushed off-screen).
//   Controller: .hurry(on) (hold E / Enter / Space to read faster)  .skip()  .destroy()
// It ends by itself once the last row (the thank-you) has risen to the middle and held a moment.
// =============================================================================
import { HINT_COLOUR } from '../constants/standards.js';

const PACE = 30;        // px per second: a comfortable reading speed at 768x432
const HURRY = 6;        // held key multiplier
const STYLE = {
  head:   { fontFamily: 'Georgia, serif', fontSize: '20px', color: '#ffcf6a', gap: 34 },
  name:   { fontFamily: 'Georgia, serif', fontSize: '15px', color: '#e2d6b8', gap: 22 },
  detail: { fontFamily: 'Georgia, serif', fontSize: '12px', color: '#8f8570', fontStyle: 'italic', gap: 22 },
  gap:    { gap: 26 },
};

export class CreditsRoll {
  constructor(scene, rows, opts = {}) {
    this.scene = scene; this.onDone = opts.onDone || null; this._done = false; this._hurry = false; this._hold = 0;
    const W = scene.scale.width, H = scene.scale.height; this._H = H;
    const depth = opts.depth != null ? opts.depth : 100000;
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(depth);
    this.cover = scene.add.rectangle(0, 0, W, H, 0x05040a, 1).setOrigin(0, 0);
    this.strip = scene.add.container(0, H + 10);   // the rows, rising
    let y = 0; this._last = null;
    for (const r of rows) {
      const st = STYLE[r.kind] || STYLE.name;
      if (r.text) {
        const t = scene.add.text(W / 2, y, r.text, { fontFamily: st.fontFamily, fontSize: st.fontSize, color: st.color, fontStyle: st.fontStyle || 'normal',
          align: 'center', wordWrap: { width: Math.min(680, W - 80) } }).setOrigin(0.5, 0);
        this.strip.add(t); this._last = t; y += Math.max(st.gap, t.height + 6);
      } else y += st.gap;
    }
    this.hint = scene.add.text(W / 2, H - 12, opts.hint || 'hold E to read faster  ·  Esc skip', { fontFamily: 'monospace', fontSize: '11px', color: HINT_COLOUR }).setOrigin(0.5, 1);
    const band = scene.add.rectangle(0, H - 26, W, 26, 0x05040a, 1).setOrigin(0, 0);   // rows pass UNDER the hint, never through it
    this.root.add([this.cover, this.strip, band, this.hint]);
    this.root.setAlpha(0); scene.tweens.add({ targets: this.root, alpha: 1, duration: 900 });
    if (opts.register) opts.register(this.root);
    this._tick = (_, dt) => this._update(dt);
    scene.events.on('update', this._tick);
  }

  // where the last row's middle sits on screen: the roll ends when the thank-you reaches the centre
  _lastY() { return this._last ? this.strip.y + this._last.y + this._last.height / 2 : this.strip.y; }

  _update(dt) {
    if (this._done) return;
    const s = Math.min(dt, 100) / 1000;
    if (this._lastY() > this._H / 2) { this.strip.y -= PACE * (this._hurry ? HURRY : 1) * s; return; }
    this._hold += dt * (this._hurry ? HURRY : 1);
    if (this._hold > 3500) this.skip();
  }

  hurry(on) { this._hurry = !!on; }

  skip() {
    if (this._done) return; this._done = true;
    this.scene.events.off('update', this._tick);
    const cb = this.onDone; this.onDone = null;
    this.scene.tweens.add({ targets: this.root, alpha: 0, duration: 900, onComplete: () => { this.destroy(); if (cb) cb(); } });
  }

  destroy() {
    this.scene.events.off('update', this._tick);
    try { this.root && this.root.destroy(true); } catch (_) {}
    this.root = this.cover = this.strip = this.hint = this._last = null;
  }
}
