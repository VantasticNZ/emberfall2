// =============================================================================
// SYSTEM: WeatherLayer (written once; docs/WEATHER-SPEC.md). Draws the sky's mood over the world, under the HUD:
//   rain -> slanting streaks + splash ticks + a cool grey tint;  mist -> slow drifting soft banks + a pale tint.
// Screen-space (the scene passes `register` to put its objects on the screen camera). All drawn in code: no boxes.
// set(kind, { motion }) cross-fades to a new kind; update(dt) animates. motion:false (Settings) keeps the tint only.
// =============================================================================
const RAIN_N = 230, MIST_N = 7, FADE_MS = 1500;

export class WeatherLayer {
  constructor(scene, { depth, register } = {}) {
    this.scene = scene; this.kind = 'clear'; this.show = 'clear'; this.motion = true; this.level = 0; this.target = 0;   // show = what is drawn (it outlives a clear, to fade out)
    const W = scene.scale.width, H = scene.scale.height; this.W = W; this.H = H;
    this.tint = scene.add.rectangle(0, 0, W, H, 0x2a3848, 1).setOrigin(0, 0).setScrollFactor(0).setDepth(depth).setAlpha(0);
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(depth + 1);
    if (!scene.textures.exists('fx_mist_bank')) {   // a soft bank: stacked low-alpha ellipses, drawn once
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      for (let i = 0; i < 30; i++) { const k = i / 30; g.fillStyle(0xdfe8e0, 0.022 + 0.008 * k); g.fillEllipse(160, 60, 310 - k * 250, 112 - k * 90); }   // many faint steps: a smooth falloff, no rings
      g.generateTexture('fx_mist_bank', 320, 120); g.destroy();
    }
    this.banks = Array.from({ length: MIST_N }, (_, i) => scene.add.image(0, 0, 'fx_mist_bank').setScrollFactor(0).setDepth(depth + 1)
      .setAlpha(0).setScale(1.4 + (i % 3) * 0.4).setPosition((i / MIST_N) * (W + 400) - 200, 40 + ((i * 97) % Math.max(1, H - 80))));
    this.banks.forEach((b, i) => { b._v = 6 + (i % 3) * 4; });
    this.drops = Array.from({ length: RAIN_N }, () => this._newDrop(true));
    this.splashes = [];
    if (register) register([this.tint, this.gfx, ...this.banks]);
  }
  _newDrop(anywhere) { return { x: Math.random() * (this.W + 120) - 60, y: anywhere ? Math.random() * this.H : -20 - Math.random() * 60,
    len: 14 + Math.random() * 12, v: 460 + Math.random() * 240, a: 0.5 + Math.random() * 0.35 }; }
  set(kind, { motion = true } = {}) {
    this.motion = motion;
    if (kind === this.kind) return;
    this.kind = kind;
    if (kind === 'clear') { this.target = 0; return; }                          // the old sky fades OUT, never cuts
    if (this.show !== kind) { this.show = kind; this.level = 0; }               // a new sky fades IN from nothing
    this.target = 1; this.tint.setFillStyle(kind === 'mist' ? 0xc8d2c8 : 0x2a3848, 1);
  }
  update(dtMs) {
    const dt = dtMs / 1000;
    this.level += Math.sign(this.target - this.level) * Math.min(Math.abs(this.target - this.level), dtMs / FADE_MS);
    if (this.target === 0 && this.level <= 0) this.show = 'clear';
    const L = this.level, rain = this.show === 'rain', mist = this.show === 'mist';
    this.tint.setAlpha(L * (rain ? 0.2 : mist ? 0.1 : 0));
    this.gfx.clear();
    this.banks.forEach((b) => { b.setAlpha(mist && this.motion ? L * 0.6 : 0); if (mist) { b.x += b._v * dt; if (b.x > this.W + 260) b.x = -260; } });
    if (!rain || !this.motion || L <= 0) return;
    this.gfx.lineStyle(1, 0xc4d4e8, 1);
    for (const d of this.drops) {
      d.y += d.v * dt; d.x -= d.v * 0.18 * dt;
      if (d.y > this.H + 10) { if (Math.random() < 0.35) this.splashes.push({ x: d.x, y: this.H * (0.3 + Math.random() * 0.68), t: 0 }); Object.assign(d, this._newDrop(false)); continue; }
      this.gfx.lineStyle(d.len > 20 ? 2 : 1, 0xd6e2f2, d.a * L).lineBetween(d.x, d.y, d.x + d.len * 0.18, d.y - d.len);
    }
    this.splashes = this.splashes.filter((s) => (s.t += dt) < 0.25);
    for (const s of this.splashes) { const k = s.t / 0.25; this.gfx.lineStyle(1, 0xd8e4f0, (1 - k) * 0.5 * L).strokeEllipse(s.x, s.y, 3 + k * 7, 1 + k * 2.5); }
  }
  destroy() { this.tint.destroy(); this.gfx.destroy(); this.banks.forEach((b) => b.destroy()); }
}
