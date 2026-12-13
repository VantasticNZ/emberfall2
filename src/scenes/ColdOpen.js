// =============================================================================
// ColdOpen — the ~30 s flash-forward before the myth cards (docs/OPENING-HOOK-SPEC.md §3).
// The grown hero climbs a dark stair of the Hollow Spire toward a pulsing ember-light; halfway up a voice asks
// "free me, or bind me again?"; at the top the light flares white and the cold open hands back to the title.
// A promise, not a scene the systems know about: no save, no deeds, no karma. Owned by TitleScene ('coldopen').
// Built only from loaded art: the lpc_terrain atlas (stone stair, black rock walls), the player Character, and
// generated glow/ember/letterbox shapes. Input: up only (W / Up arrow); idle 25 s -> the climb completes itself.
// =============================================================================
import { Character } from '../systems/Character.js';

const STAIR_W = 5, STAIR_H = 18;          // tiles: the stair column, and its length
const TS = 64;                            // drawn tile size (the 32 px atlas at x2)
const STONE = 106, ROCK = 112;            // lpc_terrain frames: TERRAIN.sets.rock_white.full (steps, tinted cold) / rock_dark.full (walls)
const CLIMB_TPS = 1.5;                    // climb speed, tiles a second (slows to 40% while the voice speaks)
const IDLE_AUTO_MS = 25000;               // no soft-lock: after this long the climb walks itself
export const COLD_OPEN_LINES = ['You came back.', 'After everything. Will you free me... or bind me again?'];
const VOICE_AT = [0.38, 0.62];            // climb progress at which each voice line begins

export class ColdOpen {
  /** @param {Phaser.Scene} scene  @param {{parts:string[], onDone:Function}} opts */
  constructor(scene, { parts, onDone }) {
    this.s = scene; this.onDone = onDone; this.made = []; this.p = 0; this.t0 = scene.time.now; this.lastInput = scene.time.now;
    this.voiceIdx = 0; this.typing = null; this.finished = false; this.state = 'fadein';
    const W = scene.scale.width, H = scene.scale.height; this.W = W; this.H = H;
    this._textures();
    // THE STAIR (a container scrolled downward as the hero climbs; the hero stays near the lower third)
    this.world = scene.add.container(W / 2, 0); this.made.push(this.world);
    const cols = STAIR_W + 6;   // 3 rock columns either side
    for (let ty = -2; ty < STAIR_H + 6; ty++) {
      for (let c = 0; c < cols; c++) {
        const isStair = c >= 3 && c < 3 + STAIR_W && ty >= 0 && ty < STAIR_H;
        const im = scene.add.image((c - cols / 2) * TS + TS / 2, ty * TS + TS / 2, 'lpc_terrain', isStair ? STONE : ROCK).setScale(TS / 32);
        if (isStair && ty % 2 === 0) im.setTint(0x9aa0b4); else if (isStair) im.setTint(0x868ca2); else im.setTint(0x6a6478);   // cold grey steps (banded) + dim violet walls
        this.world.add(im);
      }
      if (ty >= 0 && ty < STAIR_H) {   // a step lip on every row: a thin dark line reads as stairs, not a ramp
        const lip = scene.add.rectangle(0, ty * TS + 2, STAIR_W * TS, 4, 0x1a1622, 0.55); this.world.add(lip);
      }
    }
    // the light at the top: a soft glow + the flame core, with embers drifting up off it
    this.glow = scene.add.image(0, -TS * 0.5, 'co_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffa040).setScale(5); this.world.add(this.glow);
    this.core = scene.add.image(0, -TS * 0.5, 'co_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0c0).setScale(1.2); this.world.add(this.core);
    this.embers = [];
    for (let i = 0; i < 18; i++) { const e = scene.add.image(0, 0, 'co_ember').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb050); this.world.add(e); this.embers.push({ e, life: Math.random() }); }
    // THE HERO (grown; the look the game gives the adult), facing up the stair
    this.hero = new Character(scene, 0, 0, { parts, facing: 'up', speed: 0 });
    scene.add.existing(this.hero); if (this.hero.body) this.hero.body.enable = false; this.hero.setScale(2.4); this.world.add(this.hero);
    // DARKNESS: a vignette that hides everything but a pool round the hero and the light ahead
    this.dark = scene.add.image(W / 2, H * 0.62, 'co_vignette').setDisplaySize(W * 1.8, H * 2.2).setDepth(5); this.made.push(this.dark);
    this.farGlow = scene.add.image(W / 2, 0, 'co_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a3a).setDepth(6).setScale(3).setAlpha(0.8); this.made.push(this.farGlow);
    // LETTERBOX (10% top and bottom) + the voice text + the walk prompt
    this.made.push(scene.add.rectangle(0, 0, W, H * 0.1, 0x000000).setOrigin(0, 0).setDepth(20));
    this.made.push(scene.add.rectangle(0, H, W, H * 0.1, 0x000000).setOrigin(0, 1).setDepth(20));
    this.voice = scene.add.text(W / 2, H * 0.8, '', { fontFamily: 'Georgia, serif', fontSize: '22px', color: '#ffe2b0', align: 'center', wordWrap: { width: W * 0.7 } }).setOrigin(0.5).setDepth(21).setShadow(0, 2, '#000', 10, true, true); this.made.push(this.voice);   // lower third: off the glow, clear of the hero
    this.prompt = scene.add.text(W / 2, H * 0.84, 'W', { fontFamily: 'monospace', fontSize: '18px', color: '#d8cdb4', backgroundColor: '#00000088', padding: { x: 8, y: 4 } }).setOrigin(0.5).setDepth(21).setAlpha(0); this.made.push(this.prompt);
    // the fade from black, and the white-out cover (used at the top)
    this.black = scene.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0, 0).setDepth(30); this.made.push(this.black);
    this.white = scene.add.rectangle(0, 0, W, H, 0xffffff).setOrigin(0, 0).setDepth(31).setAlpha(0); this.made.push(this.white);
    this.keys = scene.input.keyboard.addKeys({ w: 'W', up: 'UP' });
    this._place();
    scene.tweens.add({ targets: this.black, alpha: 0, duration: 1800, onComplete: () => { this.state = 'walk'; this.lastInput = scene.time.now; scene.tweens.add({ targets: this.prompt, alpha: 1, duration: 500 }); } });
    // (the wind is the TITLE's: it plays under the cold open and on through the myth cards — TitleScene._playColdOpen)
    this._tick = (time, delta) => this.update(time, delta);
    scene.events.on('update', this._tick);
  }

  _textures() {
    const t = this.s.textures;
    const radial = (key, size, stops) => { if (t.exists(key)) return; const ct = t.createCanvas(key, size, size), cx = ct.getContext(), g = cx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, c]) => g.addColorStop(o, c)); cx.fillStyle = g; cx.fillRect(0, 0, size, size); ct.refresh(); };
    radial('co_glow', 64, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
    radial('co_ember', 8, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
    radial('co_vignette', 256, [[0, 'rgba(0,0,0,0)'], [0.14, 'rgba(0,0,0,0.1)'], [0.4, 'rgba(0,0,0,0.8)'], [1, 'rgba(0,0,0,0.97)']]);
  }
  _sound(key, vol, loop) { try { if (this.s.cache.audio.exists(key)) { const snd = this.s.sound.add(key, { volume: vol, loop }); snd.play(); this.made.push({ destroy: () => { try { snd.stop(); snd.destroy(); } catch (_) {} } }); return snd; } } catch (_) {} return null; }

  // hero world-y from progress; the container scrolls so the hero sits at 62% of the screen height
  _place() {
    const startY = (STAIR_H - 0.6) * TS, endY = 0.6 * TS;   // start ON the bottom step
    const hy = startY + (endY - startY) * this.p;
    this.hero.setPosition(0, hy);
    this.world.y = this.H * 0.62 - hy;
    this.dark.setPosition(this.W / 2, this.H * 0.62 - 20);
    // the light shines THROUGH the dark: a screen-space twin of the glow above the vignette, at the light's screen spot
    this.farGlow.setPosition(this.W / 2, Math.max(this.H * 0.1, this.world.y - TS * 0.5));   // held at the top edge until the light scrolls into view: it spills down from above
  }

  update(time, delta) {
    if (this.finished) return;
    const dt = Math.min(delta, 50) / 1000;
    // the light breathes; embers drift up and fade
    const pulse = 1 + Math.sin(time / 380) * 0.08;
    this.glow.setScale(5 * pulse * (1 + this.p * 0.6)); this.core.setScale(1.2 * pulse); this.farGlow.setScale(3 * pulse * (1 + this.p * 0.8));
    for (const m of this.embers) { m.life += dt * 0.35; if (m.life > 1) { m.life = 0; m.x0 = (Math.random() - 0.5) * TS * 1.6; } m.e.setPosition((m.x0 || 0) + Math.sin(m.life * 9) * 6, -TS * 0.5 - m.life * TS * 2.2).setAlpha(1 - m.life).setScale(1 + (1 - m.life)); }
    if (this.state !== 'walk') return;
    const held = this.keys.w.isDown || this.keys.up.isDown;
    if (held) { this.lastInput = time; this.prompt.setAlpha(0); }
    else if (time - this.lastInput > 6000 && this.p === 0) this.prompt.setAlpha(0.6 + 0.4 * Math.sin(time / 200));   // nudge once idle
    const auto = time - this.lastInput > IDLE_AUTO_MS;
    const speaking = !!this.typing;
    if (held || auto) {
      const rate = (CLIMB_TPS / STAIR_H) * (speaking ? 0.4 : 1) * (auto && !held ? 0.6 : 1);
      this.p = Math.min(1, this.p + rate * dt);
      this.hero.facing = 'up'; this.hero.setState('walk', 70);
    } else this.hero.setState('idle');
    this._place();
    if (this.voiceIdx < COLD_OPEN_LINES.length && this.p >= VOICE_AT[this.voiceIdx]) this._say(COLD_OPEN_LINES[this.voiceIdx++]);
    if (this.p >= 1 && !speaking) this._top();
  }

  // the voice types out slowly and holds long enough to read (letters x 45 ms + 1.2 s), then fades
  _say(line) {
    if (this.typing) this.typing.remove(false);
    this.voice.setText('').setAlpha(1); let i = 0;
    this.typing = this.s.time.addEvent({ delay: 45, repeat: line.length - 1, callback: () => {
      this.voice.setText(line.slice(0, ++i));
      if (i >= line.length) { this.typing = null; this.s.time.delayedCall(1200 + line.length * 20, () => { if (!this.finished && this.voice.text === line) this.s.tweens.add({ targets: this.voice, alpha: 0, duration: 600 }); }); }
    } });
  }

  // the top: the light flares, the screen whites out on a rising tone, then hand back
  _top() {
    this.state = 'top'; this.hero.setState('idle');
    const tone = this._sound('sfx_confirm', 0.6, false); if (tone && tone.setRate) tone.setRate(0.5);
    this.s.tweens.add({ targets: [this.glow, this.core, this.farGlow], scale: '*=3', duration: 900, ease: 'Cubic.easeIn' });
    this.s.tweens.add({ targets: this.white, alpha: 1, duration: 1100, delay: 300, onComplete: () => this.finish() });
  }

  /** End now (the top, or a skip after the first viewing). Idempotent. */
  finish() {
    if (this.finished) return; this.finished = true;
    this.s.events.off('update', this._tick);
    if (this.typing) { this.typing.remove(false); this.typing = null; }
    const done = this.onDone; this.destroy(); if (done) done();
  }
  destroy() {
    try { this.s.input.keyboard.removeKey('W'); this.s.input.keyboard.removeKey('UP'); } catch (_) {}
    for (const o of this.made) { try { o.destroy(); } catch (_) {} } this.made = [];
    try { this.hero.destroy(); } catch (_) {}
  }
}
