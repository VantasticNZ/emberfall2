// =============================================================================
// TitleScene — the GAME-START SHELL (PART B): title menu (S1) → character select (S2) → intro myth cards
// (S3), then hands off to the Overworld which boots the child. Houses the reusable CUTSCENE CARD PLAYER (S4).
// Canon-toned (the First Flame myth, LORE-CANON §1). Keyboard-driven; every panel centred + clamped (L5).
// =============================================================================
import { Character } from '../systems/Character.js';
import { defaultStorage } from '../systems/storage.js';
import { SLOTS, listSlots, latestSlot, slotKey, presetKey, ACTIVE_SLOT_KEY } from '../systems/saveSlots.js';
import { CardSequence } from '../systems/CardSequence.js';
import { CreditsRoll } from '../systems/CreditsRoll.js';
import { creditRows } from '../data/credits.js';
import { AssetLoader } from '../art/AssetLoader.js';
import { ColdOpen } from './ColdOpen.js';
import { HERO } from '../data/hero.js';
import { adultParts, lookFromChild } from '../data/look.js';
import { PARTS } from '../data/assets.js';
import { AUDIO_BEDS } from '../data/audioManifest.js';
import { bindings } from '../constants/controls.js';
import { HINT_COLOUR } from '../constants/standards.js';

const SAVE_KEY = 'emberfall:world:overworld';
const PRESET_KEY = 'ember:childPreset';
const store = defaultStorage();

// CHARACTER SELECT v2 — four base KINDS, each with colour variants + style/accessory options, every combination
// a COMPLETE matched child set (L1: clothed child body + child head + seated child hair). MONSTER = the honest
// goblin-child built from owned parts (green-tinted body + horned head); a true creature rig is a commission.
const BASES = [
  { key: 'boy',  label: 'Boy',  head: 'child_head',
    colours: [{ l: 'Blue', body: 'child_body_blue' }, { l: 'Green', body: 'child_body_green' }, { l: 'Rust', body: 'child_body_rust' }],
    styles:  [{ l: 'Chestnut crop', hair: 'child_hair_natural' }, { l: 'Black crop', hair: 'child_hair_black' }, { l: 'Ginger crop', hair: 'child_hair_ginger' }] },
  { key: 'girl', label: 'Girl', head: 'child_head',
    colours: [{ l: 'Blue', body: 'child_body_blue' }, { l: 'Green', body: 'child_body_green' }, { l: 'Rust', body: 'child_body_rust' }],
    styles:  [{ l: 'Blonde bob', hair: 'child_hair_bob' }, { l: 'Auburn crop', hair: 'child_hair_auburn' }] },
  { key: 'nb',   label: 'Non-binary', head: 'child_head',
    colours: [{ l: 'Blue', body: 'child_body_blue' }, { l: 'Green', body: 'child_body_green' }, { l: 'Rust', body: 'child_body_rust' }],
    styles:  [{ l: 'Blond crop', hair: 'child_hair_blond' }, { l: 'Chestnut crop', hair: 'child_hair_natural' }] },
  { key: 'monster', label: 'Goblin', head: 'child_head_monster',
    colours: [{ l: 'Mossy', body: 'child_body_monster_mossy' }, { l: 'Ash', body: 'child_body_monster_ash' }, { l: 'Blood', body: 'child_body_monster_blood' }],
    styles:  [{ l: 'Horned', hair: null }] },
];

// The intro myth — 3 cards in the LORE-CANON voice (the believed story; the truth is seeded later).
const INTRO_CARDS = [
  'Long ago the land was cold and dark.',
  'Then the First Flame — the Ember — came up out of the deep, and gave the world its warmth.\n\nThe Oracles shared it: a kept hearth-fire for every village, so none would be cold again.',
  'They built the chapels to bless the flames, and the land took the Ember\'s name.\n\nEmberfall.',
];

// the bridge from the flash-forward back to the childhood (OPENING-HOOK-SPEC §3 step 6)
const COLD_OPEN_BRIDGE = 'Ten winters before that, and a few more...';
const COLD_SEEN_KEY = 'ember:coldOpenSeen';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setBackgroundColor('#0a0808');
    // Register the CHARACTER animations HERE (Phaser anims are game-global) so the char-select preview actually
    // PLAYS its idle-down — without this, AssetLoader.build only ran in the game scene (after the Title), so the
    // preview's play() was a no-op and every layer showed frame 0 = row 0 = the 'up'/BACK view. (PIXEL-TRUTH bug.)
    AssetLoader.build(this);
    this._W = this.scale.width; this._H = this.scale.height;
    this._slotList = listSlots((k) => store.read(k));   // SAVE-SLOTS-SPEC
    this.hasSave = !!latestSlot(this._slotList);
    this._mode = 'menu';
    this._titleAudio();      // MUSIC-SPEC §5: the title theme + the cold open's wind, streamed after load
    this._buildBackdrop();   // RELEASE-PLAN-45 step 4: a night-village vista with rising embers (persists under menu + select)
    this._buildMenu();
    this.input.keyboard.on('keydown-UP', () => this._nav(-1));
    this.input.keyboard.on('keydown-W', () => this._nav(-1));
    this.input.keyboard.on('keydown-DOWN', () => this._nav(1));
    this.input.keyboard.on('keydown-S', () => this._nav(1));
    this.input.keyboard.on('keydown-LEFT', () => this._navX(-1));
    this.input.keyboard.on('keydown-RIGHT', () => this._navX(1));
    this.input.keyboard.on('keydown-ENTER', () => this._confirm());
    this.input.keyboard.on('keydown-E', () => this._confirm());
    for (const k of ['ENTER', 'E', 'SPACE']) this.input.keyboard.on(`keyup-${k}`, () => { if (this._roll) this._roll.hurry(false); });
    this.input.keyboard.on('keydown-SPACE', () => { if (this._roll) this._roll.hurry(true); });
    this.input.keyboard.on('keydown-TAB', (e) => { if (e && e.preventDefault) e.preventDefault(); this._navStyle(1); });
    this.input.keyboard.on('keydown-ESC', () => this._onEsc());
  }

  // ---- BACKDROP (RELEASE-PLAN-45 step 4) ----------------------------------------------------------------------
  // The game's promise in one frame: Greenhollow asleep under a deep sky, one window still lit, embers rising
  // from below — warm, small, and about to burn. Built from the game's own LPC art (houses + trees in silhouette)
  // and generated gradients; no new art files. Survives _clear() (not in _made); dims behind char-select + cards.
  _buildBackdrop() {
    const W = this._W, H = this._H, tx = this.textures;
    if (!tx.exists('title_sky')) {
      const c = tx.createCanvas('title_sky', 4, 256), g = c.getContext(), lg = g.createLinearGradient(0, 0, 0, 256);
      lg.addColorStop(0, '#05060f'); lg.addColorStop(0.55, '#141a33'); lg.addColorStop(0.82, '#3a2a3a'); lg.addColorStop(1, '#6a3a22');
      g.fillStyle = lg; g.fillRect(0, 0, 4, 256); c.refresh();
    }
    if (!tx.exists('title_ember')) {
      const c = tx.createCanvas('title_ember', 8, 8), g = c.getContext(), r = g.createRadialGradient(4, 4, 0, 4, 4, 4);
      r.addColorStop(0, 'rgba(255,230,160,1)'); r.addColorStop(0.5, 'rgba(255,140,40,0.8)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 8); c.refresh();
    }
    if (!tx.exists('title_glow')) {
      const c = tx.createCanvas('title_glow', 128, 128), g = c.getContext(), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,190,90,0.9)'); r.addColorStop(0.4, 'rgba(255,130,40,0.35)'); r.addColorStop(1, 'rgba(255,100,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); c.refresh();
    }
    const bd = this.add.container(0, 0).setDepth(-100); this._backdrop = bd;
    bd.add(this.add.image(0, 0, 'title_sky').setOrigin(0, 0).setDisplaySize(W, H));
    // stars: a seeded scatter in the upper sky, a few twinkle
    let seed = 1337; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this._stars = [];
    for (let i = 0; i < 90; i++) {
      const s = this.add.rectangle(rnd() * W, rnd() * H * 0.55, rnd() < 0.15 ? 2 : 1, rnd() < 0.15 ? 2 : 1, 0xfff4d8, 0.25 + rnd() * 0.6);
      s._b = s.alpha; s._ph = rnd() * 6.28; s._tw = rnd() < 0.3; bd.add(s); this._stars.push(s);
    }
    const ground = H * 0.86;
    // far ridge of pines (small, blue-black), then the village + near trees (black with a warm rim from below)
    const has = (k) => tx.exists(k);
    if (has('prop_tree_pine')) for (let x = -20; x < W + 40; x += 26 + rnd() * 18) {
      bd.add(this.add.image(x, ground - 40 - rnd() * 14, 'prop_tree_pine').setOrigin(0.5, 1).setScale(0.75 + rnd() * 0.35).setTint(0x101528));
    }
    const houses = [['prop_house_b', W * 0.30, 1.1], ['prop_house_paneled', W * 0.52, 1.15], ['prop_house_b', W * 0.72, 1.0]];
    this._lit = [];
    for (const [k, x, sc] of houses) if (has(k)) {
      bd.add(this.add.image(x, ground, k).setOrigin(0.5, 1).setScale(sc).setTint(0x0c0d16));
    }
    // one lit window (the hearth Mara keeps) + a warm haze over the rooftops
    const litX = W * 0.30 + 8, litY = ground - 52;
    bd.add(this.add.rectangle(litX, litY, 9, 11, 0xffc36a, 1));
    const lg = this.add.image(litX, litY, 'title_glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setAlpha(0.7); bd.add(lg); this._lit.push(lg);
    if (has('prop_tree_oak')) for (const [x, s] of [[W * 0.08, 1.9], [W * 0.17, 1.4], [W * 0.88, 1.8], [W * 0.97, 1.5], [W * 0.62, 1.2]]) {
      bd.add(this.add.image(x, H + 10, 'prop_tree_oak').setOrigin(0.5, 1).setScale(s).setTint(0x06060a));
    }
    bd.add(this.add.rectangle(0, ground, W, H - ground, 0x06060a, 1).setOrigin(0, 0));
    const haze = this.add.image(W / 2, H, 'title_glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(W * 1.3, H * 0.5).setAlpha(0.35); bd.add(haze); this._lit.push(haze);
    // embers rising from the village (the fire to come)
    const em = this.add.particles(0, H + 6, 'title_ember', {
      x: { min: 0, max: W }, lifespan: { min: 5000, max: 9000 }, frequency: 180,
      speedY: { min: -38, max: -16 }, speedX: { min: -8, max: 12 }, scale: { start: 0.7, end: 0.15 },
      alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.85 }, blendMode: 'ADD',
    });
    bd.add(em); this._embers = em;
    this.events.on('update', (time) => {
      for (const s of this._stars) if (s._tw && s.active) s.setAlpha(s._b * (0.55 + 0.45 * Math.sin(time / 700 + s._ph)));
      for (const g of this._lit) if (g.active) g.setAlpha((g === haze ? 0.35 : 0.7) * (0.88 + 0.12 * Math.sin(time / 420)));
      if (this._backdrop) this._backdrop.setAlpha(this._mode === 'menu' ? 1 : 0.45);
    });
  }

  // ---- S1: TITLE MENU --------------------------------------------------------
  _buildMenu() {
    this._clear();
    const cx = this._W / 2;
    this._made.push(this.add.text(cx, this._H * 0.26, 'EMBERFALL', { fontFamily: 'Georgia, serif', fontSize: '64px', color: '#ffcf6a' }).setOrigin(0.5).setShadow(0, 0, '#ff7a1a', 18, false, true));
    this._made.push(this.add.text(cx, this._H * 0.26 + 56, 'a warm fire, and the cold truth beneath it', { fontFamily: 'Georgia, serif', fontSize: '16px', color: '#9a8f7a' }).setOrigin(0.5));
    this._items = [{ k: 'new', label: 'New Game' }];
    if (this.hasSave) this._items.push({ k: 'continue', label: 'Continue' });
    if (this._slotList.filter((x) => !x.empty).length >= 2) this._items.push({ k: 'load', label: 'Load Game' });
    this._items.push({ k: 'settings', label: 'Settings' });
    this._items.push({ k: 'credits', label: 'Credits' });
    this._sel = 0; this._rows = [];
    this._items.forEach((it, i) => {
      const t = this.add.text(cx, this._H * 0.52 + i * 42, it.label, { fontFamily: 'monospace', fontSize: '22px', color: '#cfc3a8', stroke: '#07060c', strokeThickness: 5 }).setOrigin(0.5);
      this._rows.push(t); this._made.push(t);
    });
    this._hint = this.add.text(cx, this._H - 36, '↑↓ choose · Enter select', { fontFamily: 'monospace', fontSize: '12px', color: HINT_COLOUR }).setOrigin(0.5);
    this._made.push(this._hint);
    this._render();
  }
  _render() {
    if (this._mode === 'slots' || this._mode === 'overwrite') this._rows.forEach((t, i) => { const s = i === this._sel, r = this._slotRows[i];
      t.setColor(s ? '#ffe08a' : (r.dim ? '#6f6656' : '#cfc3a8')).setText((s ? '▸ ' : '  ') + r.label); });
    if (this._mode === 'menu') this._rows.forEach((t, i) => { const s = i === this._sel; t.setColor(s ? '#ffe08a' : '#cfc3a8').setText((s ? '▸ ' : '  ') + this._items[i].label); });
    if (this._mode === 'select') {
      this._baseTabs.forEach((t, i) => t.setColor(i === this._bsel ? '#ffe08a' : '#9a8f7a').setText((i === this._bsel ? '▸ ' : '  ') + BASES[i].label));
      const b = BASES[this._bsel];
      this._colourLabel.setText('Colour  ' + b.colours[this._csel].l + '   ‹↑↓›');
      this._styleLabel.setText((b.key === 'monster' ? 'Look    ' : 'Hair    ') + b.styles[this._ssel].l + (b.styles.length > 1 ? '   ‹Tab›' : ''));
    }
  }
  _nav(d) {                                   // UP/DOWN: menu rows, OR colour variant in select
    if (this._mode === 'menu') { this._sel = Phaser.Math.Clamp(this._sel + d, 0, this._items.length - 1); this._render(); }
    else if (this._mode === 'slots' || this._mode === 'overwrite') { this._sel = Phaser.Math.Clamp(this._sel + d, 0, this._slotRows.length - 1); this._render(); }
    else if (this._mode === 'select') { const n = BASES[this._bsel].colours.length; this._csel = (this._csel + d + n) % n; this._buildPreview(); this._render(); }
  }
  _navX(d) {                                  // LEFT/RIGHT: base KIND in select
    if (this._mode !== 'select') return;
    this._bsel = (this._bsel + d + BASES.length) % BASES.length;
    this._csel = Math.min(this._csel, BASES[this._bsel].colours.length - 1);
    this._ssel = Math.min(this._ssel, BASES[this._bsel].styles.length - 1);
    this._buildPreview(); this._render();
  }
  _navStyle(d) {                              // TAB: style/accessory within the base
    if (this._mode !== 'select') return;
    const n = BASES[this._bsel].styles.length; this._ssel = (this._ssel + d + n) % n;
    this._buildPreview(); this._render();
  }
  _onEsc() { if (this._mode === 'select' || this._mode === 'slots' || this._mode === 'overwrite') { this._mode = 'menu'; this._buildMenu(); } else if (this._mode === 'cards') this._skipCards(); else if (this._mode === 'coldopen') this._skipColdOpen(); else if (this._mode === 'credits' && this._roll) this._roll.skip(); }

  _curParts() {
    const b = BASES[this._bsel];
    return [b.colours[this._csel].body, b.head, b.styles[this._ssel].hair].filter(Boolean);
  }

  _confirm() {
    if (this._mode === 'menu') {
      const k = this._items[this._sel].k;
      if (k === 'continue') { this._slot = latestSlot(this._slotList); return this._startGame(false); }
      if (k === 'load') return this._buildSlots('load');
      if (k === 'settings') { this.scene.launch('Options', { caller: 'Title', mods: null, im: null }); return; }
      if (k === 'new') { if (this._slotList.every((x) => x.empty)) { this._slot = 'overworld'; return this._buildSelect(); } return this._buildSlots('new'); }   // first run: straight in
      if (k === 'credits') { this._mode = 'credits'; this._roll = new CreditsRoll(this, creditRows(), { depth: 5000, hint: 'hold Enter to read faster  ·  Esc back', onDone: () => { this._roll = null; this._mode = 'menu'; } }); return; }
    } else if (this._mode === 'slots') {
      const r = this._slotList[this._sel];
      if (this._slotsFor === 'load') { if (r.empty || r.damaged) return; this._slot = r.slot; return this._startGame(false); }
      this._slot = r.slot;
      if (r.empty) return this._buildSelect();
      return this._buildOverwrite(r);
    } else if (this._mode === 'overwrite') {
      if (this._sel === 1) return this._buildSelect();   // Yes: start over in it (erased at _startGame(true))
      return this._buildSlots('new');
    } else if (this._mode === 'credits') { if (this._roll) this._roll.hurry(true);
    } else if (this._mode === 'select') {
      store.write(presetKey(this._slot || 'overworld'), this._curParts().join('|'));   // full L1-complete parts list, per slot (Slot 1 = PRESET_KEY)
      this._playColdOpen(() => this._playCards([COLD_OPEN_BRIDGE, ...INTRO_CARDS], () => this._startGame(true)));
    } else if (this._mode === 'cards') this._advanceCard();
  }

  // ---- S2: CHARACTER SELECT v2 (kind × colour × style) -----------------------
  _buildSelect() {
    this._clear(); this._mode = 'select'; this._bsel = 0; this._csel = 0; this._ssel = 0;
    const cx = this._W / 2;
    this._made.push(this.add.text(cx, this._H * 0.13, 'Who will you be?', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#ffcf6a' }).setOrigin(0.5));
    this._made.push(this.add.text(cx, this._H * 0.13 + 32, '(a child of Greenhollow — you grow into who you choose to become)', { fontFamily: 'monospace', fontSize: '13px', color: '#8a8068' }).setOrigin(0.5));
    // base KIND tabs, evenly spread + centred
    const span = 520, x0 = cx - span / 2;   // wide enough for the 'Non-binary' tab without overlap
    this._baseTabs = BASES.map((b, i) => { const t = this.add.text(x0 + (i + 0.5) * (span / BASES.length), this._H * 0.27, b.label, { fontFamily: 'monospace', fontSize: '16px', color: '#9a8f7a' }).setOrigin(0.5); this._made.push(t); return t; });
    // colour + style read-outs
    this._colourLabel = this.add.text(cx, this._H * 0.78, '', { fontFamily: 'monospace', fontSize: '15px', color: '#cfc3a8' }).setOrigin(0.5); this._made.push(this._colourLabel);
    this._styleLabel  = this.add.text(cx, this._H * 0.78 + 26, '', { fontFamily: 'monospace', fontSize: '15px', color: '#cfc3a8' }).setOrigin(0.5); this._made.push(this._styleLabel);
    this._hint = this.add.text(cx, this._H - 30, '←→ kind   ↑↓ colour   Tab style   Enter begin   Esc back', { fontFamily: 'monospace', fontSize: '12px', color: HINT_COLOUR }).setOrigin(0.5); this._made.push(this._hint);
    this._buildPreview(); this._render();
  }
  _buildPreview() {
    if (this._preview) { try { this._preview.destroy(); } catch (_) {} this._preview = null; }
    try {
      const ch = new Character(this, this._W / 2, this._H * 0.52, { parts: this._curParts(), facing: 'down', speed: 0 });   // FORWARD-FACING, full L1 set
      this.add.existing(ch); if (ch.body) ch.body.enable = false; ch.setScale(4); this._preview = ch;
    } catch (_) { this._preview = null; }
  }

  // ---- TITLE AUDIO (MUSIC-SPEC §5) ------------------------------------------------------------------------------
  // Streamed by the title's own loader AFTER create (the menu works while it decodes; no boot cost). Music waits for
  // the browser's audio unlock (the first key). Sounds are game-wide in Phaser: _stopTitleAudio before the Overworld.
  _vol(ch) { const a = (bindings.options && bindings.options.audio) || { master: 1, music: 1, sfx: 1 }; return a.master * (a[ch] ?? 1); }
  _titleAudio() {
    this._tSnd = {};
    const want = ['mus_sacral', 'amb_wind'].filter((k) => !this.cache.audio.exists(k));
    want.forEach((k) => this.load.audio(k, AUDIO_BEDS[k].path));
    // whichever screen we are on when the audio arrives gets its sound (a fast player can be in the cold open before the
    // load finishes: the wind must still come in, 2026-12-13)
    const go = () => {
      if (this._mode === 'menu' || this._mode === 'select') this._playTitleSnd('mus_sacral', 0.45 * this._vol('music'), 1800);
      else if (this._mode === 'coldopen' || this._mode === 'cards') this._playTitleSnd('amb_wind', 0.35 * this._vol('sfx'), 1500);
    };
    const ready = () => { if (this.sound.locked) this.sound.once('unlocked', go); else go(); };
    if (want.length) { this.load.once('complete', ready); this.load.start(); } else ready();
  }
  _playTitleSnd(key, vol, fadeMs) {
    if (!this.cache.audio.exists(key) || this._tSnd[key]) return;
    const s = this.sound.add(key, { loop: true, volume: 0 }); s.play(); this._tSnd[key] = s;
    this.tweens.add({ targets: s, volume: vol, duration: fadeMs });
  }
  _fadeTitleSnd(key, ms) { const s = this._tSnd && this._tSnd[key]; if (!s) return; this._tSnd[key] = null; this.tweens.killTweensOf(s); this.tweens.add({ targets: s, volume: 0, duration: ms, onComplete: () => { try { s.stop(); s.destroy(); } catch (_) {} } }); }
  _stopTitleAudio() { for (const k of Object.keys(this._tSnd || {})) { const s = this._tSnd[k]; if (s) { try { this.tweens.killTweensOf(s); s.stop(); s.destroy(); } catch (_) {} } } this._tSnd = {}; }

  // ---- COLD OPEN (docs/OPENING-HOOK-SPEC.md): the grown hero climbs the Spire stair, then the myth cards -------
  // Esc does nothing the first time (the same rule as the myth cards); after 'ember:coldOpenSeen', it skips it.
  _playColdOpen(onDone) {
    this._mode = 'coldopen';
    this._coldSkippable = !!store.read(COLD_SEEN_KEY);
    this._clear(); if (this._backdrop) this._backdrop.setVisible(false);
    this._fadeTitleSnd('mus_sacral', 1200); this._playTitleSnd('amb_wind', 0.35 * this._vol('sfx'), 1500);   // the wind carries on through the myth cards
    // the GROWN look of the child just picked (Van 2026-12-14: the opening showed a stranger): the same
    // derivation the game uses at the return (look.js), so the flash-forward is the hero you grow into.
    // The haircut sheets load on demand; wait for them (capped), else fall back to the stock grown look.
    const picked = this._curParts ? this._curParts() : null;
    const parts = picked && picked.length ? adultParts(lookFromChild(picked)) : HERO.slice();
    const lazy = parts.filter((p) => PARTS[p] && PARTS[p].lazy);
    let started = false;
    const go = (ok) => {
      if (started || this._mode !== 'coldopen') return; started = true;
      const use = ok ? parts : HERO.slice();
      this._coldParts = use;
      this._cold = new ColdOpen(this, { parts: use, onDone: () => {
        store.write(COLD_SEEN_KEY, '1'); this._cold = null;
        if (this._backdrop) this._backdrop.setVisible(true);
        onDone();
      } });
    };
    if (!lazy.length) return go(true);
    let left = lazy.length, bad = false;
    for (const p of lazy) AssetLoader.ensure(this, p, (ok) => { if (ok === false) bad = true; if (--left === 0) go(!bad); });
    this.time.delayedCall(4000, () => go(false));   // never stuck on a slow sheet
  }
  _skipColdOpen() { if (this._cold && this._coldSkippable) this._cold.finish(); }

  // ---- S3/S4: INTRO MYTH via the reusable CardSequence system ----------------
  // Esc full-skips only AFTER the first viewing (S3 spec) — a persisted 'introSeen' flag. First time, you
  // page through with Enter; thereafter Esc jumps straight to waking. Enter always advances one card.
  _playCards(cards, onDone) {
    this._mode = 'cards';
    this._introSkippable = !!store.read('ember:introSeen');
    const hint = this._introSkippable ? 'Enter / E ▸   ·   Esc skip' : 'Enter / E ▸';
    this._clear();   // tear down menu/select; CardSequence owns its own cover+text
    this._cardSeq = new CardSequence(this, cards, { manual: true, hint, onDone: () => {
      store.write('ember:introSeen', '1');
      this._mode = 'done'; if (this._cardSeq) { this._cardSeq.destroy(); this._cardSeq = null; } onDone();
    } });
  }
  _advanceCard() { if (this._cardSeq) this._cardSeq.advance(); }
  _skipCards() { if (this._cardSeq && this._introSkippable) this._cardSeq.skip(); }

  // ---- hand off --------------------------------------------------------------
  // SAVE SLOTS (SAVE-SLOTS-SPEC): the list for Load or New Game, and the start-over confirm
  _buildSlots(forWhat) {
    this._clear(); this._mode = 'slots'; this._slotsFor = forWhat; this._sel = 0;
    const cx = this._W / 2;
    this._made.push(this.add.text(cx, this._H * 0.26, forWhat === 'load' ? 'Load Game' : 'New Game: choose a slot', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#ffcf6a' }).setOrigin(0.5));
    this._slotRows = this._slotList.map((r) => ({ label: r.line, dim: forWhat === 'load' ? (r.empty || r.damaged) : r.damaged }));
    if (forWhat === 'load') { const first = this._slotList.findIndex((r) => !r.empty && !r.damaged); this._sel = Math.max(0, first); }
    else { const free = this._slotList.findIndex((r) => r.empty); this._sel = Math.max(0, free); }
    this._rows = this._slotRows.map((r, i) => { const t = this.add.text(cx, this._H * 0.46 + i * 42, r.label, { fontFamily: 'monospace', fontSize: '20px', color: '#cfc3a8', stroke: '#07060c', strokeThickness: 5 }).setOrigin(0.5); this._made.push(t); return t; });
    this._made.push(this.add.text(cx, this._H - 36, '↑↓ choose · Enter select · Esc back', { fontFamily: 'monospace', fontSize: '12px', color: HINT_COLOUR }).setOrigin(0.5));
    this._render();
  }
  _buildOverwrite(r) {
    this._clear(); this._mode = 'overwrite'; this._sel = 0;   // the default is No
    const cx = this._W / 2, n = SLOTS.indexOf(r.slot) + 1;
    this._made.push(this.add.text(cx, this._H * 0.3, `Start over in Slot ${n}?`, { fontFamily: 'Georgia, serif', fontSize: '28px', color: '#ffcf6a' }).setOrigin(0.5));
    this._made.push(this.add.text(cx, this._H * 0.3 + 40, `${r.line}\nThis erases it.`, { fontFamily: 'monospace', fontSize: '14px', color: '#c98a7a', align: 'center' }).setOrigin(0.5));
    this._slotRows = [{ label: 'No, keep it' }, { label: 'Yes, start over' }];
    this._rows = this._slotRows.map((x, i) => { const t = this.add.text(cx, this._H * 0.56 + i * 42, x.label, { fontFamily: 'monospace', fontSize: '22px', color: '#cfc3a8', stroke: '#07060c', strokeThickness: 5 }).setOrigin(0.5); this._made.push(t); return t; });
    this._render();
  }
  _startGame(fresh) {
    const slot = SLOTS.includes(this._slot) ? this._slot : 'overworld';
    if (fresh) { try { store.remove(slotKey(slot)); } catch (_) {} }   // New Game starts clean → boots child (only THIS slot)
    try { store.write(ACTIVE_SLOT_KEY, slot); } catch (_) {}
    this.registry.set('saveSlot', slot);
    this._stopTitleAudio();   // the Overworld starts its own beds
    this.scene.start('Overworld');
  }

  _clear() { (this._made || []).forEach((o) => { try { o.destroy(); } catch (_) {} }); this._made = []; if (this._preview) { try { this._preview.destroy(); } catch (_) {} this._preview = null; } }
}
