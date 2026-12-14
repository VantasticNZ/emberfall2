// =============================================================================
// SCENE: OverworldScene — the seamless world (world-migration PHASE 1 foundation +
// PHASE 2 first region). ONE world-coordinate space; terrain/green-belt streams
// per-chunk (Phase 1); SETTLEMENTS load as cohesive REGION units when the player
// enters their world-coord bounds (Phase 2 — Greenhollow first). Real systems
// (Karma/Quest/Time/Inventory/Social/Dialogue/NpcLife/Interaction) live at scene
// level and compose into the SaveManager via link(); container deltas + position
// round-trip and survive region unload/reload.
//
// PHASE 2 = FUNCTION FIRST: Greenhollow PLAYS on the overworld (cast/quests/social/
// chests/safe-zone/schedules/save) — the gold-standard Part 2.6 art re-polish is a
// SEPARATE following session (terrain autotiler/depth-band/HUD polish are deferred;
// expect it rougher than discrete-v3). Additive: discrete RegionScenes still run via
// M/N/G as the never-regress fallback. Start via scene.start('Overworld').
// =============================================================================

import { AUDIO_BEDS } from '../data/audioManifest.js';
import Phaser from 'phaser';
import { Character } from '../systems/Character.js';
import { Cutscene } from '../systems/Cutscene.js';
import { CUTSCENES } from '../data/cutscenes.js';
import { CreditsRoll } from '../systems/CreditsRoll.js';
import { creditRows } from '../data/credits.js';
import { pieceInChest, HEART_PIECES, PIECES_PER_HEART, heartMapSpots } from '../data/hearts.js';
import { progressOf } from '../data/progress.js';
import { weatherAt } from '../data/weather.js';
import { applySavedMods } from '../systems/settingsStore.js';
import { WeatherLayer } from '../systems/WeatherLayer.js';
import { CardSequence } from '../systems/CardSequence.js';
import { Movement } from '../systems/Movement.js';
import { DepthSort, DEPTH } from '../systems/DepthSort.js';
import { Collision } from '../systems/Collision.js';
import { SaveManager } from '../systems/SaveManager.js';
import { defaultStorage, memoryStorage } from '../systems/storage.js';
import { SLOTS, ACTIVE_SLOT_KEY, presetKey } from '../systems/saveSlots.js';
import { KarmaEngine } from '../systems/Karma.js';
import { QuestEngine } from '../systems/QuestEngine.js';
import { TimeOfDay } from '../systems/TimeOfDay.js';
import { Inventory } from '../systems/Inventory.js';
import { NpcLife } from '../systems/NpcLife.js';
import { Interaction } from '../systems/Interaction.js';
import { PuzzleSet } from '../systems/Puzzle.js';
import { placeName } from '../data/placeNames.js';   // player-facing place names for the area banner
import { ITEM_ICONS } from './BootScene.js';   // item ids with an eliza-objects icon (buy/sell + inventory pictures)
const ITEM_ICON_SET = new Set(ITEM_ICONS);
const itemIconKey = (id) => (ITEM_ICON_SET.has(id) ? `icon_${id}` : null);   // texture key or null (name fallback)
import { buildingDoorTrigger, doorTriggerAt, DOOR_PX } from '../systems/doorTrigger.js';
import { stageAt, travelProgress } from '../systems/repairPacing.js';
import { stepObjective, objectiveSatisfied, objectiveArrowTarget } from '../systems/questObjective.js';
import { searchContainer, cutObject, pushBlock, grantLoot, rollLoot, enterGate } from '../systems/Interactables.js';
import { monsterLootFor, TOUGH_ROLLS } from '../data/loot.js';
import { theftEcho, landlordMood, landlordEcho } from '../data/echoes.js';
import { ixClass, isSolid } from '../data/interactionClasses.js';
import { Dialogue } from '../systems/Dialogue.js';
import { Social } from '../systems/Social.js';
import { EnemyController } from '../systems/EnemyController.js';
import { PlayerCombat } from '../systems/Combat.js';
import { ModifierRegistry } from '../systems/Modifiers.js';
import { COMBAT, INTERACTION_RADIUS, GUARD_HEARING, GUARD, REPAIR, DOOR, RECOVERY, CONSCIENCE_UNLOCK_TAKES, WITNESS_TILES, CHILD_LEASH_MARGIN, REGION_LOAD_MARGIN, REGION_KEEP_EXTRA, REGION_LIVE_MAX, CORNER_SLIDE_PX } from '../constants/standards.js';
import { DAY_LENGTH, RATE, timeLabel, lightAt, sleepyLine, DAYLIGHT_EASE_S } from '../data/time.js';
import { bindings } from '../constants/controls.js';
import { AssetLoader } from '../art/AssetLoader.js';
import { PROPS, PARTS, DIR_ROW, ANIMS, EXPRESSIONS, EXPR_COLS, EXPR_ROW, FRAME, solidBox, CHAR_FOOTPRINT } from '../data/assets.js';
import { TERRAIN } from '../data/terrainTiles.js';
import { GREENHOLLOW_CHILDHOOD, GREENHOLLOW_SLICE, GREENHOLLOW_SIDE, ASHEN_MARSH, ASHEN_MARSH_SIDE, SUNDERED_PEAKS as PEAKS_QUESTS, SUNDERED_PEAKS_SIDE, TIDEWRECK_COAST, TIDEWRECK_COAST_SIDE, EMBERWOOD as EMBERWOOD_QUESTS, EMBERWOOD_SIDE, SPIRE as SPIRE_QUESTS, CAMEOS, epilogueCards } from '../data/quests/index.js';
import { ENDING_SCENES } from '../data/quests/spire.js';
import { TILE, CHUNK_PX, WORLD_CHUNKS, WORLD_PX, chunkContent, groundTintAt, GREENHOLLOW, ASHEN_MARSH as MARSH_REGION, REGIONS, regionAt, inGreenhollow, inMarsh } from '../data/worldmap.js';
import { item as itemDef } from '../data/items/index.js';
import { buildingDeed, BUILDING_DEEDS, HOME_SELL_PCT, RENT_LEVELS } from '../data/buildingDeeds.js';
import { shop as shopDef, buyPrice, sellPrice, availableStock, doJob, learnBook, isOpen as shopIsOpen } from '../systems/Economy.js';
import { JOBS } from '../data/economy.js';
import { WorkGame } from '../systems/WorkGame.js';
import { gearStats, attackDamage, damageTaken, shieldBlock, lifestealHeal, recoveryRule } from '../systems/Gear.js';
import { LEGENDARIES } from '../data/legendaries.js';   // GEAR-SPEC: equipment reaches combat
import { ShopStock } from '../systems/ShopStock.js';
import { ENTRANCES } from '../data/entrances.js';
import { generateDungeon, generateCave } from '../data/gen/index.js';

const FACE_VEC = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const ITEM_ROWS = 9;   // visible item rows in the Items tab (the last rows of the 11-row pool host the action list)

const LOAD_RING = 2, UNLOAD_RING = 3;
const WORLD_ZOOM = 1.25;          // the open-world camera zoom
// INTERIOR ZOOM = FIT-TO-ROOM, CAPPED (Van 2026-06-15): the zoom that fits the WHOLE room footprint inside the
// HUD-safe play area (contain, not cover), then clamped. A SMALL room hits the MAX (cozy closeness); a LARGE room
// pulls back to the fit zoom so the whole room is visible — never cropped, nothing important behind the HUD. The
// MIN stops a huge room going tiny (in trade, a room too big to fit even at MIN pans+clamps at the walls).
const INTERIOR_ZOOM_MAX = 2.0;    // cozy cap — small rooms sit here
const INTERIOR_ZOOM_MIN = 1.25;   // floor — a big room never shrinks past this (matches the open-world zoom)
const CUT_REGROW_MS = 180000;   // a cut bush regrows only after you LEAVE the area + ~3 min (anti-farm)
// HUD SAFE-AREA LAYOUT LAW (systemic, not one-off) — the screen-space HUD lives in fixed bands: the stats panel
// top-left + minimap/quests top-right (TOP band, RIGHT margin) and the controls help bar at the very BOTTOM.
// Interiors INSET the world viewport into the area these bands leave free, so the HUD never overlaps the room
// (the room frames inside; the dark border carries the HUD). The layout gate asserts these bands stay clear.
const HUD_SAFE = { top: 66, right: 0, bottom: 0 };
const ROOM_WALL_PX = 48;   // a built room's back wall rises this far ABOVE its top tile row (camera reveals it)   // RELEASE-PLAN-45: compact HUD → rooms frame under a slim top band
// PAPER-DOLL (Gear & Stats) — the doll canvas is sized to the 128px weapon frame so a held sword draws uncropped
// (the body is 64px; the weapon/swing frame is 128px, sharing the same centre as the in-world rig). The weapon +
// shield art lives ONLY in the slash (__attack) sheet — no idle/held frame — so when gear is worn the whole doll
// is rendered at one attack column (the HELD pose), which is the only way the weapon aligns with the hand.
const DOLL_SIZE = 128;        // doll render-texture px (fits the 128px weapon frame uncropped)
const DOLL_HELD_COL = 0;      // [PLAY-JUDGED] the __attack column used as the static HELD pose (ready stance)
import { HERO } from '../data/hero.js';
import { adultParts, lookFromChild, DEFAULT_LOOK, STYLISTS } from '../data/look.js';   // WARDROBE-SPEC
import { standingMult, standingLines, tierOf, placeOf, PRICE_FLOOR, SHIFT_STANDING, effectivePoints, fadeStanding, journalReputation, PLACE_NAMES } from '../data/standing.js';   // the grown look (shared with the title's cold open)
// The protagonist as a CHILD — fully-clothed child body (shirt+pants+shoes), child head (face baked, no adult
// brows), and SEATED child hair (oy-offset so it sits on the smaller child skull). L1: complete, matched.
const HERO_CHILD = ['child_body_blue', 'child_head', 'child_hair_natural'];
// S2: the child appearance the player picked at the title's character-select. Stored as the FULL parts list
// pipe-joined (e.g. "child_body_blue|child_head|child_hair_natural"), so monster/accessory presets carry their
// own head + hair. Falls back to the default child set. Always a COMPLETE matched child set (L1).
function heroChild(store, slot = 'overworld') {   // SAVE-SLOTS-SPEC: the look is kept per slot (Slot 1 = the old key)
  try {
    const raw = (store && store.read(presetKey(slot))) || '';
    const parts = raw.split('|').filter(Boolean);
    if (parts.length) return parts;
  } catch (_) {}
  return HERO_CHILD;
}
const CHILD_WAKE = { ...GREENHOLLOW.player };   // where a fresh child wakes — set to Mara's cottage interior in sys 2
const cidOf = (x, y) => [Math.floor(x / CHUNK_PX), Math.floor(y / CHUNK_PX)];

export class OverworldScene extends Phaser.Scene {
  constructor() { super('Overworld'); }

  create() {
    this._kicks = {};   // a scene restart kills pending timers; never leave an auto-start retry latched
    this.time.addEvent({ delay: 450, loop: true, callback: () => this._refreshQuestMarks() });   // quest markers (A9)
    // AUTOSAVE (BUILD-RULES I14): progress was only written at a few beats (time skip, a paused conversation, F5), so
    // closing the tab after a quest lost it. Save every 20s (never mid-transition / mid-time-skip) + when the page hides.
    this.time.addEvent({ delay: 20000, loop: true, callback: () => { if (!this._timeSkipping && !this._areaT && this.player && this.saveGame) this.saveGame(); } });
    const onHide = () => { try { if (!this._timeSkipping && this.player && this.saveGame) this.saveGame(); } catch (e) { /* never block unload */ } };
    window.addEventListener('pagehide', onHide); document.addEventListener('visibilitychange', onHide);
    this.events.once('shutdown', () => { window.removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onHide); });
    DepthSort.reset(); Interaction.reset();
    AssetLoader.build(this);   // register the per-facing walk/idle anims (same path RegionScene uses) —
                               // WITHOUT this, Characters can't turn (stuck on spritesheet frame 0 = facing up)
    this.cameras.main.setBackgroundColor('#243a2a');
    this.physics.world.setBounds(0, 0, WORLD_PX, WORLD_PX);

    this.chunks = new Map(); this.pool = []; this.loadQueue = []; this._lastChunk = null;
    this.solids = this.physics.add.staticGroup();
    this._orbTex();
    this._buildSystems();

    // SAVE: restore world-position if present, else spawn in Greenhollow.
    this.shopStock = new ShopStock();   // shops-v2: limited/replenishing per-item quantities (persisted)
    // SAVE SLOTS (SAVE-SLOTS-SPEC): the Title hands over the slot; a reload resumes the last one; Slot 1 = 'overworld'
    { const want = (this.registry && this.registry.get('saveSlot')) || (() => { try { return defaultStorage().read(ACTIVE_SLOT_KEY); } catch (_) { return null; } })();
      this._slot = SLOTS.includes(want) ? want : 'overworld'; }
    this.save = new SaveManager({ slot: this._slot, storage: defaultStorage() })
      .link('karma', this.karma).link('inv', this.inv).link('quests', this.quests).link('time', this.tod)
      .link('shopstock', this.shopStock);
    const hadSave = this.save.load();
    this._playSec = +((this.save.state.systems.meta || {}).playSec) || 0;   // play time, kept per slot
    this._lastDone = (hadSave && this.save.state.lastDone) || null;
    { const law = (hadSave && this.save.state.systems?.law) || {}; this._fineOwed = law.owed | 0; this._fineReason = law.reason || null; this._offenseCount = law.offenses | 0; }   // an owed fine survives a reload (else steal-seen + reload = free)   // AFTER the load (read before it, it was always null): 'Next' still follows the story after a reload
    // WORLD-VERSION guard: a save from an OLD world layout has a stale position → spawn at Greenhollow
    // (its progress is kept; only the coords are reset). Prevents loading into a void / old-world spot.
    // AGE-STATE (sys 1) — child vs adult is DERIVED from the `time_skip` deed (recorded at the end of M6),
    // so it persists with the save automatically. A FRESH game (no time_skip) boots a CHILD; after the
    // childhood arc burns + the time-skip, the same save reads ADULT. Gates quests/items/doors/combat below.
    this.isChild = !this.karma.hasDeed('time_skip');
    // TRANSITION (sys 4) — when M6 records `time_skip` (the village burns, the child flees), the childhood ENDS:
    // a held "Ten winters gone" beat, then the child becomes the adult and returns to a changed Greenhollow.
    this.karma.onDeed((id) => { if (id === 'time_skip' && this.isChild && !this._timeSkipping) this._doTimeSkip(); });
    this.tod.onDayChange((d, prev) => this._payRent(Math.max(0, d - prev)));   // PROPERTY: rent per day passed
    // THE STANDING CARD (SPEC-OWNERSHIP-AND-PROPERTY §2.2): the first time your morality or purity moves, a one-time
    // note says what the two meters are + where to read them — shown when the moment's dialogue ends, then never again.
    { const k0 = { m: this.karma.get('morality'), p: this.karma.get('purity') };
      this.karma.onDeed(() => { const sy = this.save.state.systems || (this.save.state.systems = {});
        if (!sy.standingCard && (this.karma.get('morality') !== k0.m || this.karma.get('purity') !== k0.p)) this._standingCardDue = true; }); }
    // SPAWN: a fresh CHILD wakes in Mara's cottage (sys 2); an adult / a save with a position uses it.
    const childSpawn = CHILD_WAKE;   // Mara's cottage interior spawn (sys 2)
    // a saved spot must be a real place: finite + inside the world's playable band (the world's corner (0,0) was a
    // corrupt NaN save that loaded into no region — a blank, stuck game). Otherwise the default spawn, progress kept.
    const sp = this.save.getPosition(), inWorld = (v) => Number.isFinite(v) && v >= CHUNK_PX && v <= WORLD_PX - CHUNK_PX;
    const start = (hadSave && !this.save.worldReset && inWorld(sp.x) && inWorld(sp.y)) ? sp
      : (this.isChild ? { x: childSpawn.x, y: childSpawn.y } : { ...GREENHOLLOW.player });
    if (this.save.worldReset) this._worldResetNotice = true;
    if (!hadSave && this.isChild) { this._bootChild = true; }   // a fresh child game → load the cottage interior on create

    const childParts = this.isChild ? heroChild(defaultStorage(), this._slot) : adultParts(this._lookNow()).filter((p) => !(PARTS[p] && PARTS[p].lazy));   // the grown look (WARDROBE-SPEC §4); the lazy cut is worn once loaded
    this._playerParts = childParts;   // remembered for the Gear & Stats paper-doll (same forge rig the world uses)
    this.player = new Character(this, start.x, start.y, { parts: childParts, facing: 'down', speed: this.isChild ? 130 : 150 });
    this.player.isAdult = !this.isChild; this.player.isMinor = this.isChild;
    if (!this.isChild) this._wearLook();   // put on the saved cut (loads it on demand)
    if (!this.isChild) this._wearWeapon();   // a CHILD carries no weapon
    this._syncArmourVisual();   // worn armour on load (age-gate); the adult swings a visible sword
    // y-sort the hero by its FEET LINE (the collision base = body bottom), so it sorts against
    // buildings/rocks/trees by where it meets the ground — the SAME anchor the pixel-truth collider
    // uses. (Was 18 = ~12px above the feet → the hero drew UNDER a building it stood in FRONT of.)
    this.add.existing(this.player); DepthSort.track(this.player, this.player.body.offset.y + this.player.body.height);
    this._scaleHead(this.player);   // BIG-HEAD modifier (item 1) applies to the hero too
    this.physics.add.collider(this.player, this.solids);
    // NPC SOLIDITY (town-feel item 1) — the player collides with townsfolk (no walk-through) and NPCs
    // separate from each other (no stacking). Dynamic bodies kept NON-pushable so a bump never shoves them
    // across the plaza; ghost:true NPCs stay exempt (out of the group). No pathfinding — Arcade overlap
    // resolution is the whole mechanism (conservative). The group's membership updates as regions stream.
    this.npcSolids = this.physics.add.group();
    this.physics.add.collider(this.player, this.npcSolids);
    // NPC↔NPC: both bodies are non-pushable (so the player can't shove them), and Arcade never separates two
    // non-pushables — they stacked (Van 2026-12-11 "npcs stand over each other"). A SOFT separation instead:
    // each overlapping pair is eased apart along the shallower axis, half each. NPCs also collide with the
    // static solids (walls, furniture, buildings) — before, they walked straight through them.
    this.physics.add.overlap(this.npcSolids, this.npcSolids, (a, b) => {
      if (a === b) return; const A = a.body, B = b.body;
      const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left), oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
      if (ox <= 0 || oy <= 0) return;
      if (ox < oy) { const d = (A.center.x < B.center.x ? -1 : 1) * Math.min(ox / 2 + 0.5, 2); a.x += d; b.x -= d; }
      else { const d = (A.center.y < B.center.y ? -1 : 1) * Math.min(oy / 2 + 0.5, 2); a.y += d; b.y -= d; }
    });
    this.physics.add.collider(this.npcSolids, this.solids);
    this.combat = new EnemyController(this, { solids: this.solids, onPlayerHit: (dmg, info) => this._onPlayerHit(dmg, info), onPlayerRecoil: (dmg) => this._onPlayerRecoil(dmg),
      onBossPhase: (e, line) => this._onBossPhase(e, line) });
    this._buildCombatUI();
    this._blockArcG = this.add.graphics().setDepth(DEPTH.OVERLAY);

    this.cameras.main.setBounds(0, 0, WORLD_PX, WORLD_PX);
    // CLOSER 1.25 WORLD ZOOM (matches the discrete RegionScene). The HUD can't ride the
    // main camera at >1.0 (scrollFactor-0 objects get zoom-scaled about the camera midpoint
    // = the old "moving funny" drift), so a dedicated uiCamera at zoom 1 renders the HUD and
    // the main camera ignores it (see _setupUICamera). _reconcileCameras keeps every STREAMED
    // world object off the uiCamera so nothing leaks over the HUD.
    this.cameras.main.setZoom(WORLD_ZOOM);   // closer world zoom; the HUD rides a separate zoom-1 uiCamera (see _setupUICamera)
    this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
    this.cameras.main.setDeadzone(160, 110);

    this.region = null;           // PRIMARY region (player's current), or null = belt
    this._activeRegions = [];     // ALL loaded regions near the player (both-regions border loader)
    this._dlg = null; this._selOpt = 0; this._activeQuest = null;
    this._buildDialogueUI();
    this._buildInput();

    this.auto = false; this._autoT = 0; this._lastSaveMs = 0; this._lastLoadMs = 0; this._resetPerf();
    this._buildWorldHud();
    this._helpText = this.add.text(8, this.scale.height - 18, 'WASD move · Shift run · E talk · J attack · Space dodge · C block · M map · T quest note · H hide HUD · Esc menu · F1 show this', { fontFamily: 'monospace', fontSize: '10px', color: '#9fb89a', backgroundColor: '#000a', padding: { x: 4, y: 2 } }).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 10);   // ALWAYS at the very bottom (anchored to viewport height; reflowed on resize) — never mid-screen
    // RELEASE-PLAN-45: the controls strip is a first-minute aid, not permanent chrome — it fades after 25 s and
    // F1 brings it back for 8 s (the full list also lives in the Esc menu's controls/options).
    this._helpFade = () => { if (this._helpText) this.tweens.add({ targets: this._helpText, alpha: 0, duration: 1200 }); };
    this._helpTimer = this.time.delayedCall(25000, this._helpFade);
    this.input.keyboard.on('keydown-F1', (e) => { if (e && e.preventDefault) e.preventDefault(); if (!this._helpText) return; this.tweens.killTweensOf(this._helpText); this._helpText.setAlpha(1); if (this._helpTimer) this._helpTimer.remove(); this._helpTimer = this.time.delayedCall(8000, this._helpFade); });

    this._restream(true);
    this._maybeToggleRegion(true);
    this._setupUICamera();   // isolate the HUD onto its own zoom-1 camera so the world can zoom past 1.0
    this._buildAtmosphere();   // vignette + drifting motes + hearth glow (RELEASE-PLAN-45 step 5)
    this._reconcileCameras();
    // SAVE-LOAD INTO AN INTERIOR — a save made inside a building loads the player at an interior position;
    // flag _inInterior so the room isolates + apply the enclosed view + camera clamp (else other rooms leak
    // into the black AND the camera shows void past the walls). The _bootChild path enters via _enterArea below.
    if (!this._bootChild && this.region && this.region.interior) {
      this._inInterior = true;
      // ...and the WAY BACK OUT (BUILD-RULES I14): the saved return stack, else derived from the door into this room
      const sv = this.save.getArea && this.save.getArea().interior;
      const okStep = (r) => r && Number.isFinite(r.x) && Number.isFinite(r.y) && r.x >= CHUNK_PX && r.y >= CHUNK_PX && r.x <= WORLD_PX - CHUNK_PX && r.y <= WORLD_PX - CHUNK_PX;
      this._areaStack = (sv && Array.isArray(sv.stack) && sv.stack.length && sv.stack.every(okStep)) ? sv.stack.map((r) => ({ ...r })) : this._deriveAreaStack(this.region.key);   // a corrupt step (off-world) → re-derive the way out
      this._maybeToggleRegion(true);   // re-run so interior isolation restricts to this one room
      this._setInteriorView(true);
      this._questsOnEnter();           // loaded inside a quest's place: (re)start it if it has nothing to resume
    }
    // CHILDHOOD OPENING (sys 2) — a fresh CHILD game WAKES inside Mara's cottage; the door steps out to GH.
    if (this._bootChild) { const bx = this.player.x, by = this.player.y;
      // FIRST IMPRESSION (audit 2026-12-13): the boot timer fires only after Greenhollow has drawn, so a new player saw
      // the square for a beat and was then cut into the cottage. Hold the world camera on black from the first frame;
      // the cottage entry's own fade-in is the first thing shown (the HUD camera is separate and unaffected).
      this.cameras.main.fadeEffect.start(true, 1, 0, 0, 0, true);
      this._bootPending = true;   // ...and no walking in the black: a key held at load used to walk you out of range and skip waking in the cottage
      this.time.delayedCall(120, () => {
      this._bootPending = false;
      // only if nothing has moved the player since boot (a late timer must never yank you back into the cottage from
      // wherever you have gone — the runtime harness caught it firing at the Spire)
      if (this._inInterior || Math.hypot(this.player.x - bx, this.player.y - by) > TILE * 2) { this.cameras.main.fadeIn(240, 0, 0, 0); return; }
      // L3 — enter the cottage FROM its building door tile, so stepping back OUT lands at the cottage exterior
      // (not the boot spawn). The door system carved the threshold; stand the return there.
      const d = (this._buildingDoors || []).find((x) => x.to === 'mara_cottage');
      const ret = d ? { x: d.dcx, y: d.landY } : null;   // the ONE landing rule (right at the door, feet just past the walk-in zone)
      if (ret) { this.player.x = ret.x; this.player.y = ret.y; this.player.body.reset(ret.x, ret.y); }
      this._enterArea('mara_cottage', ret); this._objOn = true;
      // L4 — the cottage door stays shut until you've spoken with Mara (M1 engaged: no longer just 'available').
      this._exitBlock = { region: 'mara_cottage', msg: 'Mara is calling you — see what she wants first.', done: () => this.quests.status('M1') !== 'available' };
    }); }
    this.perf = () => ({ fps: Math.round(this.game.loop.actualFps), avgMs: +this._avg().toFixed(2), maxMs: +this._maxMs.toFixed(2), loaded: this.chunks.size, region: this.region ? this.region.key : null, npcs: this.npcLife.movers.length, saveMs: +this._lastSaveMs.toFixed(2), loadMs: +this._lastLoadMs.toFixed(2), pos: { x: this.player.x | 0, y: this.player.y | 0 }, gold: this.inv.gold });
  }

  // ---- systems (the real, region-agnostic engines; composed once) ------------
  _buildSystems() {
    const storage = memoryStorage();   // per-session; the SaveManager owns durable composition via link()
    this.karma = new KarmaEngine({ storage });
    this.quests = new QuestEngine({ karma: this.karma, storage, quests: [...GREENHOLLOW_CHILDHOOD, ...GREENHOLLOW_SLICE, ...GREENHOLLOW_SIDE, ...ASHEN_MARSH, ...ASHEN_MARSH_SIDE, ...PEAKS_QUESTS, ...SUNDERED_PEAKS_SIDE, ...TIDEWRECK_COAST, ...TIDEWRECK_COAST_SIDE, ...EMBERWOOD_QUESTS, ...EMBERWOOD_SIDE, ...SPIRE_QUESTS, ...CAMEOS] });   // the Spire (M17-M20, the endgame) — was never loaded: unreachable
    this.quests.onChoice((qid, c) => this._onChoiceMade(qid, c));   // CHOICE-WEIGHT: every choice pays its gain + its price
    this.tod = new TimeOfDay({ storage });
    // the engine's day/night axis (requires.phase): it was never given the clock, so night-only quests (NIGHT1) could never open
    this.quests.time = this.tod; this.quests._offTime = this.tod.onPhaseChange(() => this.quests.refresh());
    this.inv = new Inventory({ storage });
    this.inv.hp = this.inv.stats().maxHp;
    // (the iron shield is granted at the adult return — _doTimeSkip — not to a fresh CHILD; player-pass 2026-12-11)
    this.player_isAdult = true;
    this.pc = new PlayerCombat();
    this.mods = new ModifierRegistry(undefined, { dev: false }); applySavedMods(this.mods);   // for the Options menu (audio/modifier toggles)
    this.npcLife = new NpcLife(this);
    // combat runtime state (live only in a non-safe region; Greenhollow is safe)
    this.combat = null; this._bossActive = false; this.boss = null;
    this._hitFreeze = 0; this._atkReady = 0; this._atkBuffered = 0; this._playerFlash = 0; this._inputDir = { dx: 0, dy: 0 };
    // DEMO seed (mirror discrete Greenhollow): hub side quests available now.
    for (const id of ['SG1', 'SG2', 'SG3', 'SG4']) { this.quests.unlocked.add(id); if (this.quests.state[id]) this.quests.state[id] = 'available'; }
    this._faces = {};
    for (const R of REGIONS) for (const n of R.npcs) this._faces[n.name] = { parts: n.parts, expression: n.expression || 'neutral' };
  }

  _orbTex() { if (this.textures.exists('ow_orb')) return; const g = this.make.graphics({ add: false }); g.fillStyle(0xffe66d, 1).fillCircle(8, 8, 7).lineStyle(2, 0x7a5c00, 1).strokeCircle(8, 8, 7); g.generateTexture('ow_orb', 16, 16); g.destroy(); }
  _resetPerf() { this._ring = new Array(120).fill(16.7); this._ri = 0; this._maxMs = 0; }
  _avg() { let s = 0; for (const v of this._ring) s += v; return s / this._ring.length; }

  // ===========================================================================
  // REGION (settlement) load/unload — a cohesive unit by world-coord proximity
  // ===========================================================================
  // BOTH-REGIONS-NEAR-BORDER LOADER (border-pop fix): load EVERY region within the
  // load margin (not one-at-a-time), so near a border BOTH region interiors render —
  // you no longer see into the next region's empty footprint. `this.region` = the
  // PRIMARY region (the one the player is inside, or null in the belt) for safe-zone /
  // combat / interaction decisions; `_activeRegions` = the full loaded set (visuals +
  // NPCs + combat). On any change to that set, rebuild (cheap; only at border crossings).
  // STREAMING RANGE (world-scale phase 1, measured 2026-12-13): a region loads when it overlaps a box round the player
  // the size of the SCREEN plus REGION_LOAD_MARGIN. It was a 1024 px radius against a ~512 x 288 px half-screen, so
  // Greenhollow's west side built five regions (the Peaks alone up to 9 s in a real browser). Regions already loaded
  // keep a wider box (hysteresis) so a region does not flicker in and out at the line.
  _regionsInRange() {
    const px = this.player.x, py = this.player.y, cur = this._regionTarget || this._activeRegions || [];
    const hw = this.scale.width / WORLD_ZOOM / 2, hh = this.scale.height / WORLD_ZOOM / 2;
    return REGIONS.filter((R) => {
      const b = R.bounds, m = REGION_LOAD_MARGIN + (cur.includes(R) ? REGION_KEEP_EXTRA : 0);
      return b.x < px + hw + m && b.x + b.w > px - hw - m && b.y < py + hh + m && b.y + b.h > py - hh - m;
    });
  }
  _maybeToggleRegion(immediate = false, primaryOnly = false) {
    let inRange = this._regionsInRange();
    // INTERIOR ISOLATION — inside a building, render ONLY the active interior (its bounds). The interiors
    // share a far-band, so proximity would stream several at once → you'd SEE other rooms in the black.
    if (this._inInterior) {
      const here = REGIONS.find((R) => R.interior && this.player.x >= R.bounds.x && this.player.x < R.bounds.x + R.bounds.w && this.player.y >= R.bounds.y && this.player.y < R.bounds.y + R.bounds.h);
      inRange = here ? [here] : inRange.filter((R) => R.interior);
    } else if (primaryOnly) {
      // SNAPPY TRANSITION (door speed) — a building exit rebuilds the whole overworld synchronously; building
      // ALL in-range regions at once is the ~250ms hitch (terrain autotiling × 5-6 regions). Build ONLY the
      // region the player LANDS in; the infinite-world chunk floor (_restream) backs the background so there are
      // no gaps, and the neighbour regions stream in on the first chunk-cross (normal amortized streaming).
      const prim = regionAt(this.player.x, this.player.y);
      if (prim && inRange.includes(prim)) inRange = [prim];
    }
    const cur = this._regionTarget || this._activeRegions || [];
    const same = inRange.length === cur.length && inRange.every((R) => cur.includes(R));
    // GROW, DON'T REBUILD (Van 2026-12-14: NPCs flashed and snapped back to their spawns as he walked about). Walking
    // outdoors, a neighbour coming into range is ADDED (staged) and one leaving range STAYS loaded, so the regions
    // you are in are never torn down and rebuilt: NPCs keep walking, enemies keep their place. A full rebuild happens
    // only on a teleport / door / interior change, or when too many regions would be live (REGION_LIVE_MAX).
    const added = inRange.filter((R) => !cur.includes(R));
    const walking = !same && !immediate && !primaryOnly && !this._inInterior && (this._activeRegions || []).length > 0 && cur.every((R) => !R.interior) && added.every((R) => !R.interior);
    if (walking && cur.length + added.length <= REGION_LIVE_MAX) {
      for (const R of added) if (!this._pendingRegions.includes(R)) this._pendingRegions.push(R);
      if (added.length) this._regionTarget = cur.concat(added);
    } else if (!same) {
      // STAGED BUILD: a walking crossing builds the region you stand in NOW and the neighbours one per frame (update
      // drains _pendingRegions), so one long freeze becomes a few short steps. A teleport / door / reload (immediate)
      // still builds everything at once: the callers expect the world complete on return.
      const prim = regionAt(this.player.x, this.player.y);
      const first = immediate || this._inInterior ? inRange : (prim && inRange.includes(prim) ? [prim] : inRange.slice(0, 1));
      this._unloadAllRegions(); this._loadRegions(first); this._wipe(); this._restream(true);
      this._pendingRegions = inRange.filter((R) => !first.includes(R)); this._regionTarget = inRange.slice();
    }
    this.region = regionAt(this.player.x, this.player.y);   // primary (or null = belt) — refresh each call
    if (!this._inInterior && this.region && this.region.key !== this._outdoorKey) { this._outdoorKey = this.region.key; if (this.quests) this._questsOnEnter(); this._arrivePlace(); this._showRep(); }   // an OUTDOOR place can start a quest too (the Spire's climb)
    this._applyWeather(true); this._setAmbient(this._ambientFor());   // Peaks/Marsh = a desolate wind; green = birds; a rain day = rain (WEATHER-SPEC)
    this._setMusic(this._musicForRegion(this.region));                    // region music bed (crossfade), layered over ambient
    if (!this._prefetchQueued) { this._prefetchQueued = true; this.time.delayedCall(8000, () => this._prefetchAudio()); }   // later regions' beds, in the background
    if (this._worldResetNotice) this.time.delayedCall(600, () => this._banner('The world changed since your last save — returned to Greenhollow (your progress is kept).', 3400));
  }

  _appendRegion(R) {   // a staged neighbour build (see _maybeToggleRegion): add ONE region to the live set
    if (!R || (this._activeRegions || []).includes(R)) return;
    this._activeRegions.push(R); this._buildRegion(R); this._unembedNpcs(); this.npcLife.setPhase(this.tod.phase());
    this.region = regionAt(this.player.x, this.player.y);
  }
  _loadRegions(list) {
    this._activeRegions = list.slice();
    this._regionObjs = []; this._chestSprites = []; this._npcByQuest = {}; this._cuttables = []; this._breakables = [];
    this._cutBushes ||= new Map();   // PERSISTS across region (re)loads: bush world-tile id → cut timestamp (anti-farm)
    this._buildingDoors = [];        // DOOR-SYSTEM: walk-into-the-doorway triggers generated from buildings with `door`
    Interaction.reset();
    this.npcLife = new NpcLife(this);
    for (const R of list) this._buildRegion(R);
    this.region = regionAt(this.player.x, this.player.y);
    const snap = this._npcSnap; this._npcSnap = null;
    if (snap && !this._inInterior && list.every((R) => !R.interior) && this.time.now - snap.t < 1000) {
      for (const m of this.npcLife.movers || []) { const p = m.npc && snap.at.get(m.npc.name); if (p) { m.npc.setPosition(p.x, p.y); if (m.npc.body) m.npc.body.reset(p.x, p.y); } }
    }
    this._unembedNpcs();
    this.npcLife.setPhase(this.tod.phase());
    // one day-phase in real ms (4 phases per day) — the joiner works the door for this long (or until a phase
    // change, if the day cycle is running). A forced door is mended across a day-phase, not a fixed 5s timer.
    this._phaseMs = (DAY_LENGTH / RATE / 4) * 1000;
    if (!this._todWired) { this._todWired = true; this.tod.onPhaseChange((p) => { this.npcLife.setPhase(p); this._repairOnPhaseChange(); }); }
    this.region = regionAt(this.player.x, this.player.y);
  }

  // NPC WALK GRID (errands — NpcLife._startErrand): a 16px grid over the primary region, a cell blocked when an
  // NPC's feet box there would overlap a static solid. BFS paths (4-way), compressed to every 3rd cell. `spots` =
  // the places villagers walk to: every building doorstep + the well / fountain / notice board fronts.
  _npcNavGrid() {
    const R = this.region; if (!R || R.interior || !R.bounds) return null;
    const G = 16, ox = R.bounds.x, oy = R.bounds.y, cols = Math.ceil(R.bounds.w / G), rows = Math.ceil(R.bounds.h / G);
    const rects = this.solids.getChildren().map((o) => o.body).filter(Boolean).map((b) => [b.left, b.top, b.right, b.bottom]);
    const blocked = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = ox + c * G + G / 2, y = oy + r * G + G / 2, l = x - 9, rt = x + 9, t = y - 6, b = y + 6;
      for (const q of rects) if (l < q[2] && rt > q[0] && t < q[3] && b > q[1]) { blocked[r * cols + c] = 1; break; }
    }
    const cell = (x, y) => [Math.floor((x - ox) / G), Math.floor((y - oy) / G)];
    const free = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !blocked[r * cols + c];
    const nearestFree = (c, r) => { if (free(c, r)) return [c, r]; for (let d = 1; d <= 3; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (free(c + i, r + j)) return [c + i, r + j]; return null; };
    const path = (x0, y0, x1, y1) => {
      const s = nearestFree(...cell(x0, y0)), g = nearestFree(...cell(x1, y1)); if (!s || !g) return null;
      const prev = new Int32Array(cols * rows).fill(-2), q = [s[1] * cols + s[0]]; prev[q[0]] = -1; const gk = g[1] * cols + g[0];
      for (let h = 0; h < q.length && prev[gk] === -2; h++) {
        const k = q[h], c = k % cols, r = (k / cols) | 0;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (!free(nc, nr)) continue; const nk = nr * cols + nc; if (prev[nk] !== -2) continue; prev[nk] = k; q.push(nk); }
      }
      if (prev[gk] === -2) return null;
      const out = []; for (let k = gk; k >= 0; k = prev[k]) out.push({ x: ox + (k % cols) * G + G / 2, y: oy + ((k / cols) | 0) * G + G / 2 });
      out.reverse(); return out.filter((_, i) => i % 3 === 2 || i === out.length - 1);
    };
    const spots = (this._buildingDoors || []).map((d) => ({ x: d.dcx, y: d.dcy + 20 }));
    for (const p of (R.props || [])) if (/fountain|v_well|notice|board/.test(p.key) && p.x != null) spots.push({ x: p.x, y: p.y + 56 });
    // nearest free point to (x,y) in FEET space → returned in the same space (callers pass/receive feet).
    const nearestPoint = (x, y) => { const c = nearestFree(...cell(x, y)); return c ? { x: ox + c[0] * G + G / 2, y: oy + c[1] * G + G / 2 } : null; };
    return { path, spots, nearestPoint, isFree: (x, y) => free(...cell(x, y)) };
  }

  // PLACEMENT RULE — an NPC never stands inside a solid (Van 2026-12-11). Any NPC whose feet box overlaps a
  // static solid after a region build is moved to the nearest free cell (NpcLife applies the same rule to
  // every schedule post it walks to). Interiors are skipped (rooms are hand-placed + gate-checked).
  _unembedNpcs() {
    const nav = this._npcNavGrid(); if (!nav) return;
    const rs = this.solids.getChildren().map((o) => o.body).filter(Boolean);
    for (const n of this.npcSolids.getChildren()) {
      const b = n.body; if (!rs.some((q) => b.left < q.right - 1 && b.right > q.left + 1 && b.top < q.bottom - 1 && b.bottom > q.top + 1)) continue;
      const p = nav.nearestPoint(b.center.x, b.center.y); if (!p) continue;
      n.body.reset(n.x + (p.x - b.center.x), n.y + (p.y - b.center.y));
    }
  }

  // CHORE PUFFS for NpcLife work beats — one shared emitter per chore, a 2px generated speck (FX, not art).
  // EMOTE BUBBLES (Van 2026-12-11 "npcs should look like they're doing things"): tiny pixel speech bubbles drawn
  // from ASCII masks at boot (ours, no licence needed) — '...' chatting, a note while strolling, '!' '?' heart 'z'.
  // Pops above the head, holds, fades. One texture per kind, generated once.
  _emote(npc, kind) {
    if (!npc || !npc.active || !this.add) return;
    const key = `emote_${kind}`;
    if (!this.textures.exists(key)) {
      const G = {
        dots:  ['..........', '..........', '..........', '.X..X..X..', '..........', '..........'],
        note:  ['......XX..', '......X.X.', '......X...', '......X...', '....XXX...', '....XXX...'],
        bang:  ['....XX....', '....XX....', '....XX....', '....XX....', '..........', '....XX....'],
        what:  ['...XXXX...', '..XX..XX..', '......XX..', '....XX....', '..........', '....XX....'],
        heart: ['..XX..XX..', '.XXXXXXXX.', '.XXXXXXXX.', '..XXXXXX..', '...XXXX...', '....XX....'],
        zz:    ['..XXXXXX..', '......X...', '.....X....', '....X.....', '...X......', '..XXXXXX..'],
      }[kind]; if (!G) return;
      const S = 3, W = 14, H = 11, g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x2a1e16, 1).fillRect(1 * S, 0, (W - 2) * S, (H - 3) * S).fillRect(0, 1 * S, W * S, (H - 5) * S);   // outline
      g.fillStyle(0xfff8ea, 1).fillRect(2 * S, 1 * S, (W - 4) * S, (H - 5) * S).fillRect(1 * S, 2 * S, (W - 2) * S, (H - 7) * S);   // fill
      g.fillStyle(0x2a1e16, 1).fillRect(5 * S, (H - 3) * S, 3 * S, S).fillRect(6 * S, (H - 2) * S, S, S);   // tail
      g.fillStyle(0xfff8ea, 1).fillRect(6 * S, (H - 3) * S, S, S);
      const ink = kind === 'heart' ? 0xd2483c : kind === 'bang' ? 0xc0392b : 0x2a1e16;
      g.fillStyle(ink, 1);
      G.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') g.fillRect((x + 2) * S, (y + 1) * S, S, S); }));
      g.generateTexture(key, W * S, H * S); g.destroy();
    }
    if (npc._emote) { npc._emote.destroy(); npc._emote = null; }
    let top = 58; try { const bb = npc.getBounds(); top = Math.max(26, npc.y - bb.top - 16); } catch (_) {}   // sit just above THIS sprite's head (the 64px frame has ~16px of empty headroom)
    const b = this.add.image(npc.x, npc.y - top, key).setOrigin(0.5, 1).setDepth(DEPTH.OVERLAY - 1).setScale(0.5).setAlpha(0);
    if (this.uiCamera) this.uiCamera.ignore(b);
    npc._emote = b;
    const follow = () => { if (b.active && npc.active) b.setPosition(npc.x, npc.y - top); };
    this.events.on('update', follow);
    this.tweens.add({ targets: b, scale: 1, alpha: 1, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: b, alpha: 0, delay: 1400, duration: 260, onComplete: () => { this.events.off('update', follow); b.destroy(); if (npc._emote === b) npc._emote = null; } });
  }
  // QUEST MARKERS (queue A9; the genre convention): a gold '!' over someone with a quest to OFFER you now, a gold
  // '?' over the person a paused quest is waiting on (the resume host). Bobs over the head; steps aside for an
  // emote bubble. Drawn from masks (ours). Refreshed on a slow tick, never per frame.
  _questMarkTex(kind) {
    const key = `qmark_${kind}`; if (this.textures.exists(key)) return key;
    const M = kind === 'bang'
      ? ['.XX.', '.XX.', '.XX.', '.XX.', '.XX.', '....', '.XX.']
      : ['XXXX', 'X..X', '...X', '..XX', '.XX.', '....', '.XX.'];
    const S = 3, W = (M[0].length + 2) * S, H = (M.length + 2) * S, g = this.make.graphics({ x: 0, y: 0, add: false });
    const each = (fn) => M.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') fn((x + 1) * S, (y + 1) * S); }));
    g.fillStyle(0x2a1a0c, 1); each((x, y) => g.fillRect(x - S, y - S, S * 3, S * 3));   // a dark outline all round
    g.fillStyle(0xffd34d, 1); each((x, y) => g.fillRect(x, y, S, S));                   // the gold glyph
    g.fillStyle(0xfff3b0, 1); each((x, y) => g.fillRect(x, y, S, 1));                   // a top highlight
    g.generateTexture(key, W, H); g.destroy(); return key;
  }
  _questMarkKind(npc) {
    const n = npc.getData && npc.getData('def'); if (!n || !this.quests) return null;
    for (const qid of Object.keys(this.quests.resume || {})) {
      const nd = this.quests.defs[qid]?.dialogue?.nodes?.[this.quests.resumeAt(qid)];
      if (nd && !nd.site && nd.speaker === n.name) return 'what';                         // they're waiting to hear from you
    }
    if (n.questNode && !n.questStart) return null;                                       // hosts a later beat, doesn't start it
    const ids = [n.quest, ...(n.quests || [])].filter(Boolean);
    return ids.some((id) => this.quests.status(id) === 'available') ? 'bang' : null;
  }
  _refreshQuestMarks() {
    const npcs = (this.npcLife?.movers || []).map((m) => m.npc).filter((c) => c && c.active);
    for (const npc of npcs) {
      const kind = this._questMarkKind(npc), cur = npc._qmark;
      if (cur && (!kind || cur.getData('kind') !== kind)) { this.tweens.killTweensOf(cur); cur.destroy(); npc._qmark = null; }
      if (!kind || npc._qmark) continue;
      let top = 58; try { const bb = npc.getBounds(); top = Math.max(26, npc.y - bb.top - 14); } catch (_) {}
      const m = this.add.image(npc.x, npc.y - top, this._questMarkTex(kind)).setOrigin(0.5, 1).setDepth(DEPTH.OVERLAY - 2).setData('kind', kind).setData('top', top).setScale(0.8);
      if (this.uiCamera) this.uiCamera.ignore(m);
      this.tweens.add({ targets: m, scale: 1, duration: 160, ease: 'Back.out' });
      npc._qmark = m; this._regionObjs.push(m);
    }
  }
  _followQuestMarks(time) {
    for (const m of (this.npcLife?.movers || [])) {
      const npc = m.npc, q = npc && npc._qmark; if (!q || !q.active) continue;
      if (!npc.active) { q.destroy(); npc._qmark = null; continue; }
      q.setPosition(npc.x, npc.y - q.getData('top') + Math.sin(time / 260) * 2).setAlpha(npc._emote || this._dlg ? 0 : 1);   // a gentle bob; out of the way of a bubble or a conversation
    }
  }
  _choreFx(act) {
    if (!this.textures.exists('fx_speck')) { const g = this.make.graphics({ x: 0, y: 0, add: false }); g.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2); g.generateTexture('fx_speck', 2, 2); g.destroy(); }
    this._choreEmitters ||= {};
    if (this._choreEmitters[act]) return this._choreEmitters[act];
    const tint = act === 'hammer' ? [0xffd27a, 0xff9a3c, 0xfff2c0] : act === 'chop' ? [0x8a5a32, 0xb07a48, 0xd8b07a]
      : act === 'tend' ? [0x5f9a3a, 0x86b850, 0x3e6e2a] : act === 'sweep' ? [0xb8ab90, 0x9c907a, 0xd4caa8] : [0x6b4a2e, 0x86603c, 0x4e3520];   // tend = leaves, sweep = dust
    const e = this.add.particles(0, 0, 'fx_speck', {
      emitting: false, lifespan: act === 'hammer' ? 260 : 420, speed: { min: 30, max: act === 'hammer' ? 90 : 60 },
      angle: { min: 200, max: 340 }, gravityY: 260, scale: { start: 1, end: 0.4 }, tint, alpha: { start: 1, end: 0 },
    });
    this._choreEmitters[act] = e; return e;
  }

  // GREYBOX DRESSING (Van 2026-12-11 "very blank area off to right") — an unbuilt route region is corridors cut
  // into a SOLID fill of invisible per-tile walls, drawn as bare grass. Until its art pass, fill those walls with
  // a seeded, dense WOODLAND (visual only — the walls are already solid) so the walls read as forest and the
  // corridors as paths. Cleared 1 tile back from every corridor so trees never overhang a walkable tile.
  _dressGreybox(R) {
    const w = R.nav.walkable, W = R.widthTiles, H = R.heightTiles, ox = R.origin.x, oy = R.origin.y;
    let a = 0; for (const ch of R.key) a = (a * 31 + ch.charCodeAt(0)) | 0;
    const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const nearWalk = (tx, ty) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (w[ty + j] && w[ty + j][tx + i]) return true; return false; };
    const inRect = (tx, ty, x, y, rw, rh, m) => tx >= x - m && tx < x + rw + m && ty >= y - m && ty < y + rh + m;
    const kept = (tx, ty) => (R.pools || []).some((p) => inRect(tx, ty, p.tx, p.ty, p.w, p.h, 1)) || (R.dressClear || []).some(([x, y, rw, rh]) => inRect(tx, ty, x, y, rw, rh, 0));
    for (let ty = 1; ty < H; ty += 2) for (let tx = (ty >> 1) % 2; tx < W; tx += 2) {
      if (nearWalk(tx, ty) || nearWalk(tx, ty + 1) || kept(tx, ty) || kept(tx, ty + 1)) continue;
      const r = rnd(), key = R.dressTrees ? R.dressTrees[Math.floor(r * R.dressTrees.length)] : (r < 0.42 ? 'prop_tree_pine' : r < 0.84 ? 'prop_tree_oak' : 'prop_bush');
      const x = ox + tx * TILE + TILE / 2 + (rnd() - 0.5) * 22, y = oy + (ty + 1) * TILE + (rnd() - 0.5) * 14;
      const spr = this.add.sprite(x, y, key).setOrigin(0.5, 0.85).setScale(key === 'prop_bush' ? 1 : 0.85 + rnd() * 0.3).setFlipX(rnd() < 0.5);
      if (key !== 'prop_bush') spr.setTint(R.dressTint != null ? R.dressTint : 0xffffff - Math.floor(rnd() * 3) * 0x0a0a0a);
      DepthSort.trackProp(spr, solidBox(key, PROPS[key])); this._regionObjs.push(spr);
    }
  }

  // build ONE region's content into the SHARED state (objs / npcLife / combat).
  _buildRegion(R) {
    if (R.key === 'Greenhollow') this._buildChapelFlame(R);   // fire-responds-to-purity (LORE-CANON §5) — the chapel ward's flame reads the heart
    if (R.terrain) this._buildRegionTerrain(R);
    if (R.cliffWalls) this._buildRegionCliffs(R);   // continuous cliff faces (QUALITY-SPEC C1)
    this._buildRegionWater(R);
    this._buildRegionDecals(R);
    // GROUND WASH (look pass): a soft colour over part of the floor — Thornwell's ash-grey west and rimed-white east.
    // Soft radial blobs (one generated gradient texture), seeded across the patch and tinted — drifts that fade out at
    // the edges, never a box (a hard or stepped border) or a cell mosaic.
    if ((R.groundWash || []).length && !this.textures.exists('wash_blob')) {
      const ct = this.textures.createCanvas('wash_blob', 64, 64), cx = ct.getContext(), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); ct.refresh();
    }
    for (const w of (R.groundWash || [])) {
      let seed = ((w.tx * 7919) ^ (w.ty * 104729) ^ (w.color >>> 0)) >>> 0;
      const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      const n = Math.round(w.w * w.h * 0.9), A = w.alpha || 0.3;
      for (let i = 0; i < n; i++) {
        const lx = (w.tx + 0.6 + rnd() * (w.w - 1.2)) * TILE, ly = (w.ty + 0.6 + rnd() * (w.h - 1.2)) * TILE;
        const img = this.add.image(R.origin.x + lx, R.origin.y + ly, 'wash_blob').setTint(w.color).setAlpha(A * (0.35 + 0.35 * rnd()))
          .setScale(1.4 + rnd() * 1.6).setDepth(DEPTH.FLOOR + 1);
        this._regionObjs.push(img);
      }
    }
    if (R.greybox && R.nav) this._dressGreybox(R);
    // CHANNEL COLLIDERS — invisible static tile-rects (decoupled from prop footprints so
    // walls have no vertical seams the hero slips through). Used by the WEST_BELT route.
    for (const c of (R.colliders || [])) {
      const rect = this.add.rectangle(c.x, c.y, c.w, c.h, 0x000000, 0).setVisible(false);
      this.physics.add.existing(rect, true);               // static Arcade body sized to the rect
      this.solids.add(rect);
      this._regionObjs.push(rect);
    }
    for (const p of R.props) {
      const d = PROPS[p.key]; if (!d) continue;
      const spr = this.add.sprite(p.x, p.y, p.key).setOrigin(0.5, p.oy != null ? p.oy : 0.5);   // pure VISUAL (no physics body); oy=1 base-anchors interior furniture (sits ON its tile, grows UP — no wall-clip)
      if (p.scale != null) spr.setScale(p.scale);
      if (p.flip) spr.setFlipX(true);
      if (p.tint != null) spr.setTint(p.tint);
      if (p.nightGlow) this._addNightGlow(p);
      // SOLID props get a STATIC collider RECT derived by THE ONE RULE (solidBox) — consistent
      // for every house/rock/tree, no per-object tuning. Static body (the cliff-wall pattern that
      // provably blocks; a dynamic body in the STATIC solids group never enters the collision tree).
      const sc = (p.scale != null ? p.scale : 1);
      const b = solidBox(p.key, d);
      const offX = (p.flip ? -b.offX : b.offX);   // mirror the collider with the sprite's flipX (off-centre silhouettes, e.g. tree trunks)
      // SOLIDITY from the INTERACTION-CLASS (SSOT) — consistent per asset type in every region
      // (bushes honour their placement's small-vs-big flag; everything else = its class).
      let rect = null;
      if (isSolid(p.key, p.solid)) {
        const cw = Math.max(8, b.w * sc), ch = Math.max(8, b.h * sc), ccx = p.x + offX * sc, ccy = p.y + b.offY * sc;
        const bdoor = this._resolveBuildingDoor(p);
        if (bdoor) {
          // DOOR-SYSTEM — ASSET-OWNED DOORWAY, MEASURED FROM THE ART: `doorway:{cx,cy,w,h}` is the painted
          // opening's centre + size (local px). The door sprite is PLACED at that rect and SIZED to it, so it
          // sits IN the painted doorway and fits it. The TRIGGER tile sits at the door column on the building's
          // FEET line — so the avatar standing there sorts IN FRONT of the door (depth = feet + playerBase >
          // feet + 1 = the door). The base-band is split tile-aligned around the door column (walkable gap).
          const dw = (d.doorway && d.doorway.cx != null) ? d.doorway : { cx: 0, cy: 0, w: 28, h: 44 };
          const doorWX = p.x + dw.cx * sc, doorWY = p.y + dw.cy * sc;       // painted-door centre (world)
          const feetY = spr.y + (b.offY + b.h / 2) * sc;                    // = the building's DepthSort depth (feet line)
          // THE ONE DOORSTEP RULE — entry/exit DERIVED FROM THE DOOR ART (same rect as the visual), not the
          // per-building feet line. doorstepY = the painted door BOTTOM + a single DOORSTEP_OFFSET, so EVERY
          // building lands the avatar the same small step in front of its door (was the feet line → varied with
          // footprint height = "some land far out, some trigger from too far back"). dCol from the door X.
          const doorBottomY = doorWY + (dw.h / 2) * sc;
          const stepY = doorBottomY + DOOR.DOORSTEP_OFFSET;                 // the doorstep (exact px, in front of the door)
          const dCol = Math.round((doorWX - TILE / 2) / TILE), dRow = Math.floor(stepY / TILE);   // dRow = the tile CONTAINING the doorstep (trigger + seal)
          const bandL = ccx - cw / 2, bandR = ccx + cw / 2;
          const mkSolid = (x0, x1) => { if (x1 - x0 < 4) return; const r = this.add.rectangle((x0 + x1) / 2, ccy, x1 - x0, ch, 0x000000, 0).setVisible(false); this.physics.add.existing(r, true); this.solids.add(r); this._regionObjs.push(r); };
          // the walkable gap is CENTRED ON THE PAINTED DOOR (was tile-snapped: up to half a tile off the art, so you
          // hit an invisible wall at the painted opening — Van 2026-12-11 "door triggers off"). Never narrower than 24px.
          const openW = Math.max(24, dw.w * sc), gapL = doorWX - openW / 2, gapR = doorWX + openW / 2;
          mkSolid(bandL, gapL); mkSolid(gapR, bandR);
          // SEAL the door column ABOVE the doorway tile — the column was open the FULL building height, so you
          // walked straight UP THROUGH the building and out the back (the entry-latency bug). Now only the
          // doorway tile (dRow) is walkable: you step ONTO it (trigger fires) but can't cross the footprint.
          { const sealTop = ccy - ch / 2, sealBot = doorBottomY - 6; if (sealBot - sealTop > 4) { const sr = this.add.rectangle(doorWX, (sealTop + sealBot) / 2, openW, sealBot - sealTop, 0x000000, 0).setVisible(false); this.physics.add.existing(sr, true); this.solids.add(sr); this._regionObjs.push(sr); } }
          const dcx = doorWX, dcy = stepY;   // land centred on the PAINTED door   // dcx = door column centre; dcy = the EXACT doorstep (door-art-derived, identical step for every building)
          // THE MIX + BROKEN persistence: open/none → dark threshold only (always-open); closed/locked → a
          // door sprite (the building's `doorArt`); a door BROKEN earlier (saved) stays broken on re-entry.
          const [bcx, bcy] = cidOf(doorWX, doorWY);
          const effState = this.save.getChunkFlag(bcx, bcy, 'door_broken_' + bdoor.to) ? 'broken' : this.save.getChunkFlag(bcx, bcy, 'door_open_' + bdoor.to) ? 'open' : bdoor.state;   // door_open_: unlocked by a quest (GH2's spare key)
          const vis = this._buildDoorVisual(doorWX, doorWY, dw.w * sc, dw.h * sc, effState, feetY + 1, d.doorArt);
          // LANDING (Van 2026-12-11 "buildings quite far from doors"): you come out with your FEET just past the walk-in
          // zone (so it can't re-fire) — right at the door, not 1.5 tiles out on the street.
          const landY = doorBottomY + DOOR.DOORSTEP_OFFSET + DOOR_PX.REACH_OUT + 4 - (CHAR_FOOTPRINT.offY + CHAR_FOOTPRINT.h / 2);
          const builtDoor = { landY, tx: dCol, ty: dRow, dcx, dcy, doorWX, doorWY, doorBottomY, feetY, openW, stepOff: DOOR.DOORSTEP_OFFSET, ...bdoor, state: effState, opening: vis.opening, doorSpr: vis.doorSpr, lockSpr: vis.lockSpr };
          this._buildingDoors.push(builtDoor);
          // DOOR ENTRY — two consistent affordances, both at the SAME standard reach (INTERACTION_RADIUS, the one
          // talk/interact distance): (1) walk onto the doorway tile facing it (genre walk-in, in _checkDoorWalk);
          // (2) press E at the door (immediate, ignored from afar). An OPEN door enters straight away; a CLOSED/
          // LOCKED one opens the knock/try/break choice. Standing far = neither fires (the radius is one tile).
          if (effState === 'closed' || effState === 'locked') {
            Interaction.register({ x: dcx, y: dcy, prompt: 'Knock', onInteract: () => { if (!this._dlg && !this._areaT) this._openDoorChoice(builtDoor); } });
          } else {
            Interaction.register({ x: dcx, y: dcy, prompt: bdoor.to ? `Enter${bdoor.owner ? " " + bdoor.owner + "'s" : ''}` : 'Enter', onInteract: () => { if (!this._dlg && !this._areaT) { this._openDoorVisual(builtDoor); this._enterArea(builtDoor.to, { x: dcx, y: landY }); } } });   // EXIT lands on the doorway tile = DIRECTLY in front of the door (was dcy+TILE = a tile too far out)
          }
        } else if (isSolid(p.key, p.solid)) {
          rect = this.add.rectangle(ccx, ccy, cw, ch, 0x000000, 0).setVisible(false);
          this.physics.add.existing(rect, true); this.solids.add(rect); this._regionObjs.push(rect);
        }
        spr.setData('solidKey', p.key);   // pixel-truth test hook: marks this sprite as a tested solid
      }
      // HANGING PURPOSE SIGN — the building ASSET names WHERE it hangs (`signAnchor`, local px from the
      // sprite centre); the placement names WHICH sign (`sign`). Mounted on the front wall, depth just in
      // front of the building so the player (lower on screen) sorts IN FRONT when walking past.
      if (p.sign && d.signAnchor && PROPS[p.sign]) {
        const sa = d.signAnchor, sgn = this.add.sprite(p.x + sa.cx * sc, p.y + sa.cy * sc, p.sign);
        sgn.setDepth(spr.y + (b.offY + b.h / 2) * sc + 1); this._regionObjs.push(sgn);
      }
      // CUTTABLE from the class — every cuttable asset is cut by the sword swing in EVERY region
      // (the "cut works in GH not Peaks" fix). Tracked here; the swing tests this list (_cutSwing).
      const ic = ixClass(p.key);
      if (ic.cuttable) {
        // ANTI-FARM: a bush cut THIS area-visit stays cut; it only regrows after you LEAVE + a cooldown
        // passes (checked here on area re-entry). Keyed by world-tile so it's stable across reloads.
        const bushId = `${Math.round(p.x / TILE)},${Math.round(p.y / TILE)}`, cutAt = this._cutBushes.get(bushId);
        if (cutAt != null && (this.time.now - cutAt) < CUT_REGROW_MS) {   // still on cooldown → spawn ALREADY-CUT (hidden, no collider, not cuttable)
          spr.setVisible(false); if (rect) { rect.body.enable = false; this.solids.remove(rect); }
        } else {
          if (cutAt != null) this._cutBushes.delete(bushId);   // cooldown elapsed → it has regrown
          this._cuttables.push({ spr, rect, key: p.key, loot: ic.loot, bushId });
        }
      }
      // BREAKABLE (SPEC-OWNERSHIP §3): barrels/crates crack then break under a sword swing; owned ones ask first
      if (ic.breakable) this._addBreakable(p, spr, rect, ic.breakable, R);
      if (/^prop_bed/.test(p.key) && BUILDING_DEEDS[R.key]?.home) {   // PROPERTY: the deed lies on the bed of a home for sale; once yours, the bed is yours
        const k = R.key;
        Interaction.register({ x: p.x, y: p.y + 6, prompt: 'Your bed', when: () => this._ownsHome(k), onInteract: () => this._homeMenu(k) });
        Interaction.register({ x: p.x, y: p.y + 6, prompt: `Read the deed (for sale)`, when: () => !!this._forSale(k), onInteract: () => this._saleMenu(k) });
      }
      // READABLE (signs/notice boards/waystones) — press-E to read the placement's `text`. Consistent
      // in every region; no more walk-through-can't-read white squares.
      if (ic.readable && p.text) Interaction.register({ x: p.x, y: p.y + 8, prompt: 'Read the sign', onInteract: () => this._startGreeting('', Array.isArray(p.text) ? p.text : [p.text]) });
      // FLAT decor (rugs on the floor, paintings/curtains on a wall) never occludes actors: pinned to the floor layer.
      if (p.flat) spr.setDepth(DEPTH.FLOOR + 2); else DepthSort.trackProp(spr, b);   // y-sort by the FEET (opaque base) — the one game-wide rule
      spr.setData('pkey', p.key).setData('pflat', !!p.flat);   // the placement check (BUILD-RULES I43) reads these
      this._regionObjs.push(spr);
      // FROST (look pass): a multiply tint can only DARKEN, so a frozen roof stayed red. A pale copy of the sprite laid
      // over it, pinned just above it in the sort, rimes it white without new art.
      if (p.frost) { const fr = this.add.image(spr.x, spr.y, spr.texture.key).setOrigin(spr.originX, spr.originY).setScale(spr.scaleX, spr.scaleY)
          .setTintFill(0xeef7ff).setAlpha(0.42);
        if (p.flat) fr.setDepth(DEPTH.FLOOR + 2); else DepthSort.trackProp(fr, b);   // same feet box = same depth; added after = drawn on top
        this._regionObjs.push(fr); }
      // WATER SHIMMER (look pass; DEFERRED 'dungeon water reads flat'): an interior pool gets staggered glints on a third
      // of its tiles and a droplet ring now and then, so a flooded floor reads as WATER, not a teal rug. Deterministic
      // per tile (no flicker on a rebuild); offset starts so the glints never pulse in unison.
      if (p.key === 'prop_seawater' && R.interior && this.anims.exists('water_glint')) {
        const h = ((Math.round(p.x / TILE) * 73856093) ^ (Math.round(p.y / TILE) * 19349663)) >>> 0;
        const anim = h % 7 === 1 ? 'water_drop' : (h % 3 === 0 ? (h % 2 ? 'water_glint' : 'water_glint_s') : null);
        if (anim) {
          const below = (R.props || []).some((q) => q.key === 'prop_seawater' && q.tx === p.tx && q.ty === p.ty + 1);   // the pool's bottom row: keep the glint ON the water
          const g = this.add.sprite(p.x + ((h >> 4) % 9) - 4, p.y + (below ? ((h >> 8) % 9) - 4 : -15), 'fx_water', 0).setDepth(DEPTH.FLOOR + 3).setAlpha(0.85);
          g.anims.playAfterDelay(anim, (h >> 12) % 1800); this._regionObjs.push(g);
        }
      }
    }
    this._clearDoorwayThresholds();   // UNIFORM: guarantee every building's doorway tile is walkable (clear any scattered rock/prop that landed on a threshold) — no building un-enterable due to placement
    for (const n of R.npcs) this._buildRegionNpc(n);
    for (const c of (R.chests || [])) this._buildRegionChest(c, R);
    for (const o of (R.interactables || [])) this._buildInteractable(o);   // cut / push / search (INTERACTABLES-DESIGN)
    if (R.puzzles || R.ledges) this._buildRegionPuzzles(R);   // route puzzles + one-way ledges (WORLD-SCALE-SPEC §5)
    if (R.tide) this._buildTide(R);     // tide water that floods and ebbs on the clock (the tide caves)
    if (R.rings) this._buildRings(R);   // hookshot rings: E pulls you across to the paired ring
    // COMBAT — a non-safe region (Marsh/Peaks) spawns its enemies + hub; a safe region
    // (Greenhollow/Belt/Foothill) spawns none. With several loaded, only the combat
    // region's enemies exist (in their own bounds).
    if (R.combat && R.combat.enabled && !R.safeZone) this._buildRegionCombat(R);
    // ENTRY GATE (Foothill→Peaks: a rockfall keyed to shard_1, per gating.js).
    if (R.gate) this._buildRegionGate(R);
    // GREYBOX GRANT — a placeholder dungeon/boss reward that records its tools/shards so the
    // gate-chain stays walkable end-to-end on the WORLD-SKELETON (replaced by the real dungeon later).
    if (R.grant) this._buildRegionGrant(R);
    // PEAKS set-pieces: Cinder Keep (the grapple + shard_2 grant point) + the records.
    if (R.records) this._buildPeaksRecords(R);
    if (R.m2) this._buildM2(R);   // M2 "Chores + Mischief": the physical coop / egg-nest / saplings / Henrietta
    if (R.m3) this._buildM3(R);   // M3: the physical purse
    if (R.workSpots) this._buildWorkSpots(R);   // CHORES-SPEC: the anvil, the chopping block, the brook
    this._buildResumeSites(R);   // places a paused quest conversation resumes at (node.site)
    if (R.key === 'Greenhollow' && this.isChild) this._buildChildhoodSpine(R);
    if (R.key === 'Greenhollow' && this.isChild) this._buildWatcher(R);   // M1 mystery thread: the robed watcher (OPENING-HOOK-SPEC §4)
    if (R.key === 'Greenhollow' && !this.isChild) this._scorchMark(R);   // M7: "a black scorch where the Hearthflame stood"
    if (R.key === 'Greenhollow' && !this.isChild && this.quests.status('M7') === 'available') this._kickQuest('M7', 1600, false);   // reloaded before the return played
    if (R.key === 'Greenhollow' && this.isChild) {   // re-dress the festival / the burning after any region rebuild
      if (this._burning) { this._clearBurnFx(); }
      this._festival = null;
      const s5 = this.quests.status('M5'), s6 = this.quests.status('M6');
      if (s6 === 'active') this._burnFx(); else if (s5 === 'active' || (s5 === 'complete' && s6 !== 'complete')) this._festivalFx();
      if (s5 === 'complete' && s6 === 'available') this._kickM6(1600);   // reloaded between the festival and the fire
    }   // M4/M5 start triggers (the playable childhood spine)
  }

  // CHILDHOOD SPINE (M4-M7) — the connective tissue so the arc plays end-to-end. M4-M7 are authored dialogue
  // beats with no overworld start; here we give the early ones a DISCOVERABLE physical trigger (per L-laws), and
  // the later ones chain automatically (the festival → that night's burning → the ten-winter skip → adult). The
  // dialogue → _closeDialogue path auto-completes each beat + unlocks the next, so a START is all each needs.
  // THE ROBED WATCHER (mystery thread 'watcher', src/data/mysteryThreads.js; paid off by Sela in M7): on the child's
  // first morning (M1 not yet done) a robed woman in Sela's own look stands at the pine edge east of the cottages,
  // watching. Come within 4.5 tiles and she steps back into the trees and fades; gone for good in this save (a chunk
  // flag). A ghost: no collision, no prompt, no quest - a sight, not a scene.
  _buildWatcher(R) {
    this._watcher = null;
    if (this.quests.status('M1') === 'complete') return;
    const x = R.origin.x + 46.6 * TILE, y = R.origin.y + 27.2 * TILE, [cx, cy] = cidOf(x, y);   // open grass between the east cottage and the pines, in view from the first step outdoors
    if (this.save.getChunkFlag(cx, cy, 'watcher_gone')) return;
    const w = new Character(this, x, y, { parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_parted_gray', 'shirt_plum', 'pants_brown', 'shoes_brown_fem'], facing: 'left', speed: 0 });
    this.add.existing(w); if (w.body) w.body.enable = false;
    w.name = 'watcher'; w.setAlpha(0.92);
    DepthSort.track(w, CHAR_FOOTPRINT.offY);
    if (this.uiCamera) this.uiCamera.ignore(w);
    this._regionObjs.push(w);
    this._watcher = { spr: w, cx, cy, going: false };
  }
  _watcherTick() {
    const W = this._watcher; if (!W || W.going || !W.spr.active) return;
    const d = Math.hypot(this.player.x - W.spr.x, this.player.y - W.spr.y);
    if (d < 4.5 * TILE || this.quests.status('M1') === 'complete') {
      W.going = true; this.save.setChunkFlag(W.cx, W.cy, 'watcher_gone', true);
      W.spr.facing = 'right'; if (W.spr.setState) W.spr.setState('walk', 40);
      this.tweens.add({ targets: W.spr, x: W.spr.x + 28, alpha: 0, duration: 900, ease: 'Sine.easeIn', onComplete: () => { DepthSort.untrack(W.spr); W.spr.setVisible(false); } });
    }
  }

  _buildChildhoodSpine(R) {
    const O = R.origin, T = TILE;
    this._childSites = {
      M4: { x: O.x + 37 * T + T / 2, y: O.y + 4 * T + T / 2 + 10 },    // the boarded cave-mouth at the north meadow edge (rendered marker)
      M5: { x: O.x + 20 * T + T / 2, y: O.y + 14 * T + T / 2 + 12 },   // the plaza well — the Hearthflame Festival gathering
    };
    // M4 starts by WALKING to the boarded cave-mouth (the rendered cave entrance) — intercepted in _checkDoorWalk
    // so a child gets the M4 beat (the loose-plank peek) instead of entering the empty adult cave. M5 is a
    // press-E at the plaza well (the festival gathering). The arrow (forced for the child) points at _childSites.
    Interaction.register({ x: this._childSites.M5.x, y: this._childSites.M5.y, prompt: 'Help with the Hearthflame Festival', onInteract: () => this._childStart('M5') });
  }
  // Start a childhood beat from its physical trigger (or a flavour line if it's not its turn yet / already done).
  _childStart(qid) {
    if (this._dlg) return;
    const st = this.quests.status(qid);
    if (st === 'available' || st === 'active') { this._summonSpeakers(qid); this._startQuestDialogue(qid); }
    else if (st === 'complete') this._startGreeting('', [qid === 'M4' ? 'The cold weeping-flame carving is just as you left it.' : 'The festival fire is banked low now; the night feels wrong.']);
    else this._startGreeting('', ['(There are chores to finish before this.)']);   // locked behind the prior beat
  }
  // SPEAKERS ARE PRESENT (BUILD-RULES I10; player-pass 2026-12-11: Tam talked at the cave while standing in the
  // square). A quest started at a SITE (not by talking to someone) brings every named speaker of its opening
  // nodes to stand beside the player; their schedule walks them home after. Cheap stand-in for a run-up.
  _summonSpeakers(qid) {
    const dlg = this.quests.defs[qid]?.dialogue; if (!dlg || !dlg.nodes) return;
    const names = new Set(); const first = dlg.nodes[dlg.start];
    for (const nd of [first, ...((first?.options || []).map((o) => dlg.nodes[o.to]).filter(Boolean))]) if (nd && nd.speaker) names.add(nd.speaker);
    let i = 0;
    for (const nm of names) {
      const spr = (this.npcLife?.movers || []).map((m) => m.npc).find((c) => c.name === nm && c.active); if (!spr) continue;
      if (Math.hypot(spr.x - this.player.x, spr.y - this.player.y) < TILE * 3) continue;   // already here
      const side = i++ % 2 ? -1 : 1, x = this.player.x + side * TILE * 1.2, y = this.player.y + 4;
      spr.body.reset(x, y); if (spr.setFacing) spr.setFacing(side > 0 ? 'left' : 'right'); else spr.facing = side > 0 ? 'left' : 'right';
      this._emote && this._emote(spr, 'bang');
    }
  }
  // FESTIVAL + BURNING presentation (player-pass 2026-12-11: M5/M6 were text over a sunny midday square).
  // Festival: a bonfire beside the well + warm glow. Burning: night falls (a dark overlay under the HUD), flames
  // on the roofs of the buildings around the player, drifting embers, a red flicker. Childhood only; the time-
  // skip region rebuild clears the sprites (_regionObjs) and _doTimeSkip removes the overlay.
  _festivalFx() {
    if (this._festival || !this._childSites || !this.anims.exists('campfire_burn')) return;
    const well = this._childSites.M5, x = well.x - 66, y = well.y + 34;   // the open gravel WEST of the well (east is barrels + stalls)
    const fire = this.add.sprite(x, y, 'fx_campfire').setScale(1.6).play('campfire_burn');
    DepthSort.trackProp(fire, { offX: 0, offY: 10, w: 26, h: 8 }); this._regionObjs.push(fire);
    const glow = this.add.image(x, y - 10, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a40).setAlpha(0.45).setScale(1.6).setDepth(DEPTH.FLOOR + 2);
    this.tweens.add({ targets: glow, alpha: { from: 0.35, to: 0.55 }, duration: 380, yoyo: true, repeat: -1 }); this._regionObjs.push(glow);
    this._festival = { fire, glow };
  }
  _burnFx() {
    if (this._burning || !this.anims.exists('flame_burn')) return;
    this._festivalFx();
    const W = this.scale.width, H = this.scale.height;
    // NIGHT: a full-screen dark wash, drawn by the WORLD camera only (scroll-locked), under every HUD layer
    const night = this.add.rectangle(0, 0, W * 3, H * 3, 0x140a1e, 0).setOrigin(0.3, 0.3).setScrollFactor(0).setDepth(DEPTH.OVERLAY - 5);
    if (this.uiCamera) this.uiCamera.ignore(night);
    this.tweens.add({ targets: night, fillAlpha: 0.62, duration: 1400 });
    const red = this.add.rectangle(0, 0, W * 3, H * 3, 0xff3a10, 0).setOrigin(0.3, 0.3).setScrollFactor(0).setDepth(DEPTH.OVERLAY - 4).setBlendMode(Phaser.BlendModes.ADD);
    if (this.uiCamera) this.uiCamera.ignore(red);
    this.tweens.add({ targets: red, fillAlpha: { from: 0.05, to: 0.13 }, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // FLAMES on every building roof within ~14 tiles (fires sit ABOVE the night wash so they glow through it)
    const near = (this._regionObjs || []).filter((o) => o && o.active && o.texture && PROPS[o.texture.key] && PROPS[o.texture.key].doorway
      && Math.hypot(o.x - this.player.x, o.y - this.player.y) < TILE * 14);
    const flames = [];   // kept so the dawn (M6:grief) can put the fire out
    for (const b of near) {
      const bb = b.getBounds(), n = Math.max(2, Math.round(bb.width / 48));
      for (let i = 0; i < n; i++) {
        const fx = bb.left + (i + 0.5) * (bb.width / n) + Phaser.Math.Between(-6, 6), fy = bb.top + bb.height * Phaser.Math.FloatBetween(0.12, 0.42);
        const f = this.add.sprite(fx, fy, 'fx_flame').setScale(Phaser.Math.FloatBetween(1.3, 2)).setDepth(DEPTH.OVERLAY - 3).play({ key: 'flame_burn', startFrame: i % 4 });
        if (this.uiCamera) this.uiCamera.ignore(f); this._regionObjs.push(f); flames.push(f);
      }
    }
    // EMBERS drifting up across the screen
    if (!this.textures.exists('fx_speck')) { const g = this.make.graphics({ x: 0, y: 0, add: false }); g.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2); g.generateTexture('fx_speck', 2, 2); g.destroy(); }
    const em = this.add.particles(0, 0, 'fx_speck', { x: { min: this.player.x - W / 2, max: this.player.x + W / 2 }, y: this.player.y + H / 2,
      speedY: { min: -90, max: -40 }, speedX: { min: -20, max: 20 }, lifespan: 4200, frequency: 60, scale: { min: 1, max: 2 },
      tint: [0xffd27a, 0xff8a2a, 0xff5a1a], alpha: { start: 1, end: 0 } }).setDepth(DEPTH.OVERLAY - 2);
    if (this.uiCamera) this.uiCamera.ignore(em); this._regionObjs.push(em);
    // the villagers SEE it: a startled '!' rippling outward through everyone nearby (fleeing = DEFERRED.md)
    (this.npcLife?.movers || []).map((m) => m.npc).filter((c) => c.active && Math.hypot(c.x - this.player.x, c.y - this.player.y) < TILE * 12)
      .forEach((c, i) => this.time.delayedCall(250 + i * 140, () => c.active && this._emote(c, 'bang')));
    this._burning = { night, red, extra: [...flames, em] }; this._burnSpots = flames.map((f) => ({ x: f.x, y: f.y }));   // where the dawn smoke rises
  }
  // the adult's Greenhollow carries the burn's scar: a charred patch on the gravel west of the well, where the
  // festival bonfire stood (M7's narration names it; drawn here, ours). Same spot as _festivalFx.
  _scorchMark(R) {
    const T = TILE, O = R.origin;
    const x = O.x + 20 * T + T / 2 - 66, y = O.y + 14 * T + T / 2 + 12 + 34;   // = _childSites.M5 + the bonfire offset
    if (!this.textures.exists('scorch_mark')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false }), rnd = new Phaser.Math.RandomDataGenerator(['scorch']);
      g.fillStyle(0x1a120c, 0.55).fillEllipse(40, 20, 78, 34);
      g.fillStyle(0x0e0a07, 0.75).fillEllipse(40, 20, 54, 22);
      for (let i = 0; i < 26; i++) { const a = rnd.angle() * Math.PI / 180, r = rnd.between(14, 36); g.fillStyle(i % 3 ? 0x2a1d14 : 0x4a3a2c, 0.9).fillRect(40 + Math.cos(a) * r, 20 + Math.sin(a) * r * 0.45, 2, 2); }
      g.fillStyle(0x3a2a20, 1).fillRect(30, 16, 14, 3).fillRect(38, 22, 12, 3);   // two charred log stubs
      g.generateTexture('scorch_mark', 80, 40); g.destroy();
    }
    const m = this.add.image(x, y, 'scorch_mark').setDepth(DEPTH.FLOOR + 1); this._regionObjs.push(m);
  }
  _clearBurnFx() {
    if (this._cutTint) { this._cutTint.destroy(); this._cutTint = null; }   // the dawn wash (CUTSCENE M6:grief) ends with the night
    for (const f of (this._cutWall || [])) if (f && f.active) f.destroy(); this._cutWall = null;
    if (!this._burning) return;
    for (const o of [this._burning.night, this._burning.red, ...(this._burning.extra || [])]) if (o && o.active) o.destroy();
    if (this._festival) { const { fire, glow } = this._festival; if (fire && fire.active) { fire.anims.stop(); fire.setTint(0x3a3430); } if (glow && glow.active) glow.destroy(); }   // the bonfire is ash at dawn
    this._burning = null; this._festival = null;
  }
  // ---- CUTSCENES (docs/CUTSCENE-SPEC.md): the HOST the runner (src/systems/Cutscene.js) drives, one play/end pair
  // per step kind; the scenes themselves are data (src/data/cutscenes.js), keyed '<quest>:<node>' and played before
  // that node shows. Esc skips to every step's end state; finish() kills the scene's own tweens/timers.
  _playCut(key, after) {   // after: for a scene outside dialogue (the return); otherwise the dialogue line it preceded shows
    if (this.dlgBox) this.dlgBox.setVisible(false); Movement.stop(this.player);
    this._cut = new Cutscene(CUTSCENES[key], this._cutHost(), { log: (m) => console.warn(m), onDone: () => {
      this._cut = null;
      if (after) { this._cutCleanup(); after(); } else if (this._dlg) { this.dlgBox.setVisible(true); this._renderNode(); } } }).start();
  }
  // the return (CUTSCENE 'return'): villagers near the road turn to look as you walk in, and their faces say what they
  // remember (kind childhood: a heart; cruel: a wary '?'; in between: a quiet '...') — the reactive welcome, SHOWN
  _cutTownTurns() {
    const m = this.karma.morality ?? 0, kind = m >= 20 ? 'heart' : (m <= -20 ? 'what' : 'dots');
    const near = (this.npcLife?.movers || []).map((x) => x.npc).filter((c) => c && c.active && c.visible && Math.hypot(c.x - this.player.x, c.y - this.player.y) < TILE * 11).slice(0, 6);
    near.forEach((c, i) => { const e = this.time.delayedCall(900 + i * 450, () => { if (!c.active) return; this._cutFace(c, this.player.x - c.x, this.player.y - c.y); this._emote(c, kind); }); (this._cutTm || (this._cutTm = [])).push(e); });
  }
  _cutPos(at) {
    const p = this.player;
    if (at === 'player' || at == null) return { x: p.x, y: p.y };
    if (at === 'bonfire') { const w = this._childSites && this._childSites.M5; return w ? { x: w.x - 66, y: w.y + 34 } : { x: p.x, y: p.y }; }
    if (typeof at === 'object' && at.dx != null) return { x: p.x + at.dx * TILE, y: p.y + (at.dy || 0) * TILE };
    if (typeof at === 'object' && at.x != null) return { x: at.x, y: at.y };
    const a = this._cutActor(at); return a ? { x: a.x, y: a.y } : { x: p.x, y: p.y };
  }
  _cutActor(name) {
    if (name === 'player') return this.player;
    const tmp = this._cutActors && this._cutActors[name]; if (tmp && tmp.active) return tmp;
    const spr = (this.npcSolids ? this.npcSolids.getChildren() : []).find((c) => c && c.active && (c.name === name || ((c.getData && c.getData('def')) || {}).name === name));
    if (!spr) return null;
    const m = (this.npcLife?.movers || []).find((x) => x.npc === spr);
    if (m) { m.delay = 1e9; m.target = null; m.trip = null; m.path = null; (this._cutFrozen || (this._cutFrozen = new Set())).add(m); }
    if (spr.body) spr.body.setVelocity(0, 0);
    return spr;
  }
  _cutFace(spr, dx, dy) { spr.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); if (spr._applyState) spr._applyState(); }
  _cutPlace(s) {
    const at = this._cutPos(s.at);
    let a = this._cutActor(s.actor);
    if (!a) {
      const def = (GREENHOLLOW.npcs || []).find((n) => n.name === (s.from || s.actor)); if (!def || !def.parts) return null;
      a = new Character(this, at.x, at.y, { parts: def.parts, facing: 'up', speed: 0 }); a.name = s.actor;
      DepthSort.track(a, a.body.offset.y + a.body.height); this._reconcileCameras();
      (this._cutActors || (this._cutActors = {}))[s.actor] = a;
    }
    this.tweens.killTweensOf(a); a.x = at.x; a.y = at.y; a.setVisible(true); if (a.body) { a.body.enable = true; a.body.reset(a.x, a.y); }
    return a;
  }
  _cutBarsSet(on, ms, done) {
    const W = this.scale.width, H = this.scale.height, BH = Math.round(H * 0.1);
    if (on && !this._cutBars) {
      const d = ((this.dlgBox && this.dlgBox.depth) || DEPTH.OVERLAY + 11) - 1;
      const top = this.add.rectangle(0, -BH, W, BH, 0x000000).setOrigin(0, 0).setScrollFactor(0).setDepth(d);
      const bot = this.add.rectangle(0, H, W, BH, 0x000000).setOrigin(0, 0).setScrollFactor(0).setDepth(d);
      this._toScreen([top, bot]); this._cutBars = { top, bot, BH };
      if (this._cutHudWas == null && this.hud2) { this._cutHudWas = this.hud2.visible; this.hud2.setVisible(false); }
    }
    const b = this._cutBars; if (!b) { if (done) done(); return; }
    this.tweens.killTweensOf([b.top, b.bot]);
    const ty = on ? 0 : -b.BH, by = on ? H - b.BH : H;
    if (!ms) { b.top.y = ty; b.bot.y = by; if (!on) this._cutBarsGone(); if (done) done(); return; }
    this.tweens.add({ targets: b.top, y: ty, duration: ms, ease: 'Sine.inOut' });
    this.tweens.add({ targets: b.bot, y: by, duration: ms, ease: 'Sine.inOut', onComplete: () => { if (!on) this._cutBarsGone(); if (done) done(); } });
  }
  _cutBarsGone() {
    const b = this._cutBars; if (b) { this.tweens.killTweensOf([b.top, b.bot]); b.top.destroy(); b.bot.destroy(); } this._cutBars = null;
    if (this._cutHudWas != null && this.hud2) this.hud2.setVisible(this._cutHudWas && !this._hudHidden); this._cutHudWas = null;
  }
  _cutTintSet(s) {
    if (this._cutTint) { this._cutTint.destroy(); this._cutTint = null; }
    if (s.tint == null) return null;
    const W = this.scale.width, H = this.scale.height;
    const r = this.add.rectangle(0, 0, W * 3, H * 3, s.tint, 0).setOrigin(0.3, 0.3).setScrollFactor(0).setDepth(DEPTH.OVERLAY - 5);
    if (this.uiCamera) this.uiCamera.ignore(r); this._cutTint = r; return r;
  }
  // the burst of flame that falls between you and Bram (M6:flee); cleared with the rest of the fire at dawn
  _cutFireWall() {
    if (this._cutWall || !this.anims.exists('flame_burn')) return;
    const b = this._cutActor('Bram'), p = this.player, mx = b ? (b.x + p.x) / 2 : p.x - 16, my = b ? (b.y + p.y) / 2 : p.y;
    this._cutWall = [-10, 6].map((o, i) => { const f = this.add.sprite(mx + i * 4 - 2, my + o, 'fx_flame').setScale(2.6 - i * 0.5).setDepth(DEPTH.OVERLAY - 3).play({ key: 'flame_burn', startFrame: i * 2 }); if (this.uiCamera) this.uiCamera.ignore(f); return f; });
  }
  _cutNight() { const f = this.tod.frac ? this.tod.frac() : 0.9; if (f > 0.22 && f < 0.85) this.tod.setFrac(0.9); }   // M6: the eruption comes at night
  _cutDawn() {   // M6:grief, under the black: the NEXT morning's grey first light (never runs the clock back), smoke from every roof that burned
    if (this.tod.setFrac) this.tod.setFrac(0.235, this.tod.dayCount() + 1);   // inside 'dawn' (starts 0.22): the HUD says Dawn like the text
    if (this._dawnSmoke || !this.textures.exists('fx_speck')) return; this._dawnSmoke = true;
    for (const p of (this._burnSpots || [])) {
      const sm = this.add.particles(p.x, p.y, 'fx_speck', { speedY: { min: -26, max: -12 }, speedX: { min: -6, max: 10 }, lifespan: 5600, frequency: 80,
        scale: { start: 3, end: 8 }, tint: [0x6a6a6e, 0x8a8a8e, 0x4e4e52], alpha: { start: 0.7, end: 0 } }).setDepth(DEPTH.OVERLAY - 3);
      if (this.uiCamera) this.uiCamera.ignore(sm); this._regionObjs.push(sm);
    }
  }   // M6:grief: grey first light, set under the black
  _cutCleanup() {
    if (this._cut) { const c = this._cut; this._cut = null; c.onDone = () => {}; c.skip(); }
    if (this._cutBars) this._cutBarsGone();
    for (const m of (this._cutFrozen || [])) { m.delay = 1; if (m.npc && m.npc.body && m.npc.visible) m.npc.body.enable = true; } this._cutFrozen = null;
    const acts = Object.values(this._cutActors || {}); this._cutActors = null;
    if (acts.length) this.time.delayedCall(1200, () => acts.forEach((a) => a && a.active && a.destroy()));
  }
  _cutHost() {
    const cam = this.cameras.main, CALLS = ['_burnFx', '_clearBurnFx', '_cutFireWall', '_cutNight', '_cutDawn', '_cutTownTurns'];
    const tw = (cfg) => { const t = this.tweens.add(cfg); (this._cutTw || (this._cutTw = [])).push(t); return t; };
    const later = (ms, fn) => { const e = this.time.delayedCall(ms, fn); (this._cutTm || (this._cutTm = [])).push(e); return e; };
    const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
    const walkTo = (s, a) => { if (s.to === 'player') { const p = this.player, side = a.x <= p.x ? -1 : 1; return { x: p.x + side * 30, y: p.y }; } return this._cutPos(s.to); };
    const face = (s) => { const a = this._cutActor(s.face); if (!a) return false; if (s.to) { const b = this._cutPos(s.to); this._cutFace(a, b.x - a.x, b.y - a.y); } else if (s.dir) { a.facing = s.dir; if (a._applyState) a._applyState(); } return true; };
    const end = {
      bars: (s) => this._cutBarsSet(!!s.bars, 0),
      view: (s) => { if (cam.panEffect) cam.panEffect.reset(); const p = this._cutPos(s.view); if (s.view === 'player') cam.startFollow(this.player, true, 0.16, 0.16); else { cam.stopFollow(); cam.centerOn(p.x, p.y); } },
      walk: (s) => { const a = this._cutActor(s.walk); if (!a) return; this.tweens.killTweensOf(a); const to = walkTo(s, a); a.x = to.x; a.y = to.y; if (a.body) { a.body.enable = true; a.body.reset(a.x, a.y); } if (a.setState) a.setState('idle'); },
      face: (s) => face(s),
      actor: (s) => this._cutPlace(s),
      hide: (s) => { const a = this._cutActor(s.hide); if (a) { a.setVisible(false); if (a.body) a.body.enable = false; } },
      fade: (s) => { cam.resetFX(); if (s.fade === 'out') cam.fadeOut(1, ...rgb(s.colour || 0)); },
      tint: (s) => { const r = this._cutTintSet(s); if (r) r.fillAlpha = s.a ?? 0.3; },
      call: (s) => { if (CALLS.includes(s.call) && typeof this[s.call] === 'function') this[s.call](); },
    };
    const play = {
      bars: (s, done) => this._cutBarsSet(!!s.bars, 400, done),
      view: (s, done) => {
        if (!s.ms) { end.view(s); return done(); }
        const p = this._cutPos(s.view); cam.stopFollow();
        cam.pan(p.x, p.y, s.ms, 'Sine.easeInOut', true, (c, t) => { if (t < 1) return; if (s.view === 'player') cam.startFollow(this.player, true, 0.16, 0.16); done(); });
      },
      walk: (s, done) => {
        const a = this._cutActor(s.walk); if (!a) return false;
        const to = walkTo(s, a), dx = to.x - a.x, dy = to.y - a.y, spd = +s.speed || 120;
        this._cutFace(a, dx, dy); if (a.body) a.body.enable = false; if (a.setState) a.setState('walk', spd);
        tw({ targets: a, x: to.x, y: to.y, duration: Math.max(1, Math.hypot(dx, dy) / spd * 1000), onComplete: () => { if (a.body) { a.body.enable = true; a.body.reset(a.x, a.y); } if (a.setState) a.setState('idle'); done(); } });
      },
      face: (s, done) => { if (!face(s)) return false; done(); },
      emote: (s, done) => { const a = this._cutActor(s.emote); if (!a) return false; this._emote(a, s.icon || 'bang'); done(); },
      actor: (s, done) => { if (!this._cutPlace(s)) return false; done(); },
      hide: (s, done) => { if (!this._cutActor(s.hide)) return false; end.hide(s); done(); },
      shake: (s, done) => { cam.shake(+s.shake || 300, s.i || 0.008); later(+s.shake || 300, done); },
      flash: (s, done) => { const ms = +s.ms || 300; cam.flash(ms, ...rgb(s.flash)); later(ms, done); },
      fade: (s, done) => { const ms = +s.ms || 600, c = rgb(s.colour || 0); if (s.fade === 'out') cam.fadeOut(ms, ...c); else cam.fadeIn(ms, ...c); later(ms, done); },
      tint: (s, done) => { const r = this._cutTintSet(s); if (!r) return done(); if (!s.ms) { r.fillAlpha = s.a ?? 0.3; return done(); } tw({ targets: r, fillAlpha: s.a ?? 0.3, duration: s.ms, onComplete: done }); },
      sfx: (s, done) => { this._sfx(s.sfx, s.vol ?? 0.5); done(); },
      wait: (s, done) => { later(+s.ms || 0, done); },
      call: (s, done) => { if (!CALLS.includes(s.call) || typeof this[s.call] !== 'function') return false; this[s.call](); done(); },
    };
    const finish = () => {
      (this._cutTw || []).forEach((t) => { try { t.stop(); } catch (_) {} }); this._cutTw = [];
      (this._cutTm || []).forEach((e) => { try { e.remove(false); } catch (_) {} }); this._cutTm = [];
      if (cam.panEffect && cam.panEffect.isRunning) cam.panEffect.reset();
      cam.startFollow(this.player, true, 0.16, 0.16);
    };
    return { play, end, finish };
  }
  // After a childhood beat completes, fire the next NON-physical link: the festival's wrong night → the burning
  // (M6, the catastrophe — no "go-to" trigger; it comes to you). M6 then records time_skip → _doTimeSkip → adult.
  _onChildQuestComplete(qid) {
    if (!this.isChild) return;
    if (qid === 'M5') this._kickM6();
  }
  // the burning comes to you — and it must ALWAYS come: retry while a dialogue/menu is open (a one-shot check that
  // found a box open, or a save reloaded between M5 and M6, left the childhood stuck with no trigger)
  _kickM6(delay = 1100) { this._kickQuest('M6', delay, true); }
  // AUTO-START a story beat that COMES TO YOU (M6 the burning, M7 the return). Retries while anything is on screen
  // (dialogue, topics, an interior, the time-skip card) — a one-shot check that found a box open left the story
  // stuck with no trigger (BUILD-RULES I12). child: true = childhood-only, false = adult-only.
  _kickQuest(qid, delay, child) {
    this._kicks = this._kicks || {}; if (this._kicks[qid]) return; this._kicks[qid] = true;
    const tryIt = () => {
      if (this.isChild !== child || this.quests.status(qid) !== 'available') { this._kicks[qid] = false; return; }
      if (this._dlg || this._topicsOpen || this._inInterior || this._timeSkipping) { this.time.delayedCall(700, tryIt); return; }
      this._kicks[qid] = false; this._startQuestDialogue(qid);
    };
    this.time.delayedCall(delay, tryIt);
  }

  // ---- M2 "Chores + Mischief" — the PHYSICAL go-and-do (no narrated advance) ------------------------------
  // Places the egg-nest + saplings interactables and SPAWNS Henrietta (child-only ambient hen). Each chore
  // ADVANCES M2 only on a real interact at the real site; the hen step is a genuine CHASE + CATCH. Sites come
  // from WORLD.m2 (local tiles), offset by the region origin → the quest data stays region-agnostic.
  _buildM2(R) {
    const m2 = R.m2; if (!m2) return;
    const ox = R.origin.x, oy = R.origin.y, c = (s) => ({ x: ox + s.tx * TILE + TILE / 2, y: oy + s.ty * TILE + TILE / 2 });
    this._m2Sites = { eggs: c(m2.eggs), water: c(m2.water), pen: c(m2.pen), henHome: c(m2.henHome),
      roam: { x0: ox + m2.roam.x0 * TILE, y0: oy + m2.roam.y0 * TILE, x1: ox + m2.roam.x1 * TILE, y1: oy + m2.roam.y1 * TILE } };
    // her roost sat 48px OUTSIDE the roam box, so the first flee step clamped her in: a one-frame jump (audit 2026-12-13)
    { const r = this._m2Sites.roam, h = this._m2Sites.henHome; r.x0 = Math.min(r.x0, h.x - 8); r.x1 = Math.max(r.x1, h.x + 8); r.y0 = Math.min(r.y0, h.y - 8); r.y1 = Math.max(r.y1, h.y + 8); }
    // INTERACTION-VERB SYSTEM (item 3): the chores resolve to real VERBS, not text steps. The action button's
    // prompt names the verb. COLLECT eggs (physical ground objects you pick up). WATER. PICK UP Henrietta.
    // EGGS — physical collectable objects at the coop nest (COLLECT verb), present while the eggs chore is current.
    this._eggs = [];
    const eggsStep = this.isChild && this.quests.status('M2') === 'active' && this.quests.defs.M2.steps[this.quests.step.M2]?.id === 'eggs';
    if (eggsStep) {
      const nest = this._m2Sites.eggs;
      for (let i = 0; i < 3; i++) { const e = this.add.image(nest.x + (i - 1) * 9, nest.y + (i % 2) * 5 - 2, 'egg').setScale(0.62).setDepth(DEPTH.FLOOR + 4); DepthSort.trackProp(e, { offX: 0, offY: 4, w: 9, h: 7 }); this._regionObjs.push(e); this._eggs.push(e); }
    }
    Interaction.register({ x: this._m2Sites.eggs.x, y: this._m2Sites.eggs.y + 4, prompt: 'Collect the eggs', onInteract: () => this._m2Chore('eggs') });
    // SAPLINGS — a visible row of three young trees at the water site (there was NO art: the chore pointed at bare
    // grass — player-pass 2026-12-11). Drawn here (ours): soil ring, stake, leaf clump; soil darkens once watered.
    if (!this.textures.exists('sapling_dry')) {
      const P = ['....GG....', '..GgGGG...', '.GGGgGGG..', '..GGGGgG..', '...GGG....', '....T.S...', '....T.S...', '....T.S...',
                 '....T.S...', '..ddTdSd..', '.dddddddd.'];
      for (const [key, d] of [['sapling_dry', 0x8a6a42], ['sapling_wet', 0x4e3a22]]) {
        const C = { G: 0x4f9a3a, g: 0x77c25a, T: 0x6b4a2a, S: 0xc8a46a, d }, k = 2, g = this.make.graphics({ x: 0, y: 0, add: false });
        P.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch] != null) g.fillStyle(C[ch], 1).fillRect(x * k, y * k, k, k); }));
        g.generateTexture(key, 20, 22); g.destroy();
      }
    }
    const wetNow = this.quests.status('M2') === 'complete' || (this.quests.status('M2') === 'active' && this.quests.step.M2 > 1);
    this._saplings = [-18, 0, 18].map((ox2) => {
      const sp = this.add.image(this._m2Sites.water.x + ox2 * 1.3, this._m2Sites.water.y - 6, wetNow ? 'sapling_wet' : 'sapling_dry').setScale(1.4).setDepth(DEPTH.FLOOR + 4);
      DepthSort.trackProp(sp, { offX: 0, offY: 13, w: 16, h: 5 }); this._regionObjs.push(sp); return sp;
    });
    Interaction.register({ x: this._m2Sites.water.x, y: this._m2Sites.water.y + 4, prompt: 'Water the saplings', onInteract: () => this._m2Chore('water') });
    // Henrietta — child-only. Spawns at her roost; flees once the chase begins; PICKED UP + carried on the catch.
    if (this.isChild) {
      const chosen = this.quests.chosenOn('M2'), done = this.quests.status('M2') === 'complete';
      const home = this._m2Sites.henHome, hen = this.add.sprite(home.x, home.y, 'hen').setScale(0.85).setTint(0xb9824a);   // brown hen (sheet is white)
      DepthSort.trackProp(hen, { offX: 0, offY: 6, w: 14, h: 12 });   // sort by the hen's feet (the game-wide rule)
      this._regionObjs.push(hen); this._hen = hen;
      if (done && (chosen === 'kick' || chosen === 'free')) { hen.setVisible(false); this._henState = 'settled'; }
      else {
        const stepId = this.quests.status('M2') === 'active' ? this.quests.defs.M2.steps[this.quests.step.M2]?.id : null;
        this._henState = stepId === 'hen' ? 'flee' : 'idle';
        hen.play(this._henState === 'flee' ? 'hen_down' : 'hen_peck');
      }
      Interaction.register({ target: hen, targetOffY: -4, prompt: 'Pick up Henrietta', prefer: () => this._henState === 'flee', onInteract: () => this._henCatch() });
    }
  }

  // M3 THE COIN — a real purse in the mud (pixel art drawn here, ours). Shown only while M3 is offerable; picking
  // it up opens the find → merchant choice (the narration's "a few steps off" is now true: Phil is right there).
  _buildM3(R) {
    const s = R.m3 && R.m3.purse; if (!s || !this.isChild || this.quests.status('M3') === 'complete' || this._pursePicked) return;
    if (!this.textures.exists('purse_drop')) {
      const P = ['....SS....', '...S..S...', '..LLLLLL..', '.LLDLLLLL.', 'LLLLLLDLLL', 'LLDLLLLLLL', 'LLLLLLLLDL',
                 '.LLLLLLLL.', '..LLLLLLGG', '.........G'];
      const C = { S: 0xd8b07a, L: 0x8a5532, D: 0x5a3418, G: 0xf2c94c }, k = 2, g = this.make.graphics({ x: 0, y: 0, add: false });
      P.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch] != null) g.fillStyle(C[ch], 1).fillRect(x * k, y * k, k, k); }));
      g.fillStyle(0xf2c94c, 1).fillRect(22, 14, 4, 4).fillStyle(0xb8860b, 1).fillRect(26, 18, 2, 2);   // two coins spilled
      g.generateTexture('purse_drop', 28, 20); g.destroy();
    }
    const x = R.origin.x + s.tx * TILE + TILE / 2, y = R.origin.y + s.ty * TILE + TILE / 2;
    const img = this.add.image(x, y, 'purse_drop').setScale(1.5).setDepth(DEPTH.FLOOR + 4);
    DepthSort.trackProp(img, { offX: 0, offY: 9, w: 20, h: 10 }); this._regionObjs.push(img); this._purse = img;
    const offerable = () => ['available', 'active'].includes(this.quests.status('M3')) && !this._pursePicked;
    img.setVisible(offerable());
    const ev = this.time.addEvent({ delay: 500, loop: true, callback: () => { if (img.active) img.setVisible(offerable()); } });   // appears the moment M3 unlocks
    img.once('destroy', () => ev.remove(false));
    // a TWINKLE every ~1.8s on the spilled coins (a 4-point white star that pops and fades) so the eye finds it
    const tw = this.add.star(x + 12, y + 2, 4, 1, 5, 0xffffff).setDepth(DEPTH.FLOOR + 5).setAlpha(0); this._regionObjs.push(tw);
    this.tweens.add({ targets: tw, alpha: { from: 0, to: 1 }, scale: { from: 0.4, to: 1.2 }, duration: 260, yoyo: true, repeatDelay: 1500, repeat: -1,
      onRepeat: () => tw.setVisible(img.active && img.visible) });
    img.once('destroy', () => tw.destroy());
    Interaction.register({ x, y: y + 4, prompt: 'Pick up the purse', when: offerable, onInteract: () => this._pursePickup() });
  }
  _pursePickup() {
    if (this._dlg || !this._purse || !this._purse.active) return;
    this._pursePicked = true; this._sfx('sfx_pickup', 0.8);
    DepthSort.untrack(this._purse); this._purse.destroy(); this._purse = null;
    this._startQuestDialogue('M3');   // find (narration) → merchant: return / keep / gift
  }
  // a chore interact — advances M2 ONLY when it's that chore's step (the doing, in the world).
  _m2Chore(which) {
    if (this._dlg) return;
    const active = this.quests.status('M2') === 'active';
    const stepId = active ? this.quests.defs.M2.steps[this.quests.step.M2]?.id : null;
    if (which === 'eggs' && stepId === 'eggs') {
      // COLLECT verb — pick up each physical egg object (remove its sprite with a pop), then advance.
      for (const e of (this._eggs || [])) { if (e && e.active) { this._itemGetFx(e.x, e.y - 4, 'egg', 0xffffff); DepthSort.untrack(e); e.destroy(); } }
      this._eggs = [];
      this.quests.advance('M2'); this._sfx('sfx_pickup', 0.8);
      this._banner('Eggs collected. Now water the orchard saplings.', 2200); this._refreshTracker && this._refreshTracker();
    } else if (which === 'water' && stepId === 'water') {
      this.quests.advance('M2'); this._sfx('sfx_confirm', 0.7);
      for (const sp of (this._saplings || [])) if (sp && sp.active) { sp.setTexture('sapling_wet'); this._itemGetFx(sp.x, sp.y - 6, 'ow_orb', 0x7fc8ff); }
      this._banner("Saplings watered. Now catch Henrietta — she's loose in the meadow!", 2400); this._refreshTracker && this._refreshTracker();
      if (this._hen) { this._henState = 'flee'; }   // the hen bolts
    } else if (stepId === 'hen' && this._hen && this._hen.active && Math.hypot(this._hen.x - this.player.x, this._hen.y - this.player.y) < INTERACTION_RADIUS) {
      this._henCatch();   // the nest/coop shares the pen tile with Henrietta's roost — on the hen step, a press here IS the catch
    } else {
      this._startGreeting('', [which === 'eggs' ? 'A nest of warm eggs in the coop. (Ask Mara what needs doing first.)'
        : 'The orchard saplings, thirsty in the sun. (Ask Mara what needs doing first.)']);
    }
  }

  // the CATCH — fires only when the player has actually cornered Henrietta on the hen step; opens the
  // seeded catch/kick/free choice (dialogue.start='chase'), which completes + rewards M2 via `complete:M2`.
  _henCatch() {
    if (this._dlg) return;
    const onHenStep = this.quests.status('M2') === 'active' && this.quests.defs.M2.steps[this.quests.step.M2]?.id === 'hen';
    if (onHenStep) {
      // PICK UP + CARRY verb — lift Henrietta OVERHEAD (held above the head, follows the player), then the moral
      // choice (catch=place in pen / kick / free). FLAG: a held-overhead carry-pose + a throw arc are deferred
      // (no LPC lift/carry frames; using the seated hen rendered above the head as the minimum coherent carry).
      this._henState = 'carried'; this._sfx('sfx_select', 0.7);
      if (this._hen) this._hen.play('hen_peck');
      this._startQuestDialogue('M2');   // the seeded catch/kick/free choice — completes M2 on the pick (complete:M2)
    } else this._startGreeting('', ['Henrietta the brown hen pecks at the dirt, unbothered.']);
  }
  // HIT verb reactions — the blunt unarmed punch makes nearby ANIMALS + NPCs REACT (never killed with safety on):
  // the hen flees + squawks; an NPC staggers (a small recoil) + protests. Pure reaction; no damage, no harvest.
  _applyHitReactions() {
    const f = FACE_VEC[this.player.facing] || FACE_VEC.down;
    const hx = this.player.x + f.x * 16, hy = this.player.y + f.y * 16, reach = 26;
    if (this._hen && this._hen.active && this._henState !== 'carried' && this._henState !== 'settled' && Math.hypot(this._hen.x - hx, this._hen.y - hy) < reach) {
      this._henState = 'flee'; this._sfx('sfx_deny', 0.5);                    // squawk-ish + bolt
      const r = this._m2Sites && this._m2Sites.roam; const nx = this._hen.x + f.x * 10, ny = this._hen.y + f.y * 10;
      this._hen.x = r ? Phaser.Math.Clamp(nx, r.x0, r.x1) : nx; this._hen.y = r ? Phaser.Math.Clamp(ny, r.y0, r.y1) : ny;
      this._banner('*BWAAK!* Henrietta flaps off in a fury.', 1400);
    }
    for (const n of (this.npcSolids ? this.npcSolids.getChildren() : [])) {
      if (!n.active || Math.hypot(n.x - hx, n.y - hy) >= reach + 6) continue;
      // HIT-ESCALATION — a repeated assault on the SAME NPC ramps the reaction: protest → warning → they break off
      // and leave (per-NPC count on the sprite). A protected child cries off; an adult stalks away. (Reaction only —
      // never damage; combat safety unchanged.) Genre ref: Zelda/Stardew villagers escalate then disengage if you
      // keep swinging at them, rather than repeating one flat line forever.
      const prot = !!(n.getData && n.getData('protected'));
      const c = ((n.getData && n.getData('hitCount')) || 0) + 1; n.setData('hitCount', c);
      const lines = prot
        ? ['"Ow! Quit it!"', '"Stop it — I\'ll tell on you!"', '"Leave me ALONE!" *they bolt away in tears*']
        : ['"Hey! What was THAT for?!"', '"Quit it — I\'m warning you, whelp."', '"That\'s IT. I\'m done with you." *turns and stalks off*'];
      this._banner(lines[Math.min(c, lines.length) - 1], 1600);
      if (c >= 3) {   // third strike: break off — the NPC retreats two tiles AWAY from the player (no more flat flinch)
        this._sfx('sfx_deny', 0.5);
        const ax = n.x - this.player.x, ay = n.y - this.player.y, m = Math.hypot(ax, ay) || 1;
        this.tweens.add({ targets: n, x: n.x + (ax / m) * 64, y: n.y + (ay / m) * 64, duration: 600, ease: 'Quad.out', onComplete: () => { if (n.body) n.body.reset(n.x, n.y); } });
      } else {
        this._sfx('sfx_hit', 0.4);
        this.tweens.add({ targets: n, x: n.x + f.x * 6, y: n.y + f.y * 6, duration: 80, yoyo: true, ease: 'Quad.out', onComplete: () => { if (n.body) n.body.reset(n.x, n.y); } });   // flinch/recoil
      }
      break;
    }
  }

  // per-frame hen behaviour: peck at home, FLEE the player on the hen step (slower than the child, so it's
  // catchable by cornering), settle into the pen on a gentle catch / vanish on kick or freed.
  // The eggs chore becomes current AFTER the region built (M2 starts at Mara, later), so (re)spawn the physical
  // egg objects at the coop whenever the eggs step is active and none are placed. Collecting advances the step,
  // so they never re-spawn after pickup.
  _m2MaybeSpawnEggs() {
    if (!this.isChild || !this._m2Sites) return;
    const onEggs = this.quests.status('M2') === 'active' && this.quests.defs.M2.steps[this.quests.step.M2]?.id === 'eggs';
    if (!onEggs || (this._eggs && this._eggs.length)) return;
    const nest = this._m2Sites.eggs; this._eggs = [];
    for (let i = 0; i < 3; i++) { const e = this.add.image(nest.x + (i - 1) * 9, nest.y + (i % 2) * 5 - 2, 'egg').setScale(0.62).setDepth(DEPTH.FLOOR + 4); DepthSort.trackProp(e, { offX: 0, offY: 4, w: 9, h: 7 }); this._regionObjs.push(e); this._eggs.push(e); }
  }
  // ROUTE PUZZLES + ONE-WAY LEDGES (WORLD-SCALE-SPEC §5). The logic is the write-once Puzzle system; this adapter draws
  // the pieces (our own pixel art for the plate / gate / ledge lip; the boulder is the vetted rock art), gives blocks and
  // closed gates real colliders, pushes a block with the game's push verb (E while facing it, one tile per press), and
  // on a solve chimes, pans the camera to what opened (Zelda's solve-and-show) and saves it. One-way ledge: a static body
  // whose TOP face does not collide, so you hop down through it but its bottom face stops you climbing back up.
  _puzzleTextures() {
    if (this.textures.exists('pz_plate_up')) return;
    const draw = (key, w, h, rows, C, k = 2) => { const g = this.make.graphics({ x: 0, y: 0, add: false });
      rows.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch] != null) g.fillStyle(C[ch], 1).fillRect(x * k, y * k, k, k); })); g.generateTexture(key, w, h); g.destroy(); };
    const plate = (lift) => ['..............', '.oooooooooooo.', '.o' + (lift ? 'LLLLLLLLLL' : 'DDDDDDDDDD') + 'o.', '.o' + (lift ? 'LMMMMMMMML' : 'DddddddddD') + 'o.',
      '.o' + (lift ? 'LMMMMMMMML' : 'DddddddddD') + 'o.', '.o' + (lift ? 'LMMMMMMMML' : 'DddddddddD') + 'o.', '.o' + (lift ? 'LMMMMMMMML' : 'DddddddddD') + 'o.',
      '.o' + (lift ? 'LMMMMMMMML' : 'DddddddddD') + 'o.', '.o' + (lift ? 'LMMMMMMMML' : 'DddddddddD') + 'o.', '.o' + (lift ? 'SSSSSSSSSS' : 'DDDDDDDDDD') + 'o.', '.oooooooooooo.', '..............'];
    const PC = { o: 0x2a1d12, L: 0xc89a52, M: 0x9c7038, S: 0x6a4a24, D: 0x5a3e1e, d: 0x704e28 };   // rusted bronze: never mistaken for a grey waystone
    draw('pz_plate_up', 28, 24, plate(true), PC); draw('pz_plate_down', 28, 24, plate(false), PC);
    // the toll gate: three tiles of sharpened stakes bound by two iron bands (32 x 96)
    const G = []; for (let y = 0; y < 48; y++) { let r = ''; for (let x = 0; x < 16; x++) { const stake = x % 5 !== 4, tip = y < 3 && (y < Math.abs((x % 5) - 1.5)); const band = y === 12 || y === 13 || y === 36 || y === 37;
      r += !stake || tip ? '.' : band ? 'B' : (x % 5 === 0 ? 'l' : x % 5 === 3 ? 'd' : 'W'); } G.push(r); }
    draw('pz_gate', 32, 96, G, { W: 0x7a5434, l: 0x9a6c44, d: 0x553a22, B: 0x4a4a52 });
    // the ledge lip: a grassy brow over a short earth drop (32 x 14)
    draw('pz_ledge', 32, 22, ['gggggggggggggggg', 'GgGGgGGGgGGgGGgG', 'GGGGGGGGGGGGGGGG', 'eEeeeEeeEeeeEeEe', 'eeeeEeeeeeeeEeee', 'EeeeeEeeeeEeeeeE', 'eeEeeeeeEeeeeeEe', 'EEEEEEEEEEEEEEEE', 'kkkkkkkkkkkkkkkk', 'kKkkKkkkKkkKkkkK', 'KKKKKKKKKKKKKKKK'],
      { g: 0x77c25a, G: 0x4f9a3a, e: 0x7a5a3a, E: 0x64472c, k: 0x3e2c1c, K: 0x1e160e });
  }
  _buildRegionPuzzles(R) {
    this._puzzleTextures();
    const T = TILE, w = (tx) => R.origin.x + tx * T + T / 2, h = (ty) => R.origin.y + ty * T + T / 2;
    for (const L of (R.ledges || [])) for (let i = 0; i < (L.w || 1); i++) {
      const x = w(L.tx + i), y = R.origin.y + L.ty * T + 10;
      const lip = this.add.image(x, y, 'pz_ledge').setDepth(DEPTH.FLOOR + 3); this._regionObjs.push(lip);
      const rect = this.add.rectangle(x, y + 4, T, 22, 0x000000, 0).setVisible(false); this.physics.add.existing(rect, true);   // 22px thick: a thin body can be stepped through on a long frame
      const b = rect.body; b.checkCollision.up = false; b.checkCollision.left = false; b.checkCollision.right = false;   // hop DOWN only
      this.solids.add(rect); this._regionObjs.push(rect);
    }
    if (!R.puzzles) return;
    const [cx, cy] = cidOf(R.origin.x, R.origin.y), saveKey = 'puzzles:' + R.key;
    const P = new PuzzleSet(R.puzzles, this.save.getChunkFlag(cx, cy, saveKey) || {});
    const set = { P, R, cx, cy, saveKey, blocks: {}, plates: {}, gates: {} };
    (this._puzzleSets ||= {})[R.key] = set;
    for (const pc of P.pieces()) {
      if (pc.type === 'plate') { const img = this.add.image(w(pc.tx), h(pc.ty), 'pz_plate_up').setDepth(DEPTH.FLOOR + 2.5); this._regionObjs.push(img); set.plates[pc.id] = img; }
      if (pc.type === 'gate') {
        const gh = (pc.h || 1) * T, gx = w(pc.tx), gy = R.origin.y + pc.ty * T + gh / 2;
        const img = this.add.image(gx, gy, 'pz_gate'); DepthSort.trackProp(img, { offX: 0, offY: gh / 2 - 6, w: 30, h: 10 }); this._regionObjs.push(img);
        const rect = this.add.rectangle(gx, gy, T, gh, 0x000000, 0).setVisible(false); this.physics.add.existing(rect, true); this.solids.add(rect); this._regionObjs.push(rect);
        set.gates[pc.id] = { img, rect, open: false };
        Interaction.register({ x: gx + T * 0.7, y: gy, prompt: 'Examine', when: () => !P.isOpen(pc.id), onInteract: () => this._startGreeting('', ['A heavy toll gate, its chain run to a weight-plate in the yard. Something heavy on that plate would lift it.']) });
      }
      if (pc.type === 'block') {
        const p0 = P.pos[pc.id], spr = this.add.sprite(w(p0.tx), h(p0.ty), 'prop_rock_boulder').setScale(0.6);
        DepthSort.trackProp(spr, { offX: 0, offY: 8, w: 26, h: 12 }); this._regionObjs.push(spr);
        const rect = this.add.rectangle(w(p0.tx), h(p0.ty) + 2, 28, 26, 0x000000, 0).setVisible(false); this.physics.add.existing(rect, true); this.solids.add(rect); this._regionObjs.push(rect);
        set.blocks[pc.id] = { spr, rect };
        Interaction.register({ target: spr, prompt: 'Push', when: () => !P.solved[pc.puzzle], onInteract: () => {
          const f = FACE_VEC[this.player.facing] || FACE_VEC.down, dx = Math.sign(f.x), dy = Math.sign(f.y);
          const solidAt = (tx, ty) => this._solidAt(w(tx), h(ty), rect);
          if (!(dx || dy) || !P.push(pc.id, dx, dy, solidAt)) { this._sfx('sfx_deny', 0.4); return; }
          const q = P.pos[pc.id];
          this.tweens.add({ targets: spr, x: w(q.tx), y: h(q.ty), duration: 170, ease: 'Quad.out' });
          rect.setPosition(w(q.tx), h(q.ty) + 2); rect.body.updateFromGameObject();
          this._sfx('sfx_hit', 0.35); this.cameras.main.shake(70, 0.0016);
        } });
      }
    }
    this._puzzleSync(set, true);
  }
  _puzzleSync(set, instant = false) {
    const { P, R } = set, T = TILE, ft = this.player.body ? this.player.body.center : this.player;   // the FEET stand on a plate, not the chest
    const pl = { tx: Math.floor((ft.x - R.origin.x) / T), ty: Math.floor((ft.y - R.origin.y) / T) };
    for (const [id, img] of Object.entries(set.plates)) img.setTexture(P.pressed(id, pl) ? 'pz_plate_down' : 'pz_plate_up');
    for (const [id, g] of Object.entries(set.gates)) {
      const open = P.isOpen(id, pl); if (open === g.open) continue;
      g.open = open; g.rect.body.enable = !open;
      if (instant) g.img.setVisible(!open).setAlpha(1);
      else if (open) this.tweens.add({ targets: g.img, y: g.img.y - 40, alpha: 0, duration: 650, ease: 'Quad.in', onComplete: () => g.img.setVisible(false) });
      else { g.img.setVisible(true); g.img.setAlpha(1); }
    }
    return pl;
  }
  _puzzleTick() {
    for (const set of Object.values(this._puzzleSets)) {
      const pl = this._puzzleSync(set);
      const fresh = set.P.tick(pl);
      if (!fresh.length) continue;
      this.save.setChunkFlag(set.cx, set.cy, set.saveKey, set.P.toSave()); if (this.saveGame) this.saveGame();
      this._puzzleSync(set);
      this._sting('sting_solve');
      const g = set.gates[fresh[0]];
      if (g) {   // the follow overrides a pan, so pause it: show the gate, hold, come back, then follow again
        const cam = this.cameras.main; cam.stopFollow(); this._solveShow = true;
        cam.pan(g.img.x, g.img.y, 450, 'Sine.easeInOut', true, (c, t) => { if (t < 1) return;
          this.time.delayedCall(700, () => cam.pan(this.player.x, this.player.y, 400, 'Sine.easeInOut', true, (c2, t2) => { if (t2 < 1) return; cam.startFollow(this.player, true, 0.16, 0.16); this._solveShow = false; })); });
      }
      this._banner('Somewhere ahead, a gate grinds open.', 2400);
    }
  }

  // CHILDHOOD LEASH (Van 2026-12-13): the child cannot leave Greenhollow until the time skip. Every childhood quest
  // (M1-M6) lives here, so walking out only skipped the story. Pushing outward at the edge stops you and says why,
  // in the child's world: Mara's rules. The camera clamp (_applyInteriorCamera) keeps the neighbours unseen.
  _childLeash(now) {
    const b = GREENHOLLOW.bounds, p = this.player, body = p.body; if (!b || !body) return;
    const m = CHILD_LEASH_MARGIN, x0 = b.x + m, x1 = b.x + b.w - m, y0 = b.y + m, y1 = b.y + b.h - m;
    let side = null;
    if (p.x <= x0) { side = 'west'; if (body.velocity.x < 0) body.setVelocityX(0); }
    else if (p.x >= x1) { side = 'east'; if (body.velocity.x > 0) body.setVelocityX(0); }
    if (p.y <= y0) { side = 'north'; if (body.velocity.y < 0) body.setVelocityY(0); }
    else if (p.y >= y1) { side = 'south'; if (body.velocity.y > 0) body.setVelocityY(0); }
    if (!side) return;
    const cx = Phaser.Math.Clamp(p.x, x0, x1), cy = Phaser.Math.Clamp(p.y, y0, y1);
    if (cx !== p.x || cy !== p.y) { p.x = cx; p.y = cy; body.reset(cx, cy); }   // a dodge or a shove past the line
    const d = this._inputDir || { dx: 0, dy: 0 };
    const pushing = (side === 'west' && d.dx < 0) || (side === 'east' && d.dx > 0) || (side === 'north' && d.dy < 0) || (side === 'south' && d.dy > 0);
    if (pushing && now >= (this._leashMsgAt || 0)) { this._leashMsgAt = now + 4000; this._leashSaid = OverworldScene.CHILD_LEASH_LINES[side]; this._banner(this._leashSaid, 2600); }
  }
  _henTick(dt) {
    this._m2MaybeSpawnEggs();
    const hen = this._hen; if (!hen || !hen.active) return;
    // CARRIED — held overhead, following the player (the PICK UP/CARRY verb). Drawn above the head.
    if (this._henState === 'carried' && this.quests.status('M2') !== 'complete') {
      hen.x = this.player.x; hen.y = this.player.y - 30; hen.setDepth(DEPTH.OVERLAY + 2);
      if (hen.anims.currentAnim?.key !== 'hen_peck') hen.play('hen_peck');
      return;
    }
    if (this.quests.status('M2') === 'complete' && this._henState !== 'settled') {
      const ch = this.quests.chosenOn('M2'); this._henState = 'settled';
      if (ch === 'catch') this.tweens.add({ targets: hen, x: this._m2Sites.henHome.x, y: this._m2Sites.henHome.y, duration: 700, ease: 'Quad.out', onComplete: () => hen.active && hen.play('hen_peck') });
      else hen.setVisible(false);   // kicked or freed → off she goes
      return;
    }
    if (this._henState !== 'flee') return;
    const dx = hen.x - this.player.x, dy = hen.y - this.player.y, d = Math.hypot(dx, dy);
    if (d < 92) {
      const r = this._m2Sites.roam, sp = 78 * dt, ux = dx / (d || 1), uy = dy / (d || 1);
      let nx = Phaser.Math.Clamp(hen.x + ux * sp, r.x0, r.x1), ny = Phaser.Math.Clamp(hen.y + uy * sp, r.y0, r.y1);
      // she flees only over ground the PLAYER can walk: she used to ignore walls, fences and the pond, so she could
      // run somewhere no one could follow (an uncatchable hen = an unfinishable M2). A blocked step slides along
      // one axis; fully blocked, she stays put (cornered: the catch).
      const solidAt = (x, y) => this.physics.overlapRect(x - 6, y, 12, 8, false, true).some((b) => this.solids.contains(b.gameObject));
      if (solidAt(nx, ny)) { if (!solidAt(nx, hen.y)) ny = hen.y; else if (!solidAt(hen.x, ny)) nx = hen.x; else { nx = hen.x; ny = hen.y; } }
      const mdx = nx - hen.x, mdy = ny - hen.y; hen.x = nx; hen.y = ny;
      const dir = Math.abs(mdx) > Math.abs(mdy) ? (mdx < 0 ? 'left' : 'right') : (mdy < 0 ? 'up' : 'down');
      if (hen.anims.currentAnim?.key !== `hen_${dir}`) hen.play(`hen_${dir}`);
    } else if (hen.anims.currentAnim?.key !== 'hen_peck') { hen.play('hen_peck'); }
  }

  // CLIFFS — render cliff MASSES (rectangles in R.cliffWalls, local tiles) as ONE continuous
  // RenderTexture: every wall tile = the seamless rock FACE; a wall tile with no wall above =
  // the rock-LIP top edge. So cliffs read as continuous faces with a feathered top, NOT
  // scattered single props (QUALITY-SPEC C1: 0 orphan tiles, 0 gaps, perimeter uses the edge).
  // Collision stays the invisible tile-colliders (R.colliders); this is pure visual.
  _buildRegionCliffs(R) {
    const W = R.widthTiles, H = R.heightTiles;
    const wall = Array.from({ length: H }, () => new Uint8Array(W));
    for (const [x, y, w, h] of R.cliffWalls) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const tx = x + i, ty = y + j; if (tx >= 0 && tx < W && ty >= 0 && ty < H) wall[ty][tx] = 1;
    }
    const rt = this.add.renderTexture(R.origin.x, R.origin.y, W * TILE, H * TILE).setOrigin(0, 0).setDepth(DEPTH.FLOOR + 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!wall[y][x]) continue;
      const isTop = (y === 0 || !wall[y - 1][x]);     // no wall above → the lip; else solid face
      rt.draw(isTop ? 'cliff_top' : 'cliff_wall', x * TILE, y * TILE);
    }
    this._regionObjs.push(rt);
  }

  // ENTRY GATE — while the player lacks the keyed deed (shard_1), seal the lane mouths
  // with the rockfall colliders + a diegetic "inspect" prompt explaining the key. Once
  // borne, the pass is simply open (no collider) — gating.js declares this; no soft-lock
  // (shard_1 is earned in the ungated Marsh, so the key always precedes the gate).
  // RPG-FEEL-STANDARD pillar 1 — a gate must READ as its ability (not a generic grey rockfall). Color +
  // prompt are keyed to the gate's deed so a grapple-gorge ≠ a hookshot-chasm ≠ a rockfall at a glance.
  // (Bespoke per-ability gate SPRITES — cracked-wall/ice-block/grapple-anchor — are DEFERRED art; tint +
  // an ability-named inspect deliver the legibility now.)
  static GATE_LOOK = {
    tool_grapple:   { tint: 0x9a6a3a, prompt: 'A sheer gorge — a grapple-anchor juts from the far rim',      hint: 'You could line a GRAPPLE onto that anchor and swing across. (Earned in the Peaks.)' },
    tool_hookshot:  { tint: 0x4a8a9a, prompt: 'A scorched chasm — a hookshot-ring is bolted across it',       hint: 'A HOOKSHOT would catch that ring and pull you over. (Earned at the Coast.)' },
    tool_lantern:   { tint: 0x2a2a38, prompt: 'A boarded, lightless mouth — pitch dark within',               hint: 'You need a LANTERN to brave that dark. (Earned in the Marsh.)' },
    tool_firefrost: { tint: 0xaad4ff, prompt: 'A wall of black ice seals the way',                            hint: 'FIREFROST would thaw this ice. (Earned at Ember Hollow.)' },
    _default:       { tint: 0x8a8f9c, prompt: 'A rockfall bars the road',                                     hint: null },
  };
  _buildRegionGate(R) {
    const g = R.gate;
    if (this.karma.hasDeed(g.deed)) return;                 // unlocked — pass open
    for (const c of g.colliders) {
      const rect = this.add.rectangle(c.x, c.y, c.w, c.h, 0x000000, 0).setVisible(false);
      this.physics.add.existing(rect, true); this.solids.add(rect); this._regionObjs.push(rect);
    }
    const look = OverworldScene.GATE_LOOK[g.deed] || OverworldScene.GATE_LOOK._default;
    const m = this.physics.add.sprite(g.sign.x, g.sign.y, 'prop_rock_crag').setTint(look.tint);
    if (g.deed === 'tool_grapple' || g.deed === 'tool_hookshot') m.setScale(1, 1.4);   // a tall anchor/ring reads as "reach across"
    m.body.enable = false; DepthSort.trackProp(m, solidBox('prop_rock_crag', PROPS['prop_rock_crag'])); this._regionObjs.push(m);
    Interaction.register({ x: g.sign.x, y: g.sign.y + 8, prompt: look.prompt, onInteract: () => this._startGreeting('', [look.hint || g.lockedMsg, ...(look.hint ? [g.lockedMsg] : [])]) });
  }

  // GREYBOX GRANT — a placeholder reward node (a glowing marker) that records the region's tools/
  // shards on interact, so the whole gate-chain is walkable on the skeleton (no real dungeon yet).
  _buildRegionGrant(R) {
    const g = R.grant;
    if (g.deeds.every((d) => this.karma.hasDeed(d))) return;                  // already granted
    const m = this.add.rectangle(g.x, g.y, 28, 28, 0xffcf66, 0.45).setStrokeStyle(2, 0xffe9a8);
    DepthSort.trackProp(m, null); this._regionObjs.push(m);   // box-less greybox → display-bottom feet
    Interaction.register({ x: g.x, y: g.y + 6, prompt: 'Investigate', onInteract: () => {
      g.deeds.forEach((d) => this.karma.recordDeed(d));
      this._startGreeting('', [g.label]);   // (no dev text on screen — BUILD-RULES H8; the real dungeon replaces this, DEFERRED)
    } });
  }

  // ---- THE TIDE (EAST-ROAD-SPEC slice 2c) ----------------------------------------------------------------------------
  // R.tide = { rects:[{x,y,w,h,back:{tx,ty}}], ebbMs, floodMs, warnMs }. Each flat is dry rock under a skin of water at
  // the EBB (walkable) and drowned at the FLOOD (one collider per flat, enabled). The cycle runs off the scene clock, so a
  // rebuild picks it up where it is. Before a flood the water swells in and a surge sounds; a flood that comes while you
  // stand in a flat carries you back to its dry bank (moved BEFORE the collider turns on, so you are never inside it).
  _buildTide(R) {
    const T = R.tide, ox = R.origin.x, oy = R.origin.y, st = { R, T, tiles: [], cols: [], phase: null, a: -1 };
    for (const r of T.rects) {
      for (let ty = r.y; ty < r.y + r.h; ty++) for (let tx = r.x; tx < r.x + r.w; tx++) {
        const img = this.add.image(ox + tx * TILE + TILE / 2, oy + ty * TILE + TILE / 2, 'prop_seawater').setDisplaySize(TILE, TILE)
          .setTint(T.tint || 0x5f93a0).setDepth(DEPTH.FLOOR + 2).setAlpha(0.3);
        this._regionObjs.push(img); st.tiles.push(img);
      }
      const rect = this.add.rectangle(ox + (r.x + r.w / 2) * TILE, oy + (r.y + r.h / 2) * TILE, r.w * TILE, r.h * TILE, 0x000000, 0).setVisible(false);
      this.physics.add.existing(rect, true); this.solids.add(rect); rect.body.enable = false; this._regionObjs.push(rect);
      st.cols.push({ rect, r });
    }
    (this._tides ||= []).push(st);
    this._tideTick(this.time.now);
  }
  // how far the FEET sit below the sprite's y, from the body's fixed geometry: body.center lags a teleport by a physics
  // step (read live it gave 4 px, not 26, right after a reset), so placing the feet from it can land a tile off (I71)
  _feetOff(p) { return p && p.body ? p.body.offset.y * (p.scaleY || 1) + p.body.halfHeight : 0; }
  _tidePhase(T, now) { const t = now % (T.ebbMs + T.floodMs); return { t, phase: t >= T.ebbMs ? 'flood' : t >= T.ebbMs - T.warnMs ? 'warn' : 'ebb' }; }
  _tideTick(now) {
    for (const st of this._tides) {
      const T = st.T, { t, phase } = this._tidePhase(T, now);
      let a = 0.3;
      if (phase === 'flood') a = 0.95;
      else if (t < 500) a = 0.95 - 0.65 * (t / 500);   // the water drains off the rock
      else if (phase === 'warn') { const k = (t - (T.ebbMs - T.warnMs)) / T.warnMs; a = 0.3 + 0.4 * k + 0.07 * Math.sin(now / 55); }
      if (Math.abs(a - st.a) > 0.01) { st.a = a; for (const img of st.tiles) img.setAlpha(a); }
      if (phase === st.phase) continue;
      const first = st.phase === null; st.phase = phase;
      if (phase === 'warn' && !first && this._inInterior) this._sfx('sfx_tide_surge', 0.55);
      if (phase === 'flood') this._tideWash(st);
      for (const c of st.cols) c.rect.body.enable = phase === 'flood';
    }
  }
  _tideWash(st) {
    const p = this.player; if (!p || !p.body) return;
    const ft = p.body.center, lx = Math.floor((ft.x - st.R.origin.x) / TILE), ly = Math.floor((ft.y - st.R.origin.y) / TILE);
    const r = st.T.rects.find((q) => lx >= q.x && lx < q.x + q.w && ly >= q.y && ly < q.y + q.h); if (!r) return;
    const x = st.R.origin.x + r.back.tx * TILE + TILE / 2, y = st.R.origin.y + r.back.ty * TILE + TILE / 2 - this._feetOff(p);   // the FEET on the bank tile (I64)
    p.x = x; p.y = y; p.body.reset(x, y); Movement.stop(p); this._tideWashes = (this._tideWashes || 0) + 1;
    this.cameras.main.flash(260, 150, 190, 210);
    this._banner('The sea pours in and carries you back to the rocks.', 2200);
  }
  // HOOKSHOT RINGS: R.rings = [{ tx, ty, to:{tx,ty} }]: a ring post at each bank (drawn as furniture). E at one, with the
  // hookshot: the line flies to the far ring, clinks, and pulls you over (input locked, body off, so no wall stops it
  // mid-air; the landing is the far post's own dry tile). Without it: what the ring is, and where the hookshot is.
  _buildRings(R) {
    const ox = R.origin.x, oy = R.origin.y;
    for (const g of R.rings) {
      const x = ox + g.tx * TILE + TILE / 2, y = oy + g.ty * TILE + TILE / 2, to = { x: ox + g.to.tx * TILE + TILE / 2, y: oy + g.to.ty * TILE + TILE / 2, feet: true };
      // the point is the RING (14 px up the post), not the tile centre: reach is measured from your sprite's centre, 26 px
      // above your feet, so from beside the post the tile centre was 41 px off (out of reach) while from below it was 6 (I71)
      Interaction.register({ x, y: y - 14, prompt: this.karma.hasDeed('tool_hookshot') ? 'Hookshot across' : 'A bronze ring on a post', onInteract: () => this._hookTo(to) });
    }
  }
  _hookTo(to) {
    if (!this.karma.hasDeed('tool_hookshot')) {
      this._startGreeting('', ['A bronze ring is bolted to a tarred post, and its twin stands across the water.',
        'A HOOKSHOT would catch the far ring and pull you over. (The Drowned Vault keeps one.)']);
      return;
    }
    if (this._hooking) return;
    const p = this.player; this._hooking = true; Movement.stop(p); p._busy = true;
    if (to.feet && p.body) to = { x: to.x, y: to.y - this._feetOff(p) };   // land with the FEET on the far post's tile, never a tile short in the water (I64)
    const dx = to.x - p.x, dy = to.y - p.y; p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (p._applyState) p._applyState();
    this._sfx('sfx_hook', 0.7);
    const line = this.add.graphics().setDepth(DEPTH.OVERLAY - 70); this._regionObjs.push(line);
    const draw = (x1, y1) => { line.clear(); line.lineStyle(2, 0x3a2a1a, 1); line.lineBetween(p.x, p.y - 6, x1, y1); line.lineStyle(1, 0xd8a860, 1); line.lineBetween(p.x, p.y - 7, x1, y1 - 1); };
    const fly = { k: 0 }, sx = p.x, sy = p.y - 6;
    this.tweens.add({ targets: fly, k: 1, duration: 260, onUpdate: () => draw(sx + (to.x - sx) * fly.k, sy + (to.y - 8 - sy) * fly.k),
      onComplete: () => {
        if (p.body) p.body.enable = false;
        this.tweens.add({ targets: p, x: to.x, y: to.y, duration: 380, ease: 'Quad.easeIn', onUpdate: () => draw(to.x, to.y - 8),
          onComplete: () => { line.destroy(); if (p.body) { p.body.enable = true; p.body.reset(to.x, to.y); } p._busy = false; this._hooking = false; } });
      } });
  }

  // ---- AREA TRANSITION (Phase 0): overworld ↔ interior ↔ floor, with a return-stack ----------------
  // THE TIME-SKIP (sys 4) — the canon-toned childhood→adult transition. A held black card ("Ten winters gone"),
  // then the child BECOMES the adult (real adult body + a sword) and wakes in a CHANGED Greenhollow (sys 5's
  // growth flips because time_skip is now set). Fires once, from the M6 burning.
  _doTimeSkip() {
    if (this._timeSkipping) return; this._timeSkipping = true;
    if (this._dlg) this._closeDialogue();
    Movement.stop(this.player);
    // S4: the SAME CardSequence player the intro uses — here a single TIMED beat (auto-advances after 2.4s),
    // and onDone performs the child→adult transition UNDER the cover, then fades the cover out.
    const seq = new CardSequence(this, [{ text: 'Ten winters gone.', hold: 2400 }], {
      manual: false, fontSize: '34px', depth: DEPTH.OVERLAY + 50, register: (objs) => this._toScreen(objs),
      onDone: () => {
        // BECOME THE ADULT (under the cover)
        this._clearBurnFx();   // the night ends under the cover card
        this.isChild = false; this.player.isAdult = true; this.player.isMinor = false;
        if (this.inv.add('iron_shield')) this.inv.equip('iron_shield');   // the adult's kit (was given to the child at boot)
        // child body → the FULL grown set, the same HERO list a reload builds (was body/head/pants/shoes only: the
        // adult walked in shirtless with the child's hair seat — player-pass 2026-12-11). Same slots replace.
        // WARDROBE-SPEC §4: you grow up as YOURSELF (the child's skin + hair colour), not one fixed hero
        this._wearLook();
        this._wearWeapon(); this._scaleHead(this.player); this._syncArmourVisual();
        this._areaStack = []; this._inInterior = false;
        this.player.x = GREENHOLLOW.player.x; this.player.y = GREENHOLLOW.player.y; this.player.body.reset(this.player.x, this.player.y);
        this._unloadAllRegions(); this._maybeToggleRegion(true); this._restream(true);
        this._setInteriorView(false);   // the child may have been indoors: restore the open-world camera AND the ground (the black indoor backdrop + hidden chunk grass stayed = holes in the town; BUILD-RULES I55)
        this.cameras.main.centerOn(this.player.x, this.player.y);
        if (this.saveGame) this.saveGame();   // persist the adult state immediately
        this.tweens.add({ targets: [seq.cover, seq.txt], alpha: 0, duration: 1000, delay: 200, onComplete: () => {
          seq.destroy(); this._timeSkipping = false;
          const arrive = () => { this._banner('You return to Greenhollow, grown. The town is not as you left it.', 3200);
            // M7 "Ten Winters Gone" — the adult-return beat auto-starts here (no giver to find at the gate; Sela is
            // placed in town for the charge). Plays arrive → reactive welcome → forge → Sela's charge → unlocks GH1+.
            this._kickQuest('M7', 1400, false); };
          if (CUTSCENES.return) this._playCut('return', arrive); else arrive();   // CUTSCENE slice 2: you walk back in
        } });
      },
    });
    this._registerUIPanel && this._registerUIPanel(seq.cover); this._registerUIPanel && this._registerUIPanel(seq.txt);   // L5: on the zoom-1 uiCamera, balanced + clamped
  }

  // `to` = an interior region key (enter, pushing the current spot) OR 'back' (pop → exit/descend).
  // Reuses the proven streaming (interiors are REGIONS in a far corner) + SaveManager deltas, so a
  // looted interior chest stays looted, tools/quests/karma persist, and navGates validate interiors.
  // the return chain for an interior with no remembered stack (an old save, a debug warp): walk back through the door
  // that leads INTO each room — a building door outdoors, or another interior's door (cave_f2 → cave_f1 → the meadow)
  _deriveAreaStack(key, depth = 0) {
    if (depth > 4) return [];
    const bd = (this._buildingDoors || []).find((d) => d.to === key);
    if (bd) return [{ x: bd.dcx, y: bd.landY, interior: false }];
    for (const R of REGIONS) {
      const o = (R.interactables || []).find((i) => i.via === 'door' && i.to === key); if (!o) continue;
      const land = { x: o.x, y: o.y + TILE, interior: !!R.interior };   // a step clear of the way in
      return R.interior ? [...this._deriveAreaStack(R.key, depth + 1), land] : [land];
    }
    return [];
  }
  _enterArea(to, returnPos = null) {
    // L4 CRITICAL BEAT — a blocking step refuses the exit until it's done. The opening: the cottage door stays
    // shut until you've spoken with Mara (M1 engaged). Diegetic banner; no transition.
    if (to === 'back' && this._exitBlock && this.region && this.region.key === this._exitBlock.region && !this._exitBlock.done()) {
      this._sfx('sfx_deny', 0.5); this._banner(this._exitBlock.msg, 2000); return;
    }
    if (this._areaT) return; this._areaT = true;                     // debounce mid-transition
    const tok = this._areaTok = (this._areaTok || 0) + 1;            // a deferred exit swap is dropped if another area change superseded it
    if (to === '__gendungeon' || to === '__gencave') { to = this._generateAndInject(to === '__gencave' ? 'cave' : 'dungeon'); if (!to) { this._areaT = false; return; } }
    if (to === 'back') {
      if (this._inInterior && !(this._areaStack || []).length && this.region) this._areaStack = this._deriveAreaStack(this.region.key);   // never a dead exit
      const ret = (this._areaStack || []).pop();
      this._sfx('sfx_door_close', 0.5);                              // the door shuts behind you (WS3)
      if (!(ret && ret.interior)) {
        // STEPPING OUT TO THE OVERWORLD (Van 2026-12-11 "weird lag getting in and out of doors sometimes"): the old
        // snappy swap built ONLY the landing region, so the neighbours were torn down + rebuilt in ONE frame on your
        // first chunk-cross outside = a 140-450ms freeze a step after the door. Now: a short fade to black, the FULL
        // in-range build while black, then the fade-in — the cost lands where a door cut is expected, never mid-walk.
        this.player.body.setVelocity(0, 0);
        const cam = this.cameras.main;
        cam.fadeEffect.start(true, DOOR.EXIT_FADE_MS, 0, 0, 0, true);   // FORCE: a plain fadeOut is IGNORED while another fade runs → the completion never fired → exit hung
        cam.once('camerafadeoutcomplete', () => {
          if (tok !== this._areaTok) return;                          // superseded by a later _enterArea → stale swap, drop it
          if (ret) { this.player.x = ret.x; this.player.y = ret.y; }
          this._inInterior = false;
          this._finishAreaSwap(true);
        });
        return;
      }
      this.player.x = ret.x; this.player.y = ret.y; this._inInterior = true;
    } else {
      const R = REGIONS.find((r) => r.key === to && r.interior);
      if (!R || !R.spawn) { this._areaT = false; return; }
      this._sfx('sfx_door_open', 0.5);                              // the door opens as you step in (WS3)
      // NO-STUCK-ON-LINE: store the RETURN squarely on a clean walkable tile (the yard below the doorway,
      // not the threshold line) so walking back out lands the avatar centred in walkable space.
      (this._areaStack = this._areaStack || []).push({ x: returnPos ? returnPos.x : this.player.x, y: returnPos ? returnPos.y : this.player.y, interior: !!this._inInterior });
      this.player.x = R.spawn.x; this.player.y = R.spawn.y; this._inInterior = true;
      // NO-THRESHOLD-JAM: the spawn coincides with the exit door (against a wall). Nudge the avatar ONE tile
      // INTO the room so you land in open space — not jammed at the inside/outside line — and walk back DOWN
      // to the door to leave. (The exit trigger still fires on the door tile.)
      if (R.widthTiles && R.heightTiles) {
        const sty = Math.floor((R.spawn.y - R.bounds.y) / TILE), stx = Math.floor((R.spawn.x - R.bounds.x) / TILE);
        const dy = sty > R.heightTiles / 2 ? -1 : (sty < R.heightTiles / 2 ? 1 : 0);
        const dx = dy === 0 ? (stx > R.widthTiles / 2 ? -1 : 1) : 0;   // side-door interiors nudge horizontally instead
        this.player.x += dx * TILE; this.player.y += dy * TILE;
      }
    }
    this._finishAreaSwap(false);
  }

  // the swap proper (shared by every door direction). fullBuild = build EVERY in-range region now (the exit-to-
  // overworld path, done under the black fade) instead of only the landing region (interiors: isolated anyway).
  _finishAreaSwap(fullBuild) {
    this.player.body.reset(this.player.x, this.player.y);
    this._lastTile = { tx: Math.floor(this.player.x / TILE), ty: Math.floor(this.player.y / TILE) };  // WALK-THROUGH: spawn ON the door tile → don't re-fire until the player steps OFF then back ON
    this._unloadAllRegions(); this._maybeToggleRegion(true, !fullBuild); this._restream(true);   // primaryOnly: build only the landing region for a SNAPPY swap (neighbours stream in on the first chunk-cross)
    { const [cx, cy] = cidOf(this.player.x, this.player.y); this._lastChunk = `${cx},${cy}`; }   // pin the chunk so the next update frame doesn't immediately re-load ALL neighbours (which would undo the snappy swap)
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this._setInteriorView(this._inInterior);
    // Player-facing place name (never the raw region key); outdoors needs no banner — the fade + the world say it.
    if (this._inInterior && this.region) this._banner(placeName(this.region.key), 1400);
    this._questsOnEnter();
    this.cameras.main.fadeIn(240, 0, 0, 0);   // soft cut on every door swap — also hides the region stream-in pop
    this.time.delayedCall(DOOR.AREA_DEBOUNCE_MS, () => { this._areaT = false; });
  }

  // WALK-IN / WALK-OUT — doors/stairs are walk-trigger zones (genre standard, not press-E). Fires on the
  // RISING EDGE (player just stepped onto a door tile), so spawning on a door tile doesn't re-trigger.
  // Reads the current region's `via:'door'` interactables; reuses _enterArea (return-stack + persistence).
  _checkDoorWalk() {
    if (this._dlg || this._areaT) return;
    const reg = this.region; const T = TILE;
    const ptx = Math.floor(this.player.x / T), pty = Math.floor(this.player.y / T), last = this._lastTile;
    const moved = !(last && last.tx === ptx && last.ty === pty);
    if (moved) {
      this._doorFired = false;   // stepped onto a new tile → a fresh building-door entry is allowed here
      // INTERIOR EXIT / region 'via:door' links — rising-edge walk-onto (no facing gate; you step OUT a door).
      if (reg && reg.interactables) {
        for (const o of reg.interactables) {
          if (o.via !== 'door') continue;
          if (Math.round((o.x - T / 2) / T) === ptx && Math.round((o.y - T / 2) / T) === pty) {
            this._lastTile = { tx: ptx, ty: pty };
            // CHILDHOOD SPINE — a child at the boarded cave-mouth gets the M4 'loose plank' beat (the weeping-flame
            // carving), NOT the empty adult cave interior. Once M4 is done (or as an adult) it's a normal entrance.
            if (o.to === 'cave_f1' && this.isChild && this.quests.status('M4') !== 'complete') {
              const st = this.quests.status('M4');
              if (st === 'available' || st === 'active') { this._childStart('M4'); return; }
              this._startGreeting('', ['Boards and a loose plank — just wide enough for someone small. (Mara had chores first.)']); return;
            }
            // GH4: the adult cave stays boarded until the acolyte hands you the lantern; then walking up to it pries
            // the boards (the 'descend' beat) and it is an open way down from then on
            if (o.to === 'cave_f1' && !this.isChild && !this._caveOpen()) {
              if (this.quests.resumeAt('GH4') === 'descend') { this.quests.clearResume('GH4'); this._startQuestDialogue('GH4', 'descend'); return; }
              this._startGreeting('', ['Boards across the cave-mouth, old and nailed fast. The chapel keeps this shut. (The acolyte would know why.)']); return;
            }
            if (o.gate && !this._gateOpen(o.gate)) { this._startGreeting('', [o.gate.msg || 'The way is shut.']); return; }   // quest-gated door (M9's water-stair)
            this._enterArea(o.to); return;
          }
        }
      }
    }
    // BUILDING DOORWAYS — OPEN → enter; CLOSED/LOCKED → the knock/try/break choice. The pure
    // buildingDoorTrigger decides; we fire it ONCE per tile-occupancy (_doorFired). A 'wait' (on the threshold
    // but not yet facing the doorway) does NOT consume the trigger — re-evaluated each frame, so an off-axis
    // arrival that then faces the door still enters (the item-3 facing gate used to consume here, which
    // stranded the player on a threshold they could no longer enter = the all-buildings regression). Walking
    // PAST (facing along the wall while crossing) stays 'wait' the whole time → never fires.
    // PIXEL-PRECISE walk-in: the player's FEET against the PAINTED doorway (doorTriggerAt). Fires once per entry
    // into a door's zone (rising edge); leaving the zone re-arms it.
    const pb = this.player.body;
    const t = doorTriggerAt(this._buildingDoors, pb ? pb.center.x : this.player.x, pb ? pb.bottom : this.player.y, this.player.facing);
    if (t.action === 'none') this._doorZone = null;
    if (t.door && this._doorZone !== t.door && (t.action === 'enter' || t.action === 'prompt')) {
      {
        this._doorZone = t.door; this._doorFired = true; this._lastTile = { tx: ptx, ty: pty };
        if (t.action === 'prompt') this._openDoorChoice(t.door);
        else { this._openDoorVisual(t.door); this._enterArea(t.door.to, { x: t.door.dcx, y: t.door.landY }); }   // EXIT lands directly in front of the door (the doorway tile), not a tile further out
        return;
      }
    }
    this._lastTile = { tx: ptx, ty: pty };
  }

  // GENERATE a fresh dungeon/cave (Phase 1), validate via navGates inside generate(), and inject it
  // into REGIONS at runtime (a reserved gen slot; re-rolls a new seed each entry). Returns its key.
  _generateAndInject(kind) {
    const slot = kind === 'cave'
      ? { key: 'gen_cave', otx: 440, oty: 540, w: 26, h: 18, floor: 'rock' }
      : { key: 'gen_dungeon', otx: 440, oty: 480, gw: 4, gh: 3, floor: 'rock' };
    slot.seed = (this._genSeed = ((this._genSeed || 1234) + 2654435761) >>> 0);   // vary each entry (re-roll)
    const res = kind === 'cave' ? generateCave(slot) : generateDungeon(slot);
    const region = res.region;
    const i = REGIONS.findIndex((r) => r.key === region.key);   // runtime inject/replace (not in the static source → no gate impact)
    if (i >= 0) REGIONS[i] = region; else REGIONS.push(region);
    this._lastGen = { kind, tries: res.tries, fallback: res.fallback, rooms: region.chests.length };
    return region.key;
  }

  // FIRE-RESPONDS-TO-PURITY (LORE-CANON §5) — a flame at the chapel ward that READS the player's heart:
  // PURE → steady warm gold; CORRUPT → cold, wrong-coloured, flinching; neutral → an honest orange. Diegetic
  // karma feedback (show, never tell). _tickFlame re-tints it each frame by the live purity band.
  _buildChapelFlame(R) {
    const T = TILE, fx = R.origin.x + 19 * T + T / 2, fy = R.origin.y + 11 * T;   // the chapel front (building at tx19)
    const f = this.add.image(fx, fy, 'ow_orb').setBlendMode(Phaser.BlendModes.ADD).setDepth(fy + 200);
    this._chapelFlame = f; this._regionObjs.push(f); this._tickFlame(this.time.now);
  }
  _tickFlame(now) {
    const f = this._chapelFlame; if (!f || !f.active) return;
    const pur = this.karma.get('purity');
    const corrupt = pur <= -20, pure = pur >= 20;
    const flick = Math.sin(now / (corrupt ? 70 : 220)) * (corrupt ? 0.22 : 0.06);   // corrupt = a fast, uneasy flinch
    const tint = pure ? 0xffd86a : corrupt ? 0x4a86e0 : 0xffa040;                    // gold / cold-wrong blue / honest orange
    const baseScale = pure ? 0.78 : corrupt ? 0.5 : 0.64, baseAlpha = pure ? 0.95 : corrupt ? 0.6 : 0.85;
    f.setTint(tint).setScale(baseScale + flick).setAlpha(Math.max(0.25, baseAlpha + flick * 0.6));
  }

  // enclosed look: a dark backdrop over the overworld ground (under the interior floor) + dim bg.
  _setInteriorView(on) {
    if (!this._interiorBg) this._interiorBg = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x07060c, 1).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.FLOOR + 0.5).setVisible(false);
    this._interiorBg.setVisible(!!on);
    this.cameras.main.setBackgroundColor(on ? '#07060c' : '#243a2a');
    // hide the overworld chunk ground/props/decals so the interior reads enclosed (not grass + trees)
    for (const [, c] of this.chunks) { if (c.ground) c.ground.setVisible(!on); for (const s of c.props) if (s.active) s.setVisible(!on); for (const d of (c.decals || [])) if (d.active) d.setVisible(!on); }
    // CAMERA CLAMP TO FOOTPRINT (systemic, every interior) — bound the camera to the interior's exact
    // footprint and zoom IN so the room FILLS the viewport, so NO dark void shows past the walls at any
    // position. A room smaller than the (zoomed) view is centred + locked automatically: Phaser centres the
    // camera on bounds smaller than its viewport. The follow still pans within a larger room, clamping at the
    // walls. Restore the open-world zoom + bounds on exit.
    this._applyInteriorCamera(on);
  }

  // Clamp + zoom-to-fill the main camera for the ACTIVE interior (or restore the overworld). Reads the
  // region's own bounds (interiorRegion declares `bounds` + `interior:true`), so it applies to ALL interiors.
  _applyInteriorCamera(on) {
    const cam = this.cameras.main; let b = this.region && this.region.bounds;
    const vw = this.scale.width, vh = this.scale.height;
    if (on && this.region && this.region.interior && b) {
      const extra = this.region.room ? ROOM_WALL_PX : 0;   // a built room shows its back wall above the top row
      if (extra) b = { x: b.x, y: b.y - extra, w: b.w, h: b.h + extra };
      // INSET the world viewport into the HUD-free safe area (HUD_SAFE) so the room frames inside it and the
      // stats panel / minimap / quests / help bar sit on the dark border — never over the room. Systemic: every
      // interior, any window size. The cover-zoom uses the inset dims so the room still fills the framed area.
      const iw = Math.max(64, vw - HUD_SAFE.right), ih = Math.max(64, vh - HUD_SAFE.top - HUD_SAFE.bottom);
      cam.setViewport(0, HUD_SAFE.top, iw, ih);
      // FIT-TO-ROOM (contain): the zoom that fits the WHOLE footprint in the inset area is the SMALLER of the two
      // axis ratios (cover = max = crops the other axis; that was the bug — big rooms got zoom-capped + cropped).
      // Clamp to the cozy MAX (small rooms) and the not-too-tiny MIN (huge rooms). setBounds still centres a room
      // smaller than the view and pans+clamps at the walls for one too big to fit even at MIN.
      const fit = Math.min(iw / b.w, ih / b.h);
      const zoom = Math.min(INTERIOR_ZOOM_MAX, Math.max(INTERIOR_ZOOM_MIN, fit));
      cam.setZoom(zoom);
      cam.setBounds(b.x, b.y, b.w, b.h);
      // CENTRE a room smaller than the framed area (it used to hug the left edge once the right HUD margin went).
      const rw = Math.min(iw, Math.round(b.w * zoom)), rh = Math.min(ih, Math.round(b.h * zoom));
      cam.setViewport(Math.round((iw - rw) / 2), HUD_SAFE.top + Math.round((ih - rh) / 2), rw, rh);
    } else {
      cam.setViewport(0, 0, vw, vh);   // full screen outdoors
      cam.setZoom(WORLD_ZOOM);
      // CHILDHOOD: the view stops at Greenhollow's edge, so the neighbouring regions (and their monsters) stay unseen
      const gb = GREENHOLLOW.bounds;
      if (this.isChild) cam.setBounds(gb.x, gb.y, gb.w, gb.h); else cam.setBounds(0, 0, WORLD_PX, WORLD_PX);
    }
  }

  _buildPeaksRecords(R) {
    const r = R.records;
    const m = this.physics.add.sprite(r.x, r.y, 'prop_sign').setTint(0x9a8f6a);
    m.body.enable = false; DepthSort.trackProp(m, solidBox('prop_sign', PROPS['prop_sign'])); this._regionObjs.push(m);
    Interaction.register({ x: r.x, y: r.y + 8, prompt: `Read ${r.name}`, onInteract: () => {
      const st = this.quests.status('SP1');
      if (st === 'available' || st === 'active') return this._startQuestDialogue('SP1');
      if (st === 'complete') return this._startGreeting('', ['The Order\'s records, read and damning.']);
      return this._startGreeting('', ['Weathered ledgers of the Order — sealed until the town trusts you (stand with the miners).']);
    } });
  }

  _buildRegionNpc(n) {
    // AGE-VARIANT (sys 3/5) — the town the CHILD sees vs the ADULT's. childOnly NPCs (Bram, the playmate kids)
    // are gone after the fire/time-skip; adultOnly NPCs (the slice cast who arrive/grow up) aren't there yet.
    if (this.isChild && n.adultOnly) return; if (!this.isChild && n.childOnly) return;
    if (n.hideAfter && this.quests.status(n.hideAfter) === 'complete') return;   // scene NPCs that belong to one quest
    if (n.showAfter && this.quests.status(n.showAfter) !== 'complete') return;   // ...and ones who only arrive once a quest is done (Sela at the Spire)
    // moveAfter: once a quest is settled the NPC lives somewhere else (GH1's family goes home to Maren's)
    if (n.moveAfter && this.quests.status(n.moveAfter.quest) === 'complete' && n.tx != null) n = { ...n, x: n.x + (n.moveAfter.tx - n.tx) * TILE, y: n.y + (n.moveAfter.ty - n.ty) * TILE, facing: n.moveAfter.facing || n.facing };
    const npc = new Character(this, n.x, n.y, { parts: n.parts, facing: n.facing || 'down', speed: n.speed ?? 70 });   // ?? not ||: speed 0 means a FIXTURE (keeper, Bazy) — || turned it into 70 and they walked in place
    npc.name = n.name || '';   // tag the built sprite with its NPC name (age-variant proof + debugging)
    npc.setData('def', n);     // the data it was built from (quest markers read its quest/quests)
    this.add.existing(npc); npc.body.setImmovable(false);
    // SOLID to the player + each other (item 1). pushable=false → a bump blocks, never shoves them away.
    // ghost:true exempts (schema for special cases — e.g. a vision/cutscene actor that must pass through).
    if (!n.ghost) { npc.body.pushable = false; this.npcSolids.add(npc); }
    if (n.scale) npc.setScale(n.scale);
    if (n.abed) {   // ABED (GH2's Maren): head on the pillow of the (head-up) bed she's placed on, a blanket to her chin
      npc.setData('abed', true);
      const bl = this.add.rectangle(0, 16, 32, 36, 0x8e3b2e).setStrokeStyle(1, 0x5a2219);   // container-local: layers with her
      const fold = this.add.rectangle(0, -1, 32, 4, 0xe6dccb).setStrokeStyle(1, 0xb9ab95);   // the turned-down sheet
      npc.add([bl, fold]);
    }                 // kids = a smaller villager (proper child skin = a deferred ULPC fetch)
    npc.setData('protected', !!n.protected);            // PROTECTED NPCs (kids) are never harmable/targetable — hard rule (gate-asserted)
    npc.setData('role', n.role || '');                  // 'guard' = confronts a player owing a fine
    // POSTED — an interaction-ANCHOR NPC (shopkeeper / quest-giver / topic-or-social NPC) must STAY at its
    // spot so the player can always find it (they still follow a schedule; they just never free-WANDER).
    // Without this, a scheduleless keeper drifts off its counter and "the shop has no items" (item-5 regression).
    npc.setData('posted', !!(n.shop || n.quest || n.topics || n.social));
    npc.setData('shop', !!n.shop);                       // shopkeepers keep the counter (never stroll)
    DepthSort.track(npc, npc.body.offset.y + npc.body.height);   // sort NPCs by their feet line too (same as the hero)
    if (n.abed) npc._sortBase += 48;   // ABED: she lies ON the bed, so she sorts by the bed's foot, not her own feet
    this._scaleHead(npc);                                         // BIG-HEAD modifier (item 1) — streamed NPCs scale too
    this.npcLife.add(npc, n.schedule, n.tempo);
    this._regionObjs.push(npc);
    for (const q of [n.quest, ...(n.quests || [])].filter(Boolean)) (this._npcByQuest || (this._npcByQuest = {}))[q] = npc;   // objective-arrow target (live)
    Interaction.register({
      target: npc, targetOffY: 0, prompt: (n.quest || n.quests) ? 'Talk (quest)' : 'Talk',
      onInteract: () => this._npcInteract(n),
    });
  }

  // BIG-HEAD modifier (item 1) — scale the head-region layers of one Character. Reads the LIVE modifier value
  // (1.0 when off, so this is a safe no-op then). Ported from RegionScene — the rendering moved to this scene
  // but the application didn't, so big-head silently stopped working (no gate covered scene-application).
  // The HEAD GROUP — every layer that sits ON the head must scale as ONE unit, or a big head wears a tiny hat
  // (Van: guard kettle-helms stayed small). 'hat' (helm/cap) + any head-attached slot is included, same scale
  // + same lift, so the helm stays proportional and seated. [SSOT for the gate: OverworldScene.HEAD_SLOTS]
  static HEAD_SLOTS = ['head', 'hair', 'brows', 'beard', 'hat'];
  // THE LOOK (docs/WARDROBE-SPEC.md): the grown hero's skin + cut, saved in systems.look; derived once from the child
  // picked at character select (lookFromChild) the first time it is needed.
  _lookNow() {
    const sy = this.save.state.systems || (this.save.state.systems = {});
    return sy.look || (sy.look = lookFromChild(heroChild(defaultStorage(), this._slot)));
  }
  _wearLook(look = this._lookNow(), cb) {
    const parts = adultParts(look), lazy = parts.filter((p) => PARTS[p] && PARTS[p].lazy);
    for (const p of parts) if (!lazy.includes(p)) this.player.equip(p);
    if (!parts.some((p) => PARTS[p] && PARTS[p].slot === 'hair')) this.player.unequip('hair');   // bald
    this._playerParts = parts;
    const tok = this._lookTok = (this._lookTok || 0) + 1;   // H2: a slow-loading part must not land over a newer pick
    let left = lazy.length; const fin = () => { this._scaleHead(this.player); cb && cb(); };
    if (!left) { fin(); return; }
    for (const p of lazy) AssetLoader.ensure(this, p, () => { if (tok !== this._lookTok || !this.player || !this.player.active) return; this.player.equip(p); if (--left === 0) fin(); });
  }

  // THE STYLIST'S CHAIR (WARDROBE-SPEC §5 + slice 2): the barber and the tailor are ONE UI driven by STYLISTS data (look.js).
  // Up/down cycles row 0, left/right row 1; the player's own sprite previews the pick live; E pays, B leaves as you were.
  _openStylist(n) {
    const cfg = STYLISTS[n.stylist];
    if (!cfg || this._stylist || this._dlg || this._shopOpen || this._topicsOpen || this._menuOpen) return;
    Movement.stop(this.player); this.player.facing = 'down';
    const was = { ...DEFAULT_LOOK, ...this._lookNow() }, idx = cfg.rows.map((r) => Math.max(0, r.opts.indexOf(was[r.key])));
    // at the TOP: the camera centres the player, so a lower panel would hide the very look being previewed
    const BX = 184, BY = 72, BW = 400, box = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 14);
    const bg = this.add.rectangle(BX - 20, BY - 48, BW + 40, 112, 0x0c1410, 0.95).setOrigin(0, 0).setStrokeStyle(2, 0x6a5a3a);
    const title = this.add.text(BX, BY - 40, `${n.name}  ·  ${cfg.unit}`, { fontFamily: 'monospace', fontSize: '15px', color: '#ffd98a', fontStyle: 'bold' });
    const line = this.add.text(BX, BY - 8, '', { fontFamily: 'monospace', fontSize: '14px', color: '#e8f5e0' });
    const cost = this.add.text(BX, BY + 18, '', { fontFamily: 'monospace', fontSize: '12px', color: '#cfe0c8' });
    const keys = ['↑↓', '←→'], hint = this.add.text(BX, BY + 46, `${cfg.rows.map((r, k) => `${keys[k]} ${r.label.toLowerCase()}`).join('  ·  ')}  ·  E pay  ·  B leave as you are`,
      { fontFamily: 'monospace', fontSize: '11px', color: '#7a9a7a' });
    box.add([bg, title, line, cost, hint]); this._registerUIPanel(box, BX - 20, BY - 48, BW + 40, 112);
    if (this.hud2) this.hud2.setVisible(false); if (this._helpText) this._helpText.setVisible(false);
    this._stylist = { n, cfg, was, idx, box, line, cost };
    this._stylistNav(0, 0);
  }
  _stylistPick() { return this._stylistPickFrom(this._stylist); }   // keeps every other look field (skin, the other stylist's work)
  _stylistNav(d0, d1) {
    const S = this._stylist; if (!S) return;
    [d0, d1].forEach((d, k) => { const r = S.cfg.rows[k]; if (r) S.idx[k] = (S.idx[k] + d + r.opts.length) % r.opts.length; });
    const p = this._stylistPick(), price = S.cfg.priceOf(p, S.was);
    S.line.setText(S.cfg.rows.filter((r) => !(r.hidden && r.hidden(p))).map((r) => `${r.label}: < ${r.name(p[r.key])} >`).join('     '));
    S.cost.setText(price ? `${price}g  (you have ${this.inv.gold}g)` : S.cfg.freeLine(p));
    if (d0 || d1) this._sfx('sfx_select', 0.3);
    this._wearLook(p);   // the live preview, on you
  }
  _stylistPay() {
    const S = this._stylist; if (!S) return; const price = S.cfg.priceOf(this._stylistPick(), S.was);
    if (price > this.inv.gold) { this._sfx('sfx_deny', 0.8); this._banner(`That's ${price}g. You have ${this.inv.gold}g.`, 1600); return; }
    if (price) { this.inv.addGold(-price); if (this.inv.save) this.inv.save(); }
    this._stylistClose(true);
  }
  _stylistClose(keep) {
    const S = this._stylist; if (!S) return; this._stylist = null;
    this._unregisterUIPanel(S.box); S.box.destroy(true);
    if (this.hud2) this.hud2.setVisible(true); if (this._helpText) this._helpText.setVisible(true);
    const sy = this.save.state.systems || (this.save.state.systems = {});
    if (keep) {
      const p = this._stylistPickFrom(S), changed = S.cfg.rows.some((r) => p[r.key] !== S.was[r.key]);
      sy.look = p; if (changed) sy.newLook = S.cfg.noticed; if (this.saveGame) this.saveGame();
      this._sfx('sfx_coin', 0.7);
      this._banner(`${S.n.name.split(' ')[0]}: ${S.cfg.done(p, changed)}`, 2600);
    } else this._wearLook(S.was);   // walked away: back as you were
  }
  _stylistPickFrom(S) { const p = { ...S.was }; S.cfg.rows.forEach((r, k) => { p[r.key] = r.opts[S.idx[k]]; }); return p; }
  _scaleHead(c) {
    if (!c || !c._slotLayers || !this.mods) return;
    const s = this.mods.headScale();
    // y = the per-part SEAT offset (scaled) + the big-head lift. When s=1 (off) this restores the base seat,
    // so the hair stays correctly seated in BOTH modes (the per-part oy in assets.js fixes high-sitting styles).
    for (const slot of OverworldScene.HEAD_SLOTS) (c._slotLayers[slot] || []).forEach((sp) => sp.setScale(s, s).setY((sp._baseY || 0) * s + (s > 1 ? -10 * (s - 1) : 0)));
  }
  // Re-apply to the player + every loaded NPC. Called on create + by OptionsScene's live modifier-toggle hook.
  _applyBigHead() {
    this._scaleHead(this.player);
    this.children.list.forEach((o) => { if (o instanceof Character) this._scaleHead(o); });
  }

  _buildRegionChest(c, R = this.region) {
    const [cx, cy] = cidOf(c.x, c.y);
    if (this.save.isOpened(cx, cy, c.id)) return;          // already looted (delta) → don't spawn
    const spr = this.physics.add.sprite(c.x, c.y, 'prop_chest').setOrigin(0.5, 0.72);
    const cbox = solidBox('prop_chest', PROPS['prop_chest']);
    DepthSort.trackProp(spr, cbox); this._regionObjs.push(spr); this._chestSprites.push(spr);
    // A CHEST IS SOLID (Van 2026-12-12 'object collision'): it had a sprite and no collider — you walked through every
    // chest. Its footprint = the chest's own opaque base band (the furniture rule, BUILD-RULES B4), freed once looted.
    const ch = PROPS['prop_chest'].height, cyc = c.y + (0.5 - 0.72) * ch;
    const chH = Math.min(cbox.h, 18), cBot = cyc + cbox.offY + cbox.h / 2;   // base-anchored: the band's bottom is the chest's base
    const csol = this.add.rectangle(c.x + cbox.offX, cBot - chH / 2, cbox.w, chH, 0x000000, 0).setVisible(false);
    this.physics.add.existing(csol, true); this.solids.add(csol); this._regionObjs.push(csol);
    let looted = false;
    const owner = this._ownerOf(c, R);   // OWNERSHIP: a named owner = someone else's (SPEC-OWNERSHIP-AND-PROPERTY §2)
    Interaction.register({
      x: c.x, y: c.y + 6, prompt: owner ? (c.takePrompt || `Take from ${this._poss(owner)} chest`) : 'Open the chest', owned: !!owner,
      onInteract: () => {
        if (looted || this.save.isOpened(cx, cy, c.id)) return;   // OBJECT PERMANENCE: looted once, never re-claimed
        if (owner) return this._confirmTake(owner, () => loot());   // a chance BEFORE you take it (Van 2026-12-12)
        loot();
      },
    });
    const loot = () => {
        if (looted || this.save.isOpened(cx, cy, c.id)) return;
        looted = true;
        this.inv.addGold(c.gold);
        if (owner) this._theft(owner, c.gold, c.private ? 'home_looted' : 'stole');   // the cost: unseen = the soul knows; seen = they know too
        this.save.recordOpened(cx, cy, c.id);
        spr.setVisible(false).setActive(false); DepthSort.untrack(spr);
        if (csol.body) { csol.body.enable = false; this.solids.remove(csol); }   // the emptied chest is gone: so is its footprint
        const secret = R && R.anatomy && ((R.anatomy.secrets || []).includes(c.id) || R.anatomy.falseTrail === c.id);   // a route's hidden cache: the secret sting
        const heart = this._takeHeartPiece(c.id);   // HEART PIECES: a hidden piece in this cache (docs/HEART-PIECES-SPEC.md)
        if (secret || heart) this._sting('sting_secret'); else this._sfx('sfx_pickup', 0.85);
        this._itemGetFx(c.x, c.y - 4);   // the 2D item-get flourish
        if (c.line) this._startGreeting('', [c.line]);
    };
  }

  // HEART PIECES (docs/HEART-PIECES-SPEC.md): Zelda's rule — every find says how far to the next heart; the 4th grows it
  // (max HP +20, a full heal, the HUD heart at once). Returns true when this cache held a piece not yet found.
  _takeHeartPiece(chestId) {
    const p = pieceInChest(chestId); if (!p) return false;
    const got = this.inv.addHeartPiece(p.id); if (!got) return false;
    if (got.grew) this.inv.hp = this.inv.stats().maxHp;
    if (this.inv.save) this.inv.save();
    this._banner(got.grew ? 'Your heart grows stronger! (+1 heart)' : `A piece of heart! (${got.count % PIECES_PER_HEART} of ${PIECES_PER_HEART})`, 3200);
    return true;
  }
  // ---- OWNERSHIP + CONSCIENCE (SPEC-OWNERSHIP-AND-PROPERTY §2; Van 2026-12-12) ----------------------------------
  // Who owns this container? an explicit `owner` wins (null = free); a `private` one belongs to the building's deed
  // owner; anything else (wild caches, dungeons, your own) is free.
  _ownerOf(o, R = this.region) {
    if (R && this._ownsHome(R.key)) return null;   // your own house: everything in it is yours
    if (o.owner !== undefined) return o.owner;
    if (o.private) return buildingDeed(R && R.key).owner;   // the chest's OWN region (built before this.region moves)
    return null;
  }
  _showStandingCard() {
    this._standingCardDue = false; const sy = this.save.state.systems || (this.save.state.systems = {});
    if (sy.standingCard) return; sy.standingCard = true; if (this.saveGame) this.saveGame();
    this._startGreeting('', ['What you do stays with you. Your choices shape who you become.',
      'MORALITY is how you treat people. PURITY is the state of your soul — it knows even when no one sees.',
      'Both are under Gear & Stats in the menu (Esc).']);
  }
  // THEFT (SPEC-OWNERSHIP §2.3): unseen = purity (the soul always knows) + a little morality; SEEN by anyone within
  // WITNESS_TILES = more morality, a fine the guards collect, and the owner REMEMBERS (asks for it back).
  _theft(owner, gold, deed) {
    const w = this._witness();
    this.karma.commit({ deed, morality: w ? -8 : -4, purity: -3, meta: { owner, seen: !!w } });
    const sy = this.save.state.systems || (this.save.state.systems = {}); const led = sy.stolen || (sy.stolen = {});
    const e = led[owner] || (led[owner] = { gold: 0, seen: false, offered: false });
    e.gold += gold | 0; e.seen = e.seen || !!w; e.offered = false;
    if (w) { this.karma.recordDeed('theft_seen', { owner, by: w.name }); this._addFine(Math.max(10, (gold | 0) * 2), `take from ${this._poss(owner)} chest`, `${w.name} saw that.`); }
    else this._banner('You took what was not yours. No one saw — but you know.', 1800);
  }
  // the nearest person (not you) close enough to see — every NPC in the region is in npcLife
  _witness() {
    let best = null, bd = WITNESS_TILES * TILE;
    for (const m of (this.npcLife?.movers || [])) { const n = m.npc; if (!n || !n.active || !n.visible) continue;
      const d = Math.hypot(n.x - this.player.x, n.y - this.player.y); if (d <= bd) { bd = d; best = n; } }
    return best;
  }
  // RETURN: talk to someone you stole from -> a chance to give it back (seen: they ask; unseen: your conscience does)
  _offerReturn(n) {
    const led = this.save.state.systems?.stolen; const e = led && led[n.name];
    if (!e || !(e.gold > 0) || e.offered) return false;
    e.offered = true; if (this.saveGame) this.saveGame();   // asked once per theft; a new theft asks again
    const can = this.inv.gold >= e.gold;
    const text = e.seen ? `${n.name}, arms folded: "You know what you took from me. ${e.gold} gold. I'd like it back."`
      : `(You still have the ${e.gold} gold you took from ${n.name}. They don't know.)`;
    const nodes = { r0: { speaker: e.seen ? n.name : '', text, options: [
      can ? { label: e.seen ? `Give it back. (${e.gold}g)` : `Give it back and own up. (${e.gold}g)`, set: `steal:return:${n.name}`, end: true }
          : { label: `(You don't have ${e.gold}g any more.)`, end: true },
      { label: e.seen ? '(Keep it.)' : '(Say nothing.)', set: `steal:keep:${n.name}`, end: true } ] } };
    this._activeQuest = null; this._dlg = new Dialogue({ start: 'r0', nodes }, this._dlgCtx()); this._openDlg();
    return true;
  }
  _stealAction(mode, name) {
    const led = this.save.state.systems?.stolen; const e = led && led[name]; if (!e) return;
    if (mode === 'return' && this.inv.gold >= e.gold) {
      this.inv.addGold(-e.gold); this.karma.commit({ deed: 'stolen_returned', morality: 3, purity: 5, meta: { owner: name, gold: e.gold } });
      delete led[name]; { const sy = this.save.state.systems; (sy.amends || (sy.amends = {}))[name] = { said: false }; }   // ECHOES slice 2: one warm line, later
      this.time.delayedCall(80, () => this._startGreeting(name, [e.seen ? '"...Thank you. That took something."' : '"You... took it? And brought it back? Well. Thank you for telling me."']));
    } else if (mode === 'keep' && e.seen) this.karma.commit({ deed: 'stole', morality: -2, meta: { owner: name, kept: true } });
    if (this.saveGame) this.saveGame();
  }
  // ---- PROPERTY v1 (SPEC-OWNERSHIP §4; Fable) -----------------------------------------------------------------
  _homes() { const sy = this.save.state.systems || (this.save.state.systems = {}); return sy.homes || (sy.homes = {}); }
  _ownsHome(k) { return !!(k && this._homes()[k]); }
  _forSale(k) {
    const d = BUILDING_DEEDS[k]; if (!d || !d.home || !d.price || this._ownsHome(k) || this._isOccupied(k)) return null;
    if (d.after && this.quests.status(d.after) !== 'complete') return null;
    return d;
  }
  _saleMenu(k) {
    const sale = this._forSale(k); if (!sale) return;
    const Nm = sale.name[0].toUpperCase() + sale.name.slice(1);
    const nodes = { s0: { speaker: '', text: `THE DEED — ${Nm}, ${sale.price}g. Live in it (a bed of your own, to sleep and mend in), or rent it out for ${sale.rentRate}g a day. It would sell back for ${Math.round(sale.price * HOME_SELL_PCT)}g.`,
      options: [this.inv.gold >= sale.price ? { label: `Buy it. (${sale.price}g)`, set: 'home:buy', end: true } : { label: `(You have ${this.inv.gold}g. Not enough.)`, end: true }, { label: '(Not now.)', end: true }] } };
    this._homeKey = k; this._activeQuest = null; this._dlg = new Dialogue({ start: 's0', nodes }, this._dlgCtx()); this._openDlg();
  }
  _homeMenu(k) {
    const h = this._homes()[k], d = BUILDING_DEEDS[k]; if (!h || !d) return;
    const sellFor = Math.round(d.price * HOME_SELL_PCT), lv = RENT_LEVELS[h.rent || 'fair'];
    const opts = h.mode === 'rent'
      ? [{ label: 'Sleep in the spare room', set: 'home:sleep', end: true }, { label: 'Change the rent', to: 'rent' }, { label: 'Move back in (end the lease)', set: 'home:live', end: true }]   // the landlord keeps a room (and, with the overworld clock still, sleeping is what passes the days rent is paid on)
      : [{ label: 'Sleep until morning', set: 'home:sleep', end: true }, { label: `Rent it out (${d.rentRate}g a day, fair)`, to: 'rent' }];
    opts.push({ label: `Sell it (${sellFor}g)`, to: 'sell' }, { label: '(Leave it.)', end: true });
    const nodes = {
      h0: { speaker: '', text: h.mode === 'rent' ? `Your tenants keep it tidy. Rent: ${Math.round(d.rentRate * lv.mult)}g a day (${lv.label.split(' —')[0]}).` : 'Your bed. Your roof.', options: opts },
      rent: { speaker: '', text: 'What will you ask of a tenant?', options: [
        ...Object.entries(RENT_LEVELS).map(([id, L]) => ({ label: `${L.label} (${Math.round(d.rentRate * L.mult)}g a day)`, set: `home:rent:${id}`, end: true })), { label: '(Back.)', to: 'h0' }] },
      sell: { speaker: '', text: `Sell it for ${sellFor}g? The bed and the rent go with it.`, options: [{ label: `Sell it. (${sellFor}g)`, set: 'home:sell', end: true }, { label: '(Keep it.)', to: 'h0' }] },
    };
    this._homeKey = k; this._activeQuest = null; this._dlg = new Dialogue({ start: 'h0', nodes }, this._dlgCtx()); this._openDlg();
  }
  _homeCmd(cmd) {
    const homes = this._homes();
    if (cmd === 'buy') {
      const k = this._homeKey, sale = this._forSale(k); if (!sale || this.inv.gold < sale.price) return;
      this.inv.addGold(-sale.price); homes[k] = { mode: 'live', rent: 'fair' };
      this.karma.recordDeed('home_bought', { home: k, price: sale.price }); this._sfx('sfx_confirm', 0.8);
      this._banner(`${sale.name[0].toUpperCase() + sale.name.slice(1)} is yours.`, 1800); if (this.saveGame) this.saveGame();
      return;
    }
    const k = this._homeKey, h = homes[k], d = BUILDING_DEEDS[k]; if (!h || !d) return;
    if (cmd === 'sleep') this._sleep();
    else if (cmd === 'live') { h.mode = 'live'; this._banner('The lease is over. It is just yours again.', 1600); }
    else if (cmd.startsWith('rent:')) { h.mode = 'rent'; h.rent = cmd.slice(5); this._banner(`Rented out — ${Math.round(d.rentRate * RENT_LEVELS[h.rent].mult)}g a day.`, 1600); }
    else if (cmd === 'sell') { const g = Math.round(d.price * HOME_SELL_PCT); this.inv.addGold(g); delete homes[k]; this.karma.recordDeed('home_sold', { home: k, gold: g }); this._banner(`Sold for ${g}g. It isn't yours any more.`, 1800); }
    if (this.saveGame) this.saveGame();
  }
  // SLEEP — the night passes (fade), you wake the next day, healed; rent and repairs come due
  _sleep() {
    Movement.stop(this.player); const cam = this.cameras.main;
    cam.fadeEffect.start(true, 500, 0, 0, 0, true);
    cam.once('camerafadeoutcomplete', () => {
      this.tod.setFrac(0.35, this.tod.dayCount() + 1);   // the normal waking hour (the clock also runs in play: DAY-NIGHT-SPEC)
      this.inv.hp = this.inv.stats().maxHp; if (this.saveGame) this.saveGame();
      this.time.delayedCall(400, () => { cam.fadeIn(600, 0, 0, 0); this._banner(`Day ${this.tod.dayCount() + 1}. You slept the night through, and wake rested.`, 1800); });
    });
  }
  _payRent(days) {
    if (!days) return; let gold = 0;
    for (const [k, h] of Object.entries(this._homes())) {
      if (h.mode !== 'rent') continue; const d = BUILDING_DEEDS[k], L = RENT_LEVELS[h.rent || 'fair']; if (!d) continue;
      gold += Math.round(d.rentRate * L.mult) * days;
      if (L.purity || L.morality) this.karma.commit({ deed: L.purity > 0 ? 'rent_kind' : 'rent_gouged', purity: L.purity * days, morality: (L.morality || 0) * days, meta: { home: k } });
    }
    if (gold > 0) { this.inv.addGold(gold); this.time.delayedCall(1400, () => this._banner(`Rent collected: +${gold}g.`, 1600)); }
  }
  // ---- BREAKING THINGS (SPEC-OWNERSHIP §3) -------------------------------------------------------------------
  // who owns a barrel/crate here: a home/shop's deed owner · a town's square = the townsfolk · Greenhollow's own
  // street = the village · caves, dungeons, the wilds and your own cottage = no one (free; wild ones regrow)
  _breakOwner(R) {
    if (!R || /^(dgn_|cave_)/.test(R.key) || R.key === 'mara_cottage' || this._ownsHome(R.key)) return null;
    if (BUILDING_DEEDS[R.key]) return BUILDING_DEEDS[R.key].owner;
    if (/^(vil_|town_|city_)/.test(R.key)) return 'the townsfolk';
    if (R.key === 'Greenhollow') return 'the village';
    return null;
  }
  _addBreakable(p, spr, rect, br, R) {
    const id = `${R.key}:${Math.round(p.x / TILE)},${Math.round(p.y / TILE)}`, owner = this._breakOwner(R);
    const sy = this.save.state.systems || (this.save.state.systems = {}), rec = (sy.broken || {})[id];
    const smash = () => { spr.setTexture(br.debris).clearTint(); if (rect) { rect.body.enable = false; this.solids.remove(rect); } };
    if (owner && rec) {
      if (this.tod.dayCount() > rec.day) delete sy.broken[id];   // the owner mended it overnight
      else { smash(); return; }                                  // still broken (until tomorrow)
    }
    if (!owner) { const at = this._cutBushes.get(id); if (at != null && this.time.now - at < CUT_REGROW_MS) { smash(); return; } }
    this._breakables.push({ spr, rect, id, owner, br, hits: 0, okd: false });
  }
  _breakTarget() {
    const f = FACE_VEC[this.player.facing] || FACE_VEC.down;
    const ax = this.player.x + f.x * 18, ay = this.player.y + 6 + f.y * 18;
    let c = null, bd = INTERACTION_RADIUS;
    for (const b of (this._breakables || [])) { if (!b.spr.active) continue; const d = Math.hypot(b.spr.x - ax, b.spr.y - ay); if (d <= bd) { bd = d; c = b; } }
    return c;
  }
  _breakSwing() {
    const b = this._breakTarget(); if (!b) return false;
    if (b.owner && !b.okd) { this._confirmTake(b.owner, () => { b.okd = true; this._breakHit(b); }, 'Break'); return true; }   // every owned break asks first (Conscience)
    this._breakHit(b); return true;
  }
  _breakHit(b) {
    b.hits++; this._sfx('sfx_chop', 0.6); this.cameras.main.shake(70, 0.002);
    const x0 = b.spr.x; this.tweens.add({ targets: b.spr, x: x0 + 2, duration: 40, yoyo: true, repeat: 1, onComplete: () => { b.spr.x = x0; } });   // the wobble
    if (b.hits < b.br.hits) { b.spr.setTint(0xcbbba8); return; }   // CRACKED (one more swing)
    this._breakables = this._breakables.filter((o) => o !== b);
    b.spr.setTexture(b.br.debris).clearTint(); if (b.rect) { b.rect.body.enable = false; this.solids.remove(b.rect); }
    this._sfx('sfx_hit', 0.8);
    const res = cutObject({ loot: b.br.loot }, { inv: this.inv, rng: Math.random, mem: { has: () => false, record: () => {} }, key: b.id });
    this._grantLootFeedback(res.granted, b.spr.x, b.spr.y);
    if (!b.owner) { this._cutBushes.set(b.id, this.time.now); return; }   // wild: regrows after you leave + a while
    const sy = this.save.state.systems || (this.save.state.systems = {}); (sy.broken || (sy.broken = {}))[b.id] = { day: this.tod.dayCount() };
    const w = this._witness();
    this.karma.commit({ deed: 'vandalised', morality: w ? -9 : -3, purity: -3, meta: { owner: b.owner, seen: !!w } });
    if (w) this._addFine(15, `break ${this._poss(b.owner)} ${b.br.noun}`, `${w.name} saw that.`);
    else this._banner('You broke it. No one saw — but you know.', 1700);
    if (this.saveGame) this.saveGame();
  }
  _poss(owner) { return /s$/.test(owner) ? `${owner}'` : `${owner}'s`; }
  _conscience() { const st = this.save.state; st.systems = st.systems || {}; return st.systems.conscience || (st.systems.conscience = { takes: 0, off: false }); }
  conscienceUnlocked() { return this.karma.hasDeed('conscience_unlocked'); }
  conscienceOn() { return !(this.conscienceUnlocked() && this._conscience().off); }
  setConscience(on) { this._conscience().off = !on; if (this.saveGame) this.saveGame(); }
  // EVERY owned take asks first — [Leave it] is the default — until the player has earned + switched Conscience off.
  _confirmTake(owner, act, verb = 'Take') {
    if (!this.conscienceOn()) { act(); this._countTake(); return; }
    this._pendingTake = act;
    // the FIRST owned take says a little more (Mara no longer lectures up front: Van 2026-12-14); after that, the usual line
    const c = this._conscience(), first = !c.warned; c.warned = true;
    const text = first ? `This belongs to ${owner}, not you. Folk notice what goes missing, and they remember who was near. ${verb} it anyway?`
      : `This belongs to ${owner}, not you. ${verb} it anyway?`;
    const nodes = { t0: { speaker: '', text, options: [
      { label: '(Leave it.)', end: true },
      { label: `${verb} it.`, set: 'take:yes', end: true } ] } };
    this._activeQuest = null; this._dlg = new Dialogue({ start: 't0', nodes }, this._dlgCtx()); this._openDlg();
  }
  _countTake() {
    const c = this._conscience(); c.takes = (c.takes | 0) + 1;
    if (c.takes >= CONSCIENCE_UNLOCK_TAKES && !this.conscienceUnlocked()) {
      this.karma.recordDeed('conscience_unlocked');
      this.time.delayedCall(900, () => this._startGreeting('', ["Your conscience goes quiet. You know what you're doing now.",
        '(Settings: CONSCIENCE can now be switched off, so taking what is not yours stops asking first.)']));
    }
    if (this.saveGame) this.saveGame();
  }

  // --- INTERACTABLES (cut / push / search) — DATA-driven, reuses Interactables.js + the
  //     chest permanence (save.recordOpened/isOpened chunk-delta). All press-E for now.
  // ENEMY-DROPS-SPEC: a kill rolls its region's table (tough foes twice); silent when it gives nothing
  _monsterDrop(e) {
    const reg = this._combatRegion(), table = monsterLootFor(reg && reg.key), rolls = TOUGH_ROLLS[e.mon && e.mon.behaviour ? e.mon.behaviour() : e.id] || 1;
    const rng = this._rand || Math.random, grants = [];
    for (let i = 0; i < rolls; i++) grants.push(...rollLoot(table, rng, this.inv.attr ? this.inv.attr('luck') : 0));
    if (!grants.length) return;
    this._grantLootFeedback(grantLoot(grants, this.inv), e.spr.x, e.spr.y);
  }
  _grantLootFeedback(granted, x, y, quietEmpty = false) {
    if (!granted || !granted.length) { if (!quietEmpty) this._banner('Nothing of use.', 1000); return; }
    const nameOf = (id) => (itemDef(id) || { name: id }).name;
    const sum = new Map();   // like grants merge: two rolls of bread read "2 × Loaf of Bread", coins add up
    for (const g of granted) if (!g.full) { const k = g.gold != null ? '$' : g.item; sum.set(k, (sum.get(k) || 0) + (g.gold != null ? g.gold : (g.n || 1))); }
    const parts = [...sum].map(([k, v]) => k === '$' ? `${v} coins` : (v > 1 ? `${v} × ${nameOf(k)}` : nameOf(k)));
    this._sfx('sfx_pickup', 0.8); this._itemGetFx(x, y - 4);
    if (parts.length) this._banner('Found: ' + parts.join(', '), 1400);
    if (granted.some((g) => g.full)) this._banner('Your pack is full!', 1400);
  }

  _solidAt(wx, wy, exclude) {
    for (const o of this.solids.getChildren()) {
      const b = o.body; if (!b || b.physicsType !== 1 || b.enable === false || o === exclude) continue;   // a disabled collider (e.g. a cleared doorway threshold) is NOT solid
      if (wx >= b.center.x - b.halfWidth && wx <= b.center.x + b.halfWidth && wy >= b.center.y - b.halfHeight && wy <= b.center.y + b.halfHeight) return true;
    }
    return false;
  }

  // FRONT-WALL EXIT OPENING — the front wall is cut over the door tile: the outdoor path shows through it, plain
  // jambs in the wall-cap colour either side, a soft shadow under the lintel and daylight spilling in on the floor.
  // Real tile art (tile_path), no door slab.
  _buildExitOpening(o) {
    if (o.openingSide === 'top') return this._buildExitOpeningTop(o);
    const x0 = o.x - TILE / 2, wallY = o.y + TILE / 2, D = DEPTH.FLOOR + 1.2;
    const push = (g) => { g.setDepth(D); this._regionObjs.push(g); return g; };
    push(this.add.tileSprite(x0 + 3, wallY, TILE - 6, TILE + 6, 'tile_path').setOrigin(0, 0));
    const g = push(this.add.graphics());
    for (let i = 0; i < 5; i++) g.fillStyle(0x000000, 0.34 - i * 0.065).fillRect(x0 + 3, wallY + i * 2, TILE - 6, 2);   // lintel shadow
    g.fillStyle(0x2b1a10, 1).fillRect(x0, wallY, 4, TILE + 6).fillRect(x0 + TILE - 4, wallY, 4, TILE + 6);          // jambs
    g.fillStyle(0x6b4a2c, 1).fillRect(x0 + 3, wallY, 1, TILE + 6).fillRect(x0 + TILE - 4, wallY, 1, TILE + 6);
    const lp = push(this.add.graphics()); lp.setBlendMode(Phaser.BlendModes.ADD);
    lp.fillStyle(0xffe6b0, 0.12).fillPoints([{ x: x0 + 3, y: wallY }, { x: x0 + TILE - 3, y: wallY }, { x: x0 + TILE + 14, y: wallY - TILE * 1.6 }, { x: x0 - 14, y: wallY - TILE * 1.6 }], true);
  }

  // the same opening, cut in the TOP edge (a town's road out): the path runs up through the border, jambs either
  // side, the daylight falling in from beyond (pointing down into the town)
  _buildExitOpeningTop(o) {
    const x0 = o.x - TILE / 2, wallB = o.y - TILE / 2, top = wallB - TILE - 6, D = DEPTH.FLOOR + 1.2;
    const push = (g) => { g.setDepth(D); this._regionObjs.push(g); return g; };
    push(this.add.tileSprite(x0 + 3, top, TILE - 6, TILE + 6, 'tile_path').setOrigin(0, 0));
    const g = push(this.add.graphics());
    for (let i = 0; i < 5; i++) g.fillStyle(0x000000, 0.34 - i * 0.065).fillRect(x0 + 3, top + i * 2, TILE - 6, 2);
    g.fillStyle(0x2b1a10, 1).fillRect(x0, top, 4, TILE + 6).fillRect(x0 + TILE - 4, top, 4, TILE + 6);
    g.fillStyle(0x6b4a2c, 1).fillRect(x0 + 3, top, 1, TILE + 6).fillRect(x0 + TILE - 4, top, 1, TILE + 6);
    const lp = push(this.add.graphics()); lp.setBlendMode(Phaser.BlendModes.ADD);
    lp.fillStyle(0xffe6b0, 0.10).fillPoints([{ x: x0 + 3, y: wallB }, { x: x0 + TILE - 3, y: wallB }, { x: x0 + TILE + 14, y: wallB + TILE * 1.4 }, { x: x0 - 14, y: wallB + TILE * 1.4 }], true);
  }

  _buildInteractable(o) {
    // DOORS — NEVER a free-standing prop_door on open ground (the "floating doors" bug). The walk-trigger
    // is data-driven (_checkDoorWalk); the VISUAL is: (a) the building's OWN painted door for an overworld
    // building entrance → render NO sprite; (b) a MARKER (cave-mouth / waypost) for a cave/dungeon/town
    // entrance on open terrain (o.marker); (c) the EMBEDDED interior-wall door for an interior EXIT
    // (it carries spriteDx/Dy from doorWallOffset → render the prop_door inside the wall).
    if (o.via === 'door') {
      const embedded = (o.spriteDx != null || o.spriteDy != null);
      if (!o.marker && !embedded) return;
      if (o.opening) { this._buildExitOpening(o); return; }                       // building entrance → invisible trigger (the building's door is the cue)
      let dk = o.marker || o.key;
      if (dk === 'prop_cave_open' && o.to === 'cave_f1' && (this.isChild || !this._caveOpen())) dk = 'prop_cave_boarded';   // the CHAPEL cave only: boarded all childhood (M4) and until the acolyte lets you down (GH4) — it boarded every tunnel in the game (the M9 water-stair read as a mine)
      const sealed = o.gate && !this._gateOpen(o.gate);   // a quest-gated way (M9's water-stair) reads FLOODED until it opens
      const dd = PROPS[dk]; if (!dd) return;
      // BACK-WALL door (stairs / inner rooms): set IN the wall — its bottom on the wall foot (the door tile's top
      // edge), not standing proud on the floor (Van 2026-12-11 "tavern door still off"). BUILD-RULES C5.
      const backWall = o.spriteDy != null && o.spriteDy < 0;
      const dy = backWall ? (-TILE / 2 + 2) - (dd.height / 2) : dd.anchorBottom ? TILE / 2 - dd.height / 2 : (o.spriteDy || 0);
      const dspr = this.add.sprite(o.x + (o.spriteDx || 0), o.y + dy, dk).setOrigin(0.5, 0.5);
      if (o.scale) dspr.setScale(o.scale); if (sealed) dspr.setTint(0x3a5a66); else if (o.tint != null) dspr.setTint(o.tint);
      const db = solidBox(dk, dd); if (!backWall) DepthSort.trackProp(dspr, db); this._regionObjs.push(dspr);
      // STAIRS (a floor-change link, not a building exit): read as a stairwell — stone-tint + a step-band
      // overlay so it's visually distinct from the wooden exit door. (FLAG: a dedicated stairs sprite is better.)
      if (backWall) dspr.setDepth(DEPTH.FLOOR + 1.3);   // part of the wall: always behind actors standing in front of it
      // (stairs read via the door + its 'Upstairs' prompt; the old grey step slab looked like debris — removed)
      return;
    }
    const d = PROPS[o.key]; if (!d) return;
    const sc = o.scale || 1, b = solidBox(o.key, d);
    const spr = this.add.sprite(o.x + (o.spriteDx || 0), o.y + (o.spriteDy || 0), o.key).setOrigin(0.5, 0.5);
    if (o.scale) spr.setScale(o.scale);
    if (o.tint != null) spr.setTint(o.tint);
    let rect = null;
    if (o.solid) {
      rect = this.add.rectangle(o.x + b.offX * sc, o.y + b.offY * sc, Math.max(8, b.w * sc), Math.max(8, b.h * sc), 0x000000, 0).setVisible(false);
      this.physics.add.existing(rect, true); this.solids.add(rect); this._regionObjs.push(rect);
      spr.setData('solidKey', o.key);
    }
    DepthSort.trackProp(spr, b);
    this._regionObjs.push(spr);

    const [cx, cy] = cidOf(o.x, o.y), memKey = `ix_${o.id}`;
    const mem = { has: (k) => this.save.isOpened(cx, cy, k), record: (k) => this.save.recordOpened(cx, cy, k) };
    const ctx = () => ({ inv: this.inv, rng: Math.random, mem, key: memKey,
      hasDeed: (id) => this.karma.hasDeed(id), recordDeed: (id) => this.karma.recordDeed(id) });

    if (o.via === 'search') {
      if (this.save.isOpened(cx, cy, memKey)) spr.setTint(0x8f8f8f);   // already-searched state read
      Interaction.register({ x: o.x, y: o.y + 6, prompt: o.prompt || 'Search', onInteract: () => {
        const res = searchContainer(o, ctx());
        if (res.already) { this._banner("You've already searched this.", 1200); return; }
        if (res.locked) { this._banner("It's locked.", 1200); this._sfx('sfx_deny', 0.5); return; }
        this._grantLootFeedback(res.granted, o.x, o.y); spr.setTint(0x8f8f8f);
      } });
    } else if (o.via === 'cut' || o.via === 'break') {
      if (o.permanent && this.save.isOpened(cx, cy, memKey)) { spr.setVisible(false).setActive(false); DepthSort.untrack(spr); if (rect) { rect.body.enable = false; this.solids.remove(rect); } return; }
      Interaction.register({ x: o.x, y: o.y + 6, prompt: o.prompt || (o.via === 'cut' ? 'Cut' : 'Break'), onInteract: () => {
        const res = cutObject(o, ctx());
        if (res.already) return;
        this._sfx('sfx_hit', 0.5); this._grantLootFeedback(res.granted, o.x, o.y);
        if (o.permanent) { spr.setVisible(false).setActive(false); DepthSort.untrack(spr); if (rect) { rect.body.enable = false; this.solids.remove(rect); } }
        else { spr.setVisible(false); this.time.delayedCall(o.respawnMs || 12000, () => spr.active && spr.setVisible(true)); }
      } });
    } else if (o.via === 'gate') {
      // a TOOL/DEED-gated access point — the boarded M4 cave (tool_lantern). Sealed = the tease.
      Interaction.register({ x: o.x, y: o.y + 6, prompt: o.prompt || 'Examine', onInteract: () => {
        const r = enterGate(o, ctx());
        if (r.locked) { this._sfx('sfx_deny', 0.5); this._startGreeting('', [o.lockedLine || 'It is sealed — you need a way in.']); return; }
        if (r.first) { this._sfx('sfx_pickup', 0.6); this._itemGetFx(o.x, o.y - 4, 'ow_orb', 0xa6e3ff); }
        if (o.lines) this._startGreeting(o.speaker || '', o.lines);
      } });
    } else if (o.via === 'push') {
      const T = TILE; o._tx = Math.round(o.x / T); o._ty = Math.round(o.y / T);
      Interaction.register({ x: o.x, y: o.y, prompt: o.prompt || 'Push', onInteract: () => {
        const f = FACE_VEC[this.player.facing] || FACE_VEC.down, dir = { dx: Math.sign(f.x), dy: Math.sign(f.y) };
        const isSolid = (tx, ty) => this._solidAt(tx * T + T / 2, ty * T + T / 2, rect);
        const moved = pushBlock({ tx: o._tx, ty: o._ty }, dir, isSolid);
        if (!moved) { this._sfx('sfx_deny', 0.4); return; }
        o._tx = moved.tx; o._ty = moved.ty;
        const nx = moved.tx * T + T / 2, ny = moved.ty * T + T / 2;
        this.tweens.add({ targets: spr, x: nx, y: ny, duration: 150 });
        if (rect) { rect.x = nx + b.offX * sc; rect.y = ny + b.offY * sc; if (rect.body.updateFromGameObject) rect.body.updateFromGameObject(); else rect.body.position.set(rect.x - rect.width / 2, rect.y - rect.height / 2); }
        this._sfx('sfx_hit', 0.4);
      } });
    } else if (o.via === 'door') {
      // WALK-THROUGH transition: doors/stairs are walk-trigger ZONES (handled in update → _checkDoorWalk),
      // NOT press-E interactables — walk onto the doorway tile to enter/exit (genre standard).
    }
  }

  _unloadAllRegions() {
    // keep where every outdoor NPC stood: a forced rebuild (a teleport, too many regions) puts them back, not at spawn
    const wasOutdoor = (this._activeRegions || []).length > 0 && this._activeRegions.every((R) => !R.interior);
    this._npcSnap = wasOutdoor && this.npcLife ? { t: this.time.now, at: new Map((this.npcLife.movers || []).filter((m) => m.npc && m.npc.active).map((m) => [m.npc.name, { x: m.npc.x, y: m.npc.y }])) } : null;
    for (const o of (this._regionObjs || [])) { DepthSort.untrack(o); if (o.body) this.solids.remove(o); o.destroy(); }
    this._pendingRegions = []; this._regionTarget = null;   // a full unload cancels any staged neighbour builds
    this._watcher = null;
    this._puzzleSets = null;   // rebuilt from data + the save on the next build: an UNSOLVED puzzle starts fresh (no soft-lock)
    this._tides = []; this._hooking = false;
    this._regionObjs = []; this._chestSprites = []; this._hen = null; this._m2Sites = null; this._childSites = null; this._eggs = null;   // M2 hen/eggs/sites + childhood-spine triggers belong to the loaded region
    if (this.combat) this.combat.destroyAll();   // despawn enemies (killed state persists in save deltas)
    this._bossActive = false; this.boss = null;
    this.npcLife = new NpcLife(this);   // schedule STATE re-derives from TimeOfDay+deeds on reload; quest/karma/inv persist in the systems
    Interaction.reset();
    this.region = null; this._activeRegions = [];
  }

  // ---- PHASE-3 v3 ART (ported from RegionScene; RESIDENT lpc_terrain atlas) ----
  // Autotiled FEATHERED terrain: a RenderTexture over the village holding only the
  // per-cell corner-transition tiles, so each overlay (gravel plaza / dirt road /
  // soil field) interpenetrates the per-chunk grass base — kills the flat tint-step.
  // ROOM — a built interior (RELEASE-PLAN-45 step 3). Plank floor, a 2-tile back wall (plaster + wainscot) rising
  // ABOVE the room's top row, dark wall caps on the sides + front, arched windows with a soft light pool, and a
  // contact shadow along the wall foot. All on the FLOOR layer (actors + furniture draw over it). The camera
  // reveals the extra wall height via ROOM_WALL_PX (_applyInteriorCamera).
  _buildRoom(R) {
    const rm = R.room, W = R.widthTiles, H = R.heightTiles, ox = R.origin.x, oy = R.origin.y, D = DEPTH.FLOOR + 1;
    const push = (o) => { o.setDepth(D); this._regionObjs.push(o); return o; };
    const capC = rm.cap ?? 0x2b1a10, capHi = rm.capHi ?? 0x6b4a2c;
    // floor: the inner (W-2)x(H-2) area, tiled planks
    push(this.add.tileSprite(ox + TILE, oy + TILE, (W - 2) * TILE, (H - 2) * TILE, `int_floor_${rm.floor || 'mid'}`).setOrigin(0, 0));
    // back wall face: plaster from (oy - ROOM_WALL_PX + 8) down to oy + TILE, wainscot along its foot
    const wallTop = oy - ROOM_WALL_PX + 8, wallH = TILE + ROOM_WALL_PX - 8;
    const wallFace = push(this.add.tileSprite(ox + TILE, wallTop, (W - 2) * TILE, wallH, `int_wall_${rm.wall || 'tan'}`).setOrigin(0, 0));
    if (rm.wallTint != null) wallFace.setTint(rm.wallTint);   // e.g. the forge's soot-darkened plaster
    if (rm.panel) push(this.add.tileSprite(ox + TILE, oy + TILE - 30, (W - 2) * TILE, 30, `int_panel_${rm.panel}`).setOrigin(0, 0));
    const g = push(this.add.graphics());
    // windows on the back wall + a warm light pool on the floor beneath each
    for (const wx of (rm.windows || [])) {
      const cx = ox + wx * TILE + TILE / 2;
      push(this.add.image(cx, oy + TILE - 6, 'int_window').setOrigin(0.5, 1).setScale(0.78));
      // daylight in the panes (the source glass is near-black = night): an additive sky wash over the glass
      const sky = push(this.add.graphics()); sky.setBlendMode(Phaser.BlendModes.ADD);
      sky.fillStyle(0x9cc4e8, 0.55).fillRect(cx - 9, oy + TILE - 6 - 58, 18, 54);
      const lp = push(this.add.graphics()); lp.setBlendMode(Phaser.BlendModes.ADD);
      lp.fillStyle(0xffe2a0, 0.10).fillPoints([{ x: cx - 12, y: oy + TILE }, { x: cx + 12, y: oy + TILE }, { x: cx + 30, y: oy + TILE * 3.2 }, { x: cx - 30, y: oy + TILE * 3.2 }], true);
    }
    // contact shadow where the floor meets the wall
    for (let i = 0; i < 6; i++) g.fillStyle(0x000000, 0.22 - i * 0.035).fillRect(ox + TILE, oy + TILE + i * 2, (W - 2) * TILE, 2);
    // wall caps (seen from above): top band over the wall, side columns, front row
    g.fillStyle(capC, 1);
    g.fillRect(ox, wallTop - 10, W * TILE, 10);                                   // top cap
    g.fillRect(ox, wallTop - 10, TILE, H * TILE + ROOM_WALL_PX + 2);               // left
    g.fillRect(ox + (W - 1) * TILE, wallTop - 10, TILE, H * TILE + ROOM_WALL_PX + 2);   // right
    g.fillRect(ox, oy + (H - 1) * TILE, W * TILE, TILE);                           // front
    g.fillStyle(capHi, 1);
    g.fillRect(ox + TILE - 2, wallTop, 2, wallH + (H - 2) * TILE);                 // inner edge highlights
    g.fillRect(ox + (W - 1) * TILE, wallTop, 2, wallH + (H - 2) * TILE);
    g.fillRect(ox + TILE - 2, oy + (H - 1) * TILE, (W - 2) * TILE + 4, 2);
    g.fillRect(ox, wallTop - 10, W * TILE, 2);
  }

  _buildRegionTerrain(R) {
    if (R.room) { this._buildRoom(R); this._buildRoomGlows(R); }
    if (!R.terrain) return;
    const W = R.widthTiles, H = R.heightTiles;
    const rt = this.add.renderTexture(R.origin.x, R.origin.y, W * TILE, H * TILE).setOrigin(0, 0).setDepth(DEPTH.FLOOR + 1);
    for (const patch of (R.terrain.patches || [])) {
      const set = TERRAIN.sets[patch.set]; if (!set) continue;
      const corner = Array.from({ length: H + 1 }, () => new Uint8Array(W + 1));
      for (const [tx, ty, w, h] of (patch.rects || [])) {
        for (let cy = ty; cy <= ty + h; cy++) for (let cx = tx; cx <= tx + w; cx++) {
          if (cy >= 0 && cy <= H && cx >= 0 && cx <= W) corner[cy][cx] = 1;
        }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const key = `${corner[y][x]}${corner[y][x + 1]}${corner[y + 1][x]}${corner[y + 1][x + 1]}`;
        if (key === '0000') continue;
        const frame = key === '1111' ? set.full : set.edges[key];
        if (frame != null) rt.drawFrame('lpc_terrain', frame, x * TILE, y * TILE);
      }
    }
    if (R.groundTint != null) rt.setTint(R.groundTint);   // eerie/themed interior floors (e.g. the Lost Cemetery)
    this._regionObjs.push(rt);
  }
  // the brook (banked pool) — pond corner/edge tiles, world-coords
  // WATER — Greenhollow's single brook (R.pond) OR Marsh's several bog pools (R.pools),
  // tinted to the biome (murky for the bog).
  _buildRegionWater(R) {
    const pools = R.pools && R.pools.length ? R.pools : (R.pond ? [R.pond] : []);
    for (const p of pools) {
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
        const v = (y === 0 ? 'n' : y === p.h - 1 ? 's' : '') + (x === 0 ? 'w' : x === p.w - 1 ? 'e' : '');
        const img = this.add.image(R.origin.x + (p.tx + x) * TILE, R.origin.y + (p.ty + y) * TILE, `pond_${v || 'c'}`).setOrigin(0, 0).setDepth(DEPTH.FLOOR + 1);
        if (R.waterTint != null) img.setTint(R.waterTint);
        this._regionObjs.push(img);
      }
      // WATER IS SOLID (collision-rule: water is NOT walkable — no swim ability yet; swimming/wading is FLAGGED
      // for a later pass). ONE static collider over the WHOLE pool rect so the player's FEET-body (which sits a
      // tile below the sprite centre) reliably hits it — you walk up to the bank and stop. Matches the pond mass.
      const wx = R.origin.x + p.tx * TILE, wy = R.origin.y + p.ty * TILE, ww = p.w * TILE, wh = p.h * TILE;
      const wr = this.add.rectangle(wx + ww / 2, wy + wh / 2, ww, wh, 0x000000, 0).setVisible(false);
      this.physics.add.existing(wr, true); this.solids.add(wr); wr.setData('waterSolid', true); this._regionObjs.push(wr);
    }
  }
  // lived-in DECALS — scattered over the region (seeded, edge+water-avoided), FLOOR-
  // pinned so they never occlude actors. Greenhollow = flowers/ferns; Marsh = mud/reeds.
  _buildRegionDecals(R) {
    const W = R.widthTiles * TILE, H = R.heightTiles * TILE, m = 2 * TILE;
    const pools = R.pools && R.pools.length ? R.pools : (R.pond ? [R.pond] : []);
    const inWater = (lx, ly) => pools.some((p) => lx >= (p.tx - 0.5) * TILE && lx < (p.tx + p.w + 0.5) * TILE && ly >= (p.ty - 0.5) * TILE && ly < (p.ty + p.h + 0.5) * TILE);
    (R.decalLayers || []).forEach((cfg, i) => {
      if (!cfg) return; let seed = cfg.seed >>> 0;
      const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      const originY = i === 0 ? 0.5 : 1, depth = DEPTH.FLOOR + 2 + i;
      let placed = 0, tries = 0;
      while (placed < cfg.count && tries < cfg.count * 12) {
        tries++; const lx = Math.floor(rnd() * W), ly = Math.floor(rnd() * H);
        if (lx < m || lx > W - m || ly < m || ly > H - m || inWater(lx, ly)) continue;
        const img = this.add.image(R.origin.x + lx, R.origin.y + ly, cfg.pool[Math.floor(rnd() * cfg.pool.length)]).setOrigin(0.5, originY).setDepth(depth);
        if (R.decalTint != null) img.setTint(R.decalTint);
        placed++; this._regionObjs.push(img);
      }
    });
  }

  // ---- COMBAT region (Marsh): enemy spawns, no-aggro hub, shrine/boss trigger ----
  _buildRegionCombat(R) {
    const c = R.combat;
    if (this.isChild) return;   // childhood (M1-M6): no monsters anywhere; the time skip rebuilds every region, which spawns them
    // GH3 ORCHARD DEN — the first-fight arena: only spawn the orchard-teeth while GH3 is the live quest (you reach
    // the den only by cutting in during GH3). _denArmed/_denCleared drive the cleared→mercy/cull-fork handshake.
    const isDen = R.key === 'gh_orchard_den';
    if (isDen && this.quests && this.quests.status('GH3') !== 'active') { this._denArmed = false; this._denCleared = true; return; }
    for (const en of c.enemies) {
      const [cx, cy] = cidOf(en.tx * TILE, en.ty * TILE);
      if (this.save.isKilled(cx, cy, en.placeId)) continue;          // stays dead (delta)
      const e = this.combat.spawn(en.id, { tx: en.tx, ty: en.ty, name: en.name });   // en.name: a local name for the archetype (a route's adder vs the Marsh's serpent)
      if (e) e._placeId = en.placeId;
    }
    if (c.safe) this.combat.setSafeZone(c.safe.x, c.safe.y, c.safe.r);
    if (R.shrine) this._buildRegionShrine(R);
    if (isDen) { this._denArmed = this.combat.enemies.length > 0; this._denCleared = !this._denArmed; }   // armed if any spawned; else already-done
  }
  // The den-cleared → re-open GH3 at the mercy/cull fork (the live fight has just resolved). Called from update.
  _checkDenCleared() {
    if (this.region && this.region.key === 'gh_orchard_den' && this._denArmed && !this._denCleared
        && this.combat && this.combat.live.length === 0 && !this._dlg && !this._areaT) {   // .live (dead enemies stay in .enemies, alive=false)
      this._denCleared = true;
      this._sfx('sfx_confirm', 0.7); this._banner('The den is cleared.', 1500);
      this.time.delayedCall(700, () => { if (!this._dlg) this._startQuestDialogue('GH3', 'den'); });   // as GH3's OWN dialogue: its later climb-out pause needs the quest
    }
  }
  _buildRegionShrine(R) {
    const sh = R.shrine;
    const marker = this.physics.add.sprite(sh.x, sh.y, 'prop_sign').setTint(0x6a8a9a);
    marker.body.enable = false; DepthSort.trackProp(marker, solidBox('prop_sign', PROPS['prop_sign'])); this._regionObjs.push(marker);
    Interaction.register({
      x: sh.x, y: sh.y + 8, prompt: `Enter ${sh.name}`,
      onInteract: () => {
        if (this.quests.status('M9') === 'complete') return this._startGreeting('', ['The shrine is silent now — the Guardian gone, the shard claimed.']);
        if (this.quests.status('M8') !== 'complete') return this._banner('Speak with Elder Yssa, then cross to Hagga (M8) first.');
        this._startQuestDialogue('M9');
      },
    });
  }
  // M9 "Raise the Lantern" at the guardian beat → the real boss fight (lantern strips shroud)
  // BOSS-PHASES-SPEC: a boss changes phase — a beat you can see and hear (it holds, flashing; the camera shakes; its line)
  _onBossPhase(e, line) {
    this.cameras.main.shake(260, 0.006); this._sfx('sfx_charge_impact', 0.9);
    if (line) this._banner(line, 2200);
  }
  playerAttackTool() { return this._bossActive ? (this._bossTool || null) : null; }   // the boss's trick tool (lantern / grapple), from quest data
  _combatRegion() { return (this.region?.combat ? this.region : (this._activeRegions || []).find((r) => r.combat)) || null; }
  // A quest's BOSS (data: quest.boss = { node, enemy, tool, claim, banner }): the conversation PAUSES on the boss
  // node (die or flee → that spot starts it again), the real fight runs, and the kill opens the claim (BUILD-RULES I17).
  // DEBUG (?debug only, see _setupDebug): set the world up for boss n (0-4) and start the fight. Grown, every tool and
  // shard, the story before it complete, that quest at its boss beat, full health; then into the arena.
  static DEBUG_BOSSES = [['M9', 'dgn_shrine_inner'], ['M12', 'dgn_keep_inner'], ['M14', 'dgn_vault_inner'], ['M16', 'dgn_hollow_inner'], ['M19', 'dgn_spire']];
  _debugBoss(i) {
    const pick = OverworldScene.DEBUG_BOSSES[i]; if (!pick || this._bossActive || this._debugBossing) return;
    const [qid, area] = pick, bd = this.quests.defs[qid] && this.quests.defs[qid].boss; if (!bd) return;
    this._debugBossing = true; if (this._dlg) this._cancelDialogue();
    const go = () => {
      this.isChild = false; this.player.isAdult = true; this.player.isMinor = false;
      for (const d of ['tool_lantern', 'tool_grapple', 'tool_hookshot', 'tool_firefrost', 'shard_1', 'shard_2', 'shard_3', 'shard_4']) if (!this.karma.hasDeed(d)) this.karma.recordDeed(d);
      const num = +qid.slice(1);
      for (const q of Object.keys(this.quests.defs)) if (/^M\d+$/.test(q)) {   // the story before it complete; anything after it not begun
        if (+q.slice(1) < num) this.quests.state[q] = 'complete';
        else if (+q.slice(1) > num) { this.quests.state[q] = 'locked'; if (this.quests.step) this.quests.step[q] = 0; if (this.quests.resume) delete this.quests.resume[q]; }
      }
      this.quests.state[qid] = 'active'; this.quests.resume[qid] = bd.node; this.quests.refresh();
      this.inv.hp = this.inv.stats().maxHp;
      this._areaStack = []; this._inInterior = false; this._exitBlock = null;
      this._enterArea(area, { x: this.player.x, y: this.player.y });
      const wait = this.time.addEvent({ delay: 200, loop: true, callback: () => {
        if (this._areaT || !this.region || this.region.key !== area) return;
        wait.remove(); this._debugBossing = false; this._startBossFight(qid);
        if (!this._bossActive) this._banner('DEBUG: could not start ' + qid + ' here.', 2200);
      } });
      this.time.delayedCall(12000, () => { if (this._debugBossing) { wait.remove(); this._debugBossing = false; this._banner('DEBUG: boss jump timed out.', 2200); } });
    };
    this._banner('DEBUG: to the ' + bd.enemy.replace(/_/g, ' ') + '...', 1800);
    if (this.isChild && !this.karma.hasDeed('time_skip')) { this.karma.recordDeed('time_skip'); this.time.delayedCall(9000, go); } else go();
  }
  _startBossFight(qid) {
    const bd = this.quests.defs[qid]?.boss, cr = this._combatRegion(); if (!bd || !cr || !cr.combat || !cr.combat.bossSpawn) return;
    this._pauseDialogue(); this.quests.setResume(qid, bd.node);
    Movement.stop(this.player); this._bossActive = true; this._bossQuest = qid; this._bossTool = bd.tool || null;
    const bs = cr.combat.bossSpawn;
    this.boss = this.combat.spawn(bd.enemy, { boss: true, tx: bs.tx, ty: bs.ty });
    this.player.x = bs.tx * TILE + TILE / 2; this.player.y = (bs.ty + 4) * TILE + TILE / 2; this.player.body.reset(this.player.x, this.player.y);
    this._banner(bd.banner || 'Strike!', 4500);
  }
  _onBossDefeated() {
    this._bossActive = false; this.boss = null;
    const qid = this._bossQuest, bd = qid && this.quests.defs[qid]?.boss; this._bossQuest = null; this._bossTool = null;
    if (bd && this.quests.status(qid) === 'active') { this._setPause(qid, bd.claim); this._refreshTracker && this._refreshTracker(); if (this.saveGame) this.saveGame(); }
    this._banner((bd && bd.after) || 'It falls.', 3200);
  }
  // THE END — the chosen ending's scene, then the deed-twist epilogue cards (ET1-12), then the close. Timed beats
  // you can hurry with E. Afterwards the world stays open (post-game): you stand in the chamber, the game saved.
  _playEnding() {
    if (this._endSeq) return;
    const key = ['warden', 'saint', 'tyrant', 'liberator', 'ashbearer'].map((id, i) => [id, 'WSTLA'[i]]).find(([id]) => this.karma.hasDeed(`ending_${id}`))?.[1] || 'W';
    const twists = epilogueCards(this.karma, key).map((c) => c.card);
    const beats = [...(ENDING_SCENES[key] || []), ...twists, 'EMBERFALL'].map((text, i) => ({ text, hold: i === 0 ? 3200 : 6500 }));
    Movement.stop(this.player); this._setMusic && this._setMusic('mus_sacral');
    this.save.state.ending = key; if (this.saveGame) this.saveGame();
    if (this._saved) { this.tweens.killTweensOf(this._saved); this._saved.setAlpha(0); }   // that save's cue must not sit on the ending's black
    this._endSeq = new CardSequence(this, beats, { manual: false, hint: 'E ▸', fontSize: '24px', depth: DEPTH.OVERLAY + 60, register: (objs) => this._toScreen(objs), onDone: () => {
      const seq = this._endSeq;
      // THE CREDITS (the CC-BY / OGA-BY / GPL art REQUIRES them): the roll rises over the last card, then the world returns
      this._credits = new CreditsRoll(this, creditRows(), { depth: DEPTH.OVERLAY + 62, register: (c) => this._toScreen([c]), onDone: () => {
        if (this._credits) this._unregisterUIPanel(this._credits.root); this._credits = null;
        this._banner('The story is told. The world is still yours to walk.', 3600); } });
      this.time.delayedCall(900, () => { seq.destroy(); this._endSeq = null; });
    } });
  }
  // ---- CHOICE WEIGHT (docs/CHOICE-WEIGHT-SPEC.md) -----------------------------------------------------------------
  _standing(k) { const st = (this.save.state.systems || {}).standing || {}; return st[k] || 0; }
  _addStanding(map) {
    if (!map) return; const sy = this.save.state.systems || (this.save.state.systems = {}); const st = sy.standing || (sy.standing = {});
    const here = placeOf(this.region && this.region.key);
    for (const [k, v] of Object.entries(map)) { const was = tierOf(st[k]).name; st[k] = Math.round(((st[k] || 0) + v) * 100) / 100; if (k === here && tierOf(st[k]).name !== was) this._showRep(true); }
  }
  // REPUTATION ON THE HUD (REPUTATION-SPEC): the place's tier word under the stats plate, for 4 s on arrival or a change.
  // Grown-ups only; never a number; never the karma axis (the dilemma is lived, not scored).
  // REPUTATION slice 2: a place's points as the world treats them (a Stranger place hears of a saint or a brute)
  _standingEff(k) { return effectivePoints(k, this._standing(k), this.karma.morality ?? 0); }
  // arriving (grown) in a place: standing fades toward neutral for every 10 days you stayed away; the visit is noted
  _arrivePlace() {
    const pl = placeOf(this.region && this.region.key); if (!pl || this.isChild || !this.tod || !this.tod.dayCount) return;
    const sy = this.save.state.systems || (this.save.state.systems = {}), seen = sy.visited || (sy.visited = {}), st = sy.standing || (sy.standing = {});
    const today = this.tod.dayCount();
    if (seen[pl] != null && st[pl]) st[pl] = fadeStanding(st[pl], today - seen[pl]);
    seen[pl] = today;
  }
  _showRep(changed = false) {
    const pl = placeOf(this.region && this.region.key); if (!pl || this.isChild || this._inInterior && !changed || !this._repText) return;
    const name = PLACE_NAMES[pl] || pl;
    const t = tierOf(this._standingEff(pl));
    this._repText.setText(`${name}: ${t.name}${changed ? '  (changed)' : ''}`).setColor(t.step > 0 ? '#d8f5b0' : t.step < 0 ? '#ffb39a' : '#f3e6c8');
    const T = [this._repText, this._repPlate]; this._repPlate.setSize(Math.ceil(this._repText.width) + 16, 22);
    this.tweens.killTweensOf(T); T.forEach((o) => o.setAlpha(1));
    this.tweens.add({ targets: T, alpha: 0, delay: 4000, duration: 800 });
  }
  // CHORES (docs/CHORES-SPEC.md): the Fable-style work game at a spot ---------------------------------------------
  _buildWorkSpots(R) {
    for (const w of R.workSpots) {
      const x = R.origin.x + w.tx * TILE + TILE / 2, y = R.origin.y + w.ty * TILE + TILE / 2;
      Interaction.register({ x, y, prompt: w.prompt, when: () => !this.isChild && !this._work, onInteract: () => this._workStart(w) });
    }
  }
  _workStart(w) {
    if (this._work || this._dlg || this._shopOpen || this._topicsOpen || this._menuOpen || this.isChild) return;
    if (w.dayOnly && this.tod && this.tod.phase() === 'night') { this._sfx('sfx_deny', 0.7); this._banner(w.closed || 'Closed for the night.', 1800); return; }
    const job = JOBS.find((j) => j.id === w.job); if (!job) return;
    Movement.stop(this.player);
    const g = new WorkGame({ speed: w.speed ?? 0.9, zone: w.zone ?? 0.24, perfect: w.perfect ?? 0.07, wander: w.wander || 0, seed: (Date.now() & 0xffff) + 1 });
    const BX = 184, BY = 300, BW = 400, box = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 14);
    const bg = this.add.rectangle(BX - 20, BY - 48, BW + 40, 112, 0x0c1410, 0.95).setOrigin(0, 0).setStrokeStyle(2, 0x6a5a3a);
    const title = this.add.text(BX, BY - 40, job.name, { fontFamily: 'monospace', fontSize: '15px', color: '#ffd98a', fontStyle: 'bold' });
    const stat = this.add.text(BX + BW, BY - 38, '', { fontFamily: 'monospace', fontSize: '12px', color: '#cfe0c8' }).setOrigin(1, 0);
    const bar = this.add.rectangle(BX, BY, BW, 18, 0x2a2a22, 1).setOrigin(0, 0).setStrokeStyle(1, 0x8a7a5a);
    const zone = this.add.rectangle(BX, BY, BW * g.o.zone, 18, 0x4f9a3a, 1).setOrigin(0, 0);
    const core = this.add.rectangle(BX, BY, BW * g.o.perfect, 18, 0xf2c94c, 1).setOrigin(0, 0);
    const mark = this.add.rectangle(BX, BY - 4, 4, 26, 0xffffff, 1).setOrigin(0.5, 0);
    const flash = this.add.text(BX + BW / 2, BY + 26, '', { fontFamily: 'monospace', fontSize: '14px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5, 0);
    const hint = this.add.text(BX, BY + 46, 'E strike in the green (gold = perfect)  ·  B stop (no pay)', { fontFamily: 'monospace', fontSize: '11px', color: '#7a9a7a' });
    box.add([bg, title, stat, bar, zone, core, mark, flash, hint]);
    this._registerUIPanel(box, BX - 20, BY - 48, BW + 40, 112);
    if (this.hud2) this.hud2.setVisible(false); if (this._helpText) this._helpText.setVisible(false);
    this._work = { w, job, g, box, zone, core, mark, flash, stat, BX, BW, region: this.region && this.region.key, ending: false };
    this._workTick(0);
  }
  _workTick(dt) {
    const W = this._work; if (!W || W.ending) return;
    if ((this.region && this.region.key) !== W.region || this._areaT) { this._workEnd(true); return; }   // interrupted: no pay (§7)
    const g = W.g; g.tick(dt);
    W.mark.x = W.BX + g.pos * W.BW;
    W.zone.x = W.BX + (g.zoneC - g.o.zone / 2) * W.BW; W.core.x = W.BX + (g.zoneC - g.o.perfect / 2) * W.BW;
    W.stat.setText(`strokes ${g.o.strokes - g.n}  ·  streak ${g.streak}  ·  ~${g.n ? g.pay(W.job.gold) : W.job.gold}g`);
  }
  _workStrike() {
    const W = this._work; if (!W || W.ending) return;
    const gr = W.g.strike(); if (!gr) return;
    W.flash.setText(gr === 'perfect' ? 'PERFECT' : gr === 'good' ? 'GOOD' : 'MISS').setColor(gr === 'perfect' ? '#f2c94c' : gr === 'good' ? '#9fd8a0' : '#e07a6a').setAlpha(1).setScale(1.25);
    this.tweens.add({ targets: W.flash, scale: 1, duration: 160, ease: 'Quad.out' });
    this._sfx(gr === 'miss' ? 'sfx_deny' : W.w.sfx, gr === 'perfect' ? 0.9 : 0.6);
    if (W.g.done) { W.ending = true; this._workTick(0); this.time.delayedCall(550, () => this._workEnd(false)); }
  }
  // pay (unless quit), an hour passes, the employer's verdict; close the panel
  _workEnd(quit) {
    const W = this._work; if (!W) return; this._work = null;
    this._unregisterUIPanel(W.box); W.box.destroy(true);
    if (this.hud2) this.hud2.setVisible(true); if (this._helpText) this._helpText.setVisible(true);
    if (quit) { this._banner('You down tools. No work, no pay.', 1500); return; }
    const g = W.g, r = doJob(this.inv, W.job.id, this.karma, { mult: g.multiplier(), withItems: g.passed() });
    if (!r.ok) return;
    if (this.tod) this.tod.advance(60);   // work is time spent (§3)
    if (this.inv.save) this.inv.save(); if (this.saveGame) this.saveGame();
    const got = Object.entries(r.items).map(([id, n]) => `${n} ${(itemDef(id) || { name: id }).name.toLowerCase()}`).join(', ');
    this._sfx('sfx_coin', 0.8);
    this._showChoiceLedger(`${W.job.name}: +${r.gold}g${got ? ', ' + got : ''}  (${g.hits()}/${g.o.strokes} clean, best streak ${g.best})`, null);
    const line = W.w.lines && W.w.lines[g.verdict()];
    if (line) this._banner(W.w.who ? `${W.w.who}: "${line}"` : line, 2600);
    this._lastWork = { job: W.job.id, gold: r.gold, verdict: g.verdict(), hits: g.hits() };
    { const pl = placeOf(this.region && this.region.key); if (pl && g.verdict() !== 'poor') this._addStanding({ [pl]: SHIFT_STANDING }); }   // honest work earns a little standing where you do it (REPUTATION-SPEC)
    if (W.job.id === 'smithing_help' && g.verdict() === 'great') { const sy = this.save.state.systems || (this.save.state.systems = {}); sy.counters = sy.counters || {}; sy.counters.anvilGreat = (sy.counters.anvilGreat || 0) + 1; if (this.saveGame) this.saveGame(); }   // toward Hodge's Masterwork
  }
  // LEGENDARIES (GEAR-SPEC §5): the giver hands over an earned legendary once, in their own words
  _legendCtx() {
    const sy = this.save.state.systems || {};
    return { adult: !this.isChild, counters: sy.counters || {}, fence: sy.fence || {}, deed: (d) => this.karma.hasDeed(d), standing: (k) => this._standing(k) };
  }
  _legendGift(n) {
    if (this._dlg || this._shopOpen || this._topicsOpen) return false;
    const sy = this.save.state.systems || (this.save.state.systems = {}); const got = sy.legends || (sy.legends = {});
    const L = LEGENDARIES.find((l) => l.giver === n.name && !got[l.id] && l.earned(this._legendCtx())); if (!L) return false;
    got[L.id] = true; this.inv.add(L.item, 1); if (this.inv.save) this.inv.save(); if (this.saveGame) this.saveGame();
    this._startGreeting(n.name, L.lines);
    const it = itemDef(L.item); this._sfx('sting_secret', 0.8);
    this._showChoiceLedger(`LEGENDARY: ${it.name}. ${it.desc || ''}`, null);
    return true;
  }
  // THE FENCE (docs/FENCE-SPEC.md) --------------------------------------------------------------------------------
  _fenceDef(shopId = this._shopId) { const sh = shopDef(shopId); return (sh && sh.fence) || null; }
  _fenceOpensFor(shopId) {
    const f = this._fenceDef(shopId); if (!f) return true; const o = f.opensFor || {};
    if (o.moralityMax != null && this.karma.get('morality') <= o.moralityMax) return true;
    if (o.anyTheft) { const led = (this.save.state.systems || {}).stolen; if (led && Object.keys(led).length) return true; }
    if (o.standing && Object.entries(o.standing).some(([k, v]) => this._standing(k) >= v)) return true;
    return !!(o.deed && this.karma.hasDeed(o.deed));
  }
  // someone always sees: the first deal of a day costs Greenhollow standing (capped in total)
  _fenceNoticed() {
    const f = this._fenceDef(); if (!f) return;
    const sy = this.save.state.systems || (this.save.state.systems = {}); const fz = sy.fence || (sy.fence = { day: -1, total: 0 });
    const day = this.tod ? this.tod.dayCount() : 0; if (fz.day === day || fz.total >= f.noticeCap) return;
    fz.day = day; fz.total += f.noticeCost; this._addStanding({ greenhollow: -f.noticeCost }); if (this.saveGame) this.saveGame();
    this._showChoiceLedger(null, 'Someone saw you come down the Tankard stairs behind Rolo (village prices up)');
  }
  _shopMult(shopId = this._shopId) { const m = standingMult(shopId, (k) => this._standingEff(k)); return Math.max(PRICE_FLOOR, (m == null ? 1 : m) * (this.inv.hasSkill('haggle') ? 0.9 : 1)); }   // The Art of the Deal: 10% off; tiers: REPUTATION-SPEC   // The Art of the Deal: 10% off
  // pay a committed choice's gain and price (fires once per choice, from QuestEngine.onChoice), then show the ledger
  _onChoiceMade(qid, c) {
    const g = c.gain, p = c.price; if (!g && !p) return;
    const known = (id) => { try { return !!itemDef(id); } catch (_) { return false; } };
    if (g) { if (g.gold) this.inv.addGold(g.gold); if (g.hp && this.inv.heal) this.inv.heal(g.hp); if (g.item && known(g.item)) this.inv.add(g.item, g.qty || 1); this._addStanding(g.standing); }
    if (p) {
      if (p.gold) this.inv.addGold(-Math.min(p.gold, this.inv.gold));
      if (p.item && this.inv.items && this.inv.items[p.item]) this.inv.remove(p.item, 1);
      if (p.hp && this.inv.hp != null) this.inv.hp = Math.max(1, this.inv.hp - p.hp);
      this._addStanding(p.standing);
    }
    if (this.inv.save) this.inv.save(); if (this.saveGame) this.saveGame();
    this._lastChoiceLedger = { quest: qid, choice: c.id, gain: g && g.text, price: p && p.text };
    this._showChoiceLedger(g && g.text, p && p.text);
  }
  _showChoiceLedger(gain, price) {
    if (!this.choiceGain) return;
    this.choiceGain.setText(gain ? '+ ' + gain : '').setVisible(!!gain); this.choicePrice.setText(price ? '- ' + price : '').setVisible(!!price);
    if (gain) this._sfx('sfx_coin', 0.5);
    if (this._choiceLedgerT) this._choiceLedgerT.remove(false);
    this._choiceLedgerT = this.time.delayedCall(4200, () => { this.choiceGain.setVisible(false); this.choicePrice.setVisible(false); });
  }
  // H2: each banner carries a token, so an OLDER banner's hide timer can't cut a newer one short (the area name hid the
  // heart-piece banner a moment after it appeared)
  _banner(text, ms = 2000) { if (!this.banner) return; const tok = this._bannerTok = (this._bannerTok || 0) + 1; this.banner.setText(text).setVisible(true); this.time.delayedCall(ms, () => { if (tok === this._bannerTok && this.banner) this.banner.setVisible(false); }); }

  // ---- PLAYER COMBAT (ported from RegionScene; live only in a non-safe region) ----
  _buildCombatUI() {
    const hpY = 8;
    this.playerHpUI = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 11).setVisible(false);
    const panel = this.add.rectangle(8, hpY + 64, 220, 30, 0x10171a, 0.85).setOrigin(0, 0).setStrokeStyle(2, 0x7fa86a, 0.9).setScrollFactor(0);
    this._hpBarBg = this.add.rectangle(16, hpY + 80, 160, 12, 0x3a1418, 1).setOrigin(0, 0.5).setScrollFactor(0);
    this._hpBarFill = this.add.rectangle(16, hpY + 80, 160, 12, 0x5fcf6a, 1).setOrigin(0, 0.5).setScrollFactor(0);
    this._hpLabel = this.add.text(182, hpY + 73, '', { fontFamily: 'monospace', fontSize: '13px', color: '#cfe8d6' }).setScrollFactor(0);
    this.playerHpUI.add([panel, this._hpBarBg, this._hpBarFill, this._hpLabel]);
    // CONTEXT PROMPT — what E will do here ('E  Open the chest'); RED for someone else's things (the Fable/Skyrim tell)
    this._ixPrompt = this.add.text(this.scale.width / 2, this.scale.height - 58, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ffe9c2', backgroundColor: '#10171acc', padding: { x: 8, y: 3 } }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 12).setVisible(false);
    // THE CHOICE LEDGER (CHOICE-WEIGHT-SPEC §5): what a choice gave (gold) and what it cost (red), under the banner
    this.choiceGain = this.add.text(this.scale.width / 2, 128, '', { fontFamily: 'monospace', fontSize: '14px', color: '#ffd76a', backgroundColor: '#10171acc', padding: { x: 8, y: 3 } }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 12).setVisible(false);
    this.choicePrice = this.add.text(this.scale.width / 2, 154, '', { fontFamily: 'monospace', fontSize: '14px', color: '#ff8a7a', backgroundColor: '#10171acc', padding: { x: 8, y: 3 } }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 12).setVisible(false);
    this.banner = this.add.text(this.scale.width / 2, 92, '', { fontFamily: 'monospace', fontSize: '15px', color: '#ffe9c2', backgroundColor: '#10171acc', padding: { x: 10, y: 5 }, align: 'center' }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 12).setVisible(false);
  }
  _canAct() { return !this._cut && !this._work && !this._stylist && !this._dlg && !this._shopOpen && !this._topicsOpen && !this._menuOpen && this._hitFreeze <= 0 && !!this.combat; }
  // SAFE HUB: within a combat region's no-aggro `safe` ring (the Peaks town) → the sword swings +
  // cuts foliage but deals NO combat damage (matching a GH-style safe zone). See the safe-zone rule.
  _inSafeHub() {
    const cr = this._combatRegion(), sf = cr && cr.combat && cr.combat.safe;
    return !!sf && Math.hypot(this.player.x - sf.x, this.player.y - sf.y) <= sf.r;
  }
  // The sword SWING cuts any cuttable asset (class table) in front of the player — in EVERY region,
  // incl. safe zones (cutting foliage isn't combat). One cut per swing; bushes respawn.
  _cutSwing() {
    if (!this._cuttables || !this._cuttables.length) return false;
    const f = FACE_VEC[this.player.facing] || FACE_VEC.down;
    const ax = this.player.x + f.x * 18, ay = this.player.y + 6 + f.y * 18;
    // NEAREST-TARGET: pick the CLOSEST cuttable in the swing arc — a line of bushes must hit the nearest
    // first, not whichever is first in the list (the "hits the 2nd bush" bug).
    let c = null, bestD = Infinity;
    for (const t of this._cuttables) {
      if (!t.spr.active || !t.spr.visible) continue;
      const dpx = Math.hypot(t.spr.x - ax, t.spr.y - ay);
      if (dpx > INTERACTION_RADIUS) continue;
      if (dpx < bestD) { bestD = dpx; c = t; }
    }
    if (c) {
      const res = cutObject({ loot: c.loot }, { inv: this.inv, rng: Math.random, mem: { has: () => false, record: () => {} }, key: c.key });
      this._sfx('sfx_chop', 0.5); this._grantLootFeedback(res.granted, c.spr.x, c.spr.y);   // foliage chop (WS3)
      // ANTI-FARM: record the cut (persists across area visits) + DISABLE this bush — NO in-area respawn.
      // It regrows only when you LEAVE + re-enter after CUT_REGROW_MS (handled in the props loop on re-entry).
      this._cutBushes.set(c.bushId, this.time.now);
      c.spr.setVisible(false).setActive(false); if (c.rect) { c.rect.body.enable = false; this.solids.remove(c.rect); }  // hidden+inactive → the top-of-loop guard skips it (no re-cut this swing)
      return true;
    }
    return false;
  }
  // Does the player's feet-box (centred at cx,cy) overlap any SOLID static rect? (the dodge sweep test)
  _feetBoxBlocked(cx, cy, bw, bh) {
    const L = cx - bw / 2, R = cx + bw / 2, T = cy - bh / 2, B = cy + bh / 2;
    for (const o of this.solids.getChildren()) {
      const b = o.body; if (!b || b.physicsType !== 1 || !b.enable) continue;
      if (Math.abs(b.center.x - cx) > 80 && Math.abs(b.center.y - cy) > 80) continue;   // cheap near-filter
      if (L < b.center.x + b.halfWidth && R > b.center.x - b.halfWidth && T < b.center.y + b.halfHeight && B > b.center.y - b.halfHeight) return true;
    }
    return false;
  }
  // SWEPT dodge velocity — cast the feet-box along this frame's intended displacement in ≤4px steps
  // (smaller than the thinnest base-band) and clamp to the first solid contact so a fast burst can't
  // tunnel a thin collider. On contact, ends the dodge so it doesn't keep pushing.
  _sweptDodgeVel(vx, vy, dt) {
    const sp = Math.hypot(vx, vy); if (sp < 0.01) return { x: vx, y: vy };
    const b = this.player.body, cx = b.center.x, cy = b.center.y, bw = b.width, bh = b.height;
    const dist = sp * dt, ux = vx / sp, uy = vy / sp, STEP = 4;
    let safe = 0;
    for (let d = STEP; d <= dist + STEP; d += STEP) {
      const m = Math.min(d, dist);
      if (this._feetBoxBlocked(cx + ux * m, cy + uy * m, bw, bh)) break;
      safe = m;
    }
    if (safe >= dist - 0.01) return { x: vx, y: vy };   // path clear → full dodge
    this.pc.dodgeMoveUntil = 0;                          // blocked → stop the dodge pushing further
    const f = dt > 0 ? safe / dt : 0;                    // move only the safe distance this frame
    return { x: ux * f, y: uy * f };
  }
  _playerAttack() {
    const now = this.time.now;
    if (now < this._atkReady || this.player.isBusy()) { this._atkBuffered = now + COMBAT.INPUT_BUFFER_MS; return; }
    this._atkBuffered = 0; this._atkReady = now + COMBAT.ATTACK_COOLDOWN_MS;
    // ARMED vs UNARMED: a weapon equipped (the Character weapon layer) = the slash SWING that cuts foliage; no
    // weapon (the child, or an adult who unequipped) = a blunt PUNCH that does NOT cut/harvest. The punch is a
    // forward jab (no overhead wind-up) so it never reads as a weapon swing, and it never moves the hair.
    const armed = !!this.player.equippedIn('weapon');
    const wid = this.inv && this.inv.equipped('weapon');
    const blunt = !!(wid && itemDef(wid) && itemDef(wid).blunt);   // a childSafe practice sword swings but does NOT cut
    this.player.action(armed ? 'attack' : 'punch');
    this._sfx(armed ? 'sfx_swing' : 'sfx_hit', armed ? 0.45 : 0.4);
    // only a SHARP bladed swing harvests foliage — a fist or a blunt trainer can't cut a bush. Bracken's BILLHOOK
    // (tool_billhook, GH3) is the cutting tool: with it in hand any armed swing clears bramble (the slice's cut ability)
    const hook = !!(this.karma && this.karma.hasDeed('tool_billhook'));
    if (armed && (!blunt || hook)) this._cutSwing();
    if (armed) this._breakSwing();   // any held weapon can smash a barrel/crate (SPEC-OWNERSHIP §3)
    else if (!armed) this._punchFx();        // UNARMED: a visible impact puff + lunge-pop so the blunt jab READS (no weapon to see)
    this._applyHitReactions();     // HIT verb: nearby hen/NPCs REACT (flee/squawk · flinch/protest) — armed or not
    // COMBAT damage only OUTSIDE a safe zone AND outside the town safe-hub (Peaks town = sword inert for combat).
    if (!this.combat || this.region?.safeZone || this._inSafeHub() || this.isChild) return;   // a CHILD deals no combat damage (age-gate, sys 1) — they can still cut foliage above
    const gs = gearStats(this.inv.equipment), sharp = this._sharpHits > 0 && this.inv.equipped('weapon') ? 2 : 0, dmg = attackDamage(COMBAT.ATTACK_DAMAGE, gs.atk + sharp);   // GEAR-SPEC §3: the weapon in hand sets the damage
    const first = gs.firstStrike > 1 ? (e, d) => (e.mon && e.mon.count <= 1 && e.mon.hp >= e.mon.maxHp ? Math.round(d * gs.firstStrike) : d) : null;   // the Quiet Knife: the first cut on an unhurt foe
    const out = this.combat.playerAttack(this.player, dmg, { tool: this.playerAttackTool(), dmgFor: first });
    this._lastSwingDmg = dmg;
    for (const r of out) {
      if (r.outcome === 'hit' || r.outcome === 'swarm') {
        if (sharp) this._sharpHits--;   // the whetstone's edge wears with use
        if (gs.stagger && !r.killed && r.e && (this._rand || Math.random)() < gs.stagger) { this.combat.stagger(r.e); this._lastStagger = this.time.now; }   // Hodge's Masterwork rattles them
        if (gs.lifesteal) { const h = lifestealHeal(dmg, true), mx = this.inv.stats().maxHp; if (this.inv.hp < mx) this.inv.hp = Math.min(mx, this.inv.hp + h); }   // the Bloodbound Blade drinks
        this._sfx('sfx_hit', r.killed ? 0.85 : 0.7);
        if (r.e && r.e.spr) this._bloodFx(r.e.spr.x, r.e.spr.y, r.killed);   // gore modifier (item 2)
        this._hitFreeze = Math.max(this._hitFreeze, r.killed ? COMBAT.KILL_FREEZE_FRAMES : COMBAT.HIT_FREEZE_FRAMES);
        this.cameras.main.shake(r.killed ? 150 : 110, r.killed ? COMBAT.SHAKE_KILL : COMBAT.SHAKE_HIT);
        if (r.killed && r.e._placeId) { const [cx, cy] = cidOf(r.e.spr.x, r.e.spr.y); this.save.recordKilled(cx, cy, r.e._placeId); }   // stays dead across reload/chunk-cycle
        if (r.killed && !r.e.boss && !(r.e.mon && r.e.mon.boss)) this._monsterDrop(r.e);   // ENEMY-DROPS-SPEC
      }
      else if (r.outcome === 'interrupted') { this._sfx('sfx_hit', 0.55); this._banner('Channel interrupted!', 1200); }
      else if (r.outcome === 'guarding') { this._sfx('sfx_swing', 0.3); this._banner('Blocked up front — FLANK it!', 1400); }
      else if (r.outcome === 'recoil') this._banner('It is charged — wait for the window!', 1400);
      if (r.killed && r.e.boss) this._onBossDefeated();
    }
  }
  // UNARMED PUNCH feedback — a blunt impact PUFF a step in front of the fist + a quick forward lunge-pop on the
  // player, so the hit READS even though there is no weapon and the arm frames are small (the 'J does nothing'
  // regression was the punch firing but flashing past invisibly). Pure VFX — no cut, no damage.
  _punchFx() {
    const f = FACE_VEC[this.player.facing] || FACE_VEC.down;
    const px = this.player.x + f.x * 16, py = this.player.y - 6 + f.y * 16;
    const ring = this.add.circle(px, py, 3, 0xffe6b0, 0).setStrokeStyle(2, 0xffe6b0, 0.95).setDepth(DEPTH.OVERLAY + 5);
    this.tweens.add({ targets: ring, scale: 3.4, alpha: 0, duration: 240, ease: 'Quad.out', onComplete: () => { try { ring.destroy(); } catch (_) {} } });
    for (let i = 0; i < 3; i++) {
      const a = Math.atan2(f.y, f.x) + (i - 1) * 0.5, d = this.add.circle(px, py, 1.6, 0xe8d8b0, 0.9).setDepth(DEPTH.OVERLAY + 5);
      this.tweens.add({ targets: d, x: px + Math.cos(a) * 13, y: py + Math.sin(a) * 13, alpha: 0, duration: 240, ease: 'Quad.out', onComplete: () => { try { d.destroy(); } catch (_) {} } });
    }
    // forward lunge-pop: a small visible thrust toward the target + back (the body, then it settles)
    const lx = this.player.x + f.x * 5, ly = this.player.y + f.y * 5;
    this.tweens.add({ targets: this.player, x: lx, y: ly, duration: 80, yoyo: true, ease: 'Quad.out', onComplete: () => { if (this.player.body) this.player.body.reset(this.player.x, this.player.y); } });
  }
  _tryDodge() {
    const now = this.time.now; let { dx, dy } = this._inputDir;
    if (!dx && !dy) { const f = FACE_VEC[this.player.facing] || FACE_VEC.down; dx = f.x; dy = f.y; }
    if (this.pc.dodge(now, dx, dy)) {
      const q = gearStats(this.inv.equipment).quickDodge; if (q < 1) this.pc.dodgeReadyAt = now + (this.pc.dodgeReadyAt - now) * q;   // Henrietta's Feather
      this._rollFx(dx, dy);
    }   // a real TUMBLE (built from the live composite; was a squash stopgap)
  }
  // ROLL (Van 2026-12-11 "could you custom make... roll?"): no library sheet has a roll, and per-layer sheets
  // would be needed for every outfit/weapon. Instead SNAPSHOT the player's live composite (whatever they wear),
  // tuck it into a ball and TUMBLE it in crisp 90° steps — crouch → ¼ → ½ → ¾ → crouch → stand — over the
  // dodge burst. Pixel-exact (only 90° turns + nearest scaling); the layered rig is hidden while it plays.
  // CANOPY SEE-THROUGH (Van's player-pass 2026-12-11: watering the saplings / chasing the hen, the player vanished
  // under the tree belt). Every ~100ms, any tree sprite drawn IN FRONT of the player whose canopy covers the
  // player's body fades to CANOPY_ALPHA; it eases back when you step out. Trees only (houses keep their roofs).
  _canopyFade(now) {
    if (this._canopyT && now < this._canopyT) return; this._canopyT = now + 100;
    const p = this.player; if (!p || this._inInterior) return;
    const px = p.x, py = p.y - 22, list = this._regionObjs || [];
    for (const o of list) {
      if (!o || !o.active || !o.texture || !/^prop_tree/.test(o.texture.key)) continue;
      if (Math.abs(o.x - px) > 140 || Math.abs(o.y - py) > 200) { if (o._canopyFaded) { o._canopyFaded = false; o.setAlpha(1); } continue; }
      // overlap of the tree's box with the player's body box (x±10, feet-44..feet); fade when ≥ 20% of the body is hidden
      const b = o.getBounds(), ox = Math.min(b.right - 4, p.x + 10) - Math.max(b.left + 4, p.x - 10), oy = Math.min(b.bottom - 4, p.y) - Math.max(b.top, p.y - 44);
      const cover = o.depth > p.depth && ox > 0 && oy > 0 && ox * oy >= 0.2 * 20 * 44;
      if (cover !== !!o._canopyFaded) { o._canopyFaded = cover; this.tweens.add({ targets: o, alpha: cover ? COMBAT.CANOPY_ALPHA : 1, duration: 160 }); }
    }
  }
  _rollFx(dx, dy) {
    const p = this.player; if (!p) return;
    const FR = 64, ROLL = COMBAT.ROLL_VISUAL_MS;
    if (!this._rollRT) {
      this._rollRT = this.add.renderTexture(0, 0, FR, FR).setVisible(false);
      this._rollImg = this.add.image(0, 0, '__DEFAULT').setVisible(false).setOrigin(0.5, 0.62);
      if (this.uiCamera) this.uiCamera.ignore([this._rollRT, this._rollImg]);   // world objects: never on the HUD camera
    }
    const rt = this._rollRT; rt.clear();
    for (const sp of p.list) if (sp.visible && sp.texture && sp.frame) rt.draw(sp, FR / 2 + sp.x, FR / 2 + sp.y);
    const img = this._rollImg; img.setTexture(rt.texture).setVisible(true).setAngle(0).setScale(1, 1);
    p.setAlpha(0);   // hide the rig via the CONTAINER (state changes re-show layer sprites; they never touch its alpha)
    const spin = (dx < 0 || (!dx && dy < 0)) ? -90 : 90;
    const steps = [[1.08, 0.7, 0], [0.86, 0.62, spin], [0.86, 0.62, spin * 2], [0.86, 0.62, spin * 3], [1.08, 0.7, 0]];
    if (this._rollTimer) this._rollTimer.remove(false);
    let i = 0; const stepMs = ROLL / steps.length;
    const apply = () => { const [sx, sy, a] = steps[i]; img.setScale(sx, sy).setAngle(a); };
    apply();
    this._rollTimer = this.time.addEvent({ delay: stepMs, repeat: steps.length - 1, callback: () => {
      i++;
      if (i < steps.length) { apply(); return; }
      img.setVisible(false); p.setAlpha(1); this._rollTimer = null;
    } });
  }
  _onPlayerHit(dmg, { fromFront, dir }) {
    const gs = gearStats(this.inv.equipment); this.pc.setShieldBlock(shieldBlock(gs.block)); dmg = damageTaken(dmg, gs.def);   // GEAR-SPEC §3: armour + the shield's block
    const now = this.time.now, r = this.pc.takeDamage(now, dmg, { fromFront });
    if (r.outcome === 'dodged') return;
    if (r.outcome === 'parried') { this.pc.consumeParry(); const a = this.combat.nearest(this.player); if (a) this.combat.stagger(a); this._sfx('sfx_hit', 0.85); this._hitFreeze = COMBAT.HIT_FREEZE_FRAMES + 3; this.cameras.main.shake(160, COMBAT.SHAKE_HIT); return; }
    const blocked = r.outcome === 'blocked';
    this.inv.hp = Math.max(0, this.inv.hp - r.taken); this._lastHurt = this.time.now;
    if (!blocked) this._bloodFx(this.player.x, this.player.y, this.inv.hp <= 0);   // the player bleeds too (gore modifier, item 2)
    this._sfx(blocked ? 'sfx_hit' : 'sfx_charge_impact', blocked ? 0.5 : 0.7);
    this._playerFlash = Math.round(COMBAT.FLASH_MS / 16); this._hitFreeze = COMBAT.HIT_FREEZE_FRAMES + (blocked ? 0 : 2);
    this.cameras.main.shake(blocked ? 110 : 200, blocked ? COMBAT.SHAKE_HIT : COMBAT.SHAKE_CHARGE);
    const k = blocked ? 0.4 : 1, d = dir || FACE_VEC.down;
    this.player.body.setVelocity(d.x * COMBAT.KNOCKBACK_SPEED * k, d.y * COMBAT.KNOCKBACK_SPEED * k);
    if (this.inv.hp <= 0) this._playerDown();
  }
  _onPlayerRecoil(dmg) {
    this.inv.hp = Math.max(0, this.inv.hp - dmg); this._lastHurt = this.time.now;
    this._playerFlash = Math.round(COMBAT.FLASH_MS / 16); this._hitFreeze = COMBAT.HIT_FREEZE_FRAMES;
    this.cameras.main.shake(140, COMBAT.SHAKE_CHARGE);
    if (this.inv.hp <= 0) this._playerDown();
  }
  _playerDown() {
    this.inv.hp = this.inv.stats().maxHp;
    const cr = this._combatRegion(); const sp = cr ? cr.combat.spawn : { x: this.player.x, y: this.player.y }; this.player.x = sp.x; this.player.y = sp.y; this.player.body.reset(sp.x, sp.y);
    this.combat.enemies.forEach((e) => { e.awake = false; });
    this._bossActive = false; this.boss = null;
    this._banner('You fall — and wake at the edge.');
  }
  _updatePlayerVisual(now) {
    if (!this._blockArcG) return; this._blockArcG.clear();
    let t = null;
    if (this.pc.isBlocking()) { t = 0x66ccff; const f = FACE_VEC[this.player.facing] || FACE_VEC.down, ang = Math.atan2(f.y, f.x); this._blockArcG.lineStyle(7, 0x9fd8ff, 0.95).beginPath().arc(this.player.x + f.x * 20, this.player.y + f.y * 20 - 6, 22, ang - 1.0, ang + 1.0).strokePath(); }
    if (this._rollImg && this._rollImg.visible) {   // the roll ball follows the player body + sorts by its feet
      this._rollImg.setPosition(this.player.x, this.player.y + 0.12 * 64).setDepth(this.player.depth);
      this._rollImg.setTint(this.pc.isDodgeMoving(now) ? 0xeaf6ff : 0xffffff);
    }
    if (this.player.scaleX !== 1 || this.player.scaleY !== 1) this.player.setScale(1, 1);
    if (this._playerFlash > 0) { t = 0xff5555; this._playerFlash--; }
    if (t == null) this.player.list.forEach((s) => s.clearTint && s.clearTint()); else this.player.list.forEach((s) => s.setTint && s.setTint(t));
  }
  _drawCombatUI() {
    // HP now lives in the WORLD HUD stats panel (_updateWorldHud); the separate combat
    // HP bar stays hidden. Kept as a stub so combat code paths that call it don't break.
    if (this.playerHpUI && this.playerHpUI.visible) this.playerHpUI.setVisible(false);
    if (true) return;
    const max = this.inv.stats().maxHp, hp = Math.max(0, this.inv.hp);
    this._hpBarFill.width = 160 * (hp / max); this._hpBarFill.fillColor = hp / max > 0.3 ? 0x5fcf6a : 0xcf5f5f;
    this._hpLabel.setText(`HP ${hp}/${max}`);
  }
  _sfx(key, vol = 0.6) { if (this.cache.audio.exists(key)) { const a = bindings.options.audio; this.sound.play(key, { volume: vol * a.master * a.sfx }); } }
  // A MUSICAL STING (MUSIC-SPEC §3): the sting at sfx volume, with the region bed dipped under it so it reads.
  _sting(key) {
    if (!this.cache.audio.exists(key)) return;
    this._sfx(key, 0.75); this._lastSting = key;
    const dur = (this.cache.audio.get(key)?.duration || 1.2) * 1000;
    this._bedDuckUntil = this.time.now + dur; this._applyBedLevel();
    this.time.delayedCall(dur + 30, () => this._applyBedLevel());
  }
  // THE BED LEVEL: full, ducked under a sting (50%), or ducked under the danger layer (40%), whichever is lower.
  _bedTarget() { const a = bindings.options.audio; let k = 1; if (this._tensionOn) k = Math.min(k, 0.4); if (this.time.now < (this._bedDuckUntil || 0)) k = Math.min(k, 0.5); return 0.55 * a.master * a.music * k; }
  // a volume slider moved: re-level the live beds (music, ambient, danger layer) at once
  _applyVolumes() { const a = bindings.options.audio; this._applyBedLevel(150); if (this._amb) { this.tweens.killTweensOf(this._amb); this._amb.setVolume(0.5 * a.master * a.music); } if (this._tension && this._tensionOn) { this.tweens.killTweensOf(this._tension); this._tension.setVolume(0.5 * a.master * a.music); } }
  _applyBedLevel(ms = 600) { if (!this._mus) return; this.tweens.killTweensOf(this._mus); this.tweens.add({ targets: this._mus, volume: this._bedTarget(), duration: ms }); }
  // THE DANGER LAYER (MUSIC-SPEC §4): any awake enemy (or a boss fight) ducks the bed and fades in a low pulse; it eases
  // out 2.5 s after the last enemy sleeps or dies, so an enemy roaming at the edge does not make it flutter.
  _tensionTick(now) {
    const live = this.combat ? this.combat.live : [];
    const danger = !this.isChild && !this._inInterior && (this._bossActive || live.some((e) => e.awake));
    if (danger) this._dangerAt = now;
    const want = danger || (this._tensionOn && now - (this._dangerAt || 0) < 2500);
    if (want === !!this._tensionOn) return;
    this._tensionOn = want;
    const a = bindings.options.audio;
    if (want) {
      if (!this.cache.audio.exists('mus_tension')) return;
      if (!this._tension) { this._tension = this.sound.add('mus_tension', { loop: true, volume: 0 }); this._tension.play(); }
      this.tweens.killTweensOf(this._tension); this.tweens.add({ targets: this._tension, volume: 0.5 * a.master * a.music, duration: 800 });
      this._applyBedLevel(600);
    } else if (this._tension) {
      const t = this._tension; this.tweens.killTweensOf(t); this.tweens.add({ targets: t, volume: 0, duration: 1500 });
      this._applyBedLevel(1500);
    }
  }
  // REGION AMBIENT bed (OGA CC0 loops): birds in the green, wind in the Peaks. Swapped on region
  // change; looped + low. (Music beds layer on top once Van downloads them — leave the hook.)
  // THE AMBIENT BED for where you are: rain on a rain day outdoors (birds go quiet), wind in the Peaks/Marsh, else birds
  _ambientFor() { return this._weatherKind === 'rain' ? 'amb_rain' : (this.region?.mountain || this.region?.bog) ? 'amb_wind' : 'amb_birds'; }
  // WEATHER (WEATHER-SPEC): from the day number + region (pure, data/weather.js); re-checked every 20 frames so a sleep,
  // a region change or the Settings toggle shows at once. Never over the ending or credits. The layer sits under the HUD.
  _applyWeather(force = false) {
    if (!this.uiCamera) return;   // the screen camera resets the UI list when it is set up: wait for it (the 20-frame tick retries)
    const key = this._inInterior ? null : (this.region?.key || 'Belt');
    const kind = (this._endSeq || this._credits) ? 'clear' : weatherAt(this.tod ? this.tod.dayCount() : 0, key, { interior: this._inInterior });
    const motion = bindings.options.weatherFx !== false, sig = kind + '|' + motion;
    if (!force && sig === this._wxSig) return; this._wxSig = sig;
    if (!this._weather) this._weather = new WeatherLayer(this, { depth: DEPTH.OVERLAY - 50, register: (o) => this._toScreen(o) });
    const was = this._weatherKind; this._weatherKind = kind; this._weather.set(kind, { motion });
    if (was !== undefined && was !== kind) this._setAmbient(this._ambientFor());
  }
  _setAmbient(key) {
    if (this._ambKey === key) return; this._ambKey = key;
    if (this._amb) { this.tweens.killTweensOf(this._amb); this._amb.stop(); this._amb.destroy(); this._amb = null; }   // kill its fade first: a tween on a destroyed sound throws every frame (BUILD-RULES H16)
    if (!key) return;
    if (!this.cache.audio.exists(key)) { this._ensureAudio(key, () => { if (this._ambKey === key) { this._ambKey = null; this._setAmbient(key); } }); return; }
    const a = bindings.options.audio;
    this._amb = this.sound.add(key, { loop: true, volume: 0 }); this._amb.play();
    this.tweens.add({ targets: this._amb, volume: 0.5 * a.master * a.music, duration: 1500 });   // beds fade in, never cut in (WEATHER-SPEC)
  }
  // REGION MUSIC bed — a looped track per region, CROSSFADED on region change, LAYERED OVER the
  // ambient (separate sound object), gated by the MUSIC volume slider (separate from SFX, which is
  // always-present). Region→mood mapping per EXCELLENCE-FRAMEWORK: green=warm/pastoral, Peaks=stark/
  // cold, Marsh=eerie. No-ops gracefully if the track file isn't loaded (then no music, ambient+SFX
  // carry the soundscape) — so the system is safe before the CC0 beds land.
  // ON-DEMAND audio (src/data/audioManifest.js): load a non-boot bed through this scene's loader once, calling
  // back when decoded. Unknown keys no-op (the system stays safe before a bed exists). _prefetchAudio queues every
  // remaining bed a few seconds into play so later regions start their music immediately.
  _ensureAudio(key, cb) {
    const def = AUDIO_BEDS[key]; if (!def) return;
    this._audioWait = this._audioWait || {};
    (this._audioWait[key] = this._audioWait[key] || []).push(cb);
    if (this._audioWait[key].length > 1) return;   // already loading
    this.load.once(`filecomplete-audio-${key}`, () => { const w = this._audioWait[key] || []; delete this._audioWait[key]; w.forEach((f) => { try { f && f(); } catch (_) {} }); });
    this.load.audio(key, def.path);
    if (!this.load.isLoading()) this.load.start();
  }
  _prefetchAudio() {
    for (const k of Object.keys(AUDIO_BEDS)) if (!this.cache.audio.exists(k)) this._ensureAudio(k, null);
  }
  _musicForRegion(R) {
    if (!R) return 'mus_green';                                   // the belt/foothill = the green pastoral
    if (R.interior) {                                             // INTERIOR beds (SPEC-INTERIORS d) — set on entry
      const k = R.key;
      if (k === 'lost_cemetery') return 'mus_cemetery';
      if (k === 'gh_chapel' || k === 'dgn_shrine') return 'mus_sacral';   // chapel + the shrine share the sacral bed
      if (k === 'tankard_f1' || k === 'tankard_f2') return 'mus_tavern';
      if (/^cave_|dgn_keep/.test(k)) return 'mus_dungeon';
      if (R.settlement) return 'mus_town';                        // village/town/city scenes
      return 'mus_home';                                          // homes / huts / shops — the shared indoor bed
    }
    if (R.mountain) return 'mus_peaks';
    if (R.key === 'AshenMarsh' || R.marsh || R.bog || R.key === 'Marsh') return 'mus_marsh';
    if (R.key === 'Coast' || R.coast) return 'mus_coast';
    if (R.key === 'Emberwood' || R.ember) return 'mus_ember';
    if (R.key === 'Spire') return 'mus_sacral';
    return 'mus_green';
  }
  _setMusic(key) {
    if (this._musKey === key) return; this._musKey = key;
    const a = bindings.options.audio;
    if (this._mus) {                                             // crossfade the OLD out, then free it
      const old = this._mus; this._mus = null;
      this.tweens.killTweensOf(old);   // BUGFIX: stop any in-flight fade-IN first — else it sets volume on a sound the fade-out then destroys ("Cannot set volume on null", which halts the update loop on rapid region-switching)
      this.tweens.add({ targets: old, volume: 0, duration: 800, onComplete: () => { try { this.tweens.killTweensOf(old); old.stop(); old.destroy(); } catch (_) {} } });
    }
    if (!key) return;
    if (!this.cache.audio.exists(key)) {   // not preloaded (off-opening region): stream it in, then start it if still wanted
      this._ensureAudio(key, () => { if (this._musKey === key && !this._mus) { this._musKey = null; this._setMusic(key); } });
      return;
    }
    const target = this._bedTarget();   // a new bed starts ducked if the danger layer / a sting is live
    this._mus = this.sound.add(key, { loop: true, volume: 0 });
    this._mus.play();
    this.tweens.add({ targets: this._mus, volume: target, duration: 1000 });   // fade the NEW in
  }
  // 2D ITEM-GET flourish (the tool/overhead-pickup FALLBACK — no rigged held layer): a glow + the
  // named item floats up above a point, scales up, fades. Pairs with a banner + a confirm sting.
  // BLOOD & GORE modifier (item 2) — a real, NOTICEABLE blood effect, gated on mods.gore() (off → nothing,
  // so the toggle reads as a clear difference). A persistent ground pool + a burst of droplets; a KILL bleeds
  // far more (bigger pool + more, faster droplets). Was a no-op before: gore() existed but had ZERO call sites.
  _bloodFx(x, y, killed) {
    if (!this.mods || !this.mods.gore()) return;
    const baseDepth = (this.player && this.player.depth) || 0;
    // ground pool — lingers, then fades (the gory residue)
    const pool = this.add.ellipse(x, y + 7, killed ? 32 : 17, killed ? 15 : 8, 0x6e0a0a, 0.85).setDepth(baseDepth - 60);
    this.tweens.add({ targets: pool, alpha: 0, duration: killed ? 4200 : 2200, delay: killed ? 1800 : 700, onComplete: () => { try { pool.destroy(); } catch (_) {} } });
    (this._regionObjs || (this._regionObjs = [])).push(pool);
    // droplet spray
    const cols = [0x8a0d0d, 0xb01818, 0x5a0606], n = killed ? 16 : 8;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 12 + Math.random() * (killed ? 44 : 24);
      const d = this.add.circle(x, y, 1 + Math.random() * 2.4, cols[i % 3], 1).setDepth(baseDepth + 30);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * sp, y: y + Math.sin(a) * sp + 10, alpha: 0,
        duration: 360 + Math.random() * 280, ease: 'Quad.out', onComplete: () => { try { d.destroy(); } catch (_) {} } });
    }
  }

  _itemGetFx(x, y, iconKey = 'ow_orb', tint = 0xffe66d) {
    const glow = this.add.image(x, y - 18, 'ow_orb').setTint(tint).setScale(0.6).setDepth(DEPTH.OVERLAY).setAlpha(0.9);
    const icon = this.cache.obj && this.textures.exists(iconKey) ? this.add.image(x, y - 18, iconKey).setScale(0.5).setDepth(DEPTH.OVERLAY + 1) : null;
    this._sfx('sfx_confirm', 0.8);
    this.tweens.add({ targets: [glow, icon].filter(Boolean), y: y - 46, scale: 1.4, duration: 520, ease: 'Back.out',
      onComplete: () => this.tweens.add({ targets: [glow, icon].filter(Boolean), alpha: 0, duration: 420, delay: 360, onComplete: () => { glow.destroy(); icon && icon.destroy(); } }) });
  }

  // ---- interaction → dialogue branch (mirror the discrete-scene logic) --------
  _sleepyLine(n) {   // n = the NPC's DATA (as _npcInteract gets it); its sprite is the mover whose 'def' it is
    const spr = this.npcLife && (this.npcLife.movers.find((m) => m.npc === n || (m.npc.getData && m.npc.getData('def') === n)) || {}).npc;
    if (this.isChild || !spr || !this.npcLife.asleep(spr)) return false;
    if ([n.quest, ...(n.quests || [])].some((id) => id && ['available', 'active'].includes(this.quests.status(id)))) return false;
    n._sleepyN = (n._sleepyN || 0) + 1;
    this._emote(spr, 'zz'); this._startGreeting(n.name, [sleepyLine(n.name, n._sleepyN - 1)]);
    return true;
  }
  _npcInteract(n) {
    if (this._dlg || this._shopOpen || this._topicsOpen) return;
    // GUARD + fine owed: talking to the guard IS complying — open the fine dialog now (interactable through the
    // whole confront ladder; a deliberate "I'll settle up" instead of waiting out the comply window).
    if (n.role === 'guard' && this._fineOwed > 0) { this._confront = null; this._guardConfront(null); return; }
    this._tallyGreet(n);   // talking to ANYONE is saying hello (M1 'greet'): quest-givers and keepers count too
    if (this._legendGift(n)) return;       // a LEGENDARY earned from this person (src/data/legendaries.js): given once, in their words
    if (this._resumeFor(n.name)) return;   // they pick up a conversation that paused for them
    if (this._offerReturn(n)) return;      // you took from them: a chance to give it back (SPEC-OWNERSHIP §2.3)
    if (this._sleepyLine(n)) return;       // DAY-NIGHT-SPEC slice 2: asleep at the night post (any quest beat they host still runs)
    if (n.stylist && !this.isChild) { this._openStylist(n); return; }   // WARDROBE-SPEC: the chair (a child just gets the greeting)
    if (n.shop && !this._fenceOpensFor(n.shop)) { if (n.topics) this._openTopics(n); else this._startGreeting(n.name, n.greeting || ['...']); return; }   // the fence plays dumb (FENCE-SPEC §2)
    if (n.shop) { this._openShop(n.shop, n.name); return; }   // a keeper at the counter → the buy menu (shop buying v1)
    // an NPC may offer ONE quest (n.quest) OR several (n.quests) — pick the first that's offerable now
    // (so a slice giver can carry GH-arc + childhood quests without clobbering either; Decision A).
    let qid = (n.quest && ['available', 'active'].includes(this.quests.status(n.quest))) ? n.quest
      : (n.quests || []).find((id) => ['available', 'active'].includes(this.quests.status(id)));
    let st = qid ? this.quests.status(qid) : null;
    // A questNode NPC (e.g. Bram at the forge) hosts a LATER beat of a multi-location quest: engage only once
    // the quest is ACTIVE (started by the first giver). While it's merely 'available' here, greet instead —
    // never skip the first beat (the L4 block keeps the player from reaching this beat early anyway).
    // EXCEPTION (`questStart`): when this NPC is the quest's PRIMARY giver AND its questNode IS the opening beat
    // (e.g. Mara starts M2 at her 'chores' briefing), it MUST be allowed to START the available quest — without
    // this, a sole-giver questNode quest could never begin (the M2 "can't find where it starts" root cause).
    if (qid && n.questNode && st === 'available' && !n.questStart) {
      if (n.questWaiting) { this._startGreeting(n.name, [].concat(n.questWaiting)); return; }   // e.g. Phil frets about his purse
      qid = null; st = null;
    }
    if (qid && (st === 'available' || st === 'active')) this._startQuestDialogue(qid, n.questNode);
    else if (n.social) this._startDialogue(n.social, n.name);
    else if (n.topics) { this._tallyGreet(n); this._openTopics(n); }   // a named villager with topics → the selectable topic menu
    else if (st === 'complete' && n.done) this._startGreeting(n.name, n.done);
    else if (n.greeting || n.greetByKarma) { this._tallyGreet(n); this._startGreeting(n.name, this._cycleLines(n)); }
    else if (n.done) this._startGreeting(n.name, n.done);
  }
  // L6 — a real GREETING just happened. If the player pledged to "say hello around the square" (M1), tally the
  // distinct villager; once ≥2 have actually been greeted, the greeted_warmly deed + M1 fire (the DOING, not the
  // earlier intent). Greeting nobody (and passing on by) resolves to kept_to_self via _pledgeTick.
  _tallyGreet(n) {
    const p = this._pledge; if (!p || p.kind !== 'greet' || !n || !n.name) return;
    p.greeted.add(n.name);
    if (p.greeted.size >= 2) this._resolvePledge('greeted');
  }
  // REACTIVITY — the greeting reacts to the player's KARMA (warm if good, wary if cruel) + REPEAT-AVOIDANCE
  // rotates which line surfaces on re-talk (+ an occasional bark). Per-NPC index, session-persisted.
  _greetSet(n) {
    // CHILD-DEED ECHO (sys 5 — the Fable trick): an adult NPC remembers what the CHILD did. The first matching
    // deed's lines win; falls through to greetByKarma/greeting. Data: greetByDeed: [{ deed, lines }, ...].
    // THEFT + RENT ECHOES (ECHOES-SPEC slice 2): someone you robbed remembers (cold if they saw and you kept it; a
    // puzzled 'someone's been at my chest' once if they never knew; one warm line after you gave it back); and the
    // town talks once about the rent you charge now. Personal, so before deed echoes and standing lines.
    { const sy = this.save.state.systems || (this.save.state.systems = {});
      const t = theftEcho(n.name, sy.stolen, sy.amends, n.theftLines);
      if (t) { if (this.saveGame) this.saveGame(); return t; }
      if (!this.isChild && !n.shop) {
        const here = placeOf(this.region && this.region.key);
        const mood = landlordMood(sy.homes, (k) => !!here && String((BUILDING_DEEDS[k] || {}).town || '').toLowerCase() === here);   // place ids are the lowercase town names
        const l = landlordEcho(n.name, mood, sy.landlordSaid || (sy.landlordSaid = {}));
        if (l) { if (this.saveGame) this.saveGame(); return l; }
      } }
    if (n.greetByDeed && this.karma) {
      for (const e of n.greetByDeed) {
        if (e.adult && this.isChild) continue;                    // a years-later memory waits for the grown-up (ECHOES-SPEC)
        if (e.and && !this.karma.hasDeed(e.and)) continue;        // ...and may need two things to be true
        if (this.karma.hasDeed(e.deed)) return Array.isArray(e.lines) ? e.lines : [e.lines];
      }
    }
    // a fresh cut / new clothes get noticed ONCE, by the next person you talk to (WARDROBE-SPEC)
    { const sy = this.save.state.systems || {}; const nl = sy.newLook || (sy.cutNoticed === false ? 'cut' : null);
      if (nl && !n.stylist) { sy.newLook = null; sy.cutNoticed = true; const bald = sy.look && sy.look.style === 'bald';
        if (nl === 'clothes') return n.name === 'Ada' ? ['Ada looks you up and down. "New clothes! You look like a proper grown-up. Nearly."'] : ['"New clothes? Bobbin\'s work, that. You scrub up all right."'];
        return n.name === 'Ada' ? ['Ada blinks at your hair. "Oh! It\'s very... brave. Brave is good!"'] : bald ? ['"Ooh, catches the light, that does. Very aerodynamic."'] : ['"New haircut? It suits you. Snips does good work, when he\'s sober."']; } }
    // STANDING IN WORDS (STANDING-TALK-SPEC): a strong personal or place standing is SAID, not just priced
    { const sl = standingLines(n.name, this.region && this.region.key, (k) => this._standing(k)); if (sl) return sl; }
    // PURITY ECHO (the second axis people respond to — favourable to the pure; independent of morality). When an
    // NPC declares purity-keyed lines AND the player's purity tier is non-neutral, the PURITY line wins over the
    // morality greeting — so a pure-but-only-neutral-morality soul is met kindly and a corrupt one warily, EVEN
    // AT EQUAL MORALITY (closes the cohesion-audit drift: purity now changes how everyday folk treat you).
    if (n.greetByPurity && this.karma) {
      const p = this.karma.purity || 0;
      const tier = p >= 15 ? 'pure' : p <= -15 ? 'corrupt' : null;
      if (tier && n.greetByPurity[tier]) { const s = n.greetByPurity[tier]; return Array.isArray(s) ? s : [s]; }
    }
    if (n.greetByKarma) {
      const m = (this.karma ? this.karma.morality : 0) || 0;
      const tier = m >= 15 ? 'good' : m <= -15 ? 'bad' : 'neutral';
      const set = n.greetByKarma[tier] || n.greetByKarma.neutral || [];
      return Array.isArray(set) ? set : [set];
    }
    return Array.isArray(n.greeting) ? n.greeting : [n.greeting];
  }
  _cycleLines(n) {
    this._npcSaid = this._npcSaid || {};
    const lines = this._greetSet(n);
    const i = (this._npcSaid[n.name] = ((this._npcSaid[n.name] | 0) + 1));
    const pick = [lines[(i - 1) % lines.length]];
    if (n.bark && i % 3 === 0) pick.push(n.bark);   // every 3rd talk, an overheard bark
    return pick;
  }
  // ---- DIALOG TOPIC MENU (selectable topics, like the buy UI) ----------------------------------------
  _openTopics(n) {
    if (this._dlg || this._shopOpen || this._topicsOpen) return;
    Movement.stop(this.player); this._topicsOpen = true; this._topicNpc = n; this._topicSel = 0; this._npcSaid = this._npcSaid || {};
    if (this.hud2) this.hud2.setVisible(false); if (this._helpText) this._helpText.setVisible(false);
    if (this._topicBox) this._topicBox.destroy(true);
    this._topicBox = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 13);
    const bg = this.add.rectangle(20, 60, 728, 300, 0x0c1410, 0.96).setOrigin(0, 0).setStrokeStyle(2, 0x3c5a3c).setScrollFactor(0);
    this._topicTitle = this.add.text(34, 70, n.name || '', { fontFamily: 'monospace', fontSize: '15px', color: '#9fd8a0', fontStyle: 'bold' }).setScrollFactor(0);
    this._topicSaid = this.add.text(34, 96, this._cycleLines(n).join('  '), { fontFamily: 'monospace', fontSize: '14px', color: '#e8f5e0', wordWrap: { width: 700 } }).setScrollFactor(0);
    this._topicHint = this.add.text(34, 336, '↑↓ choose · E ask · B/Q close', { fontFamily: 'monospace', fontSize: '11px', color: '#7a9a7a' }).setScrollFactor(0);
    this._topicBox.add([bg, this._topicTitle, this._topicSaid, this._topicHint]);
    this._topicOpts = [...(n.topics || []).map((t) => t.q), 'Leave.'];
    this._topicRows = [];
    for (let i = 0; i < this._topicOpts.length; i++) { const t = this.add.text(40, 200 + i * 24, '', { fontFamily: 'monospace', fontSize: '14px', color: '#cfe8d6' }).setScrollFactor(0); this._topicRows.push(t); this._topicBox.add(t); }
    this._registerUIPanel(this._topicBox, 20, 60, 728, 300);   // on the zoom-1 uiCamera, clamped on-screen
    this._renderTopics();
  }
  _renderTopics() {
    if (!this._topicsOpen) return;
    this._topicRows.forEach((t, i) => { const sel = i === this._topicSel; t.setText(`${sel ? '▶ ' : '  '}${this._topicOpts[i]}`); t.setColor(sel ? '#ffe66d' : '#cfe8d6'); });
  }
  _topicNav(d) { if (!this._topicsOpen) return; this._topicSel = Phaser.Math.Clamp(this._topicSel + d, 0, this._topicOpts.length - 1); this._renderTopics(); }
  _topicPick() {
    if (!this._topicsOpen) return; const n = this._topicNpc, topics = n.topics || [];
    if (this._topicSel >= topics.length) { this._closeTopics(); return; }   // "Leave."
    const topic = topics[this._topicSel];
    // a topic can OPEN the real list+sell shop (a keeper who also gives quests/topics, e.g. Hodge) — close the
    // topic menu and open the shop UI (the systemic "shops show a list + sell" path).
    if (topic.openshop) { this._closeTopics(); this._openShop(topic.openshop, n.name); return; }
    const ans = Array.isArray(topic.a) ? topic.a : [topic.a];   // REPEAT-AVOIDANCE: cycle the answer line per (npc,topic)
    const key = `${n.name}:${this._topicSel}`; const i = (this._npcSaid[key] = ((this._npcSaid[key] | 0) + 1));
    this._topicSaid.setText(ans[(i - 1) % ans.length]); this._sfx('sfx_select', 0.4);
  }
  _closeTopics() { if (!this._topicsOpen) return; this._topicsOpen = false; if (this._topicBox) { this._unregisterUIPanel(this._topicBox); this._topicBox.destroy(true); this._topicBox = null; } if (this.hud2) this.hud2.setVisible(true); if (this._helpText) this._helpText.setVisible(true); this._sfx('sfx_select', 0.5); }
  // ---- SHOP BUYING v1 — a keeper's buy menu (E at the counter) -----------------------------------
  _openShop(shopId, keeperName) {
    const sh = shopDef(shopId); if (!sh) return;
    if (this.tod && !this.isChild && !shopIsOpen(shopId, this.tod)) {   // DAY-NIGHT-SPEC: shops close at night
      this._sfx('sfx_deny', 0.7); this._banner(`${keeperName || 'The keeper'}: "We're closed for the night. Come back in the morning."`, 2400); return;
    }
    if (standingMult(shopId, (k) => this._standing(k)) === null) {   // HATED here (REPUTATION-SPEC): no service until you mend it
      this._sfx('sfx_deny', 0.7); this._banner(`${keeperName || 'The keeper'}: "I'll not serve you. Not after what you've done here."`, 2600); return;
    }
    Movement.stop(this.player); this._shopOpen = true; this._shopId = shopId; this._shopSel = 0; this._shopName = sh.name; this._shopRegion = sh.region; this._shopMode = 'buy';
    if (this.hud2) this.hud2.setVisible(false); if (this._helpText) this._helpText.setVisible(false);   // clear the HUD so it doesn't overlap the buy panel
    if (this.shopStock) this.shopStock.maybeRestock(shopId, this.tod ? this.tod.dayCount() : 0, this.time.now);   // shelves refill on the day cadence (real-time fallback while the clock is frozen)
    this._buildShopList();
    // panel — REBUILT each open (its own container so it never collides with dialogue, no stale-cache)
    if (this._shopBox) { this._shopBox.destroy(true); }
    this._shopBox = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 13);
    const bg = this.add.rectangle(20, 60, 728, 300, 0x0c1410, 0.96).setOrigin(0, 0).setStrokeStyle(2, 0x3c5a3c).setScrollFactor(0);
    this._shopTitle = this.add.text(34, 70, '', { fontFamily: 'monospace', fontSize: '15px', color: '#ffe66d', fontStyle: 'bold' }).setScrollFactor(0);
    this._shopGold = this.add.text(540, 72, '', { fontFamily: 'monospace', fontSize: '13px', color: '#9fd8a0' }).setScrollFactor(0);
    this._shopHint = this.add.text(34, 336, '', { fontFamily: 'monospace', fontSize: '11px', color: '#7a9a7a' }).setScrollFactor(0);
    this._shopBox.add([bg, this._shopTitle, this._shopGold, this._shopHint]);
    this._shopRows = []; this._shopIcons = [];
    for (let i = 0; i < 11; i++) {   // fixed rows (the buy/sell list lengths differ; render into these)
      const ic = this.add.image(48, 100 + i * 22 + 9, 'icon_bread').setScale(0.6).setScrollFactor(0).setVisible(false);   // per-row item picture (eliza-objects), set in _renderShop
      const t = this.add.text(40, 100 + i * 22, '', { fontFamily: 'monospace', fontSize: '14px', color: '#cfe8d6' }).setScrollFactor(0);
      this._shopIcons.push(ic); this._shopRows.push(t); this._shopBox.add(ic); this._shopBox.add(t);
    }
    this._registerUIPanel(this._shopBox, 20, 60, 728, 300);   // on the zoom-1 uiCamera, clamped on-screen
    this._renderShop();
  }
  // WS3.9 — build the active list for the shop's MODE. buy = the keeper's stock; sell = the player's items the
  // shop will buy (anything with real value > 0 — keepsakes like the wooden_toy, value 0, are never bought).
  _buildShopList() {
    if (this._shopMode === 'sell') {
      this._shopStock = Object.keys(this.inv.items || {}).map((id) => {
        const it = itemDef(id), fz = this._fenceDef(); return it && it.value > 0 ? { id, name: it.name, price: fz ? Math.max(1, Math.round(it.value * fz.sellFrac)) : Math.max(1, Math.round(sellPrice(id, this._shopRegion, 5) * (this.inv.hasSkill('haggle') ? 1.1 : 1))), have: this.inv.items[id] } : null;
      }).filter(Boolean);
    } else {
      this._shopStock = availableStock(this._shopId, { inv: this.inv, karma: this.karma }).map((id) => {
        const it = itemDef(id); return { id, name: it ? it.name : id, price: Math.max(1, Math.round(buyPrice(id, this._shopRegion, 5) * (this._fenceDef() ? this._fenceDef().buyMult : this._shopMult()))), qty: this.shopStock ? this.shopStock.qtyOf(this._shopId, id) : 99 };
      });
    }
    this._shopSel = Phaser.Math.Clamp(this._shopSel, 0, Math.max(0, this._shopStock.length - 1));
  }
  _shopToggleMode() { if (!this._shopOpen) return; this._shopMode = this._shopMode === 'buy' ? 'sell' : 'buy'; this._shopSel = 0; this._buildShopList(); this._sfx('sfx_select', 0.5); this._renderShop(); }
  _renderShop() {
    if (!this._shopOpen) return;
    const sell = this._shopMode === 'sell';
    const m = this._shopMult(), mood = this._fenceDef() ? '  (no questions asked)' : sell ? '' : m < 0.995 ? '  (friend\'s price)' : m > 1.005 ? '  (marked up: they remember)' : '';
    this._shopTitle.setText(`${this._shopName}${mood}    ${sell ? '[ SELL ]  ·  buy (TAB)' : '[ BUY ]  ·  sell (TAB)'}`);   // the BUY/SELL toggle is always visible + labelled
    this._shopGold.setText(`Your gold: ${this.inv.gold}g`);
    this._shopHint.setText(`↑↓ choose · E ${sell ? 'sell' : 'buy'} · TAB ${sell ? 'buy' : 'sell'} · B/Q close`);
    this._shopRows.forEach((t, i) => {
      const s = this._shopStock[i];
      const ic = this._shopIcons[i];
      if (!s) { t.setText(''); if (ic) ic.setVisible(false); return; }
      // per-row picture (eliza-objects) when we have one; else the row just indents back + shows the name
      const key = itemIconKey(s.id);
      if (ic) { if (key) { ic.setTexture(key).setVisible(true); } else ic.setVisible(false); }
      t.setX(key ? 64 : 40);
      const sel = i === this._shopSel;
      if (sell) {
        t.setText(`${sel ? '▶ ' : '  '}${s.name.padEnd(20)} ${String(s.price).padStart(3)}g   (have ${s.have})`);
        t.setColor(sel ? '#ffe66d' : '#cfe8d6');
      } else {
        const qty = this.shopStock ? this.shopStock.qtyOf(this._shopId, s.id) : (s.qty ?? 99);
        const out = qty <= 0, afford = this.inv.gold >= s.price && !out;
        const owned = this.inv.items[s.id] ? `  (have ${this.inv.items[s.id]})` : '';
        t.setText(`${sel ? '▶ ' : '  '}${s.name.padEnd(20)} ${String(s.price).padStart(3)}g${out ? '  (out)' : `  x${qty}`}${owned}`);
        t.setColor(out ? '#6b6b6b' : sel ? '#ffe66d' : afford ? '#cfe8d6' : '#8a6b6b');
      }
    });
    if (!this._shopStock.length) this._shopRows[0].setText(sell ? '  (nothing to sell)' : '  (nothing in stock)').setColor('#6b6b6b');
  }
  _shopNav(d) { if (!this._shopOpen || !this._shopStock.length) return; this._shopSel = Phaser.Math.Clamp(this._shopSel + d, 0, this._shopStock.length - 1); this._renderShop(); }
  // WS3.9 — SELL the selected held item at the shop's margin; persists gold + inventory (+ unequips if the last
  // copy of an equipped item is sold). Mirrors _shopBuy.
  _shopSell() {
    if (!this._shopOpen) return; const s = this._shopStock[this._shopSel]; if (!s) return;
    if (!this.inv.has(s.id)) { this._sfx('sfx_deny', 0.8); this._banner('You no longer have that.', 1200); return; }
    this.inv.remove(s.id, 1); this.inv.addGold(s.price);
    for (const slot of ['weapon', 'shield', 'body', 'trinket']) if (this.inv.equipped(slot) === s.id && !this.inv.has(s.id)) this.inv.unequip(slot);   // sold the last one → take it off
    if (this.inv.save) this.inv.save();
    this._sfx('sfx_coin', 0.8); this._banner(`Sold ${s.name} for ${s.price}g.`, 1300); this._fenceNoticed();
    this._buildShopList(); this._renderShop();
  }
  _shopBuy() {
    if (!this._shopOpen) return; const s = this._shopStock[this._shopSel]; if (!s) return;
    // AGE-GATE (sys 1) — a CHILD can't buy real weapons/armour/shields, EXCEPT childSafe trainers (the wooden
    // practice sword). The rule reads the item flag, not a hardcoded type list (fix the class, not the instance).
    if (this.isChild) { const it = itemDef(s.id); if (it && ['weapon', 'armour', 'shield'].includes(it.type) && !it.childSafe) { this._sfx('sfx_deny', 0.8); this._banner('"That\'s no toy for a child," the keeper says, and won\'t sell it.', 1800); return; } }
    if (this.shopStock && !this.shopStock.inStock(this._shopId, s.id)) { this._sfx('sfx_deny', 0.8); this._banner(`${s.name} is sold out — come back tomorrow.`, 1400); return; }
    if (this.inv.gold < s.price) { this._sfx('sfx_deny', 0.8); this._banner('Not enough gold.', 1200); return; }
    if (this.shopStock && !this.shopStock.take(this._shopId, s.id)) { this._sfx('sfx_deny', 0.8); this._banner(`${s.name} is sold out — come back tomorrow.`, 1400); return; }   // depletes the shelf
    this.inv.addGold(-s.price); this.inv.add(s.id, 1);
    if (this.inv.save) this.inv.save(); else this._save && this._save();   // persist the purchase
    if (this.save && this.save.save) this.save.save();                     // persist the depleted shelf (shopstock rides the world save)
    this._sfx('sfx_coin', 0.8); this._banner(`Bought ${s.name} for ${s.price}g.`, 1300); this._fenceNoticed(); this._renderShop();   // coin clink (WS3)
  }
  _closeShop() { if (!this._shopOpen) return; this._shopOpen = false; if (this._shopBox) { this._unregisterUIPanel(this._shopBox); this._shopBox.destroy(true); this._shopBox = null; } if (this.hud2) this.hud2.setVisible(true); if (this._helpText) this._helpText.setVisible(true); this._sfx('sfx_select', 0.5); }

  // ===========================================================================
  // GAME MENU (Esc) — Zelda-style screens: Items · Gear & Stats · Map · Settings.
  // A uiCamera overlay (panel laws: registered + clamped); the world is frozen while open (movement gated via
  // _menuOpen in dlgOpen). Keyboard: ←→ tab · ↑↓ scroll the item list · Enter (Settings) · B/Q/Esc close.
  // ===========================================================================
  _openMenu() {
    if (this._menuOpen || this._dlg || this._shopOpen || this._topicsOpen) return;
    this._menuOpen = true; this._menuTab = 0; this._menuScroll = 0; Movement.stop(this.player);
    if (this.hud2) this.hud2.setVisible(false); if (this._helpText) this._helpText.setVisible(false);
    const W = 728, H = 372, X = 20, Y = 30, OD = DEPTH.OVERLAY;
    this._menuBox = this.add.container(0, 0).setScrollFactor(0).setDepth(OD + 13);
    const bg = this.add.rectangle(X, Y, W, H, 0x0b0f17, 0.97).setOrigin(0, 0).setStrokeStyle(2, 0x7fa86a).setScrollFactor(0);
    this._menuBg = bg;
    // OPAQUE header strip behind the tab bar — stays visible on the Map tab (where the big panel bg hides) so the
    // tabs read clearly over the map AND it covers the map's own top labels. The persistent tab bar is what keeps
    // the menu from ever LOOKING closed on Map.
    this._menuTabBg = this.add.rectangle(X, Y, W, 34, 0x0b0f17, 1).setOrigin(0, 0).setScrollFactor(0);
    this._menuTabsTxt = this.add.text(X + 18, Y + 9, '', { fontFamily: 'monospace', fontSize: '16px', color: '#cfc3a8', fontStyle: 'bold' }).setScrollFactor(0);
    this._menuBody = this.add.text(X + 18, Y + 52, '', { fontFamily: 'monospace', fontSize: '14px', color: '#e8f5e0', wordWrap: { width: W - 40 }, lineSpacing: 5 }).setScrollFactor(0);
    this._menuHint = this.add.text(X + 18, Y + H - 26, '←→ tab · ↑↓ scroll · Enter (Settings) · B/Esc close', { fontFamily: 'monospace', fontSize: '11px', color: '#7a9a7a' }).setScrollFactor(0);
    this._menuBox.add([bg, this._menuTabBg, this._menuTabsTxt, this._menuBody, this._menuHint]);   // all CHILDREN of the box (one registered panel)
    // Items tab — per-row PICTURE (eliza-objects) + label, populated in _renderMenu. Hidden on other tabs.
    this._menuRows = []; this._menuIcons = []; this._menuRowY0 = Y + 96; this._menuRowH = 23;
    for (let i = 0; i < 11; i++) {
      const ic = this.add.image(X + 30, this._menuRowY0 + i * this._menuRowH + 9, 'icon_bread').setScale(0.62).setScrollFactor(0).setVisible(false);
      const t = this.add.text(X + 50, this._menuRowY0 + i * this._menuRowH, '', { fontFamily: 'monospace', fontSize: '14px', color: '#e8f5e0' }).setScrollFactor(0).setVisible(false);
      this._menuIcons.push(ic); this._menuRows.push(t); this._menuBox.add(ic); this._menuBox.add(t);
    }
    // DESCRIPTION / COMPARE line at the bottom of the panel — the selected item's note (Items list) or its
    // description + stat-compare (Equip/Use/Drop action sub-panel). One shared text, repopulated per render.
    this._menuDesc = this.add.text(X + 18, Y + H - 78, '', { fontFamily: 'monospace', fontSize: '13px', color: '#bfe6ff', wordWrap: { width: W - 40 }, lineSpacing: 3 }).setScrollFactor(0).setVisible(false);
    this._menuBox.add(this._menuDesc);
    this._itemSel = 0; this._itemActionOpen = false; this._itemActionSel = 0; this._itemActions = null;   // Items-tab action dispatcher state
    this._registerUIPanel(this._menuBox, X, Y, W, H);
    this._sfx('sfx_select', 0.5); this._renderMenu();
  }
  _closeMenu() {
    if (!this._menuOpen) return; this._menuOpen = false;
    if (this._menuBox) { this._unregisterUIPanel(this._menuBox); this._menuBox.destroy(true); }
    this._menuBox = this._menuTabsTxt = this._menuHint = this._menuBody = this._menuDesc = null;
    this._menuRows = null; this._menuIcons = null; this._itemActionOpen = false; this._itemActions = null;
    this._paperDoll = null;   // destroyed with _menuBox (destroy(true)); drop the dangling ref
    if (this._fullMap) { this._fullMap.setVisible(false).setDepth(DEPTH.OVERLAY + 2); }
    if (this._fullMapTitle) this._fullMapTitle.setVisible(true);   // restore the header for the standalone M/O world map
    if (this.hud2) this.hud2.setVisible(!this._hudHidden); if (this._helpText) this._helpText.setVisible(true);
    this._sfx('sfx_select', 0.5);
  }
  _menuNav(d) { if (!this._menuOpen || this._itemActionOpen) return; this._menuTab = (this._menuTab + d + 5) % 5; this._menuScroll = 0; this._itemSel = 0; this._sfx('sfx_select', 0.4); this._renderMenu(); }   // ←→ is locked while an item action panel is open (E/B drive it)
  // UP/DOWN: in the item ACTION sub-panel → move the action cursor; on the Items LIST → move the item cursor
  // (auto-scrolling the 9-row window); elsewhere → nothing.
  _menuScrollBy(d) {
    if (!this._menuOpen) return;
    if (this._itemActionOpen) { const n = (this._itemActions || []).length; if (n) this._itemActionSel = (this._itemActionSel + d + n) % n; this._sfx('sfx_select', 0.3); this._renderMenu(); return; }
    if (this._menuTab !== 0) return;
    const ids = Object.keys(this.inv.items || {}); if (!ids.length) return;
    this._itemSel = Phaser.Math.Clamp((this._itemSel || 0) + d, 0, ids.length - 1);
    if (this._itemSel < this._menuScroll) this._menuScroll = this._itemSel;
    else if (this._itemSel >= this._menuScroll + ITEM_ROWS) this._menuScroll = this._itemSel - (ITEM_ROWS - 1);
    this._sfx('sfx_select', 0.3); this._renderMenu();
  }
  // E/Enter: Settings tab → open settings; Items tab → open the action sub-panel for the selected item, or (if
  // already open) DO the highlighted action (Equip/Unequip/Use/Drop/Compare).
  _menuActivate() {
    if (!this._menuOpen) return;
    if (this._menuTab === 4) { this._openSettings(); return; }
    if (this._menuTab !== 0) return;
    if (this._itemActionOpen) { this._doItemAction(); return; }
    const ids = Object.keys(this.inv.items || {}); const id = ids[this._itemSel || 0]; if (!id) return;
    this._itemActions = this._itemActionsFor(id); this._itemActionSel = 0; this._itemActionOpen = true;
    this._sfx('sfx_select', 0.5); this._renderMenu();
  }
  // INVENTORY-ACTION DISPATCHER — the verbs available on an item, resolved by its type + slot (one dispatcher,
  // not per-item handlers; mirrors the world interaction-verb system). Equippables EQUIP/COMPARE; food/heal
  // consumables USE; everything but a key item can be DROPped.
  _itemActionsFor(id) {
    const it = itemDef(id); const acts = [];
    if (it.equipSlot) { acts.push(this.inv.equipped(it.equipSlot) === id ? 'Unequip' : 'Equip'); acts.push('Compare'); }
    if (it.type === 'food' || (it.type === 'consumable' && (it.effects || []).some((e) => e.heal))) acts.push('Use');
    if ((it.effects || []).some((e) => e.sharpen)) acts.push('Use');   // the whetstone (GEAR-SPEC §4)
    if (it.type === 'book') acts.push('Read');
    if (it.type !== 'key') acts.push('Drop');
    return acts.length ? acts : ['Drop'];
  }
  _doItemAction() {
    const ids = Object.keys(this.inv.items || {}); const id = ids[this._itemSel || 0];
    if (!id) { this._itemActionOpen = false; this._renderMenu(); return; }
    const it = itemDef(id), act = (this._itemActions || [])[this._itemActionSel];
    if (act === 'Compare') { this._sfx('sfx_select', 0.3); this._renderMenu(); return; }   // compare just shows the delta; stay in the panel
    if (act === 'Equip') { this.inv.equip(id); this._syncEquipVisual(); this._sfx('sfx_confirm', 0.6); this._banner(`Equipped ${it.name}.`, 1200); }
    else if (act === 'Unequip') { this.inv.unequip(it.equipSlot); this._syncEquipVisual(); this._sfx('sfx_select', 0.5); this._banner(`Unequipped ${it.name}.`, 1200); }
    else if (act === 'Use') { this._useItem(id); }
    else if (act === 'Read') { const r = learnBook(this.inv, id); if (r.ok) { this._sfx('sfx_confirm', 0.6); this._banner(r.taught === 'haggle' ? 'You learn to haggle: honest shops now buy and sell at a better price.' : `You learn: ${r.taught}.`, 2400); } }
    else if (act === 'Drop') { this.inv.remove(id, 1); if (this.inv.equipped(it.equipSlot) === id && !this.inv.has(id)) this.inv.unequip(it.equipSlot), this._syncEquipVisual(); this._sfx('sfx_select', 0.4); this._banner(`Dropped ${it.name}.`, 1100); }
    if (this.inv.save) this.inv.save();
    this._itemActionOpen = false; this._itemActions = null;
    const left = Object.keys(this.inv.items || {}); this._itemSel = Phaser.Math.Clamp(this._itemSel || 0, 0, Math.max(0, left.length - 1));
    this._renderMenu();
  }
  // USE a consumable/food — apply heal + food effects, then consume one.
  _useItem(id) {
    const it = itemDef(id); let healed = 0;
    if ((it.effects || []).some((e) => e.sharpen)) { this._sharpHits = 20; this.inv.remove(id, 1); this._sfx('sfx_swing', 0.6); this._banner('You put an edge on the blade: +2 ATK for the next 20 hits.', 2000); return; }
    (it.effects || []).forEach((e) => { if (e.heal) { const b = this.inv.hp; this.inv.heal(e.heal); healed += this.inv.hp - b; } if (e.food) this.inv.foodMeter = Math.min(120, (this.inv.foodMeter || 0) + e.food); });
    this.inv.remove(id, 1); this._sfx('sfx_confirm', 0.6);
    this._banner(`Used ${it.name}${healed ? ` (+${healed} HP)` : ''}.`, 1200);
  }
  // Sync the IN-WORLD weapon/shield visual to the inventory loadout (the Character layer rig). One sword/shield
  // visual stands in for every weapon/shield (a distinct wooden-sword sprite is a flagged asset gap). Armour +
  // trinkets change stats but have no body layer yet (flagged).
  _syncEquipVisual() {
    if (!this.player || !this.player.equip) return;
    if (this.inv.equipped('weapon')) this._wearWeapon(); else this.player.unequip && this.player.unequip('weapon');
    if (this.inv.equipped('shield')) this.player.equip('shield'); else this.player.unequip && this.player.unequip('shield');
    this._syncArmourVisual();
  }
  // A SWING PER WEAPON (WARDROBE-SPEC slice 3b): the equipped weapon's own look (its `worn` swing), else the plain sword.
  _weaponPart() { const w = this.inv && this.inv.equipped('weapon'), k = w && (itemDef(w) || {}).worn; return k && PARTS[k] ? k : 'sword'; }
  _wearWeapon() {
    const k = this._weaponPart(), tok = this._weaponTok = (this._weaponTok || 0) + 1;   // H2: a slow load never lands over a newer pick
    if (!PARTS[k].lazy) { this.player.equip(k); return; }
    if (!this.player.equippedIn('weapon')) this.player.equip('sword');   // never weaponless while the new look loads
    AssetLoader.ensure(this, k, () => { if (tok !== this._weaponTok || !this.player || !this.player.active) return; this.player.equip(k); });
  }
  // WORN ARMOUR (WARDROBE-SPEC slice 3): the body item's `worn` part is drawn on an ADULT (the art is cut for the grown body;
  // on the child's smaller frame it would float, so a child's armour counts but does not show)
  _syncArmourVisual() {
    if (!this.player || !this.player.equip || !this.inv) return;
    const b = this.inv.equipped('body'), worn = !this.isChild && b && (itemDef(b) || {}).worn;
    const tok = this._armourTok = (this._armourTok || 0) + 1;   // H2: a slow load must not land after a newer equip
    if (!worn || !PARTS[worn]) { this.player.unequip && this.player.unequip('armour'); return; }
    AssetLoader.ensure(this, worn, () => { if (tok !== this._armourTok || !this.player || !this.player.active) return; this.player.equip(worn); });
  }
  // Stat-DELTA vs the item currently in that slot (the COMPARE verb).
  _compareText(id) {
    const it = itemDef(id); if (!it.equipSlot) return '';
    const sum = (x) => { let a = 0, d = 0; if (x) (itemDef(x).effects || []).forEach((e) => { if (e.atk) a += e.atk; if (e.def) d += e.def; }); return { a, d }; };
    const cur = this.inv.equipped(it.equipSlot), n = sum(id), c = sum(cur), f = (v) => (v >= 0 ? '+' : '') + v;
    return `vs ${cur ? itemDef(cur).name : '(nothing equipped)'}:  ATK ${f(n.a - c.a)}   DEF ${f(n.d - c.d)}`;
  }
  _itemSummary(it) {
    const fx = []; (it.effects || []).forEach((e) => { if (e.atk) fx.push(`ATK +${e.atk}`); if (e.def) fx.push(`DEF +${e.def}`); if (e.heal) fx.push(`heal ${e.heal}`); if (e.food) fx.push(`food +${e.food}`); if (e.block) fx.push(`block ${Math.round(e.block * 100)}%`);
      if (e.cha) fx.push(`CHA +${e.cha}: better prices, persuasion`); if (e.luck) fx.push(`luck +${e.luck}: fewer empty pots`);
      if (e.purityAura) fx.push('mend to full out of a fight'); if (e.quickDodge) fx.push(`dodge recovers ${Math.round(1 / e.quickDodge)}x faster`); });
    return `${it.type}${fx.length ? ' · ' + fx.join(' · ') : ''}`;
  }
  _renderMenu() {
    if (!this._menuOpen) return;
    const TABS = ['Items', 'Gear & Stats', 'Map', 'Journal', 'Settings'];
    this._menuTabsTxt.setText(TABS.map((t, i) => (i === this._menuTab ? '▶ ' : '  ') + t).join('    '));
    const onMap = this._menuTab === 2;
    // Map tab: the full map shows BELOW the menu's tab bar (the box stays VISIBLE, only its opaque bg + body
    // hide), so the tab chrome + hint persist on top and the menu never LOOKS closed (the nav-bug fix).
    if (this._fullMap) this._fullMap.setVisible(onMap).setDepth(DEPTH.OVERLAY + 12);
    this._menuBox.setVisible(true);                          // tab bar + hint must persist on EVERY tab
    if (this._menuBg) this._menuBg.setVisible(!onMap);       // hide only the opaque panel backdrop on Map → the map shows through
    this._menuBody.setVisible(!onMap);
    if (this._fullMapTitle) this._fullMapTitle.setVisible(false);   // the menu tab bar is the header in-menu
    if (onMap && this._menuHint) this._menuHint.setText('←→ tab · B/Esc close');
    const nm = (id) => { if (!id) return '(none)'; try { return itemDef(id).name; } catch (_) { return id; } };
    // hide the per-row item pictures/labels by default; only the Items tab repopulates them
    (this._menuRows || []).forEach((t) => t.setVisible(false));
    (this._menuIcons || []).forEach((ic) => ic.setVisible(false));
    if (this._menuDesc) this._menuDesc.setVisible(false);
    if (this._paperDoll) this._paperDoll.setVisible(false);   // only the Gear & Stats tab shows the doll
    let body = '';
    if (this._menuTab === 0) {
      const ids = Object.keys(this.inv.items || {});
      this._itemSel = Phaser.Math.Clamp(this._itemSel || 0, 0, Math.max(0, ids.length - 1));
      if (this._itemActionOpen && ids[this._itemSel]) {
        // ACTION SUB-PANEL — the inventory-action dispatcher (Equip/Unequip/Use/Drop/Compare) for the selected item.
        const id = ids[this._itemSel], it = itemDef(id);
        body = `${it.name}  ×${this.inv.items[id]}`;
        (this._itemActions || []).forEach((a, i) => {
          const t = this._menuRows[i], ic = this._menuIcons[i]; if (!t) return; const sel = i === this._itemActionSel;
          if (ic) ic.setVisible(false);
          t.setText(`${sel ? '▶ ' : '  '}${a}`).setColor(sel ? '#ffe66d' : '#cfe8d6').setVisible(true);
        });
        if (this._menuDesc) this._menuDesc.setText(`${it.note || this._itemSummary(it)}${it.equipSlot ? '\nCompare ' + this._compareText(id) : ''}`).setVisible(true);
        if (this._menuHint) this._menuHint.setText('↑↓ action · E do · B back');
      } else {
        body = `Gold:  ${this.inv.gold}g       Carried: ${this.inv.count()} item(s)`;
        if (!ids.length) body += '\n\n  (empty — no items yet)';
        ids.slice(this._menuScroll, this._menuScroll + ITEM_ROWS).forEach((id, i) => {
          const key = itemIconKey(id), t = this._menuRows[i], ic = this._menuIcons[i];
          const sel = (this._menuScroll + i) === this._itemSel;
          const eq = ['weapon', 'shield', 'body', 'trinket'].some((s) => this.inv.equipped(s) === id) ? '  (worn)' : '';
          if (key) ic.setTexture(key).setVisible(true); else ic.setVisible(false);   // picture when we have one; else a bullet
          t.setText(`${sel ? '▶ ' : '  '}${key ? '' : '• '}${nm(id)}  ×${this.inv.items[id]}${eq}`).setColor(sel ? '#ffe66d' : '#e8f5e0').setVisible(true);
        });
        const selId = ids[this._itemSel];
        if (selId && this._menuDesc) this._menuDesc.setText(`${itemDef(selId).note || this._itemSummary(itemDef(selId))}`).setVisible(true);
        if (this._menuHint) this._menuHint.setText(`↑↓ select · E actions · ←→ tab · B close${ids.length > this._menuScroll + ITEM_ROWS ? `   (↓ ${ids.length - this._menuScroll - ITEM_ROWS} more)` : ''}`);
      }
    } else if (this._menuTab === 1) {
      const st = this.inv.stats(), ks = this.karma.getStatus();
      body = `WORN / HELD\n  Weapon:  ${nm(this.inv.equipped('weapon'))}\n  Shield:  ${nm(this.inv.equipped('shield'))}\n  Armour:  ${nm(this.inv.equipped('body'))}\n  Trinket: ${nm(this.inv.equipped('trinket'))}\n\n`
        + `STATS\n  HP:   ${this.inv.hp} / ${st.maxHp}    Heart pieces: ${(this.inv.heartPieces || []).length} of ${HEART_PIECES.length}\n  ATK:  ${st.atk}      DEF:  ${st.def}\n\n`   // on the HP line: one more row pushed Gold into the panel's hint
        + `STANDING\n  Morality:  ${ks.morality >= 0 ? '+' : ''}${ks.morality}  (${ks.moralityTier})\n  Purity:    ${ks.purity >= 0 ? '+' : ''}${ks.purity}  (${ks.purityTier})\n  Gold:      ${this.inv.gold}g`;
      // PAPER-DOLL — the actual player character (forge rig) with the current loadout, on the right of the panel.
      // Rebuilt each time the tab renders so it reflects equip changes. (item 4)
      const doll = this._buildPaperDoll();
      if (doll) { doll.setPosition(20 + 728 - 160, 30 + 175).setScale(1.9).setVisible(true); }   // 128px doll (was 64) → ~half the old scale; the body shows ~120px with room for the held weapon
      if (this._menuHint) this._menuHint.setText('←→ tab · B/Esc close');
    } else if (this._menuTab === 3) {
      // THE JOURNAL (QUEUE 15 slice 2): how far you are, and what is still out there (rumours for unearned legendaries)
      const P = progressOf({ defs: this.quests.defs, status: (id) => this.quests.status(id), heartPieces: this.inv.heartPieces || [], heartTotal: HEART_PIECES.length,
        legendDefs: LEGENDARIES, legendsGot: ((this.save.state.systems || {}).legends) || {}, ctx: this._legendCtx() });
      // the panel holds ~15 lines: progress two to a line; grown, two rumours make room for the reputation rows
      const row = (label, t) => `  ${label.padEnd(14)}${String(t.done).padStart(2)} of ${String(t.total).padEnd(4)}`;
      const sy = this.save.state.systems || {}, J = this.isChild ? null : journalReputation({ standing: sy.standing || {}, visited: sy.visited || {}, morality: this.karma.morality ?? 0, nature: this.karma.tier ? this.karma.tier('morality') : '' });
      body = `JOURNAL  —  ${P.pct}% complete${this.save.state.ending ? '  ·  the story is told' : ''}\n`
        + `${row('Main story', P.main)}    ${row('Side quests', P.side)}\n${row('Heart pieces', P.hearts)}    ${row('Legendaries', P.legends)}`
        + (P.rumours.length ? `\n\nRUMOURS\n` + P.rumours.slice(0, J ? 2 : 3).map((r) => `  · ${r}`).join('\n') : `\n\nEvery legendary in the land is yours.`);
      if (J) body += `\n\nREPUTATION${J.nature ? `  —  ${J.nature}` : ''}\n` + (J.rows.length ? J.rows.join('\n') : '  You have not been anywhere yet.');   // REPUTATION slice 2: a line, never a meter
      if (this._menuHint) this._menuHint.setText('←→ tab · B/Esc close');
    } else if (this._menuTab === 4) {
      body = 'SETTINGS\n\n  Press Enter to open the full settings menu:\n  controls · audio · invert aim · threat indicators ·\n  objective arrow · modifiers.';
    }
    this._menuBody.setText(body);
  }

  // ===========================================================================
  // DIALOGUE (minimal but real — reuses the Dialogue engine + Social gating;
  // the polished box/portrait is RegionScene's, deferred to the polish pass)
  // ===========================================================================
  _dlgCtx() { return { inv: this.inv, karma: this.karma, quests: this.quests, engine: this.quests, onSet: (cmd) => this._onDlgSet(cmd), onPledge: (opt) => this._onPledge(opt) }; }   // engine: a `choice:{quest,id}` fires the quest fork; onPledge: a `defer:true` option pledges the choice to the ACTION (L6)

  // DIALOGUE TEMPLATING — {price:itemId} → the live buy price (region-adjusted). Ported from RegionScene: the game
  // runs on OverworldScene, where it was MISSING, so dialogue-shop tokens (Bram's steel sword) rendered LITERALLY
  // as "(Price)". Applied to every node's text + every option label.
  _template(str) {
    if (!str) return str;
    const region = (this.region && this.region.key) || 'Greenhollow';
    return String(str).replace(/\{price:(\w+)\}/g, (_, id) => String(buyPrice(id, region, 5)));
  }
  // A dialogue-shop BUY (e.g. Bram's `set:'buy:steel_sword'`) — OverworldScene had no handler, so the purchase
  // was a silent no-op. Buys at the live price, honours the child weapon age-gate, persists.
  _dlgBuy(itemId) {
    const it = itemDef(itemId); if (!it) return;
    if (this.isChild && ['weapon', 'armour', 'shield'].includes(it.type) && !it.childSafe) { this._sfx('sfx_deny', 0.8); this._banner('"That\'s no blade for a child," he says, and won\'t sell it.', 1800); return; }
    const price = buyPrice(itemId, (this.region && this.region.key) || 'Greenhollow', 5);
    if (this.inv.gold < price) { this._sfx('sfx_deny', 0.8); this._banner('Not enough gold.', 1200); return; }
    this.inv.addGold(-price); this.inv.add(itemId, 1); if (this.inv.save) this.inv.save();
    this._sfx('sfx_coin', 0.8); this._banner(`Bought ${it.name} for ${price}g.`, 1400);
  }

  // L6 ACTION-BASED KARMA — a deferred dialogue option records the PLEDGE (which fork the player intends) but
  // does NOT move karma/deeds yet. The deed fires from the ACTION handler when the doing actually happens.
  _onPledge(opt) {
    const c = opt.choice || {};
    this._pledge = { quest: c.quest, id: c.id, kind: opt.pledge, greeted: new Set(), spotX: this.player.x, spotY: this.player.y };
    if (c.quest === 'M1' && this.quests.step['M1'] === 1) { this.quests.advance('M1'); this._refreshTracker && this._refreshTracker(); }   // step 1 forge → 2 'Say hello around the square'
    if (opt.pledge === 'greet') this._banner('Say hello to two villagers around the square.', 2400);
    else this._banner('You keep your head down, and pass on by.', 2000);
  }
  // Fire a pending pledge's choice + complete its quest — called from the action handlers (a real greeting
  // happened / you passed on by). Exactly-once via clearing the pledge.
  _resolvePledge(reason) {
    const p = this._pledge; if (!p) return; this._pledge = null;
    if (this.quests.status(p.quest) === 'active') {
      this.quests.choose(p.quest, p.id);            // NOW the karma/deed moves (the action occurred)
      this.quests.complete(p.quest); this._grantQuestReward(p.quest);
    }
    this._refreshTracker && this._refreshTracker();
  }
  // L6 — the "keep your head down and pass by" pledge resolves to kept_to_self once the player has actually
  // PASSED BY (walked ~6 tiles from where they pledged). The doing = moving on without greeting.
  _pledgeTick() {
    const p = this._pledge; if (!p || p.kind !== 'ignore') return;
    if (Math.hypot(this.player.x - p.spotX, this.player.y - p.spotY) > 6 * TILE) this._resolvePledge('passed-by');
  }
  _onDlgSet(cmd) {
    if (typeof cmd !== 'string') return;
    if (cmd.startsWith('door:')) this._doorAction(cmd.slice(5));
    else if (cmd.startsWith('steal:')) { const [, mode, name] = cmd.split(':'); this._stealAction(mode, name); }
    else if (cmd.startsWith('home:')) this._homeCmd(cmd.slice(5));
    else if (cmd === 'take:yes') { const f = this._pendingTake; this._pendingTake = null; if (f) this.time.delayedCall(60, () => { f(); this._countTake(); }); }   // the theft confirm: Take it
    else if (cmd.startsWith('fine:')) this._fineAction(cmd.slice(5));
    else if (cmd.startsWith('sfx:')) this._sfx('sfx_' + cmd.slice(4), 0.55);   // WS3: a dialogue option fires a sound (e.g. a knock)
    // QUEST DOOR: a quest choice acts on a REAL building door ('qdoor:<to>:key|break') — run when the box closes/pauses
    else if (cmd.startsWith('qdoor:')) { const [, to, mode] = cmd.split(':'); this._questDoor = { to, mode }; }
    // QUEST go-and-do (item 7a): a worldDriven quest advances its tracked step / completes from a dialogue
    // option — so a multi-stop errand (accept here, do the thing there) works on the existing engine.
    else if (cmd.startsWith('advance:')) { const q = cmd.slice(8); if (this.quests.status(q) === 'active') { this.quests.advance(q); this._refreshTracker && this._refreshTracker(); } }
    else if (cmd.startsWith('complete:')) { const q = cmd.slice(9); if (this.quests.status(q) === 'active') { this.quests.complete(q); this._grantQuestReward(q); } }
    else if (cmd.startsWith('buy:')) this._dlgBuy(cmd.slice(4));   // a single-item dialogue purchase
    // OPEN the real list+sell shop UI from a dialogue/topic option — the systemic fix for "shops show no list/no
    // sell": a keeper who ALSO gives quests/topics (Bram, Hodge) opens the full _openShop list via this command,
    // instead of a one-line dialogue buy. Deferred a tick so the closing dialogue doesn't swallow the new panel.
    else if (cmd.startsWith('openshop:')) { const id = cmd.slice(9), nm = this._dlg && this._dlg.speaker; this._cancelDialogue && this._cancelDialogue(); this.time.delayedCall(10, () => { if (!this._shopOpen && !this._dlg) this._openShop(id, nm); }); }
    // ENTER a region from a dialogue option (e.g. cut into the orchard-den combat arena; climb back out). Defer a
    // tick so the closing dialogue doesn't race the area transition. 'enter:back' uses the return-stack exit.
    // 'enter:<area>>node' = go there AND leave the quest conversation paused on `node` (GH3: climb out of the den,
    // then Bracken picks it up at his orchard)
    else if (cmd.startsWith('enter:') && cmd.includes('>')) { const [to, node] = cmd.slice(6).split('>'); const q = this._activeQuest || Object.keys(this.quests.defs || {}).find((id) => this.quests.status(id) === 'active' && this.quests.defs[id].dialogue?.nodes?.[node]); if (q) this._setPause(q, node); this._cancelDialogue && this._cancelDialogue(); this.time.delayedCall(10, () => { if (!this._dlg && !this._areaT) this._enterArea(to); }); }
    else if (cmd.startsWith('enter:')) { const to = cmd.slice(6); this._cancelDialogue && this._cancelDialogue(); this.time.delayedCall(10, () => { if (!this._dlg && !this._areaT) this._enterArea(to); }); }
  }

  // DOOR-SYSTEM — the CLOSED / LOCKED entry choice (the morality entrance). Walking into a shut door ALWAYS
  // offers KNOCK / TRY-THE-HANDLE; a LOCKED one then offers BREAK-IT-DOWN. Try-uninvited = a small morality
  // hit; force = a bigger hit + an alarm. Built on the Dialogue option system (deeds + the onSet action).
  _openDoorChoice(d) {
    // someone waiting AT this door with a paused quest conversation speaks first (GH2: Pip on Gran's step)
    for (const qid of Object.keys(this.quests.resume || {})) {
      const h = this._resumeHost(qid);
      if (h && Number.isFinite(h.x) && Math.hypot(h.x - d.dcx, h.y - d.dcy) < TILE * 3 && this._resumeFor(h.name)) return;
    }
    this._pendingDoor = d;
    this._lastTile = { tx: d.tx, ty: d.ty };
    if (this._ownsHome(d.to)) { this._doorAction('home'); return; }   // PROPERTY: your own door just opens   // STEP-AWAY fix: mark the doorway tile as "current" so closing the menu (step-away) on it does NOT re-open — you must step off + back on
    const who = d.owner ? `${d.owner}'s ` : 'The ';
    const occupied = this._isOccupied(d.to); d._occupied = occupied;   // someone home? → knock gets a reply; entering uninvited is a worse deed
    const abed = occupied && (REGIONS.find((r) => r.key === d.to)?.npcs || []).every((n) => n.abed);   // too ill to come to the door
    const knockText = abed ? 'You knock. No one comes. ...From somewhere inside, a faint cough.' : occupied ? 'You knock. A voice from inside — "A moment!" — footsteps approach.' : 'You knock. Nobody answered.';
    const enter = (mode) => `door:${mode}`;     // onSet command → _doorAction (uses this._pendingDoor)
    const hasKey = !!(d.key && this.inv && this.inv.has(d.key));
    let nodes;
    if (d.state === 'locked') {
      const lockedOpts = [];
      if (hasKey) lockedOpts.push({ label: 'Use your key', set: enter('key'), end: true });
      if (!this.isChild) lockedOpts.push({ label: `Break it down${(d.breakStrength || 1) > 1 ? ' (it looks sturdy)' : ''}`, set: enter('force'), end: true });   // age-gate (sys 1): a CHILD can't break a door
      lockedOpts.push({ label: '(Leave it.)', end: true });
      nodes = {
        d0: { speaker: '', text: `${who}door is locked${hasKey ? ' — but you have a key that might fit' : ' tight'}.`, options: [
          { label: 'Knock', to: 'knock', set: 'sfx:knock' },
          { label: 'Try the handle', to: 'locked' },
          { label: '(Step away.)', end: true },
        ] },
        knock: { speaker: '', text: knockText, options: [{ label: '(Back.)', to: 'd0' }] },
        locked: { speaker: '', text: "It won't budge — locked fast.", options: lockedOpts },
      };
    } else {
      nodes = {
        d0: { speaker: '', text: `${who}door is shut.`, options: [
          { label: 'Knock', to: 'knock', set: 'sfx:knock' },
          { label: 'Try the handle (let yourself in)', set: enter('uninvited'), end: true },
          { label: '(Step away.)', end: true },
        ] },
        knock: { speaker: '', text: knockText, options: [{ label: '(Back.)', to: 'd0' }] },
      };
    }
    const sale = this._forSale(d.to);   // PROPERTY v1: an empty home for sale — look around freely; the deed is inside, on the bed
    if (sale) {
      nodes.d0.text += ` A sign by the door: FOR SALE — ${sale.price}g. See the deed inside.`;
      nodes.d0.options.splice(0, 0, { label: 'Go in and look around.', set: 'door:view', end: true });
    }
    this._activeQuest = null; this._dlg = new Dialogue({ start: 'd0', nodes }, this._dlgCtx()); this._openDlg();
  }
  // Is the interior behind this door OCCUPIED right now? (a resident NPC lives there.) Drives the knock
  // response + a HARSHER deed for entering/breaking-in while someone is home (SPEC-INTERIORS finding 5).
  _isOccupied(toKey) { const R = REGIONS.find((r) => r.key === toKey); return !!(R && R.npcs && R.npcs.length); }
  _doorAction(mode) {
    const d = this._pendingDoor; this._pendingDoor = null; if (!d) return;
    const occupied = !!d._occupied;
    if (mode === 'uninvited') {
      if (occupied) { this.karma.commit({ deed: 'entered_occupied_home', morality: -7, purity: -5 }); this._banner('You walk in while they are home. They saw you.', 1600); this._addFine(40, 'walking into an occupied home'); }   // WITNESSED → fineable
      else { this.karma.commit({ deed: 'entered_uninvited', morality: -3, purity: -2 }); this._banner('You let yourself in, uninvited.', 1400); }   // empty + quiet → no witness, no fine
    }
    else if (mode === 'force') { const s = d.breakStrength || 1; const o = occupied ? 1 : 0; this.karma.commit({ deed: 'forced_entry', morality: -(6 + 4 * s + 5 * o), purity: -(4 + 2 * s + 3 * o) }); this._sfx('sfx_charge_impact', 0.6); this._banner(occupied ? 'You break in while they are home — a scream inside.' : 'You force the door — wood splinters. Someone will have heard.', 1800);
      const [bcx, bcy] = cidOf(d.doorWX, d.doorWY); this.save.setChunkFlag(bcx, bcy, 'door_broken_' + d.to, 1);   // BROKEN persists; the repair worker restores it
      this._registerBrokenDoor(d);                                   // REPAIR-WORKER event: a joiner comes to mend it
      this._addFine(60 + 30 * o, 'forcing a door');                  // ALARM → fineable (worse if occupied)
      this._emitNoise(d.dcx, d.dcy + TILE, GUARD_HEARING.FORCE_DOOR_PX * (d.breakStrength || 1), 'forcing a door'); }   // NOISE radiates from the walkable threshold → in-earshot guards come to investigate
    else if (mode === 'home') this._banner('Home.', 900);
    else if (mode === 'view') this._banner('An empty house, for sale.', 1200);   // viewing a for-sale home is no trespass
    else if (mode === 'key') { if (d.key) this.inv.remove(d.key, 1); this._banner('The key turns; the door swings open.', 1400); }
    this._openDoorVisual(d);                              // the door VISIBLY opens (sprite swaps to the threshold)
    const ret = { x: d.dcx, y: d.landY != null ? d.landY : d.dcy };                  // EXIT lands directly in front of the door (the doorway tile)
    this.time.delayedCall(DOOR.CHOICE_ENTER_REVEAL_MS, () => this._enterArea(d.to, ret));   // let the OPEN read before walking through
  }
  // ---- REACTIVITY: GUARD CONFRONT + FINE -------------------------------------------------------------
  // A WITNESSED/ALARMED crime adds to the fine owed (escalating with each offence). The next time a guard
  // gets close, they confront the player → pay (gold) or a warning if broke; refuse keeps it owed (escalates).
  _addFine(base, reason, who = null) {
    { const pl = placeOf(this.region && this.region.key); if (pl) this._addStanding({ [pl]: -1 }); }   // a seen crime costs standing where it happened (REPUTATION-SPEC)
    this._offenseCount = this._offenseCount | 0;
    const fine = Math.round(base * (1 + 0.5 * this._offenseCount));
    this._fineOwed = (this._fineOwed | 0) + fine; this._fineReason = reason; this._offenseCount++; this._saveLaw();
    this._banner(who ? `${who} The guards will hear of it — ${fine}g fine owed.` : `A guard marked that — ${fine}g fine owed.`, 2000);
  }
  _saveLaw() { const sy = this.save.state.systems || (this.save.state.systems = {}); sy.law = { owed: this._fineOwed | 0, reason: this._fineReason || null, offenses: this._offenseCount | 0 }; if (this.saveGame) this.saveGame(); }
  _guardConfront(guard) {
    if (this._dlg || this._shopOpen || !(this._fineOwed > 0)) return;
    this._guardBusy = true; this._guardCooldown = this.time.now + 8000;
    const fine = this._fineOwed, canPay = this.inv.gold >= fine;
    const nodes = {
      d0: { speaker: 'Town Guard', text: `Hold it there. ${this._fineReason ? 'I saw you ' + this._fineReason + '. ' : ''}That's ${fine}g — settle up.`, options: [
        canPay ? { label: `Pay the fine (${fine}g)`, set: 'fine:pay', end: true } : { label: `(You can't afford ${fine}g.)`, set: 'fine:cant', end: true },
        { label: 'Refuse', set: 'fine:refuse', end: true },
      ] },
    };
    this._activeQuest = null; this._dlg = new Dialogue({ start: 'd0', nodes }, this._dlgCtx()); this._openDlg();
  }
  // ---- REACTIVITY: NOISE → GUARD HEARING → THE CONFRONT LADDER ---------------------------------------
  // A noisy crime RADIATES noise from (x,y). Every guard within the hearing radius HEARS; the nearest one
  // who heard begins the CONFRONT LADDER — he WALKS from his post to the player, shouts a warning, opens a
  // comply window (see _confrontTick). A guard OUT of earshot does nothing here, but the fine was already
  // registered by _addFine. (No teleport — the guard is visibly en route the whole way.)
  _emitNoise(x, y, radius, reason) {
    if (this._inInterior) return;                          // events fire on the overworld where the guards live
    let nearest = null, nd = Infinity, heard = 0;
    for (const m of this.npcLife.movers) {
      const g = m.npc; if (!g.active || g.getData('role') !== 'guard') continue;
      if (Phaser.Math.Distance.Between(g.x, g.y, x, y) > radius) continue;   // out of earshot → no response
      heard++;
      const dp = Phaser.Math.Distance.Between(g.x, g.y, this.player.x, this.player.y);
      if (dp < nd) { nd = dp; nearest = g; }
    }
    if (nearest && this._fineOwed > 0) this._startConfront(nearest);   // the closest who heard comes for you
    if (heard > 0) this._banner('A guard heard that — and is coming for you.', 1700);
  }
  // Begin a confront: the guard walks from where he IS to the player (APPROACH phase). Idempotent — won't
  // restart a confrontation already underway, and respects the post-flee cooldown.
  _startConfront(guard) {
    if (this._confront || this._guardBusy || !(this._fineOwed > 0)) return;
    if (this.time.now < (this._guardCooldown || 0)) return;
    this._confront = { guard, phase: 'approach', warnUntil: 0, anchor: null };
  }
  _fineAction(mode) {
    if (mode === 'pay') { const f = this._fineOwed; this.inv.addGold(-f); if (this.inv.save) this.inv.save(); this._banner(`Fine paid (${f}g). "Keep your nose clean."`, 1700); this._fineOwed = 0; }
    else if (mode === 'cant') { this._banner('"No coin? A warning, then — this once. Don\'t let me see it again."', 2200); this._fineOwed = 0; }   // warning if broke
    else { this._banner('The guard\'s eyes narrow. "Refuse, will you. We\'ll be watching — and it won\'t go cheaper."', 2200); }   // refuse → fine stays, escalates next offence
    this._guardBusy = false; this._saveLaw();
  }
  // Per-frame reactivity: drive the guard CONFRONT LADDER + advance the repair worker.
  _reactivityTick(dlgOpen, now) {
    if (!dlgOpen && !this._inInterior) {
      if (this._confront) this._confrontTick(now);
      // No live confrontation: a fined player who strays near a guard triggers one (the same walk-up ladder).
      else if (this._fineOwed > 0 && !this._guardBusy && now > (this._guardCooldown || 0)) {
        for (const m of this.npcLife.movers) {
          const ng = m.npc; if (!ng.active || ng.getData('role') !== 'guard') continue;
          if (Phaser.Math.Distance.Between(ng.x, ng.y, this.player.x, this.player.y) < GUARD.NOTICE_RANGE_PX) { this._startConfront(ng); break; }
        }
      }
    }
    this._repairTick(now);
  }
  // THE CONFRONT LADDER (Fable-style): APPROACH (walk to the player) → WARN ("Stop right there!" + comply
  // window) → comply (stand still) opens the fine dialog; flee (move off) lapses it (fine stays owed).
  _confrontTick(now) {
    const c = this._confront, g = c.guard;
    if (!g.active || this._fineOwed <= 0) { this._confront = null; return; }   // guard gone / fine cleared
    const dPlayer = Phaser.Math.Distance.Between(g.x, g.y, this.player.x, this.player.y);
    if (c.phase === 'approach') {
      this.npcLife.summon(g, this.player.x, this.player.y, null);   // re-aim each frame → he TRACKS you as you move
      if (dPlayer <= GUARD.WARN_RANGE_PX) {                         // reached you → WARN
        c.phase = 'warn'; c.warnUntil = now + GUARD.COMPLY_MS; c.anchor = { x: this.player.x, y: this.player.y };
        this.npcLife.summon(g, g.x, g.y, null);                    // halt the guard where he stands
        g.facing = this._faceToward(g, this.player); if (g.setState) g.setState('idle');
        this._sfx('sfx_select', 0.5); this._banner('Town Guard: "Stop right there!"', 1700);
      }
    } else if (c.phase === 'warn') {
      this.npcLife.summon(g, g.x, g.y, null);    // keep him planted (overrides his patrol) while he warns you
      g.facing = this._faceToward(g, this.player);
      const fledDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, c.anchor.x, c.anchor.y);
      if (fledDist > GUARD.FLEE_DIST_PX) {                         // you bolted → the confrontation lapses
        this._confront = null; this._guardCooldown = now + GUARD.RECONFRONT_COOLDOWN_MS;
        this._banner('You break away — the guard falls back, watching. (the fine stays owed)', 2200);
      } else if (now >= c.warnUntil) {                            // you stood your ground → he reads you the fine
        this._confront = null; this._guardConfront(g);
      }
    }
  }
  _faceToward(a, b) { const dx = b.x - a.x, dy = b.y - a.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
  // ---- REACTIVITY: REPAIR-WORKER EVENT ---------------------------------------------------------------
  // A forced door registers a STAGED repair JOB the player can read beat by beat (the pure stage machine in
  // systems/repairPacing.js gates each stage by a named floor in standards.REPAIR; repairPacing.test.js locks it):
  //   WAIT (a discovery beat — no instant grumble) -> TRAVEL (the alarm goes up + a joiner WALKS to the door,
  //   a visible crossing) -> WORK (a long, visible hammering job) -> RESTORED. WORK_MS is the FLOOR; we take
  //   max(WORK_MS, the live day-phase) so a running clock still spans a real phase but it ALWAYS reads as long.
  _registerBrokenDoor(d) {
    this._repairs = this._repairs || [];
    if (this._repairs.some((r) => r.to === d.to)) return;
    const [cx, cy] = cidOf(d.doorWX, d.doorWY);
    const workMs = Math.max(REPAIR.WORK_MS, this._phaseMs || REPAIR.PHASE_MS_FALLBACK);  // day-phase-scale, floored long
    const workY = d.doorWY + TILE;                                        // the joiner hammers ON the threshold (walkable)
    this._repairs.push({ to: d.to, wx: d.doorWX, wy: d.doorWY, cx, cy, tBreak: this.time.now,
      workMs, workY, startY: workY + REPAIR.TRAVEL_TILES * TILE,          // starts TRAVEL_TILES in FRONT of the door
      stage: 'wait', worker: null, nextHammer: 0, nextLine: 0, lineI: 0, done: false });
    // NO grumble yet — discovery is a beat away (the WAIT stage); the shout fires when we enter TRAVEL.
  }
  // Ambient SFX tuning (WS3) — footstep cadence (ms) + subtle volume. [TUNE]
  static SFX = { STEP_MS_WALK: 340, STEP_MS_RUN: 250, STEP_VOL: 0.16 };
  // what the child says at each edge of Greenhollow (the childhood leash): Mara's rules, in the child's own world
  static CHILD_LEASH_LINES = {
    west: "The road west runs to the Marsh. Mara said not past the stile till you're grown.",
    east: "The coast road. Tam's da says the sea takes small ones. Not today.",
    north: "The path climbs toward the Peaks. Far too far for a kid. Mara would have words.",
    south: "Emberwood starts here, dark and thick. Mara said no, and she meant it.",
  };
  // The joiner's working mutters (an occasional line while hammering).
  static REPAIR_LINES = ['The joiner mutters: "Vandals. No respect."', 'Hammering: "Hold still, you — there."', 'The joiner: "New boards, new hinges. Half a day gone."', 'Tap, tap, tap — "Almost square now."'];
  // TIME-OF-DAY HUD — friendly labels + a sun/moon icon style per TimeOfDay phase.
  static TIME_STYLE = { dawn: { c: 0xffb066, moon: false }, day: { c: 0xffe08a, moon: false }, dusk: { c: 0xff8a5c, moon: false }, night: { c: 0x8ab6ff, moon: true } };
  _repairTick(now) {
    if (!this._repairs || !this._repairs.length) return;
    for (const r of this._repairs) {
      if (r.done) continue;
      const C = { DISCOVERY_MS: REPAIR.DISCOVERY_MS, TRAVEL_MS: REPAIR.TRAVEL_MS, WORK_MS: r.workMs };
      const stage = stageAt(r.tBreak, now, C);
      // STAGE TRANSITIONS — fire each beat's one-off side-effects as we cross its floor.
      if (stage !== r.stage) {
        if (stage === 'travel') this._banner('A neighbour shouts: "Who did that to the door?! Someone fetch the joiner!"', 2200);   // discovery
        else if (stage === 'work') { r.nextHammer = now; r.nextLine = now + REPAIR.LINE_MS; if (this._repairNear(r)) this._banner('The joiner arrives and sets to it — hammer and fresh boards.', 1900); }
        else if (stage === 'done') { this._finishRepair(r); continue; }
        r.stage = stage;
      }
      // PRESENCE — show the joiner only when the player can see the door (else the beat is implied by the banners).
      const near = this._repairNear(r);
      if ((stage === 'travel' || stage === 'work') && near && (!r.worker || !r.worker.active)) this._showRepairWorker(r);
      else if ((!near || stage === 'wait') && r.worker) { try { r.worker.destroy(); } catch (_) {} r.worker = null; }
      if (r.worker && r.worker.active) {
        if (stage === 'travel') {
          // VISIBLE CROSSING — walk the joiner from his start up to the door over the travel window (no feet-slide).
          const p = travelProgress(r.tBreak, now, C);
          r.worker.x = r.wx; r.worker.y = r.startY + (r.workY - r.startY) * p; r.worker.facing = 'up';
          if (r.worker.setState) r.worker.setState('walk', REPAIR.WORKER_SPEED_PX);
        } else if (stage === 'work') {
          // CONTINUOUS HAMMERING — at the door, replay the swing on a cadence (the slash-as-work anim) + sfx.
          r.worker.x = r.wx; r.worker.y = r.workY; r.worker.facing = 'up';
          if (now >= r.nextHammer) { r.nextHammer = now + REPAIR.HAMMER_MS; if (r.worker.action) r.worker.action('attack'); this._sfx('sfx_charge_impact', 0.25); }
        }
      }
      // an occasional working mutter (only during WORK, only when the player is there to hear it)
      if (stage === 'work' && now >= r.nextLine) { r.nextLine = now + REPAIR.LINE_MS; if (near) this._banner(OverworldScene.REPAIR_LINES[(r.lineI = (r.lineI | 0) + 1) % OverworldScene.REPAIR_LINES.length], 1800); }
    }
    this._repairs = this._repairs.filter((r) => !r.done);
  }
  // Is the GH overworld loaded with the player within a screen of the broken door?
  _repairNear(r) {
    return !this._inInterior && this.region && !this.region.interior
      && Phaser.Math.Distance.Between(r.wx, r.wy, this.player.x, this.player.y) <= REPAIR.WORKER_RANGE_PX;
  }
  // On a real day-phase change, restore any repair whose WORK floor is already paid (keeps it spanning a phase).
  _repairOnPhaseChange() {
    if (!this._repairs) return;
    const now = this.time.now;
    for (const r of this._repairs) {
      if (r.done) continue;
      if (stageAt(r.tBreak, now, { DISCOVERY_MS: REPAIR.DISCOVERY_MS, TRAVEL_MS: REPAIR.TRAVEL_MS, WORK_MS: r.workMs }) === 'done') this._finishRepair(r);
    }
    this._repairs = this._repairs.filter((r) => !r.done);
  }
  _showRepairWorker(r) {
    // the joiner near the door (only when the GH overworld is loaded near it; else presence is implied by lines).
    if (!this._repairNear(r)) return;
    try {
      const startY = r.stage === 'work' ? r.workY : r.startY;            // spawn at the door if we joined mid-work
      const w = new Character(this, r.wx, startY, { parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_leather', 'pants_brown', 'shoes_brown'], facing: 'up', speed: REPAIR.WORKER_SPEED_PX });
      this.add.existing(w); if (w.body) w.body.enable = false; DepthSort.track(w, w.body ? w.body.offset.y + w.body.height : 30);
      this._regionObjs.push(w); r.worker = w;
    } catch (_) { /* presence implied by the joiner's lines if the skin can't build */ }
  }
  _finishRepair(r) {
    this.save.setChunkFlag(r.cx, r.cy, 'door_broken_' + r.to, 0);   // CLEAR → the door rebuilds in its prior (closed/locked) state
    if (r.worker) { try { this.tweens.killTweensOf(r.worker); r.worker.destroy(); } catch (_) {} r.worker = null; }
    r.done = true;
    this._banner('The door is mended — good as it was.', 1800);
    // if the GH overworld is live near the door, restream so the restored door shows immediately
    if (this.region && !this.region.interior && Phaser.Math.Distance.Between(r.wx, r.wy, this.player.x, this.player.y) < 900) this._restream(true);
  }
  // UNIFORM ENTERABILITY — after a region's props are built, guarantee every building's DOORWAY TILE is
  // walkable: disable any solid (a procedurally-scattered rock, a neighbour's mass) whose collider covers
  // a doorway-tile centre. The building's own flanking side-rects don't cover the centre, so they survive.
  _clearDoorwayThresholds() {
    for (const d of (this._buildingDoors || [])) {
      // clear the doorway tile AND the APPROACH ZONE in front of it — the doorway + the 2 tiles straight
      // ahead (Van: fences/solids were blocking building approaches). So you can always WALK UP to a door.
      for (const [tx, ty] of [[d.dcx, d.dcy], [d.dcx, d.dcy + TILE], [d.dcx, d.dcy + 2 * TILE]]) {
        for (const o of this.solids.getChildren()) {
          const b = o.body; if (!b || b.physicsType !== 1) continue;
          if (tx >= b.center.x - b.halfWidth && tx <= b.center.x + b.halfWidth && ty >= b.center.y - b.halfHeight && ty <= b.center.y + b.halfHeight) {
            b.enable = false; if (o.setVisible) o.setVisible(false);
          }
        }
      }
    }
  }
  // EVERY building is enterable — resolve its door: an explicit `door` (string=open, or {to,state,...}) or,
  // for any BUILDING prop without one, a DEFAULT open door to a shared generic interior. Non-buildings → null.
  _resolveBuildingDoor(p) {
    if (p.door) return (typeof p.door === 'string') ? { to: p.door, state: 'open' } : { state: 'open', ...p.door };
    if (!/^(prop_house|prop_forge|prop_tavern|prop_chapel|prop_smithy|prop_hut|prop_hall|prop_manor|prop_cottage)/.test(p.key)) return null;
    if (/forge|smithy/.test(p.key)) return { to: 'forge_generic', state: 'open' };
    // ROTATE the 5 home variants by a position hash (deterministic → no two ADJACENT homes share a layout)
    const HOME_VARIANTS = ['house_generic', 'house_v2', 'house_v3', 'house_v4', 'house_v5'];
    const to = HOME_VARIANTS[(((p.tx || 0) * 3 + (p.ty || 0) * 7) % HOME_VARIANTS.length + HOME_VARIANTS.length) % HOME_VARIANTS.length];
    return { to, state: 'open' };   // generic interior, walk straight in
  }
  // EVERY building shows a REAL door sprite in its portal (open/closed/locked) — derived from the asset
  // doorway, identical for all. A dark threshold sits behind it; locked adds a lock glyph. (Bug: doors only
  // rendered on the blacksmith — now every building's door renders.)
  _buildDoorVisual(x, y, w, h, state, depth, doorArt) {
    // THE MIX: the dark threshold is always drawn (the opening). A DOOR SPRITE is added only for closed /
    // locked / broken — open/none buildings show just the threshold (always-open shop/tavern). The door art
    // is the building's own (`doorArt`, e.g. the arched door for brick houses). Sized to the measured rect,
    // depth just in front of the wall so the avatar (at the feet) sorts in front of it.
    const opening = this.add.rectangle(x, y, w, h, 0x0b0d12, 0.9).setDepth(depth - 0.5); this._regionObjs.push(opening);
    if (state === 'open' || state === 'none') return { opening, doorSpr: null, lockSpr: null };
    const key = (doorArt && PROPS[doorArt]) ? doorArt : 'prop_door';
    const doorSpr = this.add.sprite(x, y, key).setDepth(depth); doorSpr.setDisplaySize(w, h); this._regionObjs.push(doorSpr);
    let lockSpr = null;
    if (state === 'broken') { doorSpr.setTint(0x4a3420).setAngle(15).setDisplaySize(w * 0.92, h * 0.6); doorSpr.y = y + h * 0.18; }   // splintered/hanging in the frame
    else if (state === 'locked') { lockSpr = this.add.rectangle(x, y - h * 0.1, Math.max(6, w * 0.22), Math.max(7, h * 0.16), 0xf2c14e).setStrokeStyle(1, 0x6b4f12).setDepth(depth + 0.5); this._regionObjs.push(lockSpr); }
    return { opening, doorSpr, lockSpr };
  }
  // VISIBLY OPEN the door — hide the door sprite + lock, reveal the dark threshold → Van SEES it open before
  // walking through (open buildings animate too). Then the caller walks the player in.
  _openDoorVisual(d) {
    if (d && d.doorSpr) d.doorSpr.setVisible(false);
    if (d && d.lockSpr) d.lockSpr.setVisible(false);
    if (d && d.opening) d.opening.setFillStyle(0x0b0d12, 0.95);
    if (d) d.state = 'open';
    this._sfx('sfx_confirm', 0.5);
  }

  _startGreeting(name, lines) {
    const nodes = {};
    lines.forEach((t, i) => { const last = i === lines.length - 1; nodes[`g${i}`] = { speaker: name, text: t, options: [last ? { label: '(Step away.)', end: true } : { label: '(Listen.)', to: `g${i + 1}` }] }; });
    this._activeQuest = null; this._dlg = new Dialogue({ start: 'g0', nodes }, this._dlgCtx()); this._openDlg();
  }
  _startDialogue(graph, speakerName) { this._activeQuest = null; this._dlg = new Dialogue(graph, this._dlgCtx()); this._openDlg(); }
  _startQuestDialogue(qid, startNode) {
    const def = this.quests.defs[qid]; if (!def || !def.dialogue) return;
    if (this.quests.status(qid) === 'available') this.quests.start(qid);
    this._activeQuest = qid;
    if (this.isChild && qid === 'M5') this._festivalFx();   // the square dresses for the festival
    if (this.isChild && qid === 'M6' && !CUTSCENES['M6:night']) this._burnFx();       // the night it burned — SHOWN, not just narrated (the M6:night cutscene lights it itself)
    this._cutPlayed = new Set();   // each cutscene plays once per dialogue run
    // startNode lets a SECOND NPC host a later beat of a multi-location quest (e.g. Bram opens M1 at the
    // 'forge' node, where he is placed) — L2 story-claim consistency.
    const graph = startNode && def.dialogue.nodes[startNode] ? { ...def.dialogue, start: startNode } : def.dialogue;
    this._dlg = new Dialogue(graph, this._dlgCtx()); this._openDlg();
  }
  _openDlg() { this._selOpt = 0; Movement.stop(this.player); this.dlgBox.setVisible(true); this._clampPanel(this.dlgBox, 20, 266, 728, 158); this._anchorDlg(); this._renderNode(); }
  // bottom-centre the dialogue box when the window has room (the clamp only keeps it ON screen, at its 768×432 spot)
  _anchorDlg() { if (this.dlgBox.scaleX === 1) this.dlgBox.setPosition(Math.max(0, Math.round((this.scale.width - 768) / 2)), Math.max(0, Math.round(this.scale.height - 432 - 22))); }   // dialog box already on the uiCamera; clamp for narrow windows
  _renderNode() {
    const node = this._dlg && this._dlg.node(); if (!node) return this._closeDialogue();
    { const ck = this._activeQuest && `${this._activeQuest}:${this._dlg.nodeId}`;   // CUTSCENE-SPEC: a staged beat before this line
      if (ck && CUTSCENES[ck] && !this._cut && !(this._cutPlayed || (this._cutPlayed = new Set())).has(ck)) { this._cutPlayed.add(ck); this._playCut(ck); return; } }
    this._stepToNode(this._activeQuest, node);
    this._buildPortrait(node.speaker || null);
    this.dlgName.setText(node.speaker || '');   // narration has no name plate (was a stray '—')
    const ctx = { inv: this.inv, karma: this.karma };
    this._optView = this._dlg.options().map((opt, idx) => ({ opt, idx, st: Social.state(opt, ctx), tag: Social.tag(opt) })).filter((v) => v.st !== 'hidden');
    if (this._optView.length && this._optView[this._selOpt] && this._optView[this._selOpt].st === 'locked') { const f = this._optView.findIndex((v) => v.st !== 'locked'); this._selOpt = f >= 0 ? f : 0; }
    this._dlgPages = this._paginate(this._template(node.text) || '', this._optView.length); this._dlgPageI = 0;
    this._showDlgPage();
  }
  // TEXT NEVER RUNS UNDER THE CHOICES (BUILD-RULES H6): a line too long for the box above its options is split into
  // PAGES (E = more); the choices show only on the last page, laid out BELOW the text, never at a fixed y over it.
  _paginate(text, nOpts) {
    const lines = this.dlgBody.getWrappedText(text); if (!lines.length) return [''];
    const lh = 17, top = 296, bottom = 418;
    const full = Math.max(1, Math.floor((bottom - top) / lh)), last = Math.max(1, Math.floor((bottom - top - 6 - nOpts * 20) / lh));
    if (lines.length <= last) return [lines.join('\n')];
    const pages = []; let i = 0;
    while (lines.length - i > last) { const n = Math.min(full, lines.length - i - 1); pages.push(lines.slice(i, i + n).join('\n')); i += n; }
    pages.push(lines.slice(i).join('\n'));
    return pages;
  }
  _showDlgPage() {
    const pages = this._dlgPages || [''], i = this._dlgPageI || 0, more = i < pages.length - 1;
    this.dlgBody.setText(pages[i]);
    if (more) { this._optTexts.forEach((t) => t.destroy()); this._optTexts = []; this.dlgHint.setText('E more ▸ · B close'); return; }
    this._renderOptions();
  }
  _renderOptions() {
    const view = this._optView || []; this._optTexts.forEach((t) => t.destroy()); this._optTexts = [];
    view.forEach((v, i) => {
      const locked = v.st === 'locked', sel = i === this._selOpt && !locked;
      const t = this.add.text(this._dlgTextX, Math.max(344, 296 + this.dlgBody.height + 6) + i * 20, `${sel ? '▶ ' : '  '}${view.length > 1 ? `${i + 1}. ` : ''}${v.tag}${this._template(v.opt.label)}`, { fontFamily: 'monospace', fontSize: '13px', color: locked ? '#6b6275' : sel ? '#ffe66d' : v.tag ? '#8fd6ff' : '#cfe8d6' }).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 12);
      this.dlgBox.add(t); this._optTexts.push(t);
    });
    this.dlgHint.setText(view.length > 1 ? '↑↓ or 1-' + view.length + ' pick · E confirm · B close' : 'E continue ▸ · B close');
  }
  _dlgNav(d) { if (this._cut) return; if (this._dlgPages && this._dlgPageI < this._dlgPages.length - 1) return; const view = this._optView || []; if (view.length < 2) return; let i = Phaser.Math.Clamp(this._selOpt + d, 0, view.length - 1); if (view[i] && view[i].st !== 'locked') this._selOpt = i; this._renderOptions(); }
  _dlgPickNumber(i) {
    if (!this._dlg || this._shopOpen || this._topicsOpen || this._menuOpen) return;
    if (this._dlgPages && this._dlgPageI < this._dlgPages.length - 1) return;   // finish reading the page first
    const view = this._optView || []; if (view.length < 2 || !view[i] || view[i].st === 'locked') return;
    this._selOpt = i; this._renderOptions(); this._dlgConfirm();
  }
  _dlgConfirm() {
    if (this._dlgPages && this._dlgPageI < this._dlgPages.length - 1) { this._dlgPageI++; this._sfx('sfx_select', 0.3); this._showDlgPage(); return; }   // next page first
    const view = this._optView || [], v = view[this._selOpt]; if (v && v.st === 'locked') return;
    const wasNode = this._dlg.nodeId, wasQuest = this._activeQuest;
    this._dlg.select(v ? v.idx : this._selOpt); this._selOpt = 0;
    // RE-ENTRANT CLOSE GUARD: an option's deed/onSet can synchronously close the dialogue (e.g. M6's `time_skip`
    // deed fires _doTimeSkip → _closeDialogue, nulling _dlg) — without this, the lines below deref a null _dlg and
    // throw in the keydown handler (the child→adult bridge crashed on the real keypress).
    if (!this._dlg) return;
    // M9 "Raise the Lantern" at the guardian beat → the real boss fight (mirror MarshScene)
    { const bd = this.quests.defs[wasQuest]?.boss; if (bd && wasNode === bd.node) { this._startBossFight(wasQuest); return; } }   // a quest's boss beat (M9 Guardian, M12 Sentinel) → the real fight
    // CONVERSATIONS HAPPEN WHERE THE PEOPLE ARE (BUILD-RULES I11; generalises the old M1 wake→forge one-off).
    // If the next line belongs to someone who isn't here, or to a place you haven't reached (node.site), the
    // dialogue PAUSES: the quest remembers the node (saved) and its host picks it up when you get there.
    if (wasQuest && this._dlg.nodeId !== wasNode && this._handOff(wasQuest, wasNode)) return;
    if (this._dlg.done || !this._dlg.node()) this._closeDialogue(); else this._renderNode();
  }
  // WS1.4 — B/Q cancels a dialog box cleanly: dismiss WITHOUT the quest-completion logic (so cancelling a quest
  // conversation never auto-completes it; re-talk to resume). Greetings just close.
  // → true when the conversation was paused for a host elsewhere (the quest stays active; tracker says where)
  _handOff(qid, fromNode) {
    const nodes = this.quests.defs[qid]?.dialogue?.nodes || {}, prev = nodes[fromNode] || {}, nextId = this._dlg.nodeId, next = nodes[nextId];
    if (!next) return false;
    if (next.here) { this._summonName(next.speaker); return false; }   // a cutscene line: they come to YOU (M6: Bram in the fire)
    let far = false;
    if (next.site) {
      const o = this._siteXY(qid, next.site); far = !o || Math.hypot(o.x - this.player.x, o.y - this.player.y) > TILE * 3;
    } else if (next.speaker && next.speaker !== prev.speaker && this._isPlacedName(next.speaker)) {
      const spr = (this.npcLife?.movers || []).map((m) => m.npc).find((c) => c.name === next.speaker && c.active);
      far = !spr || Math.hypot(spr.x - this.player.x, spr.y - this.player.y) > TILE * 4;
    }
    if (!far) return false;
    this._setPause(qid, nextId);
    this._pauseDialogue(); this._refreshTracker && this._refreshTracker(); if (this.saveGame) this.saveGame();
    return true;
  }
  // remember where a quest conversation continues + move its step on (to the node's `step`, else one step).
  // A `route` node resolves to its branch first, so the resume point is the node that actually speaks.
  // A node that names its step (node.step) moves the tracker forward to it the moment it's ON SCREEN — so a quest
  // that opens mid-way (M13 at the harbour, M15 in Thornwell) never shows step 1 ('Take the east road') while you
  // stand in the town. Forward only; never completes the quest (isLastStep guard). BUILD-RULES I19.
  _stepToNode(qid, node) {
    if (!qid || !node || !node.step || this.quests.status(qid) !== 'active') return;
    const want = (this.quests.defs[qid]?.steps || []).findIndex((st) => st.id === node.step); if (want < 0) return;
    let moved = false; while (this.quests.step[qid] < want && !this.quests.isLastStep(qid)) { this.quests.advance(qid); moved = true; }
    if (moved && this._refreshTracker) this._refreshTracker();
  }
  _setPause(qid, nodeId) {
    const nodes = this.quests.defs[qid]?.dialogue?.nodes || {};
    for (let g = 0; g < 8 && nodes[nodeId]?.route; g++) { const ctx = this._dlgCtx(); const b = nodes[nodeId].route.find((r) => !r.when || r.when(ctx)); if (!b) break; nodeId = b.to; }
    const next = nodes[nodeId] || {};
    this.quests.setResume(qid, nodeId);
    const ids = (this.quests.defs[qid].steps || []).map((st) => st.id), want = next.step ? ids.indexOf(next.step) : -1;
    if (want >= 0) { while (this.quests.step[qid] < want && !this.quests.isLastStep(qid)) this.quests.advance(qid); }   // node names the step it belongs to
    else if (!this.quests.isLastStep(qid)) this.quests.advance(qid);
    this._refreshTracker && this._refreshTracker(); if (this.saveGame) this.saveGame();
  }
  _summonName(name) {
    if (!name) return; const spr = (this.npcLife?.movers || []).map((m) => m.npc).find((c) => c.name === name && c.active);
    if (!spr) {   // not in this area (e.g. you're indoors): they step in beside you for the scene, gone when the area changes
      const face = this._faces && this._faces[name]; if (!face || (this._guests || []).some((g) => g.name === name && g.active)) return;
      const free = (x, y) => this.physics.overlapRect(x - 10, y - 4, 20, 24, false, true).length === 0;   // nothing static (walls, beds, tables) under their body
      const spot = [[-1.1, 0.2, 'right'], [1.1, 0.2, 'left'], [0, 1.2, 'up'], [0.9, 1, 'left'], [-0.9, 1, 'right'], [0, -1.1, 'down']]
        .map(([dx, dy, f]) => ({ x: this.player.x + dx * TILE, y: this.player.y + dy * TILE, f })).find((p) => free(p.x, p.y)) || { x: this.player.x, y: this.player.y + TILE, f: 'up' };
      const g = new Character(this, spot.x, spot.y, { parts: face.parts, facing: spot.f, speed: 0 });
      g.name = name; this.add.existing(g); DepthSort.track(g, g.body.offset.y + g.body.height); g.setState('idle');
      this._regionObjs.push(g); (this._guests = this._guests || []).push(g); return;
    }
    if (Math.hypot(spr.x - this.player.x, spr.y - this.player.y) < TILE * 3) return;
    spr.body.reset(this.player.x + TILE * 1.2, this.player.y + 4); spr.facing = 'left';
  }
  // where a PAUSED quest conversation continues: { x, y, name } of the NPC sprite or the site; null if none/not here
  // the boarded cave (GH4): open once you've been let down (GH4 past its 'descend' step, or done)
  // A quest that STARTS where you walk in (data: startOnEnter: <area key>, M9 the shrine). Also re-opens one that
  // is active here with NOTHING to resume (a reload while its first line was up left M9 active, unresumable = stuck).
  _questsOnEnter() {
    const key = this.region && this.region.key, defs = this.quests.defs || {}; if (!key) return;
    const q = Object.keys(defs).find((id) => defs[id].startOnEnter === key
      && (this.quests.status(id) === 'available' || (this.quests.status(id) === 'active' && !this.quests.resumeAt(id))));
    if (!q) return;
    // RETRY while another box is open (a greeting, a bark): a one-shot start was skipped for good (the climb never
    // began if anything was on screen the moment M17 closed) — the _kickQuest rule (BUILD-RULES I12)
    const tryIt = (n) => { if (!this.region || this.region.key !== key || this.quests.status(q) === 'complete') return;
      if (this._dlg || this._topicsOpen || this._shopOpen || this._areaT) { if (n < 40) this.time.delayedCall(700, () => tryIt(n + 1)); return; }
      if (this.quests.status(q) === 'available' || (this.quests.status(q) === 'active' && !this.quests.resumeAt(q))) this._startQuestDialogue(q); };
    this.time.delayedCall(900, () => tryIt(0));
  }
  // a door gated on quest progress: open once the quest is done, or active at/after the named step
  _gateOpen(g) {
    const st = this.quests.status(g.quest); if (st === 'complete') return true;
    if (st !== 'active' || g.done) return false;   // g.done: only once the quest is complete (the Vault waits on M13)
    const i = (this.quests.defs[g.quest]?.steps || []).findIndex((s) => s.id === g.step);
    return i >= 0 && (this.quests.step[g.quest] || 0) >= i;
  }
  _caveOpen() {
    const st = this.quests.status('GH4'); if (st === 'complete') return true;
    if (st !== 'active') return false;
    const steps = this.quests.defs.GH4?.steps || [], i = steps.findIndex((s) => s.id === 'shrine');
    return i >= 0 && (this.quests.step.GH4 || 0) >= i;
  }
  _resumeHost(qid) {
    const node = this.quests.resumeAt(qid); if (!node) return null;
    const nd = this.quests.defs[qid]?.dialogue?.nodes?.[node]; if (!nd) return null;
    if (nd.site) {
      // a site inside an interior, seen from elsewhere: aim at the way IN from where you stand. site.via maps an
      // area key -> the tile (in THAT area) of its next door toward the site (GH4: the cave mouth, then the stair down)
      const here = this.region?.key, home = this.quests.defs[qid]?.region, via = nd.site.via || {};
      const at = nd.site.area && here !== nd.site.area ? (via[here] ? here : via[home] ? home : null) : null;   // elsewhere → home's way in
      const o = at ? this._siteXY(qid, { ...via[at], area: at }) : this._siteXY(qid, nd.site);
      return o && { ...o, name: nd.site.prompt || 'the spot', site: true };
    }
    if (!nd.speaker) return null;   // a narration/boss node names no one (the tracker said "Talk to ." after leaving the Warden fight)
    const spr = (this.npcLife?.movers || []).map((m) => m.npc).find((c) => c.name === nd.speaker && c.active);
    return spr ? { x: spr.x, y: spr.y, name: nd.speaker } : { x: NaN, y: NaN, name: nd.speaker };
  }
  // THE ORCHARD DEN (GH3): a burrow under the roots — dirt mound, black hollow, roots, a gnawed bone (drawn in code)
  _denTex() {
    if (this.textures.exists('site_den')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x000000, 0.25).fillEllipse(24, 29, 46, 8);
    g.fillStyle(0x5a4128, 1).fillEllipse(24, 20, 44, 22); g.fillStyle(0x6e5234, 1).fillEllipse(24, 17, 38, 14);   // the spoil mound
    g.fillStyle(0x140d08, 1).fillEllipse(24, 20, 24, 13); g.fillStyle(0x000000, 1).fillEllipse(24, 21, 18, 9);    // the hollow
    g.lineStyle(2, 0x3d2a17, 1); for (const [x0, y0, x1, y1] of [[8, 12, 16, 16], [40, 11, 33, 16], [14, 8, 20, 14], [30, 7, 28, 13]]) g.lineBetween(x0, y0, x1, y1);   // roots
    g.fillStyle(0xe8e0cc, 1).fillRect(36, 25, 7, 2); g.fillCircle(36, 26, 1.6); g.fillCircle(43, 26, 1.6);         // a gnawed bone
    g.generateTexture('site_den', 48, 32); g.destroy();
  }
  // THE WEEPING-FLAME SHRINE (GH4): a dead ember-seat in cold stone, a flame carved in it with tears down the rock
  _shrineTex() {
    if (this.textures.exists('site_shrine')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x000000, 0.3).fillEllipse(20, 45, 40, 8);
    g.fillStyle(0x4b4640, 1).fillRect(4, 10, 32, 34); g.fillStyle(0x5c5650, 1).fillRect(6, 12, 28, 30);           // the stone slab
    g.fillStyle(0x3a3631, 1).fillRect(2, 40, 36, 6); g.fillStyle(0x48433d, 1).fillRect(2, 40, 36, 2);              // the plinth
    g.fillStyle(0x3d3833, 1).fillTriangle(4, 10, 20, 2, 36, 10);                                                  // the peaked top
    g.lineStyle(2, 0x2a2622, 1); g.beginPath(); g.moveTo(20, 15); g.lineTo(14, 26); g.lineTo(17, 32); g.lineTo(23, 32); g.lineTo(26, 26); g.closePath(); g.strokePath();   // the carved flame
    g.lineStyle(1, 0x2a2622, 1); g.lineBetween(20, 20, 18, 28); g.lineBetween(20, 20, 22, 28);
    g.lineStyle(1, 0x6f8fa6, 0.9); g.lineBetween(16, 33, 15, 41); g.lineBetween(20, 33, 20, 42); g.lineBetween(24, 33, 25, 40);   // the tears down the rock
    g.fillStyle(0x8fb3c9, 0.9); g.fillCircle(15, 41, 1); g.fillCircle(20, 42, 1); g.fillCircle(25, 40, 1);
    g.generateTexture('site_shrine', 40, 48); g.destroy();
  }
  // FENWORT (GH2): a pale marsh herb, drawn in code — grey-green stems with white florets (no library match)
  _fenwortTex() {
    if (this.textures.exists('site_fenwort')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    const stems = [[5, 22, 3, 9], [9, 22, 8, 5], [13, 22, 14, 7], [17, 22, 20, 10], [11, 22, 11, 3]];
    for (const [x0, y0, x1, y1] of stems) { g.lineStyle(2, 0x4f6b47, 1).lineBetween(x0, y0, x1, y1); g.lineStyle(1, 0x7d9a6e, 1).lineBetween(x0 + 1, y0, x1 + 1, y1); }
    for (const [x, y] of [[4, 15], [15, 13], [7, 19], [18, 17]]) g.fillStyle(0x6f8c5f, 1).fillEllipse(x, y, 6, 3);   // leaves
    for (const [, , x1, y1] of stems) { g.fillStyle(0xd9e0cf, 1).fillCircle(x1, y1, 2.2); g.fillStyle(0xf4f6ee, 1).fillCircle(x1 - 0.6, y1 - 0.6, 1); }   // pale florets
    g.fillStyle(0x000000, 0.22).fillEllipse(12, 23, 18, 3);
    g.generateTexture('site_fenwort', 24, 25); g.destroy();
  }
  _applyMoveAfter(qid) {
    const R = this.region; if (!R || !R.npcs) return;
    for (const n of R.npcs) {
      if (!n.moveAfter || n.moveAfter.quest !== qid || n.tx == null) continue;
      const spr = (this.npcLife?.movers || []).map((m) => m.npc).find((c) => c.name === n.name && c.active); if (!spr) continue;
      spr.body.reset(n.x + (n.moveAfter.tx - n.tx) * TILE, n.y + (n.moveAfter.ty - n.ty) * TILE); if (n.moveAfter.facing) spr.facing = n.moveAfter.facing;
    }
  }
  _isPlacedName(name) { return REGIONS.some((R) => (R.npcs || []).some((n) => n.name === name)); }
  _siteXY(qid, site) {
    const R = REGIONS.find((r) => r.key === (site.area || this.quests.defs[qid]?.region)) || this.region; if (!R || !R.origin) return null;   // site.area: a site INSIDE an interior (GH4's shrine)
    return { x: R.origin.x + site.tx * TILE + TILE / 2, y: R.origin.y + site.ty * TILE + TILE / 2 };
  }
  // close the box WITHOUT the completion logic (the quest continues elsewhere)
  _pauseDialogue() {
    this.dlgBox.setVisible(false); this._optTexts.forEach((t) => t.destroy()); this._optTexts = []; this._dlg = null; this._activeQuest = null;
    this._buildPortrait(null);
    this._runQuestDoor();
  }
  // a quest opened (spare key) or broke a real door: persist it, show it, and walk the player through it. No fine /
  // second deed here: the QUEST choice already carries the karma (forced_entry for the break), unlike a burglary.
  _runQuestDoor() {
    const q = this._questDoor; this._questDoor = null; if (!q) return;
    const d = (this._buildingDoors || []).find((b) => b.to === q.to); if (!d) return;
    const [bcx, bcy] = cidOf(d.doorWX, d.doorWY);
    if (q.mode === 'break') { this.save.setChunkFlag(bcx, bcy, 'door_broken_' + d.to, 1); this._registerBrokenDoor(d); this._sfx('sfx_charge_impact', 0.6); this.cameras.main.shake(140, 0.006); }
    else { this.save.setChunkFlag(bcx, bcy, 'door_open_' + d.to, 1); this._banner('The spare key turns; the door swings open.', 1400); }
    this._openDoorVisual(d);
    const ret = { x: d.dcx, y: d.landY != null ? d.landY : d.dcy };
    this.time.delayedCall(DOOR.CHOICE_ENTER_REVEAL_MS, () => this._enterArea(d.to, ret));
  }
  // an NPC who hosts a PAUSED conversation picks it up (any active quest whose resume node they speak)
  _resumeFor(name) {
    for (const [qid, node] of Object.entries(this.quests.resume || {})) {
      const nd = this.quests.defs[qid]?.dialogue?.nodes?.[node];
      if (nd && !nd.site && nd.speaker === name && this.quests.status(qid) === 'active') { this.quests.clearResume(qid); this._startQuestDialogue(qid, node); return true; }
    }
    return false;
  }
  // every quest node with a `site` gets an interactable there, live only while that node is the resume point
  _buildResumeSites(R) {
    const b = R.bounds; if (!b) return;
    for (const def of Object.values(this.quests.defs || {})) {
      for (const [node, nd] of Object.entries(def.dialogue?.nodes || {})) {
        if (!nd.site) continue;
        const o = this._siteXY(def.id, nd.site); if (!o) continue;
        // a site is BUILT by whichever area it physically lies in (GH2's fenwort sits in the west belt, just
        // outside the village), so it exists however the player arrives (coords stay relative to the quest's home)
        if (o.x < b.x || o.x >= b.x + b.w || o.y < b.y || o.y >= b.y + b.h) continue;
        // a quest whose FIRST line has a site is FOUND there (walk up to the weeping tree and it begins) — live
        // while the quest is still only available; otherwise the site is where a paused quest resumes
        const isStart = node === def.dialogue.start;
        Interaction.register({ x: o.x, y: o.y, prompt: nd.site.prompt || 'Look',
          when: () => !this._bossActive && (!nd.site.phase || this.tod.isPhase(nd.site.phase))   // a night-only place is only THERE at night
            && (this.quests.resumeAt(def.id) === node || (isStart && this.quests.status(def.id) === 'available')),
          onInteract: () => { if (this._dlg) return;
            if (this.quests.status(def.id) === 'available') { this._startQuestDialogue(def.id); return; }
            this.quests.clearResume(def.id); this._startQuestDialogue(def.id, node); } });
        if (nd.site.draw === 'fenwort') this._fenwortTex(); else if (nd.site.draw === 'den') this._denTex(); else if (nd.site.draw === 'shrine') this._shrineTex();
        if (nd.site.prop && this.textures.exists(nd.site.prop)) {
          const img = this.add.image(o.x, o.y, nd.site.prop).setScale(nd.site.scale || 1); DepthSort.trackProp(img, { offX: 0, offY: 8, w: 24, h: 8 }); this._regionObjs.push(img);
          if (nd.site.tint) img.setTint(nd.site.tint);
          if (nd.site.solid) {   // a tree/altar you can't walk through (BUILD-RULES I26): its base, like any furniture
            const r = this.add.rectangle(o.x, o.y + 6, 22, 10).setVisible(false); this.physics.add.existing(r, true); this.solids.add(r); this._regionObjs.push(r); }
        }
      }
    }
  }
  _cancelDialogue() {
    this.dlgBox.setVisible(false); this._optTexts.forEach((t) => t.destroy()); this._optTexts = []; this._dlg = null; this._activeQuest = null;
    this._buildPortrait(null); this._sfx('sfx_select', 0.4);
  }
  _closeDialogue() {
    this._cutCleanup();
    if (this._questDoor) this.time.delayedCall(0, () => this._runQuestDoor());
    const qid = this._activeQuest;
    let completed = null;
    if (qid && this.quests.status(qid) === 'active') {   // dialogue-driven quests complete on dialogue close (unless multi-step world-driven)
      const def = this.quests.defs[qid];
      if (!(def && def.worldDriven)) { this.quests.complete(qid); this._grantQuestReward(qid); completed = qid; }
    }
    this.dlgBox.setVisible(false); this._optTexts.forEach((t) => t.destroy()); this._optTexts = []; this._dlg = null; this._activeQuest = null;
    this._buildPortrait(null);   // clear the speaker face
    if (completed) this._onChildQuestComplete(completed);   // childhood spine: chain the festival → the burning
    if (completed) { this._lastDone = completed; this.save.state.lastDone = completed; }   // the tracker's 'Next' follows the story you're in
    if (completed) this._applyMoveAfter(completed);         // NPCs whose home changes when this quest settles go there now
    if (completed && this.saveGame) this.saveGame();       // a finished quest is SAVED at once (it was lost on a reload before the next save)
    if (completed === 'M20') { this._playEnding(); return; }   // THE END
    if (completed) this._questsOnEnter();                  // the next quest may begin right HERE (M17 -> the climb; M19 -> the Choice)
  }
  // Grant a completed quest's DATA reward (Gate F) — gold / item(s) / weapon / skill — and banner it.
  // Property/flag unlocks ride on a recorded DEED (the shop reads it), so they're not handled here.
  _grantQuestReward(qid) {
    const def = this.quests.defs[qid]; const r = (def && def.reward) || null; if (!r) return;
    const got = [];
    const known = (id) => { try { return !!itemDef(id); } catch (_) { return false; } };   // itemDef THROWS on unknown
    const nameOf = (id) => { try { const it = itemDef(id); return it ? it.name : id; } catch (_) { return id; } };
    if (r.gold) { this.inv.addGold(r.gold); got.push(`${r.gold}g`); }
    // a reward item must be a REGISTERED item — skip (don't crash) a narrative-only keepsake (e.g. M1's
    // wooden_toy is a story beat, not an inventory item). Guards quest completion against an unknown-item throw.
    // a Set: a `weapon` also listed in `items` granted TWO (M7's wooden sword)
    for (const it of new Set([r.item, ...(r.items || []), r.weapon].filter(Boolean))) { if (known(it) && this.inv.add(it)) got.push(nameOf(it)); }
    if (r.weapon && this.inv.equip) this.inv.equip(r.weapon);
    if (r.skill && this.inv.learnSkill) this.inv.learnSkill(r.skill);
    if (this.inv.save) this.inv.save();
    this._banner(got.length ? `Quest complete: ${def.title} — ${got.join(', ')}.` : `Quest complete: ${def.title}.`, 2200);
    this._sting('sting_quest');
  }
  _buildDialogueUI() {
    this.dlgBox = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 11).setVisible(false);
    // taller box, moved UP, so up to 4 options sit unsquashed inside it (screen is only 432 tall — the old
    // 300+120 box ended at 420 and the 3rd/4th option clipped its edge). 266..424, evenly-spaced options.
    const bg = this.add.rectangle(20, 266, 728, 158, 0x0c1410, 0.92).setOrigin(0, 0).setStrokeStyle(2, 0x3c5a3c).setScrollFactor(0);
    // PORTRAIT — the speaker's face (built per-speaker from this._faces; ported from RegionScene)
    const PS = 96, px = 28, py = 278;
    this.portraitBox = { x: px, y: py, size: PS }; this._portrait = null; this._portraitSpeaker = null;
    this.portraitFrame = this.add.rectangle(px, py, PS, PS, 0x141a20, 1).setOrigin(0, 0).setStrokeStyle(2, 0x3c5a3c).setScrollFactor(0).setVisible(false);
    const tx0 = px + PS + 16;   // text starts to the right of the portrait
    this._dlgTextX = tx0;
    this.dlgName = this.add.text(tx0, 274, '', { fontFamily: 'monospace', fontSize: '14px', color: '#9fd8a0', fontStyle: 'bold' }).setScrollFactor(0);
    this.dlgBody = this.add.text(tx0, 296, '', { fontFamily: 'monospace', fontSize: '14px', color: '#e8f5e0', wordWrap: { width: 748 - tx0 - 12 } }).setScrollFactor(0);
    this.dlgHint = this.add.text(620, 274, '', { fontFamily: 'monospace', fontSize: '11px', color: '#7a9a7a' }).setScrollFactor(0);
    this.dlgBox.add([bg, this.portraitFrame, this.dlgName, this.dlgBody, this.dlgHint]); this._optTexts = [];
  }
  // Build a face RenderTexture for `name` from its registered parts (idle, down-facing,
  // expression), scaled into the portrait box. Rebuilt only when the speaker changes.
  // Role-generic villager faces for a named speaker we have no placed sprite for (item 3). A light feminine
  // name-cue picks fem vs masc so e.g. "Mother Vell"/"Henwife" don't get a man's face; everything else masc.
  static GENERIC_MASC = { parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_chestnut', 'shirt_leather', 'pants_brown', 'shoes_brown'], expression: 'neutral' };
  static GENERIC_FEM = { parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_bob_blonde', 'shirt_blue', 'pants_brown', 'shoes_brown_fem'], expression: 'neutral' };
  _genericFace(name) {
    return /mother|wife|widow|edda|sela|amanda|vell|oracle|henwife|maid|lass|girl|nan|gran|sal\b/i.test(name || '')
      ? OverworldScene.GENERIC_FEM : OverworldScene.GENERIC_MASC;
  }
  _buildPortrait(name) {
    if (name === this._portraitSpeaker) return;
    this._portraitSpeaker = name;
    if (this._portrait) { this._portrait.destroy(); this._portrait = null; }
    // a placed NPC shows ITS face; a named-but-unplaced speaker (a quest-only voice) shows a role-generic
    // villager face (item 3) — never a blank box. Pure narration (empty speaker) shows no portrait.
    const face = name ? (this._faces[name] || this._genericFace(name)) : null;
    this.portraitFrame.setVisible(!!face);
    if (!face) return;
    const layers = [];
    for (const pk of face.parts) { const part = PARTS[pk]; if (!part) continue; for (const L of part.layers) { if (L.states && !L.states.includes('idle')) continue; layers.push({ ...L }); } }
    layers.sort((a, b) => a.z - b.z);
    const idleFrame = DIR_ROW.down * ANIMS.idle.frames, exprFrame = EXPR_ROW.down * EXPR_COLS + (EXPRESSIONS[face.expression] ?? 0);
    const cx = 16, cy = 11, cw = 32, ch = 50, rt = this.make.renderTexture({ x: 0, y: 0, width: cw, height: ch }, false);
    for (const L of layers) { if (L.expressive) rt.drawFrame(`${L.tex}__expr`, exprFrame, -cx, -cy); else rt.drawFrame(`${L.tex}__idle`, idleFrame, -cx, -cy); }
    const { x, y, size } = this.portraitBox, scale = Math.min((size - 6) / cw, (size - 6) / ch);
    rt.setOrigin(0.5, 0.5).setPosition(x + size / 2, y + size / 2).setScale(scale).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 11);
    this.dlgBox.add(rt); this._portrait = rt;   // inside dlgBox → inherits its camera visibility
  }
  // GEAR & STATS PAPER-DOLL — a full-body picture of the actual player character, composited from the SAME forge
  // layer rig the world uses (body/head/hair/clothes), WITH the equipped weapon + shield drawn ON the body. The
  // weapon/shield art exists only in the slash (__attack) sheet, so when gear is worn the WHOLE doll renders at one
  // attack column (DOLL_HELD_COL) — the only frame where the weapon aligns with the hand (LPC: the weapon frame
  // matches the body hand only within the same animation+frame). No gear → the calm idle pose, same as before.
  // The doll rebuilds on every Gear-tab render, so it reflects equip/unequip live. FLAG: armour (body) + trinket
  // have NO body-layer art (the rig has no armour/trinket layer) — they change stats + are LISTED in WORN/HELD,
  // but cannot be drawn on the doll without new art; honest gap, not faked.
  _buildPaperDoll() {
    if (this._paperDoll) { this._paperDoll.destroy(); this._paperDoll = null; }
    if (!this._playerParts) return null;
    const hasWeapon = !!(this.inv && this.inv.equipped('weapon'));
    const hasShield = !!(this.inv && this.inv.equipped('shield'));
    const combat = hasWeapon || hasShield;
    const poseState = combat ? 'attack' : 'idle';            // held pose only exists in the slash sheet
    const col = combat ? DOLL_HELD_COL : 0;
    // body/clothes/hair (the worn rig) + the sword/shield parts when equipped (they show only in 'attack')
    const partKeys = [...this._playerParts];
    if (hasWeapon) { const wp = this._weaponPart(); partKeys.push(this.textures.exists(`${PARTS[wp].layers[0].tex}__attack`) ? wp : 'sword'); }
    if (hasShield) partKeys.push('shield');
    const wornB = !this.isChild && this.inv && this.inv.equipped('body'), worn = wornB && (itemDef(wornB) || {}).worn;
    if (worn && PARTS[worn] && this.textures.exists(`${PARTS[worn].layers[0].tex}__idle`)) partKeys.push(worn);   // worn armour on the doll too
    const layers = [];
    for (const pk of partKeys) { const part = PARTS[pk]; if (!part) continue; for (const L of part.layers) { if (L.states && !L.states.includes(poseState)) continue; layers.push({ ...L }); } }
    layers.sort((a, b) => a.z - b.z);
    const frames = (ANIMS[poseState] || ANIMS.idle).frames;
    const poseFrame = DIR_ROW.down * frames + col;
    const exprFrame = EXPR_ROW.down * EXPR_COLS + (EXPRESSIONS.neutral ?? 0);
    const S = DOLL_SIZE, cx = S / 2, cy = S / 2;             // centre every layer on one anchor (as the in-world rig does)
    const rt = this.make.renderTexture({ x: 0, y: 0, width: S, height: S }, false);
    for (const L of layers) {
      const fsz = L.fw || FRAME;                             // 64px body/clothes, 128px weapon (share the same centre)
      const dx = cx - fsz / 2, dy = cy - fsz / 2;
      const sheet = `${L.tex}__${poseState}`;
      if (!combat && L.expressive && this.textures.exists(`${L.tex}__expr`)) rt.drawFrame(`${L.tex}__expr`, exprFrame, dx, dy);
      else if (this.textures.exists(sheet)) rt.drawFrame(sheet, poseFrame, dx, dy);
      else if (this.textures.exists(`${L.tex}__idle`)) rt.drawFrame(`${L.tex}__idle`, DIR_ROW.down * ANIMS.idle.frames, dx, dy);   // fallback: a layer missing this pose's sheet stays present (not naked)
    }
    rt.setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 14);
    this._paperDoll = rt;
    if (this._menuBox) this._menuBox.add(rt);   // inherit the panel's uiCamera + visibility
    return rt;
  }
  _buildInput() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,O,C');
    this.input.keyboard.on('keyup-E', () => { if (this._credits) this._credits.hurry(false); });
    this.input.keyboard.on('keydown-E', () => { if (this._cut) return; if (this._credits) { this._credits.hurry(true); return; } if (this._endSeq) { this._endSeq.advance(); return; } if (this._work) { this._workStrike(); return; } if (this._stylist) { this._stylistPay(); return; } if (this._shopOpen) (this._shopMode === 'sell' ? this._shopSell() : this._shopBuy()); else if (this._topicsOpen) this._topicPick(); else if (this._dlg) this._dlgConfirm(); else if (this._menuOpen) this._menuActivate(); else Interaction.tryInteract(); });
    this.input.keyboard.on('keydown-TAB', (e) => { if (e && e.preventDefault) e.preventDefault(); if (this._shopOpen) this._shopToggleMode(); });   // WS3.9: TAB switches a shop between BUY and SELL
    // NUMBERED CHOICES answer to their numbers (2026-12-13 audit: the options read '1. 2. 3.' but only arrows worked)
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'].forEach((k, i) => this.input.keyboard.on('keydown-' + k, () => this._dlgPickNumber(i)));
    this.input.keyboard.on('keydown-UP', () => { if (this._stylist) { this._stylistNav(-1, 0); return; } if (this._shopOpen) this._shopNav(-1); else if (this._topicsOpen) this._topicNav(-1); else if (this._dlg) this._dlgNav(-1); else if (this._menuOpen) this._menuScrollBy(-1); });
    this.input.keyboard.on('keydown-DOWN', () => { if (this._stylist) { this._stylistNav(1, 0); return; } if (this._shopOpen) this._shopNav(1); else if (this._topicsOpen) this._topicNav(1); else if (this._dlg) this._dlgNav(1); else if (this._menuOpen) this._menuScrollBy(1); });
    this.input.keyboard.on('keydown-LEFT', () => { if (this._stylist) { this._stylistNav(0, -1); return; } if (this._menuOpen) this._menuNav(-1); });
    this.input.keyboard.on('keydown-RIGHT', () => { if (this._stylist) { this._stylistNav(0, 1); return; } if (this._menuOpen) this._menuNav(1); });
    this.input.keyboard.on('keydown-ENTER', () => { if (this._menuOpen) this._menuActivate(); });
    // CLOSE KEY (WS1.4): B (or Q) closes ANY open panel/dialog/menu. Esc toggles the GAME MENU only (below)
    // — never a dual meaning. A dialog cancels cleanly (no quest auto-complete on cancel).
    const closePanel = () => { if (this._work) { this._workEnd(true); return; } if (this._stylist) { this._stylistClose(false); return; } if (this._shopOpen) this._closeShop(); else if (this._topicsOpen) this._closeTopics(); else if (this._dlg) this._cancelDialogue(); else if (this._menuOpen) { if (this._itemActionOpen) { this._itemActionOpen = false; this._itemActions = null; this._sfx('sfx_select', 0.4); this._renderMenu(); } else this._closeMenu(); } };   // B/Q backs out of the item-action sub-panel before closing the whole menu
    this.input.keyboard.on('keydown-Q', closePanel);
    this.input.keyboard.on('keydown-B', closePanel);
    this.input.keyboard.on('keydown-J', () => { if (this._canAct()) this._playerAttack(); });    // attack (swing+cut everywhere; combat damage gated inside _playerAttack)
    this.input.keyboard.on('keydown-SPACE', () => { if (this._canAct()) this._tryDodge(); });                              // dodge-roll
    this.input.keyboard.on('keydown-F5', () => { this.saveGame(); this._savedCue(true); });
    this.input.keyboard.on('keydown-F9', () => this.loadGame());
    this.input.keyboard.on('keydown-F8', () => this.newGame());   // FRESH GAME — clear the save + reload (stale-save preventative)
    // HUD toggles (control SSOT: O/M map · T quests · H hide HUD · Esc game menu). Gated while the menu is open.
    const toggleMap = () => { if (!this._dlg && !this._menuOpen) { const v = !this._fullMap.visible; this._fullMap.setVisible(v).setDepth(DEPTH.OVERLAY + 12); if (this._fullMapTitle) this._fullMapTitle.setVisible(true); } };   // map is scene-root on the uiCamera now — set depth above the HUD on show
    this.input.keyboard.on('keydown-O', toggleMap);
    this.input.keyboard.on('keydown-M', toggleMap);   // M = the full WORLD MAP / plan view
    this.input.keyboard.on('keydown-T', () => { if (!this._dlg && !this._menuOpen) this._trkState = (this._trkState + 2) % 3; });   // cycle tracker: full→title→off
    this.input.keyboard.on('keydown-H', () => { if (!this._dlg && !this._menuOpen) { this._hudHidden = !this._hudHidden; this.hud2.setVisible(!this._hudHidden); } });
    // Esc = the GAME MENU (Items/Gear/Map/Settings). Toggles it; ignored while a panel/dialog is open (use B/Q).
    this.input.keyboard.on('keydown-ESC', () => { if (this._cut) { this._cut.skip(); return; } if (this._credits) { this._credits.skip(); return; } if (this._endSeq) return;   // the ending is not pausable (ESC used to open the menu over it)
      if (this._shopOpen || this._topicsOpen || this._dlg) return; if (this._menuOpen) { if (this._itemActionOpen) { this._itemActionOpen = false; this._itemActions = null; this._renderMenu(); } else this._closeMenu(); } else this._openMenu(); });
    this._setupDebug();   // dev-only world-skeleton walkthrough aids (gated by ?debug)
  }

  // DEBUG / TEST MODE — gated by the `?debug` URL param (or Vite DEV) so it can't fire in normal
  // play. Lets Van free-walk the whole WORLD-SKELETON: G = grant every tool/shard (opens every gate),
  // 1–7 = warp to each region. NOTE: a pure testing aid — no data/verify-gate impact; granting tools
  // does write the deeds to the (debug) session save, by design.
  _setupDebug() {
    const allowed = typeof window !== 'undefined' && /[?&]debug\b/.test(window.location.search || '');
    if (!allowed) return;   // deliberate activation only — never fires in normal play (no ?debug)
    const T = TILE;
    // region warp targets — just INSIDE each region (world tiles), so the gate never blocks the warp
    this._debugWarps = {
      ONE:   { name: 'Greenhollow', x: 314 * T + 16, y: 305 * T + 16 },
      TWO:   { name: 'West Belt',   x: 283 * T + 16, y: 310 * T + 16 },
      THREE: { name: 'Ashen Marsh', x: 258 * T + 16, y: 310 * T + 16 },
      FOUR:  { name: 'Sundered Peaks', x: 318 * T + 16, y: 250 * T + 16 },
      FIVE:  { name: 'Tidewreck Coast', x: 409 * T + 16, y: 305 * T + 16 },
      SIX:   { name: 'Emberwood',   x: 320 * T + 16, y: 333 * T + 16 },
      SEVEN: { name: 'Hollow Spire', x: 320 * T + 16, y: 214 * T + 16 },
    };
    const ALL = ['tool_lantern', 'tool_grapple', 'tool_hookshot', 'tool_firefrost', 'shard_1', 'shard_2', 'shard_3', 'shard_4'];
    this.input.keyboard.on('keydown-G', () => {
      ALL.forEach((d) => this.karma.recordDeed(d));
      this._unloadAllRegions(); this._maybeToggleRegion(true); this._restream(true);   // re-evaluate every gate
      this._banner('DEBUG: granted all tools + shards — every gate is open.', 2200);
    });
    const warp = (w) => { if (!w) return; this.player.x = w.x; this.player.y = w.y; this.player.body.reset(w.x, w.y);
      this._unloadAllRegions(); this._maybeToggleRegion(true); this._restream(true); this.cameras.main.centerOn(w.x, w.y);
      this._banner('DEBUG: warped to ' + w.name, 1600); };
    for (const k of Object.keys(this._debugWarps)) this.input.keyboard.on('keydown-' + k, (ev) => { if (ev && ev.shiftKey) return; warp(this._debugWarps[k]); });   // Shift+digit is the boss jump
    // BOSS JUMP (Van 2026-12-14: test a boss without playing through): Shift+1..5 = straight into that fight
    this.input.keyboard.on('keydown', (ev) => { const n = ev && ev.shiftKey && /^Digit([1-5])$/.exec(ev.code || ''); if (n) this._debugBoss(+n[1] - 1); });
    // on-screen indicator + key legend (only while debug is active)
    this.add.text(this.scale.width / 2, 8,
      '● DEBUG MODE   G: grant all tools/shards    1-7 warp: 1 Greenhollow · 2 Belt · 3 Marsh · 4 Peaks · 5 Coast · 6 Emberwood · 7 Spire\n'
      + 'Shift+1-5 boss fight: 1 Drowned Guardian · 2 Keep Sentinel · 3 Tideward · 4 Feverheart · 5 the Warden',
      { fontFamily: 'monospace', fontSize: '10px', color: '#ffd36a', backgroundColor: '#1a0f00cc', padding: { x: 6, y: 3 }, align: 'center' })
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 14);
    console.log('[DEBUG MODE active] G = grant all tools/shards · 1-7 = warp to GH/Belt/Marsh/Peaks/Coast/Emberwood/Spire');
  }

  // ---- per-chunk terrain/green-belt streaming (Phase 1; unchanged) -----------
  _restream(immediate = false) {
    const [pcx, pcy] = cidOf(this.player.x, this.player.y);
    for (const [k, c] of this.chunks) if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cy - pcy)) > UNLOAD_RING) this._release(k, c);
    for (let dy = -LOAD_RING; dy <= LOAD_RING; dy++) for (let dx = -LOAD_RING; dx <= LOAD_RING; dx++) {
      const cx = pcx + dx, cy = pcy + dy;
      if (cx < 0 || cy < 0 || cx >= WORLD_CHUNKS || cy >= WORLD_CHUNKS) continue;
      const k = `${cx},${cy}`;
      if (this.chunks.has(k) || this.loadQueue.some((q) => q.k === k)) continue;
      this.loadQueue.push({ k, cx, cy, d: Math.max(Math.abs(dx), Math.abs(dy)) });
    }
    this.loadQueue.sort((a, b) => a.d - b.d);
    if (immediate) while (this.loadQueue.length) this._spawn(this.loadQueue.shift());
  }
  _spawn({ k, cx, cy }) {
    const data = chunkContent(cx, cy), ox = cx * CHUNK_PX, oy = cy * CHUNK_PX;
    let c = this.pool.pop();
    if (!c) c = { ground: this.add.tileSprite(0, 0, CHUNK_PX, CHUNK_PX, 'tile_grass').setOrigin(0, 0), props: [], decals: [], cx, cy };
    c.cx = cx; c.cy = cy;
    // GROUND: grass, tinted by the CONTINUOUS green→bog seam gradient (no per-chunk step)
    c.ground.setPosition(ox, oy).setVisible(true).setActive(true).setTint(groundTintAt(ox + CHUNK_PX / 2, oy + CHUNK_PX / 2)).setDepth(DEPTH.FLOOR);
    // suppress belt scatter ONLY under the CURRENTLY-LOADED region (it draws its own);
    // an un-loaded region's footprint keeps belt scatter so the border isn't bare grass.
    const r = regionAt(ox + CHUNK_PX / 2, oy + CHUNK_PX / 2);
    const overRegion = r && (this._activeRegions || []).includes(r);   // suppress under ANY loaded region (both near a border)
    // GREYBOX regions (unbuilt routes: Coast/Emberwood…) have NO art — their non-path tiles are invisible solid
    // walls on bare grass (Van 2026-12-11 "very blank area off to the right"). Keep the belt woodland there and
    // clear it only off the walkable corridors (+1 tile), so the walls read as forest and the paths as paths.
    const grey = overRegion && r.greybox && r.nav ? r : null;
    const keep = (x, y) => {
      if (!overRegion) return true; if (!grey) return false;
      const tx = Math.floor((x - grey.origin.x) / TILE), ty = Math.floor((y - grey.origin.y) / TILE), w = grey.nav.walkable;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (w[ty + j] && w[ty + j][tx + i]) return false;
      return true;
    };
    let pi = 0;
    for (const p of data.props) {
      if (!keep(p.x, p.y)) continue;
      let spr = c.props[pi++]; if (!spr) { spr = this.add.sprite(0, 0, p.key).setOrigin(0.5, 0.85); c.props.push(spr); }
      const d = PROPS[p.key] || {};
      spr.setTexture(p.key).setPosition(p.x, p.y).setScale(p.scale || 1).setFlipX(!!p.flip).setVisible(true).setActive(true);
      DepthSort.trackProp(spr, solidBox(p.key, d));   // FEET rule (origin 0.85 + scale honoured)
    }
    for (; pi < c.props.length; pi++) { c.props[pi].setVisible(false).setActive(false); DepthSort.untrack(c.props[pi]); }
    // belt DECALS — FLOOR-pinned ground dressing (flowers/tufts), never occlude actors
    let di = 0;
    for (const dc of (data.decals || [])) {
      if (!keep(dc.x, dc.y)) continue;
      let img = c.decals[di++]; if (!img) { img = this.add.image(0, 0, dc.key).setOrigin(0.5, 1).setDepth(DEPTH.FLOOR + 2); c.decals.push(img); }
      img.setTexture(dc.key).setPosition(dc.x, dc.y).setVisible(true).setActive(true);
    }
    for (; di < c.decals.length; di++) c.decals[di].setVisible(false).setActive(false);
    // inside an interior, a freshly-streamed overworld chunk stays hidden (the enclosed view)
    if (this._inInterior) { c.ground.setVisible(false); for (const s of c.props) s.setVisible(false); for (const d of (c.decals || [])) d.setVisible(false); }
    this.chunks.set(k, c);
  }
  _release(k, c) {
    for (const spr of c.props) { spr.setVisible(false).setActive(false); DepthSort.untrack(spr); }
    for (const img of (c.decals || [])) img.setVisible(false).setActive(false);
    c.ground.setVisible(false).setActive(false);
    this.chunks.delete(k); this.pool.push(c);
  }
  _wipe() { for (const k of [...this.chunks.keys()]) this._release(k, this.chunks.get(k)); }

  // ---- save / load -----------------------------------------------------------
  saveGame() { const t = performance.now();
    { const sy = this.save.state.systems || (this.save.state.systems = {});   // the Load list's line for this slot
      sy.meta = { savedAt: Date.now(), playSec: Math.round(this._playSec || 0), day: (this.tod.dayCount ? this.tod.dayCount() : 0) + 1, place: placeName(this.region && this.region.key) || 'Greenhollow', grown: !this.isChild }; }
    this.save.setPosition(this.player.x, this.player.y).setArea(this._inInterior ? (this.region?.key || 'overworld') : 'overworld', this._inInterior ? { stack: (this._areaStack || []).map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), interior: !!r.interior })) } : null).setTimeFrac(this.tod.frac ? this.tod.frac() : 0).save(); this._lastSaveMs = performance.now() - t; this._savedCue(false); return this._lastSaveMs; }
  // THE SAVED CUE (QUEUE 18, professional finish): an ember + 'Saved' fades in at the bottom-right whenever the game saves, so
  // the player trusts the autosave (Stardew / Zelda show one). Throttled to one showing per 8 s unless forced (F5); never
  // over the ending, the credits or the black of a boot.
  _savedCue(force) {
    if (!this.uiCamera || this._endSeq || this._credits || this._bootPending || !this.sys.isActive()) return;
    const now = this.time.now; if (!force && now - (this._savedAt ?? -1e9) < 8000) return; this._savedAt = now;
    if (!this._saved) {
      const ember = this.add.circle(-52, -7, 4, 0xff9a3a, 1), core = this.add.circle(-52, -7, 2, 0xffe08a, 1);
      const txt = this.add.text(-44, -14, 'Saved', { fontFamily: 'monospace', fontSize: '11px', color: '#e8d8b0', stroke: '#07060c', strokeThickness: 3 });
      this._saved = this.add.container(0, 0, [ember, core, txt]).setScrollFactor(0).setDepth(DEPTH.OVERLAY + 12).setAlpha(0);
      this._uiList.push(this._saved); this.cameras.main.ignore(this._saved);
    }
    this._saved.setPosition(this.scale.width - 10, this.scale.height - 30);   // above the build stamp (bottom-right, every build)
    this.tweens.killTweensOf(this._saved); this._saved.setAlpha(0);
    this.tweens.add({ targets: this._saved, alpha: 1, duration: 250, hold: 900, yoyo: true });
  }
  // FRESH GAME — wipe the save + reload (the stale-save preventative; F8). Confirms via a banner first
  // press, then acts on a second press within 2.5s, so it can't be triggered by accident.
  newGame() {
    if (!this._newGameArmed || this.time.now > this._newGameArmed) { this._newGameArmed = this.time.now + 2500; this._banner('Press F8 again to START A FRESH GAME (clears your save).', 2400); return; }
    this.save.clear();   // wipe the save via the storage adapter (the persistence backend stays isolated in storage.js)
    if (typeof location !== 'undefined' && location.reload) location.reload();
  }
  loadGame() {
    const t = performance.now();
    if (!this.save.load()) { this._lastLoadMs = performance.now() - t; return false; }
    const p = this.save.getPosition();
    this.player.x = p.x; this.player.y = p.y; this.player.body.reset(p.x, p.y);
    this._unloadAllRegions();
    this._wipe(); this._lastChunk = null; this._restream(true); this._maybeToggleRegion(true);
    this.cameras.main.centerOn(p.x, p.y);
    this._lastLoadMs = performance.now() - t; return true;
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05), now = this.time.now;
    this._playSec = (this._playSec || 0) + Math.min(delta / 1000, 0.25);   // SAVE-SLOTS: play time (the loop stops while the tab is hidden)
    if (this._cut) this._cut.update(delta);   // CUTSCENE time limits (no scene can hang)
    this._followQuestMarks(now);
    this._updateAtmosphere(now);
    if (this._work) this._workTick(dt);
    this._tickClock(Math.min(delta / 1000, 0.25));   // the clock runs on REAL time (the 0.05 physics cap slowed days whenever fps dipped under 20); 0.25 keeps a tab-switch from jumping it
    const dlgOpen = !!this._work || !!this._stylist || !!this._dlg || !!this._shopOpen || !!this._topicsOpen || !!this._menuOpen || !!this._endSeq || !!this._credits || !!this._bootPending || !!this._solveShow;   // shop/topic/game-menu freezes movement like a dialogue
    const k = this.keys, run = k.SHIFT.isDown;
    const combatLive = !!this._combatRegion();

    if (this._cut) { /* a CUTSCENE drives the player (walk steps animate it): no input, and no per-frame stop to freeze its legs */ }
    else if (this._hitFreeze > 0) { this._hitFreeze--; Movement.stop(this.player); }   // hit-pause (juice)
    else if (dlgOpen) { Movement.stop(this.player); }
    else if (this.auto) { this._autoT += dt; Movement.drive(this.player, Math.cos(this._autoT * 0.5), Math.sin(this._autoT * 1.3), true); }
    else {
      let dx = 0, dy = 0;
      if (k.A.isDown || k.LEFT.isDown) dx -= 1; if (k.D.isDown || k.RIGHT.isDown) dx += 1;
      if (k.W.isDown || k.UP.isDown) dy -= 1; if (k.S.isDown || k.DOWN.isDown) dy += 1;
      this._inputDir = { dx, dy };
      this.pc.setBlocking(now, combatLive && k.C.isDown && !this.player.isBusy());
      if (this.pc.isDodgeMoving(now)) {
        // DODGE move — SWEPT anti-tunnel: cast the feet-box along the intended path this frame in
        // small steps; if a solid is in the way, clamp the velocity so the body stops just before it
        // + END the dodge. A 611px/s burst can NO LONGER skip a thin base-band collider in one frame
        // (the dash-over-a-rock bug, which was real — NOT a 4fps artifact), from ANY direction.
        const v = this.pc.dodgeVelocity(), sv = this._sweptDodgeVel(v.x, v.y, dt);
        this.player.body.setVelocity(sv.x, sv.y);
      }
      else if (this.pc.isBlocking()) Movement.stop(this.player);
      else if (dx || dy) Movement.drive(this.player, dx, dy, run, this._slideProbe ||= { maxShift: CORNER_SLIDE_PX, solidAt: (x, y, w, h) => this.physics.overlapRect(x, y, w, h, false, true).some((b) => { const c = b.checkCollision; return c.up && c.down && c.left && c.right && this.solids.contains(b.gameObject); }) }); else Movement.stop(this.player);   // one-way ledges never steer the slide
      // flush a BUFFERED attack the instant the swing is ready (crisp combat)
      if (this._atkBuffered && now <= this._atkBuffered && now >= this._atkReady && !this.player.isBusy()) { this._atkBuffered = 0; this._playerAttack(); }
    }
    if (!this._inInterior && this._leashCam !== this.isChild) { this._leashCam = this.isChild; this._applyInteriorCamera(false); }   // age changed (any path): re-bound the view
    if (this.isChild && !this._inInterior && !this._timeSkipping) this._childLeash(now);
    if (this._watcher) this._watcherTick();
    this._tensionTick(now);
    if (this._tides && this._tides.length) this._tideTick(this.time.now);   // the tide runs on the clock, talking or not
    if (this._puzzleSets && !dlgOpen) this._puzzleTick();   // the child stays in Greenhollow (Van 2026-12-13)
    if (this._pendingRegions && this._pendingRegions.length) this._appendRegion(this._pendingRegions.shift());   // one staged neighbour per frame
    else if (!this._inInterior && !this._areaT && ((this._rgTick = (this._rgTick || 0) + 1) % 12) === 0) {   // the tighter range needs a check between chunk crossings
      const want = this._regionsInRange(), cur = this._regionTarget || this._activeRegions || [];
      // ...and the region under your FEET: a seam off a chunk line (the East Road at x 340, the Coast at 404) left the old
      // region current for up to 12 tiles past it (its music, banner, arrival), until the next chunk crossing (I69)
      if (want.length !== cur.length || !want.every((R) => cur.includes(R)) || regionAt(this.player.x, this.player.y) !== this.region) this._maybeToggleRegion();
    }
    // FOOTSTEPS (WS3) — a soft step on a cadence while actually walking (quicker when running). Subtle volume.
    const F = OverworldScene.SFX, moving = !dlgOpen && this._hitFreeze <= 0 && this.player.body
      && (Math.abs(this.player.body.velocity.x) + Math.abs(this.player.body.velocity.y)) > 10;
    if (moving) { if (now >= (this._nextStep || 0)) { this._nextStep = now + (run ? F.STEP_MS_RUN : F.STEP_MS_WALK); this._sfx('sfx_footstep', F.STEP_VOL); } }
    else this._nextStep = 0;

    const [pcx, pcy] = cidOf(this.player.x, this.player.y), pc = `${pcx},${pcy}`;
    if (pc !== this._lastChunk) { this._lastChunk = pc; this._restream(false); this._maybeToggleRegion(); }
    while (this.loadQueue.length) this._spawn(this.loadQueue.shift());

    if (this.npcLife.has()) this.npcLife.update(dt, dlgOpen);
    this._pledgeTick();                                     // L6: an "ignore/pass by" pledge resolves once you walk on
    this._henTick(dt);                                      // M2: Henrietta pecks / flees / settles (physical chase)
    this._reactivityTick(dlgOpen, now);                     // guard confront/fine + repair-worker event
    if (this.combat) this.combat.update(dt, this.player);   // enemies behave (no-op when none spawned)
    this._checkDenCleared();   // GH3 den: all orchard-teeth down → re-open the mercy/cull fork
    if (this.uiCamera) this._reconcileCameras();   // keep this frame's new streamed/combat objects off the HUD camera (before render)
    // HARD INTERIOR CONTAINMENT — even if a dash/swept-dodge tunnels a 1-tile wall, snap the player back
    // inside the interior's bounds (the void is BEYOND the bounds). A backstop behind the wall colliders.
    if (this.region && this.region.interior && !this._areaT) {
      const bd = this.region.bounds, ins = TILE * 0.5;
      const nx = Math.min(Math.max(this.player.x, bd.x + ins), bd.x + bd.w - ins);
      const ny = Math.min(Math.max(this.player.y, bd.y + ins), bd.y + bd.h - ins);
      if (nx !== this.player.x || ny !== this.player.y) { this.player.x = nx; this.player.y = ny; this.player.body.reset(nx, ny); this.pc.dodgeMoveUntil = 0; }
    }
    this._checkDoorWalk();   // WALK-IN / WALK-OUT building + interior + stairs transitions
    const ixA = Interaction.update(this.player);
    if (this._ixPrompt) { const show = ixA && ixA.prompt && !this._dlg && !this._menuOpen && !this._shopOpen && !this._topicsOpen && !this._areaT; this._ixPrompt.setVisible(!!show);
      if (show) this._ixPrompt.setText(`E  ${ixA.prompt}${ixA.owned ? '  (not yours)' : ''}`).setColor(ixA.owned ? '#ff7a6a' : '#ffe9c2').setPosition(this.scale.width / 2, this.scale.height - 58);
      else if (!this._dlg && !this._menuOpen && !this._areaT && this.player.equippedIn && this.player.equippedIn('weapon')) {
        const bt = this._breakTarget();
        if (bt) this._ixPrompt.setText(`J  Break ${bt.owner ? this._poss(bt.owner) : 'the'} ${bt.br.noun}${bt.owner ? '  (not yours)' : ''}`).setColor(bt.owner ? '#ff7a6a' : '#ffe9c2').setPosition(this.scale.width / 2, this.scale.height - 58).setVisible(true);
      } }
    if (this._standingCardDue && !this._dlg && !this._menuOpen && !this._shopOpen && !this._topicsOpen && !this._areaT) this._showStandingCard();
    this._updatePlayerVisual(now);
    this._canopyFade(now);
    DepthSort.update();
    this._drawCombatUI();
    this._tickFlame(now);   // chapel ward flame reads the live purity band (fire-responds-to-purity)

    this._ring[this._ri] = delta; this._ri = (this._ri + 1) % this._ring.length;
    if (delta > this._maxMs) this._maxMs = delta;
    this._tickRecovery(now, delta);
    if ((this._wxTick = (this._wxTick || 0) + 1) % 20 === 0) this._applyWeather();
    if (this._weather) this._weather.update(delta);
    this._updateWorldHud();
  }
  // RECOVERY: calm for DELAY_MS (no hit, no live foe near) → creep back to FLOOR×maxHp. Never above the floor, never
  // while dead, never during a fight. Fractional hp is accumulated so the integer hp (and the hearts) stay whole.
  _tickRecovery(now, delta) {
    const rule = recoveryRule(RECOVERY, gearStats(this.inv.equipment).purityAura);   // the Hearth-Blessed Charm mends to full (CHARMS-SPEC)
    const max = this.inv.stats().maxHp, floor = Math.round(max * rule.floor);
    if (this.inv.hp <= 0 || this.inv.hp >= floor || now - (this._lastHurt || 0) < rule.delay) { this._regenAcc = 0; return; }
    const foe = this.combat && this.combat.nearest && this.combat.nearest(this.player);
    if (foe && Math.hypot(foe.x - this.player.x, foe.y - this.player.y) < 320) { this._regenAcc = 0; return; }
    this._regenAcc = (this._regenAcc || 0) + RECOVERY.PER_SEC * delta / 1000;
    if (this._regenAcc >= 1) { const n = Math.floor(this._regenAcc); this._regenAcc -= n; this.inv.hp = Math.min(floor, this.inv.hp + n); }
  }

  // ---- WORLD HUD (ported from RegionScene; pinned by zoom-1.0 + scrollFactor 0) ----
  // Stats panel (HP/MP/gold/morality/purity/time) + a WORLD-COORD minimap (regions +
  // player world-pos) + a quest tracker. ⚠ Visual layout UNVERIFIED (browser down).
  _buildWorldHud() {
    const OD = DEPTH.OVERLAY + 10, W = this.scale.width;
    const txt = (x, y, s, size, color, extra = {}) => this.add.text(x, y, s, { fontFamily: 'monospace', fontSize: `${size}px`, color, ...extra }).setResolution(2).setScrollFactor(0).setDepth(OD);
    this.hud2 = this.add.container(0, 0).setScrollFactor(0).setDepth(OD);
    this._hudHidden = false;
    const add = (o) => { this.hud2.add(o); return o; };
    if (this.playerHpUI) this.playerHpUI.setVisible(false);   // HP lives in the stats panel now

    // STATS (top-left) — RELEASE-PLAN-45 step 2: a compact wooden 9-slice plate (Kenney UI, CC0) with HEARTS,
    // coins and the time of day. Morality/Purity are NOT on screen during play (the dilemma is lived, never
    // scored) — the Esc menu's Stats tab still lists them. No placeholder rows (the old "MP reserved" line is gone).
    const ink = { stroke: '#2a1608', strokeThickness: 3 };
    const sx = 8, sy = 8, sw = 184, sh = 50;
    this._statsPlate = add(this.add.nineslice(sx, sy, 'ui_panel_wood', null, sw, sh, 9, 9, 9, 9).setOrigin(0, 0).setScrollFactor(0).setDepth(OD));
    this._statsPlateMin = { x: sx, w: sw, h: sh };
    this._hearts = add(this.add.graphics().setScrollFactor(0).setDepth(OD));
    this._hearts.setPosition(sx + 11, sy + 9); this._heartsKey = null;
    this._sHpFill = { width: 0, fillColor: 0 }; this._sHpTxt = { setText() {} };   // legacy handles (HP reads from inv)
    const coin = add(this.add.graphics().setScrollFactor(0).setDepth(OD)); coin.setPosition(sx + 17, sy + 36);
    coin.fillStyle(0x6a3c0c, 1).fillCircle(0, 0, 6).fillStyle(0xf2b630, 1).fillCircle(0, 0, 5).fillStyle(0xffe27a, 1).fillCircle(-1, -1, 3).fillStyle(0xfff6c8, 1).fillRect(-2, -3, 1, 2);
    this._sGold = add(txt(sx + 27, sy + 28, '', 12, '#ffe08a', ink));
    // TIME-OF-DAY indicator: a small sun/moon icon + phase label + day number, tied to the live TimeOfDay clock.
    this._sTimeIcon = add(this.add.graphics().setScrollFactor(0).setDepth(OD));
    this._sTimeIcon.setPosition(sx + 88, sy + 36);
    this._sTime = add(txt(sx + 100, sy + 28, '', 12, '#f3e6c8', ink));
    this._timePanelBg = 0x8a5a2b; this._timePhaseShown = null;
    this._sMor = { setText() {} }; this._sPur = { setText() {} };   // off-screen by design (see above)
    this._repPlate = add(this.add.nineslice(sx, sy + sh + 2, 'ui_panel_wood', null, 120, 22, 9, 9, 9, 9).setOrigin(0, 0).setScrollFactor(0).setDepth(OD).setAlpha(0));
    this._repText = add(txt(sx + 8, sy + sh + 6, '', 12, '#f3e6c8', ink)).setAlpha(0);   // the place's reputation tier on a small plate (REPUTATION-SPEC)

    // MINIMAP (top-right) — the WHOLE WORLD, scaled; regions marked + player dot
    const mmW = 168, mmH = Math.round(mmW * WORLD_PX / WORLD_PX), mmx = W - mmW - 10, mmy = 10;
    this._mm = { x: mmx, y: mmy, w: mmW, h: mmH, scale: mmW / WORLD_PX };
    // HIDDEN by default (RELEASE-PLAN-45): at whole-world scale it was a lone dot in a void. M / O opens the full map.
    this._mmG = add(this.add.graphics().setScrollFactor(0).setDepth(OD).setVisible(false));
    this._renderWorldMapInto(this._mmG, this._mm);
    this._mmDots = add(this.add.graphics().setScrollFactor(0).setDepth(OD).setVisible(false));

    // OBJECTIVE ARROW — a directional chevron near the player pointing at the active
    // quest-giver (ported from RegionScene). In hud2 so H hides it with the rest.
    this._objOn = true;
    this._objArrow = add(this.add.graphics().setScrollFactor(0).setDepth(OD + 1));

    // QUEST TRACKER (top-right parchment note) — T cycles detail: 2 title+step · 1 title · 0 off. Hidden when
    // nothing is active (no "(no active quest)" filler). Re-anchored to the right edge on resize (_layoutHud).
    this._trkState = 2; this._trkW = 236;
    this._trkPanel = add(this.add.nineslice(W - this._trkW - 8, 8, 'ui_panel_parchment', null, this._trkW, 40, 9, 9, 9, 9).setOrigin(0, 0).setScrollFactor(0).setDepth(OD));
    this._trkHdr = add(txt(W - this._trkW + 4, 15, '', 12, '#4a2a10', { fontStyle: 'bold' }));
    this._trkBody = add(txt(W - this._trkW + 4, 32, '', 11, '#5c4126', { wordWrap: { width: this._trkW - 24 }, lineSpacing: 1 }));

    // FULL-MAP overlay (toggle M / O) — the whole-world PLAN: regions + corridors + gates + labels.
    // PROJECTION: fit the BOUNDING BOX of the built regions (not the empty 20480px world) so the plan
    // FILLS the view + reads. box = { x,y,scale, wx,wy } → screenPx = x + (worldPx - wx)*scale.
    // SCENE-ROOT (NOT a hud2 child) so the menu hiding hud2 can't hide the Map tab — registered on the
    // uiCamera in _setupUICamera. ROOT CAUSE of the "menu closes navigating to Map" bug: the map was a hud2
    // child, and _openMenu does hud2.setVisible(false), so the Map tab rendered NOTHING (parent invisible).
    this._fullMap = this.add.container(0, 0).setScrollFactor(0).setDepth(OD + 2).setVisible(false);
    const fw = Math.min(W - 70, 760), fh = this.scale.height - 70, fx = (W - fw) / 2, fy = 40;
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    for (const R of REGIONS) { if (R.interior) continue; minx = Math.min(minx, R.bounds.x); miny = Math.min(miny, R.bounds.y); maxx = Math.max(maxx, R.bounds.x + R.bounds.w); maxy = Math.max(maxy, R.bounds.y + R.bounds.h); }
    const pad = 2 * CHUNK_PX; minx -= pad; miny -= pad; maxx += pad; maxy += pad;
    const scale = Math.min(fw / (maxx - minx), fh / (maxy - miny));
    const box = { x: fx + (fw - (maxx - minx) * scale) / 2, y: fy + (fh - (maxy - miny) * scale) / 2, w: fw, h: fh, scale, wx: minx, wy: miny };
    const mX = (wpx) => box.x + (wpx - box.wx) * box.scale, mY = (wpy) => box.y + (wpy - box.wy) * box.scale;
    const fg = this.add.graphics().setScrollFactor(0);
    this._fullMap.add(this.add.rectangle(0, 0, W, this.scale.height, 0x05070b, 0.9).setOrigin(0, 0).setScrollFactor(0));
    this._fullMap.add(this.add.rectangle(fx - 5, fy - 5, fw + 10, fh + 10, 0x0c1018, 0.98).setOrigin(0, 0).setStrokeStyle(2, 0x7fa86a).setScrollFactor(0));
    this._renderWorldMapInto(fg, box);
    this._fullMap.add(fg);
    const lbl = (x, y, t, sz, col, oy2 = 0.5) => this._fullMap.add(this.add.text(x, y, t, { fontFamily: 'monospace', fontSize: sz + 'px', color: col, fontStyle: 'bold', stroke: '#05070b', strokeThickness: 4 }).setOrigin(0.5, oy2).setScrollFactor(0));
    for (const R of REGIONS) { if (R.interior) continue; lbl(mX(R.bounds.x + R.bounds.w / 2), mY(R.bounds.y + R.bounds.h / 2), R.key, R.greybox ? 11 : 13, R.greybox ? '#ffd9a0' : '#fff6df'); }
    // SETTLEMENT PINS — each settlement at its OVERWORLD-ENTRANCE position (where you actually walk to
    // it), derived from the LIVE region interactables — so the map MATCHES the built/walkable world, not
    // a stale text list. (rendered==built: the M-map reads from the same data the player walks.)
    const entranceOf = {};
    for (const R of REGIONS) { if (R.settlement || R.interior) continue;
      for (const o of (R.interactables || [])) if (o.via === 'door' && o.to && !o.to.startsWith('__') && o.to !== 'back') entranceOf[o.to] ||= { x: o.x, y: o.y }; }
    const offWorld = [];
    for (const R of REGIONS.filter((r) => r.settlement)) {
      const e = entranceOf[R.key];
      if (!e) { offWorld.push(R.label || R.key); continue; }
      const px = mX(e.x), py = mY(e.y);
      fg.fillStyle(0x6fd0ff, 1); fg.fillCircle(px, py, 3); fg.lineStyle(1, 0x05070b, 1); fg.strokeCircle(px, py, 3);
      lbl(px, py - 9, R.label || R.key, 9, '#bfe6ff', 1);
    }
    if (offWorld.length) this._fullMap.add(this.add.text(fx + 6, fy + 8, 'fast-travel only (not yet on the overworld): ' + offWorld.join(', '), { fontFamily: 'monospace', fontSize: '10px', color: '#ffcf9a' }).setScrollFactor(0));
    const seen = new Set();
    for (const e of ENTRANCES) {
      if (e.reserved || !e.gate) continue; const k = [e.region, e.to].sort().join('|'); if (seen.has(k)) continue; seen.add(k);
      lbl(mX(e.at.tx * TILE), mY(e.at.ty * TILE) - 12, '🔒' + String(e.gate).replace('tool_', '').replace('shard_', 'shard '), 9, '#ffb077', 1);
    }
    this._fullMapTitle = this.add.text(fx, fy - 26, 'WORLD MAP — the whole plan  (M / O to close)', { fontFamily: 'monospace', fontSize: '14px', color: '#ffe9c2', fontStyle: 'bold' }).setScrollFactor(0);
    this._fullMap.add(this._fullMapTitle);   // hidden when the map is shown via the Esc-menu Map tab (the menu's tab bar is the header there)
    this._fullMap.add(this.add.text(fx, fy + fh + 8, '● you  ·  ▭ region  ·  light tan = road  ·  🔒 = tool-gate  ·  ○ entrance  ·  ♥ heart piece found', { fontFamily: 'monospace', fontSize: '11px', color: '#9fb89a' }).setScrollFactor(0));
    this._fmDots = this.add.graphics().setScrollFactor(0); this._fullMap.add(this._fmDots);
    this._fmBox = box;
  }

  // THE MAP TICK (QUEUE 15): a small red heart where each FOUND heart piece was (indoors: at the door you go in by).
  // Unfound pieces never show; the Journal says how many are left. The spots are cached until the found list changes.
  _drawHeartTicks(g, b) {
    const found = this.inv.heartPieces || [], key = found.join(',');
    if (key !== this._heartSpotsKey) { this._heartSpotsKey = key; this._heartSpots = heartMapSpots(REGIONS, found); }
    for (const p of this._heartSpots) {
      const x = b.x + (p.x - b.wx) * b.scale, y = b.y + (p.y - b.wy) * b.scale;
      g.fillStyle(0x3a0a10, 1).fillCircle(x - 2.5, y - 1.5, 4).fillCircle(x + 2.5, y - 1.5, 4).fillTriangle(x - 6.4, y - 0.5, x + 6.4, y - 0.5, x, y + 6.5);
      g.fillStyle(0xe8404f, 1).fillCircle(x - 2.5, y - 1.5, 2.8).fillCircle(x + 2.5, y - 1.5, 2.8).fillTriangle(x - 5.2, y - 0.8, x + 5.2, y - 0.8, x, y + 5);
    }
  }

  // draw the WORLD PLAN — base + each region footprint + the walkable CORRIDORS (from the nav grids,
  // so greybox paths are visible) + entrance markers — using the box's bbox projection.
  _renderWorldMapInto(g, box) {
    const s = box.scale, mX = (wpx) => box.x + (wpx - box.wx) * s, mY = (wpy) => box.y + (wpy - box.wy) * s;
    for (const R of REGIONS) {
      if (R.interior) continue;   // interiors/settlements are separate scenes — not on the overworld map
      const c = R.mapColor || (R.bogTint ? 0x6b724e : 0x4a7a3a), rx = mX(R.bounds.x), ry = mY(R.bounds.y), rw = Math.max(3, R.bounds.w * s), rh = Math.max(3, R.bounds.h * s);
      g.fillStyle(c, R.greybox ? 0.5 : 1).fillRect(rx, ry, rw, rh);
      g.lineStyle(1.5, 0x8aa0b8, 0.6).strokeRect(rx, ry, rw, rh);
      const nav = R.nav;   // the WALKABLE CORRIDORS (greybox nav grids) — light dirt so the path network reads
      if (nav && nav.walkable) {
        const tpx = Math.max(1, TILE * s); g.fillStyle(0xd8b878, 0.98);
        for (let ty = 0; ty < nav.H; ty++) for (let tx = 0; tx < nav.W; tx++)
          if (nav.walkable[ty][tx]) g.fillRect(mX(R.bounds.x + tx * TILE), mY(R.bounds.y + ty * TILE), tpx, tpx);
      }
    }
    for (const e of ENTRANCES) {
      if (e.reserved) continue;
      g.fillStyle(e.gate ? 0xff9e3b : 0x86e06a, 1).fillCircle(mX(e.at.tx * TILE), mY(e.at.ty * TILE), 3.5);
    }
  }

  // directional chevron near the player pointing toward the active quest's NPC
  _updateObjective() {
    const g = this._objArrow; if (!g) return; g.clear();
    // WS2.7: the objective arrow is an OPTION — OFF by default; soft text-guidance (the QUESTS tracker) leads.
    // Toggled live in Settings (bindings.options.objArrow). Reads the setting each frame so the toggle is instant.
    // M2 EXCEPTION (discoverability): while the childhood chore-quest M2 is active, FORCE the arrow on so the
    // coop / orchard / Henrietta are findable from the start point (Van couldn't find the coop). The adult
    // open-world keeps the soft-text default (arrow off) unless the player opts in.
    // CHILDHOOD SPINE: guide the child to the NEXT beat's physical trigger (M4 boarded cave / M5 festival) while
    // it's available OR active, so the arc is discoverable end-to-end (Van couldn't find where M4-M7 start).
    let spineTarget = null;
    if (this.isChild && this._childSites) {
      for (const qid of ['M4', 'M5']) { const s = this.quests.status(qid); if ((s === 'available' || s === 'active') && this._childSites[qid]) { spineTarget = this._childSites[qid]; break; } }
    }
    const forceArrow = this.isChild && (this.quests.status('M2') === 'active' || !!spineTarget);
    if ((!bindings.options.objArrow && !forceArrow) || this._dlg) return;
    let target = spineTarget;
    if (!target) for (const id of Object.keys(this.quests.state || {})) {
      if (this.quests.status(id) !== 'active') continue;
      const host = this._resumeHost(id); if (host) { target = host; break; }   // a paused conversation: point at who/where continues it
      // M2 — the physical chore sites (eggs/water) / the live hen (chase). Its step objectives are `site`
      // markers (no fixed tile), so the arrow is resolved here from the placed coop / saplings / Henrietta.
      if (id === 'M2' && this._m2Sites) {
        const sid = this.quests.defs.M2.steps[this.quests.step.M2]?.id;
        if (sid === 'eggs') { target = this._m2Sites.eggs; break; }
        if (sid === 'water') { target = this._m2Sites.water; break; }
        if (sid === 'hen') { if (this._hen && this._hen.active && this._henState !== 'settled') { target = this._hen; break; } continue; }
      }
      // OBJECTIVE ENGINE (deferred-sweep): a step with a physical objective points the arrow at the LOCATION;
      // else fall back to the giver NPC (today's behaviour). Quest-agnostic — consumed by the childhood build.
      const obj = stepObjective(this.quests.defs[id], this.quests.step[id]);
      const npc = this._npcByQuest && this._npcByQuest[id];
      const at = objectiveArrowTarget(obj, !!(npc && npc.active !== false));
      if (!at) continue;
      if (at.kind === 'loc') { target = { x: at.tx * TILE + TILE / 2, y: at.ty * TILE + TILE / 2 }; break; }
      if (npc && npc.active !== false) { target = npc; break; }
    }
    if (!target || !Number.isFinite(target.x)) return;
    const cam = this.cameras.main, z = cam.zoom;
    const psx = (this.player.x - cam.worldView.x) * z, psy = (this.player.y - cam.worldView.y) * z;
    if (Math.hypot(target.x - this.player.x, target.y - this.player.y) < 40) return;   // already there
    const ang = Math.atan2(target.y - this.player.y, target.x - this.player.x), r = 58, t = 12;
    const ax = psx + Math.cos(ang) * r, ay = psy + Math.sin(ang) * r;
    const tip = [ax + Math.cos(ang) * t, ay + Math.sin(ang) * t];
    const pa = ang + Math.PI * 0.8, pb = ang - Math.PI * 0.8;
    g.fillStyle(0xffd23f, 0.95).fillTriangle(tip[0], tip[1], ax + Math.cos(pa) * t, ay + Math.sin(pa) * t, ax + Math.cos(pb) * t, ay + Math.sin(pb) * t);
    g.lineStyle(1.5, 0x4a3a10, 0.9).strokeTriangle(tip[0], tip[1], ax + Math.cos(pa) * t, ay + Math.sin(pa) * t, ax + Math.cos(pb) * t, ay + Math.sin(pb) * t);
  }

  // OBJECTIVE ENGINE — when the player REACHES an active quest step's physical objective, advance the quest
  // (the walk-to-and-do mechanic, SPEC-CHILDHOOD §4). 'interact' objectives advance from a placed prop's
  // onInteract (the consumer's wiring); 'reach' is this auto-advance. Dormant until a quest declares an
  // objective (M2's conversion lands with the childhood build).
  _objectiveReachTick() {
    if (this._dlg || this._inInterior) return;
    const ptx = Math.floor(this.player.x / TILE), pty = Math.floor(this.player.y / TILE);
    for (const id of Object.keys(this.quests.state || {})) {
      if (this.quests.status(id) !== 'active') continue;
      const obj = stepObjective(this.quests.defs[id], this.quests.step[id]);
      if (obj && obj.type === 'reach' && objectiveSatisfied(obj, ptx, pty)) this.quests.advance(id);
    }
  }

  _updateWorldHud() {
    if (!this.hud2 || this._hudHidden) return;
    const max = this.inv.stats().maxHp, hp = Math.max(0, this.inv.hp);
    const hk = `${hp}/${max}`; if (hk !== this._heartsKey) { this._heartsKey = hk; this._drawHearts(hp, max); }
    this._sGold.setText(`${this.inv.gold}`);
    const ph = this.tod.phase();
    const phLabel = this._burning ? 'Night' : timeLabel(this.tod.frac());   // the CLOCK's words (data/time.js); the burning is at night, whatever the clock says
    this._sTime.setText(`${phLabel}${this._weatherKind === 'rain' ? ' · Rain' : ''} · Day ${this.tod.dayCount() + 1}`);
    // the plate GROWS to fit its text (Van 2026-12-11: "Midday · Day 1" bled past the right edge) — BUILD-RULES I9
    if (this._statsPlate && this._statsPlateMin) {
      const m = this._statsPlateMin, need = Math.ceil(this._sTime.x + this._sTime.width + 12 - m.x);
      const w = Math.max(m.w, need); if (this._statsPlate.width !== w) this._statsPlate.setSize(w, m.h);
    }
    if (ph !== this._timePhaseShown) { this._timePhaseShown = ph; this._drawTimeIcon(ph); }   // redraw the icon only on a phase change
    // quest tracker: T cycles 2 title+step · 1 title-only · 0 off; hidden entirely when no quest is active
    const active = Object.keys(this.quests.state || {}).filter((id) => this.quests.status(id) === 'active');
    // NEXT-QUEST POINTER (Van's player-pass 2026-12-11: after M1 the tracker vanished and nothing said where M2
    // starts). With nothing active, show the next offerable MAIN quest for this life stage + who/where.
    let next = null;
    if (!active.length) {
      const defs = this.quests.defs || {};
      const ok = (q) => { const d = defs[q]; if (!d || !['main', 'dungeon'].includes(d.type) || this.quests.status(q) !== 'available') return false;
        return this.isChild === (/^M\d/.test(q) && d.act === 1); };
      // STORY CONTINUITY: point at what the quest you JUST finished opened (Hagga: 'the Sunken Shrine first' → M9),
      // not the first offerable id in the file (it sent you back to the village's GH1 mid-Marsh)
      const fresh = this._lastDone && (defs[this._lastDone]?.unlocks || []).find(ok);
      const id = fresh || Object.keys(defs).find(ok);
      if (id) {
        const giver = (this.region && this.region.npcs || []).find((n) => n.quest === id || (n.quests || []).includes(id));
        next = { title: `Next: ${defs[id].title}`, hint: defs[id].hint || (giver ? `Talk to ${giver.name}.` : (defs[id].steps?.[0]?.desc || 'Explore the village.')) };   // giver not nearby: say where the quest starts (M8: 'Travel west…'), not 'explore the village'
      }
    }
    const show = this._trkState > 0 && (active.length > 0 || !!next);
    this._trkPanel.setVisible(show); this._trkHdr.setVisible(show); this._trkBody.setVisible(show && this._trkState === 2);
    if (show) {
      const id = active[active.length - 1], def = id ? this.quests.defs[id] : null;   // the most recent active quest leads
      const step = id ? (def?.steps || [])[this.quests.step?.[id]] : { desc: next.hint };
      this._trkHdr.setText(id ? (def?.title || id) : next.title);
      const host = id ? this._resumeHost(id) : null;   // a paused conversation names who picks it up
      // MID-FIGHT the tracker names the fight, not the place you already stand in ("Step to the still water" during the
      // Drowned Guardian): the boss node's site is where the fight STARTED, so it is the wrong instruction now
      const fight = this._bossActive && this._bossQuest === id && this.boss;
      // a PLEDGE in progress shows its count (M1 'say hello around the square' completes at two DIFFERENT villagers —
      // the tracker said only 'around the square', so a player could not tell who counted or when it would end)
      const pl = this._pledge, pledgeTxt = pl && pl.kind === 'greet' && pl.quest === id ? ` (${Math.min(2, pl.greeted.size)}/2 villagers greeted)` : '';
      this._trkBody.setText(this._trkState === 2 && step ? step.desc + pledgeTxt + (fight ? `\n> Defeat ${this.boss.name || 'it'}.` : host ? (host.site ? `\n> ${host.name}.` : `\n> Talk to ${host.name}.`) : '') : '');
      const h = this._trkState === 2 && step ? 30 + this._trkBody.height : 30;
      if (this._trkPanel.height !== h) this._trkPanel.setSize(this._trkW, h);
    }
    // player dot on the minimap (+ full map if open)
    this._mmDots.clear().fillStyle(0xffe66d, 1).fillCircle(this._mm.x + this.player.x * this._mm.scale, this._mm.y + this.player.y * this._mm.scale, 3);
    if (this._fullMap.visible) { const b = this._fmBox; this._fmDots.clear(); this._drawHeartTicks(this._fmDots, b); this._fmDots.fillStyle(0xffe66d, 1).fillCircle(b.x + (this.player.x - b.wx) * b.scale, b.y + (this.player.y - b.wy) * b.scale, 5).lineStyle(2, 0x4a3a00, 1).strokeCircle(b.x + (this.player.x - b.wx) * b.scale, b.y + (this.player.y - b.wy) * b.scale, 5); }
    this._updateObjective();
    this._objectiveReachTick();   // objective engine: auto-advance on reaching a step's physical objective
  }
  // HEARTS — one heart per 20 HP (half-heart steps), pixel-drawn (ours, no asset). Redrawn only when HP changes.
  _drawHearts(hp, max) {
    const g = this._hearts; if (!g) return;
    const ROWS = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
    const P = 2, per = 20, n = Math.max(1, Math.ceil(max / per)), step = 9 * P + 3;
    g.clear();
    for (let i = 0; i < n; i++) {
      const fill = Math.max(0, Math.min(1, (hp - i * per) / per));
      const f = fill >= 0.75 ? 1 : fill >= 0.25 ? 0.5 : 0, ox = i * step;
      ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') g.fillStyle(0x2a0a0e, 1).fillRect(ox + x * P - 1, y * P - 1, P + 2, P + 2); }));   // ink outline
      ROWS.forEach((row, y) => [...row].forEach((c, x) => {
        if (c !== 'X') return;
        const lit = f === 1 || (f === 0.5 && x < 5);
        g.fillStyle(lit ? (y < 2 && x > 0 && x < 4 ? 0xff9aa0 : 0xe8324a) : 0x4a2a2e, 1).fillRect(ox + x * P, y * P, P, P);
      }));
    }
  }
  // Draw the time-of-day glyph (a sun for dawn/day/dusk, a crescent moon at night), tinted to the phase.
  // Redrawn only on a phase change (the icon graphic is positioned in the stats panel; shapes are local).
  _drawTimeIcon(ph) {
    const g = this._sTimeIcon; if (!g) return;
    const st = OverworldScene.TIME_STYLE[ph] || OverworldScene.TIME_STYLE.day;
    g.clear();
    g.fillStyle(st.c, 1).fillCircle(0, 0, 5);
    if (st.moon) { g.fillStyle(this._timePanelBg, 1).fillCircle(2.6, -1.4, 5); }   // carve a crescent for night
    else { g.lineStyle(1.5, st.c, 1); for (const [dx, dy] of [[0, -8], [0, 8], [-8, 0], [8, 0]]) g.lineBetween(dx * 0.8, dy * 0.8, dx, dy); }   // sun rays
  }

  // ---- UI CAMERA (HUD on its own zoom-1 camera; world on the 1.25 main camera) ----
  // Phaser cameras render everything NOT in their ignore list. So: the main camera
  // ignores the UI set; the uiCamera ignores every WORLD object. Because the world
  // STREAMS (chunks + region loads + combat VFX create objects continuously), we can't
  // enumerate the world once — _reconcileCameras re-ignores all non-UI children, and is
  // called after every streaming/region/combat creation + once per frame as insurance.
  _setupUICamera() {
    this._uiList = [this.hud2, this.dlgBox, this.playerHpUI, this.banner, this.choiceGain, this.choicePrice, this._helpText, this._fullMap, this._ixPrompt].filter(Boolean);   // the choice ledger is UI too (it was clipped by the interior camera)
    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.uiCamera.setScroll(0, 0);
    this.cameras.main.ignore(this._uiList);   // world camera never draws the HUD
    this.scale.on('resize', (sz) => { if (this.uiCamera) this.uiCamera.setSize(sz.width, sz.height); this._layoutHud(); });
  }
  // Re-anchor the screen-space HUD to the live viewport (the help bar to the very bottom) + re-inset the interior
  // camera. Called on resize so nothing drifts mid-screen when the window changes (the help-bar-mid-screen bug).
  _layoutHud() {
    if (this._helpText) this._helpText.setY(this.scale.height - 18);
    // DIALOGUE BOX anchored BOTTOM-CENTRE (Van's player-pass 2026-12-11: on a big window the box, laid out for a
    // 768×432 screen, sat in the upper-middle over the speakers). Its children use 768×432 coords; offset the
    // container so the box bottom (424) sits just above the help bar, centred horizontally.
    if (this.dlgBox && this.dlgBox.visible) { this._clampPanel(this.dlgBox, 20, 266, 728, 158); this._anchorDlg(); }
    if (this._trkPanel) { const x = this.scale.width - this._trkW - 8; this._trkPanel.setX(x); this._trkHdr.setX(x + 12); this._trkBody.setX(x + 12); }
    if (this._inInterior) this._applyInteriorCamera(true);
  }
  // ---- ATMOSPHERE (RELEASE-PLAN-45 step 5) -------------------------------------------------------------------
  // Three cheap layers that make a still frame feel alive: (1) a soft screen VIGNETTE on the uiCamera (below the
  // HUD), stronger indoors; (2) drifting MOTES in world space around the view — pollen outdoors, slow dust in the
  // window light indoors; (3) a flickering warm GLOW over every hearth/forge in a built room. Textures are generated
  // (no art files). All world objects stay off the uiCamera via _reconcileCameras.
  _buildAtmosphere() {
    const tx = this.textures;
    if (!tx.exists('fx_vignette')) {
      const c = tx.createCanvas('fx_vignette', 256, 256), g = c.getContext(), r = g.createRadialGradient(128, 128, 60, 128, 128, 182);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(8,6,14,1)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); c.refresh();
    }
    if (!tx.exists('fx_mote')) {
      const c = tx.createCanvas('fx_mote', 8, 8), g = c.getContext(), r = g.createRadialGradient(4, 4, 0, 4, 4, 4);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 8); c.refresh();
    }
    if (!tx.exists('fx_glow')) {
      const c = tx.createCanvas('fx_glow', 128, 128), g = c.getContext(), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,170,80,0.85)'); r.addColorStop(0.45, 'rgba(255,120,40,0.30)'); r.addColorStop(1, 'rgba(255,100,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); c.refresh();
    }
    const OD = DEPTH.OVERLAY;
    this._vignette = this.add.image(0, 0, 'fx_vignette').setOrigin(0, 0).setScrollFactor(0).setDepth(OD - 5).setAlpha(0.32);
    this._uiList.push(this._vignette); this.cameras.main.ignore(this._vignette);
    this._motes = this.add.particles(0, 0, 'fx_mote', {
      lifespan: { min: 5000, max: 9000 }, frequency: 260, quantity: 1,
      speedX: { min: -6, max: 10 }, speedY: { min: -9, max: 3 }, scale: { min: 0.25, max: 0.6 },
      alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * (this._motePeak || 0.28) },   // fade in + out over the life (no popping)
      tint: [0xfff2b0, 0xffffff, 0xe8ffc0], blendMode: 'ADD',
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, 10, 10) },
    }).setDepth(OD - 50);
    this._moteZone = this._motes.emitZones && this._motes.emitZones[0];
    this._glows = [];
    this._layoutAtmosphere();
    this.scale.on('resize', () => this._layoutAtmosphere());
  }
  _layoutAtmosphere() {
    if (this._vignette) this._vignette.setDisplaySize(this.scale.width, this.scale.height);
  }
  // THE RUNNING CLOCK (docs/DAY-NIGHT-SPEC.md): real time moves the day while you PLAY as a grown-up. It stops in menus,
  // talk, shops, work panels, cutscenes, the ending, area transitions; a paused scene or hidden tab never updates at all.
  // The childhood is scripted and keeps story time.
  _clockRuns() {
    return !!this.tod && !this.isChild && !this._dlg && !this._shopOpen && !this._topicsOpen && !this._menuOpen && !this._work && !this._stylist
      && !this._endSeq && !this._credits && !this._bootPending && !this._solveShow && !this._areaT && !this._burning && !this._timeSkipping;
  }
  _tickClock(dt) {
    if (this._clockRuns()) this.tod.tick(dt);
    this._applyDaylight(dt);
  }
  // THE LIGHT: a multiply wash on the screen camera, under weather and the HUD (they never darken). Interiors stay lit.
  _applyDaylight(dt = 0) {
    if (!this.uiCamera) return;
    if (!this._daylight) {
      this._daylight = this.add.rectangle(0, 0, 10, 10, 0xffffff, 1).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.OVERLAY - 55).setBlendMode(Phaser.BlendModes.MULTIPLY);
      this._toScreen([this._daylight]);
    }
    const lit = this._inInterior || this._endSeq || this._credits || this.isChild;
    const want = lit ? 0xffffff : lightAt(this.tod.frac());
    // NEVER A SNAP (Van 2026-12-14 "it needs to fade, not a sudden flash"): the shown light EASES toward the clock's
    // light (~1.5 s for a full night-to-day swing), so sleeping, working an hour, growing up or stepping out of a door
    // fades. The one snap: while the screen is black (an area fade), where nobody sees it.
    const ch = (c, s) => (c >> s) & 255, sh = this._dayShown || (this._dayShown = [ch(want, 16), ch(want, 8), ch(want, 0)]);
    const hidden = !!this._areaT || (this.cameras.main && this.cameras.main.fadeEffect && this.cameras.main.fadeEffect.isRunning && this.cameras.main.fadeEffect.direction);
    const k = hidden ? 1 : 1 - Math.exp(-(dt || 0) / DAYLIGHT_EASE_S);
    for (let i = 0; i < 3; i++) { const t = ch(want, 16 - 8 * i); sh[i] += (t - sh[i]) * k; if (Math.abs(t - sh[i]) < 1.5) sh[i] = t; }   // the last steps snap, so it truly lands (no endless creep a shade off)
    const col = (Math.round(sh[0]) << 16) | (Math.round(sh[1]) << 8) | Math.round(sh[2]);
    if (col !== this._daylightCol) { this._daylightCol = col; this._daylight.setFillStyle(col, 1); }
    this._daylight.setVisible(col !== 0xffffff).setSize(this.scale.width, this.scale.height);
    // NIGHT LIGHTS: the lamps shine THROUGH the night (drawn on the screen camera after the multiply, at the lamp's
    // world spot); they fade in as the light falls, so by day they are gone.
    this._nightGlows = (this._nightGlows || []).filter((g) => g.active);
    if (this._nightGlows.length) {
      const dark = 1 - (sh[0] + sh[1] + sh[2]) / 765, cam = this.cameras.main, wv = cam.worldView, z = cam.zoom, now = this.time.now;
      const a = Math.min(1, Math.max(0, (dark - 0.12) / 0.4));
      for (const g of this._nightGlows) {
        const p = g._pulse ? 0.82 + 0.18 * Math.sin(now / g._pulse) : 1;
        g.setVisible(a > 0.01).setAlpha(g._base * a * p).setPosition((g._wx - wv.x) * z, (g._wy - wv.y) * z).setScale(g._sc * z);
      }
    }
  }
  // a prop's night light (data: `nightGlow: { dx, dy, key?, scale?, alpha?, tint?, pulse? }`, offsets from the prop's centre)
  _addNightGlow(p) {
    const n = p.nightGlow, sc = p.scale != null ? p.scale : 1;
    const g = this.add.image(0, 0, n.key || 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.OVERLAY - 54).setAlpha(0).setVisible(false);
    if (n.tint != null) g.setTint(n.tint);
    g._wx = p.x + (n.dx || 0) * sc; g._wy = p.y + (n.dy || 0) * sc; g._base = n.alpha != null ? n.alpha : 0.85; g._sc = n.scale || 1; g._pulse = n.pulse || 0;
    this._toScreen([g]); (this._nightGlows || (this._nightGlows = [])).push(g); this._regionObjs.push(g);
  }
  _updateAtmosphere(now) {
    if (!this._motes) return;
    const inside = !!this._inInterior, v = this.cameras.main.worldView;
    // the emit zone follows the view so motes always surround the player (world-space drift, not screen-locked)
    if (this._moteZone && this._moteZone.source) { this._moteZone.source.setTo(0, 0, v.width, v.height); }
    this._motes.setPosition(v.x, v.y);
    this._motes.frequency = inside ? 520 : 260;
    // alpha peak: pollen is faint outside, dust a touch brighter in the window light
    this._motePeak = inside ? 0.38 : 0.28;
    if (this._vignette) this._vignette.setAlpha(inside ? 0.5 : 0.3);
    // hearth glow: a slow breathing flicker (two sines, per-glow phase) — never strobing
    for (const g of this._glows) if (g.active) {
      const f = 0.78 + Math.sin(now / 310 + g._ph) * 0.1 + Math.sin(now / 97 + g._ph * 2) * 0.05;
      g.setAlpha(g._base * f).setScale(g._sc * (0.97 + f * 0.04));
    }
  }
  // called from _buildRoom: a warm glow over each hearth/forge placed in the room
  _buildRoomGlows(R) {
    this._glows = (this._glows || []).filter((g) => g.active);
    for (const p of (R.props || [])) {
      const big = p.key === 'prop_forge_lit', gl = p.glow;   // gl: a furniture piece that glows (data), e.g. the lighthouse lamp
      if (p.key !== 'prop_fireplace' && !big && !gl) continue;
      const g = this.add.image(p.x, p.y - (big ? 26 : 18), 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.OVERLAY - 60);
      g._base = gl ? (gl.base || 0.6) : big ? 0.75 : 0.55; g._sc = gl ? (gl.scale || 1.2) : big ? 1.5 : 1.15; g._ph = Math.random() * 6.28; g.setScale(g._sc).setAlpha(g._base);
      this._glows.push(g); this._regionObjs.push(g);
    }
  }
  _mainOnly() { const ui = this._uiList || []; return this.children.list.filter((o) => !ui.includes(o)); }
  // A FULL-SCREEN layer (cutscene cards, the credits) on the zoom-1 screen camera, unclamped, drawn by depth ABOVE the HUD
  // (H12/H13). Destroyed objects drop out of the list on the next call.
  _toScreen(objs) { this._uiList = (this._uiList || []).filter((o) => o && o.scene); for (const o of objs) if (o && !this._uiList.includes(o)) this._uiList.push(o);
    this.cameras.main.ignore(objs.filter(Boolean)); this._reconcileCameras(); }
  _reconcileCameras() { if (this.uiCamera) this.uiCamera.ignore(this._mainOnly()); }   // keep streamed world objects off the HUD camera
  // ---- SHARED UI-PANEL LAYOUT (the systemic fix: every panel on the zoom-1 uiCamera, clamped on-screen) --
  // ROOT CAUSE of the off-screen panels: a panel NOT registered here renders on the zoom-1.25 MAIN camera,
  // where a scrollFactor-0 object pivots about the camera centre → pushed off the viewport. Registering it
  // puts it on the screen-space uiCamera; _clampPanel shifts the whole container so its bg+contents stay
  // inside the viewport at ANY window size.
  _registerUIPanel(container, bgX, bgY, bgW, bgH) {
    this._uiList = this._uiList || [];
    if (!this._uiList.includes(container)) this._uiList.push(container);
    this.cameras.main.ignore(container);     // world camera never draws it
    this._reconcileCameras();                // uiCamera (zoom 1, screen space) draws it
    this._clampPanel(container, bgX, bgY, bgW, bgH);
  }
  _unregisterUIPanel(container) { if (this._uiList) this._uiList = this._uiList.filter((o) => o !== container); }
  _clampPanel(container, bgX, bgY, bgW, bgH) {
    const W = this.scale.width, H = this.scale.height, m = 8;
    // 1) SCALE DOWN if the panel is bigger than the viewport (narrow/short windows) so it can fit at all.
    const sc = Math.min(1, (W - 2 * m) / bgW, (H - 2 * m) / bgH);
    container.setScale(sc);
    // 2) CLAMP position so the (scaled) bg stays fully inside the viewport.
    // CENTRE the 768×432 design frame on a bigger window (panels were hugging the top-left), then clamp.
    let dx = sc === 1 ? Math.round((W - 768) / 2) : 0, dy = sc === 1 ? Math.round((H - 432) / 2) : 0;
    const L = bgX * sc, R = (bgX + bgW) * sc, T = bgY * sc, B = (bgY + bgH) * sc;
    if (R + dx > W - m) dx = (W - m) - R;   // overflow right → shift left
    if (L + dx < m) dx = m - L;             // never past the left edge
    if (B + dy > H - m) dy = (H - m) - B;   // overflow bottom → shift up
    if (T + dy < m) dy = m - T;             // never past the top edge
    container.setPosition(dx, dy);
  }

  _openSettings() {
    if (this._dlg) return;
    this.scene.launch('Options', { caller: 'Overworld', mods: this.mods, im: null });
    this.scene.pause();
  }
}
