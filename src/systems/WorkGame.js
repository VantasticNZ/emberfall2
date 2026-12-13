// =============================================================================
// SYSTEM: WorkGame (written once; docs/CHORES-SPEC.md §3). The Fable-style chore: a marker sweeps a bar, a sweet zone
// (with a thinner perfect core) sits somewhere on it; each strike grades perfect / good / miss; hits build a streak;
// the marker speeds up and the zone moves after every strike. Pure logic (no Phaser): the scene draws it and feeds
// tick(dt) + strike(). Pay multiplier 0.5x (all misses) .. 2.0x (a perfect run).
// =============================================================================

export const WORK_DEFAULTS = Object.freeze({
  strokes: 8,       // strikes in a shift
  speed: 0.9,       // bar-widths per second at the start
  speedUp: 0.08,    // +8% speed after every strike
  zone: 0.24,       // the sweet zone's width (fraction of the bar)
  perfect: 0.07,    // the perfect core's width
  wander: 0,        // the zone drifts while you aim (fishing: the fish fights), bar-widths per second
});

export const MULT_MIN = 0.5, MULT_MAX = 2.0;

// small seeded RNG so a shift is reproducible in tests
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export class WorkGame {
  constructor(opts = {}) {
    this.o = { ...WORK_DEFAULTS, ...opts };
    this.rand = rng(opts.seed ?? Date.now());
    this.pos = 0; this.dir = 1; this.speed = this.o.speed; this.t = 0;
    this.n = 0; this.streak = 0; this.best = 0; this.grades = [];
    this.done = false;
    this._placeZone();
  }
  _placeZone() { const h = this.o.zone / 2; this.zoneC = h + this.rand() * (1 - 2 * h); this._zoneBase = this.zoneC; }
  // advance the sweep (and the zone's drift, if any)
  tick(dt) {
    if (this.done) return;
    this.t += dt;
    this.pos += this.dir * this.speed * dt;
    while (this.pos > 1 || this.pos < 0) { if (this.pos > 1) { this.pos = 2 - this.pos; this.dir = -1; } else { this.pos = -this.pos; this.dir = 1; } }
    if (this.o.wander) { const h = this.o.zone / 2; this.zoneC = Math.min(1 - h, Math.max(h, this._zoneBase + Math.sin(this.t * 2.3) * this.o.wander * 0.25)); }
  }
  grade(pos = this.pos) {
    const d = Math.abs(pos - this.zoneC);
    return d <= this.o.perfect / 2 ? 'perfect' : d <= this.o.zone / 2 ? 'good' : 'miss';
  }
  strike() {
    if (this.done) return null;
    const g = this.grade(); this.grades.push(g); this.n++;
    if (g === 'miss') this.streak = 0; else { this.streak++; this.best = Math.max(this.best, this.streak); }
    this.speed *= 1 + this.o.speedUp;
    this._placeZone();
    if (this.n >= this.o.strokes) this.done = true;
    return g;
  }
  hits() { return this.grades.filter((g) => g !== 'miss').length; }
  passed() { return this.hits() >= this.o.strokes / 2; }
  // 0.5 + 1.2 x quality (perfect 1, good 0.6) + a streak bonus (Fable's chain, capped 0.3)
  multiplier() {
    const q = this.grades.reduce((a, g) => a + (g === 'perfect' ? 1 : g === 'good' ? 0.6 : 0), 0) / this.o.strokes;
    return Math.min(MULT_MAX, Math.max(MULT_MIN, MULT_MIN + 1.2 * q + Math.min(0.3, this.best * 0.04)));
  }
  pay(base) { return Math.max(1, Math.round(base * this.multiplier())); }
  // the employer's verdict band
  verdict() { const m = this.multiplier(); return m >= 1.6 ? 'great' : m >= 1.0 ? 'fair' : 'poor'; }
}
