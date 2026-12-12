// BootScene — queue real art (if any) then hand off to the world scene.
import { AUDIO_BEDS } from '../data/audioManifest.js';
import Phaser from 'phaser';
import { AssetLoader } from '../art/AssetLoader.js';

// Real LPC monster spritesheets (OpenGameArt, CC-BY-SA/GPL — see ASSET-LEDGER).
// 64px frames except the man-eater (128px). Each sheet is 4 rows = the 4 LPC
// directions (up/left/down/right, like characters); `cols` = frames per row.
export const MONSTER_SHEETS = [
  { key: 'snake', fw: 64, cols: 7 }, { key: 'bat', fw: 64, cols: 7 }, { key: 'big_worm', fw: 64, cols: 6 },
  { key: 'eyeball', fw: 64, cols: 7 }, { key: 'ghost', fw: 64, cols: 6 }, { key: 'slime', fw: 64, cols: 8 },
  { key: 'pumpking', fw: 64, cols: 6 }, { key: 'man_eater_flower', fw: 128, cols: 6 },
  { key: 'keep_sentinel', fw: 64, cols: 6 }, { key: 'tideward', fw: 64, cols: 6 }, { key: 'feverheart', fw: 64, cols: 6 }, { key: 'warden', fw: 64, cols: 6 }, { key: 'drowned_guardian', fw: 64, cols: 6 },   // boss sheets composited from LPC plate / big_worm (ASSET-LEDGER)
];
// LPC row order (same as the player Character's DIR_ROW): up=0, left=1, down=2, right=3.
const MON_DIR_ROW = { up: 0, left: 1, down: 2, right: 3 };

// Item ids that HAVE an extracted eliza-objects icon (public/art/icons/<id>.png). The SSOT for which buy/sell
// + inventory rows show a picture; everything else falls back to its name. Shared with OverworldScene (ITEM_ICON_SET).
export const ITEM_ICONS = ['bread', 'cheese', 'apple', 'stew', 'meat_pie', 'fish', 'iron_ore', 'bog_iron', 'timber'];

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    this._buildLoadingScreen();
    // Queue every real asset (LPC layer sheets + Kenney tiles/props) through
    // the single manifest path before the world scene starts.
    AssetLoader.queue(this);
    // Combat SFX (Kenney RPG Audio, CC0 — see docs/ASSET-LEDGER.md).
    this.load.audio('sfx_swing', 'audio/swing.ogg');
    this.load.audio('sfx_hit', 'audio/hit.ogg');
    this.load.audio('sfx_charge_impact', 'audio/charge_impact.ogg');
    // UI / feedback SFX (Kenney Interface, CC0) + region AMBIENT beds (OGA CC0) — the slice
    // audio layer ("no action without feedback" + region soundscape). Music beds pending Van.
    this.load.audio('sfx_pickup', 'audio/ui/pickup.wav');
    this.load.audio('sfx_confirm', 'audio/ui/ui_confirm.wav');
    this.load.audio('sfx_select', 'audio/ui/ui_select.wav');
    this.load.audio('sfx_deny', 'audio/ui/ui_deny.wav');
    // Ambient INTERACTION SFX (Kenney RPG Audio, CC0) — doors / coin / chop / knock / footstep (WS3 audio coverage).
    this.load.audio('sfx_door_open', 'audio/sfx/door_open.ogg');
    this.load.audio('sfx_door_close', 'audio/sfx/door_close.ogg');
    this.load.audio('sfx_coin', 'audio/sfx/coin.ogg');
    this.load.audio('sfx_chop', 'audio/sfx/chop.ogg');
    this.load.audio('sfx_knock', 'audio/sfx/knock.ogg');
    this.load.audio('sfx_footstep', 'audio/sfx/footstep.ogg');
    // LOOPED BEDS — only the opening's (boot:true) load here; the rest stream in on demand (src/data/audioManifest.js)
    for (const [k, a] of Object.entries(AUDIO_BEDS)) if (a.boot) this.load.audio(k, a.path);
    for (const m of MONSTER_SHEETS) this.load.spritesheet(`mon_${m.key}`, `art/monsters/${m.key}.png`, { frameWidth: m.fw, frameHeight: m.fw });
    // HENRIETTA — the M2 chase hen ([LPC] Chicken Rework, daneeklu, CC-BY-3.0/GPL — see ASSET-LEDGER).
    // 4 rows = the 4 LPC directions (up/left/down/right), 4 walk frames each (128×128 → 32px frames).
    this.load.spritesheet('hen', 'art/fauna/chicken_walk.png', { frameWidth: 32, frameHeight: 32 });
    // FIRE FX — the eliza campfire (OGA-BY 3.0; scripts/build_fire_fx.py): the festival bonfire + M6's burning roofs.
    this.load.spritesheet('fx_campfire', 'art/fx/campfire.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('fx_flame', 'art/fx/flame.png', { frameWidth: 32, frameHeight: 24 });
    this.load.spritesheet('fx_water', 'art/fx/water_glint.png', { frameWidth: 32, frameHeight: 32 });   // ElizaWy water reflections (OGA-BY 3.0): glints + droplet rings
    // ITEM ICONS — inventory/buy/sell pictures (eliza-objects Small Items, OGA-BY 3.0; scripts/build_item_icons.py).
    // Only the items eliza-objects clearly covers (food + materials); the rest show their name (honest fallback).
    for (const id of ITEM_ICONS) this.load.image(`icon_${id}`, `art/icons/${id}.png`);
    this.load.image('egg', 'art/icons/egg.png');   // M2 collectable ground egg (a physical world object, not a text step)
    // HUD / dialogue frames — Kenney UI Pack Pixel Adventure (CC0; ASSET-LEDGER public/art/ui/). 32px tiles, 9-sliced.
    this.load.image('ui_panel_wood', 'art/ui/panel_wood.png');
    this.load.image('ui_panel_parchment', 'art/ui/panel_parchment.png');
    this.load.image('ui_ring_wood', 'art/ui/ring_wood.png');
    // INTERIOR KIT — plank floors, plaster wall faces, wainscot, windows (ElizaWy LPC structure, OGA-BY 3.0;
    // baked by scripts/build_interior_kit.py; ledger public/art/interior/). Used by OverworldScene._buildRoom.
    for (const f of ['dark', 'mid', 'warm', 'light', 'pale']) this.load.image(`int_floor_${f}`, `art/interior/floor_wood_${f}.png`);
    for (const w of ['cream', 'slate', 'tan', 'brown']) this.load.image(`int_wall_${w}`, `art/interior/wall_${w}.png`);
    for (const pn of ['dark', 'cream']) this.load.image(`int_panel_${pn}`, `art/interior/panel_${pn}.png`);
    this.load.image('int_window', 'art/interior/window_arch.png');
  }

  // LOADING SCREEN — the first thing a player sees (RELEASE-PLAN-45 step 1). Without it the canvas sat blank for
  // 5-10 s and read as broken. Title + an ember-coloured progress bar + the file being fetched; recentres on resize.
  _buildLoadingScreen() {
    const g = this.add.graphics();
    const title = this.add.text(0, 0, 'EMBERFALL', { fontFamily: 'Georgia, serif', fontSize: '34px', color: '#f2c46d' }).setOrigin(0.5);
    const status = this.add.text(0, 0, 'Kindling…', { fontFamily: 'monospace', fontSize: '10px', color: '#8a7f6a' }).setOrigin(0.5);
    let progress = 0;
    const draw = () => {
      const { width: w, height: h } = this.scale; const bw = Math.min(320, w * 0.6), bx = (w - bw) / 2, by = h * 0.58;
      title.setPosition(w / 2, h * 0.42); status.setPosition(w / 2, by + 18);
      g.clear();
      g.fillStyle(0x0b0a10, 1).fillRect(0, 0, w, h);
      g.fillStyle(0x2a2230, 1).fillRect(bx, by, bw, 4);
      g.fillStyle(0xf2a24d, 1).fillRect(bx, by, Math.max(2, bw * progress), 4);
      g.fillStyle(0xffe3a8, 0.9).fillRect(bx + Math.max(0, bw * progress - 2), by - 1, 2, 6);   // the ember tip
    };
    draw();
    this.load.on('progress', (p) => { progress = p; draw(); });
    this.load.on('fileprogress', (f) => status.setText(String(f.key || '').replace(/[_-]/g, ' ')));
    this.load.once('complete', () => status.setText(''));
    this.scale.on('resize', draw);
    this.events.once('shutdown', () => this.scale.off('resize', draw));
  }

  create() {
    // 4 DIRECTIONAL anims per monster (one per LPC row) so creatures turn to face
    // their movement/target, like the player. Each = the first 4 frames of its row.
    for (const m of MONSTER_SHEETS) {
      for (const [dir, row] of Object.entries(MON_DIR_ROW)) {
        const key = `mon_${m.key}_${dir}`;
        if (this.anims.exists(key)) continue;
        const frames = [0, 1, 2, 3].map((i) => row * m.cols + i);
        this.anims.create({ key, frames: this.anims.generateFrameNumbers(`mon_${m.key}`, { frames }), frameRate: 6, repeat: -1 });
      }
    }
    // Henrietta's 4 directional walk anims (row = direction, 4 frames each) + a slow idle peck (down row).
    for (const [dir, row] of Object.entries(MON_DIR_ROW)) {
      if (!this.anims.exists(`hen_${dir}`)) this.anims.create({ key: `hen_${dir}`, frames: this.anims.generateFrameNumbers('hen', { frames: [0, 1, 2, 3].map((i) => row * 4 + i) }), frameRate: 9, repeat: -1 });
    }
    if (!this.anims.exists('campfire_burn')) this.anims.create({ key: 'campfire_burn', frames: this.anims.generateFrameNumbers('fx_campfire', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    if (!this.anims.exists('water_glint')) {   // the water shimmer (interior pools): two glint rows + a droplet ring, each with a rest between plays
      this.anims.create({ key: 'water_glint', frames: this.anims.generateFrameNumbers('fx_water', { start: 0, end: 3 }), frameRate: 5, repeat: -1, repeatDelay: 900 });
      this.anims.create({ key: 'water_glint_s', frames: this.anims.generateFrameNumbers('fx_water', { start: 4, end: 7 }), frameRate: 5, repeat: -1, repeatDelay: 1300 });
      this.anims.create({ key: 'water_drop', frames: this.anims.generateFrameNumbers('fx_water', { start: 8, end: 11 }), frameRate: 7, repeat: -1, repeatDelay: 2800 });
    }
    if (!this.anims.exists('flame_burn')) this.anims.create({ key: 'flame_burn', frames: this.anims.generateFrameNumbers('fx_flame', { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
    if (!this.anims.exists('hen_peck')) this.anims.create({ key: 'hen_peck', frames: this.anims.generateFrameNumbers('hen', { frames: [8, 9] }), frameRate: 3, repeat: -1 });   // down-row, slow
    // Boot into the SEAMLESS OVERWORLD (world-migration): a fresh, normal session
    // starts IN the one continuous world — you walk out of Greenhollow westward through
    // the green belt into Ashen Marsh with no wall, no console command. The discrete
    // GreenhollowScene/MarshScene/PeaksScene stay registered as a FALLBACK (reachable
    // via scene.start in dev); HUD/dialogue polish on the overworld is the next pass.
    this.scene.start('Title');   // game-start shell (title → char-select → intro → Overworld)
  }
}
