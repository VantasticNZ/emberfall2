// =============================================================================
// WORLD MAP — the single world-coordinate data the OverworldScene streams
// (WORLD-STRUCTURE-DESIGN Pillar 1). PRODUCTION-SHAPED but, in Phase 1, an
// EMPTY-but-WORKING test surface: a real RESIDENT-art grass ground + a deterministic
// scatter of real resident props + test pickup orbs, so the seamless shell + the
// SaveManager round-trip are provable. REAL region content slots in here per-region
// in Phase 2+ (each area authored as world-coord chunk descriptors); this stub is
// the contract those will satisfy. Nothing here imports a real region.
// =============================================================================

import { WORLD } from './world.js';
import { normalizeRoom, ROOM_RULES } from './roomRules.js';
import { buildRoute, distToSeg as _distToSeg } from './routeBuilder.js';   // the ONE route channel builder (WORLD-SCALE-SPEC §4; EAST-ROAD-SPEC)
import { OPAQUE_BOUNDS } from './opaqueBounds.js';
import { PROPS } from './assets.js';
import { MARSH } from './marsh.js';
import { PEAKS } from './peaks.js';

export const TILE = 32;
export const CHUNK = 32;                       // tiles per chunk side
export const CHUNK_PX = CHUNK * TILE;          // 1024 px
export const WORLD_CHUNKS = 20;                // 20×20 chunks (WORLD-BLUEPRINT decision B: enlarged 16→20…
export const WORLD_PX = WORLD_CHUNKS * CHUNK_PX; // …= 20480 px / 640 tiles, so regions radiate SYMMETRICALLY from a centred hub)

// =============================================================================
// REGIONS — settlements/areas placed at WORLD-COORD offsets (Phase 2 migration).
// A region is a cohesive unit (buildings + cast + chests) loaded as one when the
// player enters its bounds; the terrain/green-belt still streams per-chunk. The
// data is the EXISTING discrete-region data, re-expressed in world-coords (offset
// by the region origin) — same canonical ids, same cast, same quests. Greenhollow
// sits at the CENTRE of the world (WORLD-BLUEPRINT decision B), ringed by green belt,
// so the other regions radiate out symmetrically (no NW bias).
// =============================================================================
// WORLD-BLUEPRINT decision B (re-centre): Greenhollow at chunk (9,9) = tile (288,288) of
// the 20×20 world → its centre ~(314,308) ≈ world centre (320,320), so Marsh(W)/Peaks(N)/
// Coast(E)/Emberwood(S)/Spire(far-N) radiate with even room. Was chunk (5,5) (NW-biased).
// Everything below (Marsh, Belt) is RELATIVE to this origin, so they shift as one coherent
// move. The +4-chunk (+4096px) shift is migrated for old saves (SaveManager v2→v3).
const GH_ORIGIN = { x: 9 * CHUNK_PX, y: 9 * CHUNK_PX };   // world px of Greenhollow tile (0,0) — CENTRED
const gx = (tx) => GH_ORIGIN.x + tx * TILE;
const gy = (ty) => GH_ORIGIN.y + ty * TILE;

export const GREENHOLLOW = {
  key: 'Greenhollow',
  origin: GH_ORIGIN,
  // world-rect bounds (+ a load margin handled by the scene)
  bounds: { x: GH_ORIGIN.x, y: GH_ORIGIN.y, w: WORLD.widthTiles * TILE, h: WORLD.heightTiles * TILE },
  safeZone: true,
  player: { x: gx(WORLD.player.tx), y: gy(WORLD.player.ty) },        // world spawn inside the village
  // buildings/props/depth-band → world-coords (keep key/solid/tint/scale; convert tx,ty→x,y)
  props: WORLD.props.map((p) => ({ ...p, x: gx(p.tx), y: gy(p.ty) })),
  // cast → world-coords. Schedule tiles become ABSOLUTE WORLD TILES (origin-tile +
  // local) so NpcLife (which does `tx*TILE`) targets the right world spot UNMODIFIED.
  npcs: WORLD.npcs.map((n) => ({
    ...n, x: gx(n.tx), y: gy(n.ty),
    schedule: (n.schedule || []).map((s) => ({ ...s, tx: s.tx + GH_ORIGIN.x / TILE, ty: s.ty + GH_ORIGIN.y / TILE })),
  })),
  chests: (WORLD.chests || []).map((c) => ({ ...c, x: gx(c.tx), y: gy(c.ty) })),
  // M4 — THE BOARDED CAVE (lantern → cave_lore, the ending-A seed): the `prop_cliff_face` cave-mouth
  // stand-in read as a MISPLACED CLIFF amid the GH homes (Van round 3), and it's a large solid prop with no
  // clean reachable spot in town. REMOVED from Greenhollow — DEFERRED: re-home it as a proper boarded-cave
  // entrance in the WILDS (a Marsh/Peaks cliff), where a cave-mouth belongs (DEFERRED.md). GH's residential
  // area carries no out-of-place cliff. (cave_lore is a story/ending seed, not a traversal key — no soft-lock.)
  interactables: [
    // The town's ENTERABLE BUILDINGS (forge/store/chapel/tavern/cottages) carry their door ON the building
    // prop (`door:'<interior>'` in world.js) → the DOOR-SYSTEM carves an inset doorway you walk INTO; no
    // separate door interactable here. Only the CAVE / generator entrances (terrain, no building) remain —
    // rendered as a rock cave-mouth MARKER (not a floating door).
    // The CAVE-MOUTH is relocated OUT of the village streets to the NORTH wilds edge (a cave in the hills
    // above town), reading as a cave entrance against the treeline — NOT a rock dumped in the plaza. The
    // two GENERATED dungeon/cave dev-warps are REMOVED from Greenhollow entirely (they belong in the wilds,
    // not the starting town — DEFERRED: re-home them at a Peaks/Marsh cliff). GH's streets carry no dungeon rocks.
    { via: 'door', key: 'prop_door', marker: 'prop_cave_open', solid: false, x: gx(37) + TILE / 2, y: gy(4) + TILE / 2, to: 'cave_f1', prompt: 'Enter the cave' },
    // The old WORLD-LAYOUT notice-board is RETIRED, and its last orphan (the Mirage Oasis fast-travel
    // door floating on the south meadow) is now REMOVED — there must be ZERO free-standing doors on open
    // ground (the no-floating-doors gate). Oasis returns when it gets a desert region (DEFERRED M3).
  ],
  // Phase-3 ART (restore discrete-v3 gold standard on the overworld; RESIDENT atlas):
  widthTiles: WORLD.widthTiles, heightTiles: WORLD.heightTiles,
  originTile: { x: GH_ORIGIN.x / TILE, y: GH_ORIGIN.y / TILE },
  terrain: WORLD.terrain,                       // autotile patches (gravel plaza/road/dirt lanes/soil) — local tiles
  decalLayers: [WORLD.dirt, WORLD.decals, WORLD.ferns],   // lived-in scatter (dirt patches, tufts/flowers, ferns)
  pond: WORLD.pond,                             // the SW brook (banked pool) — local tiles
  m2: WORLD.m2,                                 // M2 physical-chore sites (LOCAL tiles; scene offsets by origin)
  m3: WORLD.m3,                                 // M3 the dropped purse (physical pickup starts the choice)
  workSpots: WORLD.workSpots,                   // CHORES-SPEC: the anvil, the chopping block, the brook
};

// ---- ASHEN MARSH — the low wet basin, placed WEST of Greenhollow (geography §2.1a).
// Its EAST edge sits ~10 tiles west of Greenhollow's WEST edge = the green→bog belt.
// Combat is LIVE here (NOT a safe zone); Mirefen around Elder Yssa is a no-aggro hub.
const M_W = MARSH.widthTiles, M_H = MARSH.heightTiles;
// WORLD-SCALE phase 1 (docs/WORLD-SCALE-SPEC.md): the West Belt is a real route now, BELT_W tiles of journey between the
// Marsh's east edge and Greenhollow's west edge (was 10 tiles = about one second of running).
export const BELT_W = 64;
const MARSH_ORIGIN = { x: (GH_ORIGIN.x / TILE - BELT_W - M_W) * TILE, y: GH_ORIGIN.y + 5 * TILE };  // east edge BELT_W tiles W of Greenhollow
const mx = (tx) => MARSH_ORIGIN.x + tx * TILE;
const my = (ty) => MARSH_ORIGIN.y + ty * TILE;
const MARSH_OT = { x: MARSH_ORIGIN.x / TILE, y: MARSH_ORIGIN.y / TILE };
export const BOG_TINT = MARSH.tint.ground;   // 0x5a6357 — the eerie murky grey-teal bog ground colour
// The GROUND is a MULTIPLY tint over grass (avg rgb 70,130,50): BOG_TINT itself took it to (25,50,17) = a black void
// (Van-facing: the Marsh read as unlit at midday). This multiplier lands a murky olive-grey (~59,81,44): clearly
// bog, clearly darker than Greenhollow, still legible ground. (BUILD-RULES A7: a tint is a MULTIPLIER, not a colour.)
export const BOG_GROUND_MUL = 0xd8a0e0;

export const ASHEN_MARSH = {
  key: 'Marsh',
  origin: MARSH_ORIGIN,
  bounds: { x: MARSH_ORIGIN.x, y: MARSH_ORIGIN.y, w: M_W * TILE, h: M_H * TILE },
  safeZone: false,                              // COMBAT LIVE
  bog: true,
  player: { x: mx(MARSH.player.tx), y: my(MARSH.player.ty) },
  props: [
    ...MARSH.props.map((p) => ({ ...p, x: mx(p.tx), y: my(p.ty), tint: MARSH.tint.tree && /tree/.test(p.key) ? MARSH.tint.tree : p.tint })),
    // OVERWORLD TOWN-SITE signposts — name each settlement at its world position (the full town is the
    // enterable area at this spot). FLAG: a town SILHOUETTE (buildings/walls on the overworld) is deferred
    // dressing. Non-solid readable signs (no collision issue; the door tile stays walkable).
    { key: 'prop_sign', x: mx(6) + TILE / 2, y: my(13) + TILE / 2, solid: true, tint: 0x9a8f6a, text: 'MIREFEN — the bog-town. Elder Yssa keeps the moot-hall.' },
    { key: 'prop_sign', x: mx(10) + TILE / 2, y: my(4) + TILE / 2, solid: true, tint: 0x9a8f6a, text: 'THE LOST CEMETERY — they buried the drowned here.' },
    { key: 'prop_sign', x: mx(34) + TILE / 2, y: my(20) + TILE / 2, solid: true, tint: 0x9a8f6a, text: 'FENWICK — a marsh-edge village.' },
    // ── MIREFEN, INLINE (seamless option B) — the bog-town's buildings placed AS overworld terrain in the
    //    Marsh's west (Van's map position); you walk THROUGH its streets with NO door/transition. Solid
    //    (the bog between is the walkable street). Yssa's hut is a building INTERIOR (its door stays).
    { key: 'prop_house_b', x: mx(3) + TILE / 2, y: my(9) + TILE / 2, solid: true, tint: 0x78816c, dy: -6 },
    { key: 'prop_house_paneled', x: mx(9) + TILE / 2, y: my(9) + TILE / 2, solid: true, tint: 0x6e7860, dy: -6 },
    { key: 'prop_house_a', x: mx(15) + TILE / 2, y: my(9) + TILE / 2, solid: true, tint: 0x747c68, dy: -8 },
    { key: 'prop_house_b', x: mx(3) + TILE / 2, y: my(15) + TILE / 2, solid: true, tint: 0x76806a, dy: -6 },
    { key: 'prop_house_b', x: mx(15) + TILE / 2, y: my(15) + TILE / 2, solid: true, tint: 0x6c7458, dy: -6 },
    { key: 'prop_house_a', x: mx(3) + TILE / 2, y: my(20) + TILE / 2, solid: true, tint: 0x727a66, dy: -8 },
    { key: 'prop_house_b', x: mx(9) + TILE / 2, y: my(20) + TILE / 2, solid: true, tint: 0x788066, dy: -6 },
    { key: 'prop_house_paneled', x: mx(15) + TILE / 2, y: my(20) + TILE / 2, solid: true, tint: 0x707860, dy: -6 },
    { key: 'prop_barrel', x: mx(7) + TILE / 2, y: my(16) + TILE / 2, solid: true, tint: 0x8a7a6a },
    { key: 'prop_sign', x: mx(9) + TILE / 2, y: my(11) + TILE / 2, solid: true, tint: 0x9a8f6a, text: 'MIREFEN — walk her muddy streets; the moot-hall stands at the square. Elder Yssa keeps the fire.' },
    // RPG-FEEL §E — DENSITY-WITH-PURPOSE + SOFT GUIDANCE on the GH→Mirefen approach: a waystone landmark
    // (east) funnels the eye toward the town; reed clumps + a dead snag texture the bog (no dead space).
    { key: 'prop_sign', x: mx(30) + TILE / 2, y: my(15) + TILE / 2, solid: true, tint: 0x9a8f6a, text: '← MIREFEN, the bog-town. Keep to the reeds; the black water is deep.' },
    { key: 'prop_tree_pine', x: mx(26) + TILE / 2, y: my(12) + TILE / 2, solid: true, tint: 0x5b6358 },
    { key: 'prop_bush', x: mx(28) + TILE / 2, y: my(18) + TILE / 2, solid: false, scale: 0.7, tint: 0x6b7560 },
    { key: 'prop_bush', x: mx(22) + TILE / 2, y: my(16) + TILE / 2, solid: false, scale: 0.7, tint: 0x6b7560 },
    // SEE-IT-BEFORE (pillar 2) + legible: a strongbox on a reed-islet ACROSS the black water — visible,
    // not yet reachable; the sign teaches the DASH (backtrack reward once the dash-leap ability lands).
    { key: 'prop_bush', x: mx(24) + TILE / 2, y: my(8) + TILE / 2, solid: false, scale: 0.8, tint: 0x6b7560 },   // the islet reeds
    { key: 'prop_sign', x: mx(15) + TILE / 2, y: my(8) + TILE / 2, solid: true, tint: 0x9a8f6a, text: 'A strongbox on a reed-islet, across the black water — too far to step. A running DASH could clear the gap. (Mark it; come back.)' },
  ],
  npcs: [
    ...MARSH.npcs.map((n) => ({
      ...n, x: mx(n.tx), y: my(n.ty),
      schedule: (n.schedule || []).map((s) => ({ ...s, tx: s.tx + MARSH_OT.x, ty: s.ty + MARSH_OT.y })),
    })),
    // MIREFEN townsfolk — INLINE in the streets (no enter-scene). MARSH ROLE PALETTE (SPEC-NPCS §1):
    // herb-wife (forage), fisher (net loop), mire-folk (slow stroll), a bog-trader (keeper) — NO guards
    // (the bog is lawless). Schedules use ABSOLUTE world tiles (MARSH_OT + local) so NpcLife retargets them;
    // topics weave the cast together (Yssa/Hagga/the black water). Built on the frozen NpcLife/dialog/shop.
    { name: 'Marsh-wife Bett', x: mx(6) + TILE / 2, y: my(12) + TILE / 2, facing: 'down', speed: 40, expression: 'neutral', parts: ['body_fem_brown', 'head_fem_brown', 'brows_chestnut', 'cut_pixie_dark_brown', 'ward_tee_sky_fem', 'ward_overalls_brown_fem', 'ward_boots_leather_fem'],
      greeting: ["Mind the black water, love — it looks like good ground right up till it isn't.", "Fenwort by the fringe, bog-cotton by the pools. I forage what the mire'll give."],
      topics: [
        { q: 'The marsh', a: [`"Folk call it Ashen now. Weren't always. Something soured the water long back — Elder Yssa knows more than she'll say."`] },
        { q: 'Foraging', a: [`"Fenwort for a fever, bog-cotton for a bleed, sundew for a sour stomach. The mire heals near as much as it drowns."`] },
        { q: 'Hagga', a: [`"The witch across the water? Folk fear her. I don't. She fled something — she didn't bring it."`] },
      ],
      schedule: [{ phase: 'dawn', tx: MARSH_OT.x + 5, ty: MARSH_OT.y + 11, do: 'tend' }, { phase: 'day', tx: MARSH_OT.x + 6, ty: MARSH_OT.y + 12, do: 'tend' }, { phase: 'dusk', tx: MARSH_OT.x + 8, ty: MARSH_OT.y + 14, do: 'chat' }, { phase: 'night', tx: MARSH_OT.x + 5, ty: MARSH_OT.y + 16, do: 'sleep' }] },
    { name: 'Fisher Coll', x: mx(12) + TILE / 2, y: my(12) + TILE / 2, facing: 'down', speed: 40, expression: 'neutral', parts: ['body_deep', 'head_deep', 'brows_chestnut', 'cut_buzzcut_dark_brown', 'ward_tee_ochre', 'ward_shorts_tan', 'ward_boots_black'],
      greeting: ["*hauling a dripping net* Eels, mostly. And things that ain't eels. You learn not to look too close.", "Tide's no tide out here — the water just sulks and waits."],
      topics: [
        { q: 'The fishing', a: [`"Eel and bog-carp keep Mirefen fed. The net brings up odd things some nights — bones, mostly. Best thrown back."`] },
        { q: 'The shrine', a: [`"The Sunken Shrine? Drowned-guardian country. I keep my nets this side of the black water and I keep my skin."`] },
      ],
      schedule: [{ phase: 'dawn', tx: MARSH_OT.x + 13, ty: MARSH_OT.y + 11, do: 'tend' }, { phase: 'day', tx: MARSH_OT.x + 12, ty: MARSH_OT.y + 12, do: 'tend' }, { phase: 'dusk', tx: MARSH_OT.x + 11, ty: MARSH_OT.y + 14, do: 'chat' }, { phase: 'night', tx: MARSH_OT.x + 13, ty: MARSH_OT.y + 16, do: 'sleep' }] },
    { name: 'Reed-boy Tam', x: mx(7) + TILE / 2, y: my(18) + TILE / 2, facing: 'down', speed: 60, scale: 0.95, kid: true, protected: true, expression: 'happy', parts: ['child_body_blue', 'child_head', 'child_hair_ginger'],   // L1: clothed child + seated child hair
      greeting: ["Bet you can't skip a stone all the way to the witch's hut! ...Don't, though. Mum says don't.", "I caught a frog THIS big. It got away. It always gets away."] },
    // MIRE-FOLK — a slow bog-stroller (the spec's 'mire-folk: slow stroll').
    { name: 'Old Sedge', x: mx(11) + TILE / 2, y: my(16) + TILE / 2, facing: 'down', speed: 28, expression: 'neutral', parts: ['body_ivory', 'head_old_ivory', 'brows_chestnut', 'cut_long_white', 'beard_gray', 'shirt_maroon', 'ward_cardigan_heather', 'pants_brown', 'shoes_brown', 'ward_glasses'],
      greeting: ["*moves like the bog itself — slow, in no hurry for anyone* ...Outsider. The mire don't like being hurried. Nor do I."],
      topics: [
        { q: 'Mirefen', a: [`"Stilts and mud and good neighbours. We keep to ourselves and the bog keeps to itself, mostly. Mostly."`] },
        { q: 'The Lost Cemetery', a: [`"North, where the ground gives up pretending. They buried the drowned there. Don't go at night. ...Don't go."`] },
      ],
      schedule: [{ phase: 'dawn', tx: MARSH_OT.x + 10, ty: MARSH_OT.y + 16, do: 'idle' }, { phase: 'day', tx: MARSH_OT.x + 12, ty: MARSH_OT.y + 17, do: 'chat' }, { phase: 'dusk', tx: MARSH_OT.x + 11, ty: MARSH_OT.y + 18, do: 'idle' }, { phase: 'night', tx: MARSH_OT.x + 10, ty: MARSH_OT.y + 19, do: 'sleep' }] },
    // BOG-TRADER — the keeper (the frozen shop system; mirefen_trader stock). Posted at the square (no schedule).
    { name: 'Trader Pell', x: mx(8) + TILE / 2, y: my(11) + TILE / 2, facing: 'down', speed: 0, expression: 'neutral', parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_ginger', 'ward_btn_linen', 'ward_suspenders', 'pants_brown', 'shoes_brown'], shop: 'mirefen_trader',
      greeting: ['"Oil for your lantern, a draught for your hurts, stew to line your belly. The bog gives little; I sell the rest."'],
      topics: [
        { q: 'Your wares', a: [`"Lantern oil — you'll WANT that, deeper in. Bog-iron, fresh eel, marsh stew. And a blessed charm, if your heart's clean enough to carry it."`] },
        { q: 'The road east', a: [`"Back to Greenhollow? Keep to the dry ridge through the West Belt. The bog drinks the careless, friend."`] },
      ] },
  ],
  chests: [
    // the SEE-IT-BEFORE reward — a reed-islet strongbox across the east pool (dash-reach later)
    { id: 'marsh_islet_cache', x: mx(24) + TILE / 2, y: my(9) + TILE / 2, gold: 30 },
  ],
  // SEAMLESS OVERWORLD (Van option B) — Mirefen is now INLINE terrain (walk through its streets, no door);
  // only Yssa's HUT (a building interior) + the DUNGEONS (Shrine) + the not-yet-converted villages stay as
  // enter-scenes. Mirefen's enter-door is REMOVED (gate #19). Cemetery/Fenwick doors are DEFERRED.
  // No floating prop_doors on open terrain — Yssa's hut is a building entrance (the moot-hall's own door,
  // no sprite); the Shrine reads as a ruin/cave-mouth (marker); the not-yet-inline villages read as a
  // signpost waypost (marker), not a door. (no-floating-doors gate.)
  interactables: [
    { via: 'door', key: 'prop_door', solid: false, x: mx(9) + TILE / 2, y: my(13) + TILE / 2, to: 'mirefen_hut', prompt: "Enter Yssa's hut" },
    { via: 'door', key: 'prop_door', marker: 'prop_cave_open', tint: 0x8fa6a2, scale: 0.8, solid: false, x: mx(36) + TILE / 2, y: my(23) + TILE / 2, to: 'dgn_shrine', prompt: 'The Sunken Shrine' },   // across the black water from Hagga's (it sat under a Mirefen house front at 4,8)
    { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: mx(9) + TILE / 2, y: my(4) + TILE / 2, to: 'lost_cemetery', prompt: 'The Lost Cemetery' },
    { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: mx(35) + TILE / 2, y: my(20) + TILE / 2, to: 'vil_fenwick', prompt: 'Fenwick' },
  ],
  // COMBAT — enemy placements at ABSOLUTE WORLD TILES so EnemyController.spawn (tx*TILE)
  // lands them in world-coords; stable placeId per placement for kill-deltas.
  combat: {
    enabled: true,
    enemies: MARSH.enemies.map((e) => ({ id: e.id, tx: e.tx + MARSH_OT.x, ty: e.ty + MARSH_OT.y, placeId: `marsh_${e.id}_${e.tx}_${e.ty}` })),
    safe: { x: mx(9), y: my(14), r: 9 * TILE },   // Mirefen INLINE town = a no-aggro hub (its streets are safe)
    bossSpawn: { tx: MARSH.bossSpawn.tx + MARSH_OT.x, ty: MARSH.bossSpawn.ty + MARSH_OT.y },
    spawn: { x: mx(MARSH.combatSpawn.tx), y: my(MARSH.combatSpawn.ty) },
  },
  shrine: MARSH.shrine ? { x: mx(MARSH.shrine.tx), y: my(MARSH.shrine.ty), name: MARSH.shrine.name } : null,
  pools: (MARSH.pools || []).map((p) => ({ ...p })),     // local tiles (offset at render)
  decalLayers: [MARSH.mud, MARSH.decals],
  waterTint: MARSH.tint.water, decalTint: MARSH.tint.decal,
  bogTint: BOG_TINT,
};

// ============================================================================
// WEST BELT — the Greenhollow→Marsh terrain-CHANNELLED ROUTE (§2.1b; replaces the
// open-field chunkContent scatter that VIOLATED the no-open-expanse gate). A winding
// LANE walled by treelines + bush undergrowth + water carves the 10×34-tile corridor
// into a route the player FLOWS along (never an open meadow). It FORKS at a junction:
// a NORTH scenic branch (skirts a pond, past a see-but-can't-reach island cache =
// §2.5 tease→payoff, gated on a future water-crossing tool [ENGINE]) and a SOUTH
// direct branch (toward the Mirefen hub); a short SPUR hides a reachable cache
// (reward-for-looking). Safe travel corridor — combat stays in Marsh (no enemies, the
// odd path-side traveller allowed). Everything off the lane is SOLID = real channels.
// FLAG: no rock/cliff prop exists → channelling uses treelines + bush walls + water;
// true verticality (ledges/cliffs) is [ENGINE], deferred. A proper autotiled trail
// surface traces the lane (dirt feathered into grass = Gate D).
// ============================================================================
const BELT_ORIGIN = { x: ASHEN_MARSH.bounds.x + ASHEN_MARSH.bounds.w, y: ASHEN_MARSH.bounds.y }; // (4800, 5280) — Marsh east edge → GH west edge
const BW = BELT_W, BH = 34;
const blx = (tx) => BELT_ORIGIN.x + tx * TILE, bly = (ty) => BELT_ORIGIN.y + ty * TILE;
const BELT_OT = { x: BELT_ORIGIN.x / TILE, y: BELT_ORIGIN.y / TILE };

// THE ROUTE (WORLD-SCALE-SPEC §4 anatomy), belt-local tiles: x 0 = the Marsh edge … 63 = the Greenhollow edge.
//  · TRUNK from the GH west trailhead to the fork.
//  · RIDGE (north lane): the dry ridge; shorter, through the old TOLL GATE (the first push-block puzzle, taught in a
//    safe little yard); passes the hedge gap (secret) and overlooks the pond island (tease, hookshot).
//  · LOW ROAD (south lane): the main road, longer and always open; the REST SPOT clearing (campfire), the hollow-log
//    cache spur (secret), the old mill track (false trail, ends at a washed-out bridge), the reed islet (tease, grapple).
//  · DROP: a one-way ledge from the ridge down to the rest spot (the shortcut; you cannot climb back up).
//  The two lanes meet the Marsh at its two east openings (y 11.3 north, y 18.2 south), unchanged.
const _TRUNK = [[63, 13], [60, 13.2], [57, 13.8], [54, 14.5]];
const _RIDGE = [[54, 14.5], [52, 11], [49, 8.5], [45, 8], [41, 8], [37, 8], [33, 8], [29, 8.5], [25, 9], [20, 9.5], [15, 10], [10, 10.5], [5, 11], [0, 11.3]];
const _LOW = [[54, 14.5], [53, 18], [50, 21], [46, 23], [41, 24], [36, 23.5], [33, 22], [28, 22.5], [24, 24], [20, 25.5], [16, 25], [12, 23], [8, 20.5], [4, 19], [0, 18.2]];
const _DROP = [[31, 9], [31.5, 12], [32, 15], [32.5, 18]];                  // ridge -> rest spot (one-way ledge at y 13)
const _HEDGE = [[40, 5], [40, 3.2], [42.5, 2.4], [44, 2.4]];                // secret: the hedge gap to the fishing bank
const _LOGSPUR = [[18, 25.4], [18.3, 28.5], [18.5, 30.3]];                  // secret: the hollow-log cache
const _MILL = [[44, 23.4], [44.5, 27], [45, 30]];                           // false trail: the old mill track
const _LANES = [_TRUNK, _RIDGE, _LOW, _DROP, _HEDGE, _LOGSPUR, _MILL];
const _OPEN = [[37, 5, 6, 6], [30, 18, 6, 5]];                              // walkable yards: the toll-gate yard, the rest clearing
const _POND = { tx: 6, ty: 3, w: 5, h: 4 };           // the scenic pond (north-west): the island chest tease
const _FISH = { tx: 45, ty: 1, w: 6, h: 3 };          // the fishing pond behind the hedge gap
const _REED = { tx: 3, ty: 25, w: 5, h: 5 };          // the reedy pool (south-west): the reed islet tease
const _STREAM = { tx: 38, ty: 31, w: 14, h: 2 };      // the stream that washed the mill bridge out
const _BELT_POOLS = [_POND, _FISH, _REED, _STREAM];
const LANE_R = 1.18;                                   // lane half-width in tiles (~2.3-tile walkable channel)
// the ONE-WAY LEDGE on the drop (belt-local): hop DOWN (south) onto the rest spot; it blocks you going up.
export const BELT_LEDGES = [{ tx: 30, ty: 13, w: 4 }];
// THE TOLL GATE (the first push-block puzzle; Puzzle system, WORLD-SCALE-SPEC §5): the boulder onto the weight-plate
// in the yard's corner lifts the gate across the ridge. Taught safe: everything is in view at once.
export const BELT_PUZZLES = [{ id: 'belt_tollgate', pieces: [
  { id: 'belt_toll_block', type: 'block', tx: 40, ty: 8 },
  { id: 'belt_toll_plate', type: 'plate', tx: 38, ty: 6, heavy: true },
  { id: 'belt_toll_gate', type: 'gate', tx: 36, ty: 7, h: 3, opens: { all: ['belt_toll_plate'] }, latch: true },
] }];

// the channel: lanes walkable, everything else solid and dressed (src/data/routeBuilder.js; identical output to the
// hand-rolled version it replaced, checked prop for prop, collider for collider)
const _BELT_ROUTE = buildRoute({ origin: BELT_ORIGIN, W: BW, H: BH, TILE, lanes: _LANES, main: [_TRUNK, _RIDGE, _LOW, _DROP],
  open: _OPEN, pools: _BELT_POOLS, hide: [[40, 5], [18, 26]], laneR: LANE_R,
  biome: (x) => { const bog = x <= 22; return { tree: bog ? 'prop_tree_pine' : 'prop_tree_oak', bushTint: bog ? 0x97a76b : undefined, treeTint: (edge) => (bog ? 0x8d9a6e : (edge ? undefined : 0xa9b89a)) }; } });
function _buildBeltProps() {
  const props = _BELT_ROUTE.props.slice();
  // LANDMARK: the Hanging Oak between the lanes, seen from most of the route (WORLD-SCALE-SPEC §4.7)
  props.push({ key: 'prop_tree_oak', x: blx(33.5), y: bly(15.2), solid: false, scale: 1.9, tint: 0x8a8f7a });
  // waystones: the fork, and the rest spot
  props.push({ key: 'prop_sign', x: blx(55.5), y: bly(15.6), solid: false, text: 'WEST BELT. The ridge road is quicker, if the old toll gate will lift. The low road is longer and always open. Both reach the Ashen Marsh.' });
  props.push({ key: 'prop_sign', x: blx(35.2), y: bly(18.6), solid: false, text: 'THE HALFWAY FIRE. Travellers rest here. The ledge from the ridge drops straight down to it, but nobody has ever climbed back up.' });
  // REST SPOT: the campfire, a bench, a woodpile
  props.push({ key: 'prop_firepit_cold', x: blx(32.5), y: bly(20), solid: true });
  props.push({ key: 'prop_bench', x: blx(30.6), y: bly(19.2), solid: true });
  props.push({ key: 'prop_v_woodpile', x: blx(34.6), y: bly(21.6), solid: true });
  // the TOLL-GATE yard: a broken cart + a crate (the old toll keeper's), a sign that teaches the puzzle
  props.push({ key: 'prop_sign', x: blx(42.4), y: bly(9.6), solid: false, text: 'TOLL. The gate lifts when weight sits on the plate. (The keeper left long ago. His boulder did not.)' });
  props.push({ key: 'prop_crate_broken', x: blx(42.3), y: bly(5.6), solid: true });
  // the FISHING BANK behind the hedge gap (secret): a bench, a dock, a note
  props.push({ key: 'prop_bench', x: blx(42.8), y: bly(1.6), solid: true });
  props.push({ key: 'prop_dock', x: blx(46), y: bly(3.4), solid: false });
  // the HOLLOW-LOG cache (secret): a marker rock + the cache chest (chests below)
  props.push({ key: 'prop_rock_small', x: blx(19.4), y: bly(30.4), solid: true });
  // the OLD MILL TRACK (false trail): ends at the washed-out bridge: stubs, a broken barrel, a sign with the tale
  props.push({ key: 'prop_crate_broken', x: blx(44), y: bly(30.6), solid: true });
  props.push({ key: 'prop_barrel_broken', x: blx(46.4), y: bly(30.4), solid: true });
  props.push({ key: 'prop_sign', x: blx(45.6), y: bly(29.2), solid: false, text: 'MILL BRIDGE. Washed out the spring the river ran red. The miller went west to the marsh and did not come back.' });
  // TEASES (Pillar 2): seen, not reachable yet. The pond island chest (hookshot) and the reed islet chest (grapple).
  props.push({ key: 'prop_chest', x: blx(8.4), y: bly(5), solid: false });
  props.push({ key: 'prop_chest', x: blx(5.4), y: bly(27.4), solid: false });
  props.push({ key: 'prop_rock_small', x: blx(6.6), y: bly(26.6), solid: false });   // the islet's mooring rock (where a grapple would bite)
  return props;
}

function _buildBeltColliders() { return _BELT_ROUTE.colliders; }
function _beltTrailRects() { return _BELT_ROUTE.trail; }
export const WEST_BELT = {
  key: 'Belt',
  origin: BELT_ORIGIN,
  bounds: { x: BELT_ORIGIN.x, y: BELT_ORIGIN.y, w: BW * TILE, h: BH * TILE },
  safeZone: false,                                       // adults meet a few monsters out here (WORLD-SCALE-SPEC §4); childhood spawns none
  route: true,                                           // a CHANNELLED route (not a settlement) — verify.mjs channelled-not-open gate applies
  widthTiles: BW, heightTiles: BH,
  originTile: BELT_OT,
  // worn-dirt TRAIL traced along the lane (autotiler feathers it into grass = Gate D)
  // worn-dirt TRAIL traced along the main lanes (not the secret paths: those stay grass, they are meant to be missed)
  terrain: { patches: [{ set: 'dirt', rects: _beltTrailRects() }] },
  props: _buildBeltProps(),
  colliders: _buildBeltColliders(),                       // invisible tile-colliders = the channel walls
  pools: _BELT_POOLS,
  waterTint: 0x6f86a0, decalTint: null,
  decalLayers: [
    { seed: 0x10ad, count: 180, pool: ['decal_tuft', 'decal_grass_lush', 'decal_clover', 'decal_fern', 'decal_flower_white'] }, // lush foliage dressing
    { seed: 0x20ad, count: 70, pool: ['decal_fern', 'decal_grass_tall', 'decal_dirt_patch'] },                                  // reedy/muddy toward the bog
  ],
  // REACHABLE secret (reward-for-looking): a cache hidden at the end of the south spur
  // SECRETS (reward-for-looking): the hollow-log cache behind a pale bush off the low road; a small tin at the end of the
  // mill track (the false trail pays a little); the fishing bank behind the hedge gap.
  chests: [
    { id: 'belt_cache', x: blx(18.5), y: bly(29.8), gold: 30, line: 'Behind the pale bush, in a hollow log: a traveller\'s forgotten cache. Thirty gold.' },
    { id: 'belt_mill_tin', x: blx(44.8), y: bly(29.4), gold: 5, line: 'A rusted tin by the washed-out bridge: five coins and a button. Somebody\'s savings, once.' },
    { id: 'belt_fish_cache', x: blx(44.4), y: bly(1.4), gold: 15, line: 'Under the fishing bench, wrapped in oilcloth: fifteen gold and a hand-tied fly.' },
  ],
  // WORLD-SCALE-SPEC §4: what this route claims to have. verify ROUTE-ANATOMY checks each claim against the data.
  anatomy: { lanes: ['ridge', 'low road'], puzzles: ['belt_tollgate'], secrets: ['belt_cache', 'belt_fish_cache'],
    falseTrail: 'belt_mill_tin', teases: ['belt_pond_island', 'belt_reed_islet'], rest: 'prop_firepit_cold', shortcut: 'ledge', landmark: 'the Hanging Oak' },
  // ENCOUNTERS (WORLD-SCALE-SPEC §4: 2-4 visible, a safe rest spot). All on the WEST half: the first steps out of
  // Greenhollow are calm, the bog side bites. Each lane gets its own threat: the long low road an adder and a bat
  // swarm by the reeds, the quick ridge (behind the toll puzzle) a watcher at its bog end. The rest clearing is safe.
  combat: {
    enabled: true,
    enemies: [
      { id: 'charger', name: 'Grass Adder', tx: BELT_OT.x + 22, ty: BELT_OT.y + 24, placeId: 'belt_adder' },
      { id: 'swarm', name: 'Hollow Bats', tx: BELT_OT.x + 10, ty: BELT_OT.y + 21, placeId: 'belt_bats' },
      { id: 'ranged', name: 'Bog Watcher', tx: BELT_OT.x + 12, ty: BELT_OT.y + 10, placeId: 'belt_watcher' },
    ],
    safe: { x: blx(33), y: bly(20.5), r: 4.5 * TILE },     // the rest clearing (fire, bench, woodpile): no aggro
    spawn: { x: blx(58.5), y: bly(13.5) },                 // fall here -> wake at the trailhead by Joss
  },
  // the route's puzzle + its one-way ledge (WORLD-SCALE-SPEC §5)
  puzzles: BELT_PUZZLES,
  ledges: BELT_LEDGES,
  // the odd path-side TRAVELLER (safe spot near the GH trailhead — never in monster territory)
  npcs: [{
    name: 'Joss', x: blx(61), y: bly(11.8), facing: 'left', speed: 0, expression: 'neutral',
    parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'shirt_leather', 'pants_brown', 'shoes_brown'],
    greeting: [
      'Off to the marsh? It\'s a fair walk. The road forks just ahead.',
      'The ridge is quicker, if you can shift the old toll gate. The low road is long but it always goes through.',
      'There\'s a chest out on the north pond I\'ve never reached. Some day, with the right trick…',
    ],
  }],
};

// ============================================================================
// SUNDERED PEAKS — the N region (WORLD-BLUEPRINT §1: reserved x278–353 y206–278).
// Built into x288–348 / y218–278 (60×60): W edge aligned to Greenhollow's, S edge at
// y278 = the foothill-route mouth (the FOOTHILL_ROUTE bridges y278→GH.N y288). A
// mountain BOWL — perimeter + internal CLIFF WALLS (real eliza-terrain cliff_face/rock
// crops, OGA-BY) frame a terraced stone TOWN (a no-aggro hub), the looming CINDER KEEP
// (N — the grapple + shard_2 GRANT, per gating.js), the riven CLEFT ("Sundered") with a
// keep-road pass, a high-pass tarn, scree slopes with LIVE adult combat, and a
// grapple-ledge cache. Mood = a cold stone GROUND TINT (green→stone bleeds across the
// foothill seam) + alpine pines. FLAG (omitted, NOT faked per HARD RULE 9): a proper
// SNOW-cap autotile, a true terraced-stone-town building set, and the gated Spire
// ascent (N) — each wants a targeted art pass before it ships.
// ============================================================================
const PK_W = 60, PK_H = 60;
const PEAKS_ORIGIN = { x: GH_ORIGIN.x, y: (GH_ORIGIN.y / TILE - 10 - PK_H) * TILE }; // S edge (tile 278) = 10 tiles N of GH (the foothill band)
const pkx = (tx) => PEAKS_ORIGIN.x + tx * TILE, pky = (ty) => PEAKS_ORIGIN.y + ty * TILE;
const PEAKS_OT = { x: PEAKS_ORIGIN.x / TILE, y: PEAKS_ORIGIN.y / TILE };
export const STONE_TINT = 0x9ea4b4;   // the cold mountain ground colour (PEAKS.tint.ground)

// cliff WALLS (local tiles [x,y,w,h]) — perimeter ring (S split for the foothill mouth
// at x15..45) + the riven-cleft shoulders (a keep-road pass at x27..33) + work ridges.
// Off-wall is an OPEN walkable bowl — Peaks is a settlement (not a route:true corridor),
// so the open-block gate doesn't apply; the plaza reads as a town, framed by cliffs.
const PK_WALLS = [
  [0, 0, PK_W, 2], [0, 0, 2, PK_H], [PK_W - 2, 0, 2, PK_H],     // N / W / E ring
  [0, PK_H - 2, 15, 2], [45, PK_H - 2, 15, 2],                  // S ring (gap x15..45 = foothill mouth)
  // the riven CLEFT is a FULL cross-wall (W-perimeter→pass and pass→E-perimeter), so the ONLY
  // way from the town (S) up to Cinder Keep (N) is the keep-road through the pass (x27..33). No
  // dashing up the open sides to bypass the path. (was two short shoulders that left the W/E
  // flanks of the upper bowl open — the walk-up-the-sides bug.)
  [2, 14, 25, 9], [33, 14, 25, 9],                            // cleft cross-wall — pass gap x27..33
  [44, 30, 8, 3], [8, 31, 6, 3],                              // quarry / work ridges flanking the town
];
const _pkInWall = (tx, ty) => PK_WALLS.some((w) => tx >= w[0] && tx < w[0] + w[2] && ty >= w[1] && ty < w[1] + w[3]);
const PK_TOWN = { cx: 30, cy: 38 };     // plaza centre (the no-aggro hub)
const PK_KEEP = { tx: 30, ty: 7 };      // Cinder Keep (grapple + shard_2 grant point)
const PK_RECORDS = { tx: 24, ty: 35 };  // the Order's records (SP-lore set-piece)
const PK_TARN = { tx: 6, ty: 7, w: 4, h: 3 };   // high-pass tarn (NW)

function _buildPeaksColliders() {
  const rects = [];
  for (let y = 0; y < PK_H; y++) for (let x = 0; x < PK_W; x++) {
    if (_pkInWall(x, y)) rects.push({ x: pkx(x) + TILE / 2, y: pky(y) + TILE / 2, w: TILE, h: TILE });
  }
  return rects;
}
function _buildPeaksProps() {
  const props = [];
  let seed = 0x9eed01 >>> 0; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // (Cliffs are no longer scattered single props — they render as a CONTINUOUS face via
  //  R.cliffWalls + the scene cliff RenderTexture, QUALITY-SPEC C1.)
  // SCREE / BOULDERS + alpine PINES strewn across the rock bowl (density to the wild band +
  // cover for combat), avoiding the walls, the plaza, the keep-road pass and the foothill
  // mouth. On a step-2 grid (denser than before) so screens hit the wild density band.
  for (let y = 4; y < PK_H - 3; y += 2) for (let x = 4; x < PK_W - 3; x += 2) {
    if (_pkInWall(x, y)) continue;
    if (Math.hypot(x - PK_TOWN.cx, y - PK_TOWN.cy) < 8) continue;     // keep the plaza clear (now SOLID scatter, so clear it wider)
    if (x > 26 && x < 34) continue;                                  // keep the WHOLE keep-road corridor clear (N↔keep) — solid obstacles must not block the path
    if (x > 14 && x < 46 && y > PK_H - 11) continue;                  // keep the foothill mouth + town approach clear
    const r = rnd();
    // SOLID obstacles on the slopes (the bowl ground stays walkable, but you can't walk THROUGH
    // boulders/pines/crags) — kills the "walk through objects" hole.
    if (r < 0.4) props.push({ key: r < 0.22 ? 'prop_rock_boulder' : 'prop_rock_small', x: pkx(x) + (rnd() * 12 - 6), y: pky(y) + (rnd() * 8 - 4), solid: true, tint: 0xc2c6cf });
    else if (r < 0.62) props.push({ key: 'prop_tree_pine', x: pkx(x) + (rnd() * 12 - 6), y: pky(y) + (rnd() * 8 - 4), solid: true, tint: 0x8a96a0 });
    else if (r < 0.70) props.push({ key: 'prop_rock_crag', x: pkx(x) + (rnd() * 10 - 5), y: pky(y) + (rnd() * 6 - 3), solid: true, tint: 0xb6bac4 }); // the odd standing crag
  }
  // TERRACED STONE TOWN (stone-tinted LPC structures — FLAG: a true terraced stone-town
  // set is wanted) + the town well.
  // Buildings FLANK the central keep-road corridor (x29–31) — never ON it — so the dirt road from
  // the town up through the cleft pass to Cinder Keep is a clear, walkable, obvious path.
  props.push({ key: 'prop_forge', x: pkx(23) + TILE / 2, y: pky(33) + TILE / 2, solid: true, tint: 0x8f97a8 });        // town hall (W flank)
  props.push({ key: 'prop_house_b', x: pkx(20) + TILE / 2, y: pky(40) + TILE / 2, solid: true, tint: 0x9aa0b4 });
  props.push({ key: 'prop_house_paneled', x: pkx(40) + TILE / 2, y: pky(40) + TILE / 2, solid: true, tint: 0x9aa0b4 });
  props.push({ key: 'prop_forge', x: pkx(15) + TILE / 2, y: pky(42) + TILE / 2, solid: true, tint: 0x8f97a8 });        // stoneworks
  props.push({ key: 'prop_fountain', x: pkx(37) + TILE / 2, y: pky(41) + TILE / 2, solid: true });                     // the town well (E flank)
  props.push({ key: 'prop_barrel', x: pkx(27) + TILE / 2, y: pky(44) + TILE / 2, solid: true });
  props.push({ key: 'prop_barrel', x: pkx(33) + TILE / 2, y: pky(44) + TILE / 2, solid: true });
  props.push({ key: 'prop_fence', x: pkx(25) + TILE / 2, y: pky(46) + TILE / 2, solid: true });
  props.push({ key: 'prop_fence', x: pkx(35) + TILE / 2, y: pky(46) + TILE / 2, solid: true });
  // CINDER KEEP — looming, dark, behind the cleft (N). The grapple / shard_2 grant point.
  props.push({ key: 'prop_forge', x: pkx(PK_KEEP.tx) + TILE / 2, y: pky(PK_KEEP.ty) + TILE / 2, solid: true, tint: 0x5f6675, scale: 1.7 });
  // diegetic signs: the town entrance + the riven cleft
  props.push({ key: 'prop_sign', x: pkx(30) + TILE / 2, y: pky(48) + TILE / 2, solid: false, text: 'THE TOWN RING — no blades drawn within. Rest, trade, and warm yourself. The fighting stays on the slopes.' });
  props.push({ key: 'prop_sign', x: pkx(30) + TILE / 2, y: pky(25) + TILE / 2, solid: false, text: 'CINDER KEEP — the Sentinel guards the way to Shard II. Steel and steady footing past this point.' });
  return props;
}

// re-place the canonical discrete cast (peaks.js) into the town — keep ALL quest/social/
// greeting DATA (the SSOT), only override positions for the larger world layout.
const PK_CAST_POS = { Miner: [29, 37], 'Mike Hunt': [34, 36], 'Desperate Stranger': [24, 43], 'Bounty-Master': [36, 38], Stonewright: [25, 34] };

export const SUNDERED_PEAKS = {
  key: 'Peaks',
  origin: PEAKS_ORIGIN,
  bounds: { x: PEAKS_ORIGIN.x, y: PEAKS_ORIGIN.y, w: PK_W * TILE, h: PK_H * TILE },
  safeZone: false,                       // COMBAT LIVE on the slopes (the town ring is no-aggro)
  mountain: true,
  widthTiles: PK_W, heightTiles: PK_H,
  originTile: PEAKS_OT,
  mapColor: 0x6d7280,                    // stone-grey on the minimap
  player: { x: pkx(30) + TILE / 2, y: pky(47) + TILE / 2 },
  // GROUND = real ROCK terrain (Rock_Gray autotile), NOT stone-tinted grass (QUALITY-SPEC C2).
  // rock fills the whole bowl; snow dusts the high N slope; stone = the terraced town floor;
  // dirt = the roads + the foothill mouth. All from the shipped terrain-v7 atlas (wire, not source).
  terrain: { patches: [
    { set: 'rock',  rects: [[0, 0, PK_W, PK_H]] },              // the mountain bowl ground
    { set: 'snow',  rects: [[3, 2, PK_W - 6, 9]] },             // snow-dusted high N slope (below the N cliffs)
    { set: 'stone', rects: [[22, 32, 16, 13]] },               // the terraced town floor
    { set: 'dirt',  rects: [
      [29, 24, 3, 10],                   // keep-road: town → cleft pass
      [29, 9, 3, 7],                     // the keep approach
      [27, 45, 7, 13],                   // the foothill mouth rising into town
      [45, 31, 6, 4],                    // the quarry-road spur (E)
    ] },
  ] },
  cliffWalls: PK_WALLS,                  // → continuous cliff RenderTexture (C1)
  props: _buildPeaksProps(),
  colliders: _buildPeaksColliders(),
  pools: [PK_TARN],
  waterTint: 0xbfe0ec,                   // a pale ICY tarn (the high-pass frozen pool)
  decalLayers: [
    { seed: 0x70123, count: 60, pool: ['decal_dirt_patch', 'decal_tuft', 'decal_dirt_patch'] },  // scree/rubble dressing
    { seed: 0x5151, count: 36, pool: ['decal_dirt_patch'] },
  ],
  decalTint: 0xb6bac4,
  chests: [
    { id: 'peaks_quarry_cache', x: pkx(49) + TILE / 2, y: pky(34) + TILE / 2, gold: 45, line: 'A quarryman\'s lockbox wedged in the scree — forty-five gold.' },
  ],
  // INTERACTABLES (cut / push / search) — the playground layer (INTERACTABLES-DESIGN).
  // Placed in the open town plaza (clear of the keep-road corridor + buildings).
  interactables: [
    { via: 'search', key: 'prop_barrel', x: pkx(24) + TILE / 2, y: pky(40) + TILE / 2, id: 'peaks_barrel_w', loot: 'loot_barrel', solid: true, prompt: 'Search the barrel' },
    { via: 'search', key: 'prop_barrel', x: pkx(36) + TILE / 2, y: pky(40) + TILE / 2, id: 'peaks_barrel_e', loot: 'loot_barrel', solid: true, prompt: 'Search the barrel' },
    { via: 'push', key: 'prop_rock_small', x: pkx(24) + TILE / 2, y: pky(36) + TILE / 2, id: 'peaks_block', solid: true, prompt: 'Push the stone' },
    // cuttable bushes are now CLASS-driven (the sword swing cuts ANY bush in EVERY region — the
    // Peaks scatter + GH hedges are all cuttable); no per-placement via:'cut' needed.
    // CONNECTED-OVERWORLD ENTRANCES (Van's N layout) — walk N into the Peaks → the settlements at their
    // map positions (Stonereach N-centre · Cragfoot W · Cinder Keep NE). Reuse the built town content.
    { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: 311 * TILE + TILE / 2, y: 231 * TILE + TILE / 2, to: 'town_stonereach', prompt: 'Enter Stonereach' },
    { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: 295 * TILE + TILE / 2, y: 231 * TILE + TILE / 2, to: 'vil_cragfoot', prompt: 'Enter Cragfoot' },
    { via: 'door', key: 'prop_door', marker: 'prop_cave_open', tint: 0x8a8a94, scale: 0.8, solid: false, x: 325 * TILE + TILE / 2, y: 225 * TILE + TILE / 2, to: 'dgn_keep', prompt: 'Cinder Keep' },
  ],
  combat: {
    enabled: true,
    enemies: [
      { id: 'charger', tx: PEAKS_OT.x + 16, ty: PEAKS_OT.y + 25, placeId: 'peaks_charger' },          // Crag Ram
      { id: 'shielded', tx: PEAKS_OT.x + 44, ty: PEAKS_OT.y + 25, placeId: 'peaks_shielded' },        // Order Revenant
      { id: 'ranged', tx: PEAKS_OT.x + 12, ty: PEAKS_OT.y + 17, placeId: 'peaks_ranged' },            // Crag Archer
      { id: 'brute', tx: PEAKS_OT.x + 46, ty: PEAKS_OT.y + 17, placeId: 'peaks_brute' },              // Stone Ogre
      { id: 'charger_electric', tx: PEAKS_OT.x + 30, ty: PEAKS_OT.y + 19, placeId: 'peaks_storm' },   // Storm Crawler (cleft)
      { id: 'swarm', tx: PEAKS_OT.x + 22, ty: PEAKS_OT.y + 29, placeId: 'peaks_swarm' },              // crag bats
    ],
    safe: { x: pkx(30) + TILE / 2, y: pky(40) + TILE / 2, r: 8 * TILE },   // the town no-aggro hub
    spawn: { x: pkx(30) + TILE / 2, y: pky(47) + TILE / 2 },               // respawn at the town gate
  },
  // (keep: the old sign that granted the grapple + Shard II outright is gone — M12 is played inside dgn_keep)
  records: { x: pkx(PK_RECORDS.tx) + TILE / 2, y: pky(PK_RECORDS.ty) + TILE / 2, name: "the Order's records" },
  npcs: [
    ...PEAKS.npcs.map((n) => {
      const [lx, ly] = PK_CAST_POS[n.name] || [n.tx, n.ty];
      return { ...n, x: pkx(lx) + TILE / 2, y: pky(ly) + TILE / 2,
        schedule: (n.schedule || []).map((s) => ({ ...s, tx: s.tx + PEAKS_OT.x, ty: s.ty + PEAKS_OT.y })) };
    }),
    // ===== AMBIENT LIFE (WS2 2026-06-12) — the forge-town's LIVING layer on the frozen NpcLife/dialog/shop
    // systems (the proven Mirefen pattern). Role palette per the spec sketch: ore-haulers + a stonemason +
    // a protected crag-child + the keeper (peaks_merchant). Schedules stay on the stone town plaza (walkable,
    // inside the no-aggro ring). Quest cast above is UNTOUCHED — this only adds ambient presence.
    { name: 'Ore-hauler Brock', x: pkx(33) + TILE / 2, y: pky(41) + TILE / 2, facing: 'down', speed: 55, expression: 'neutral', parts: ['body_tan', 'head_tan', 'brows_chestnut', 'cut_buzzcut_ginger', 'ward_tee_ochre', 'ward_overalls_denim', 'ward_boots_leather'],
      greeting: ['*shoulders a sack of ore* Up and down the quarry road all day. The Order pays in stone and silence.', "Mind the slopes past the ring — the crag rams don't care whose town this is."],
      topics: [
        { q: 'The quarry', a: [`"Sky-iron and crag-stone, hauled down to the forges. Hard rock, harder winters. It's a living."`] },
        { q: 'Cinder Keep', a: [`"The Order keeps to the keep, up the cleft. We haul, they record. Don't go asking what they record."`] },
      ],
      schedule: [{ phase: 'dawn', tx: PEAKS_OT.x + 35, ty: PEAKS_OT.y + 40, do: 'tend' }, { phase: 'day', tx: PEAKS_OT.x + 28, ty: PEAKS_OT.y + 42, do: 'tend' }, { phase: 'dusk', tx: PEAKS_OT.x + 31, ty: PEAKS_OT.y + 39, do: 'chat' }, { phase: 'night', tx: PEAKS_OT.x + 33, ty: PEAKS_OT.y + 43, do: 'sleep' }] },
    { name: 'Ore-hauler Senna', x: pkx(27) + TILE / 2, y: pky(42) + TILE / 2, facing: 'down', speed: 55, expression: 'neutral', parts: ['body_fem_bronze', 'head_fem_bronze', 'brows_chestnut', 'hair_ginger', 'shirt_leather', 'pants_black', 'shoes_brown_fem'],
      greeting: ["*sets down a laden basket, rolls a shoulder* You'll want good boots up here. And better lungs.", "Stonereach folk think we're hard for living this high. Let them think it."],
      topics: [
        { q: 'The haul', a: [`"Ore down, supplies up. Bread comes from Stonereach, oil from whatever pedlar's passing. We trade or we go hungry."`] },
        { q: 'The cleft pass', a: [`"North, past the storm-crawler ground. Lightning lives in the rock up there. I don't haul that road after dark."`] },
      ],
      schedule: [{ phase: 'dawn', tx: PEAKS_OT.x + 25, ty: PEAKS_OT.y + 42, do: 'tend' }, { phase: 'day', tx: PEAKS_OT.x + 34, ty: PEAKS_OT.y + 42, do: 'tend' }, { phase: 'dusk', tx: PEAKS_OT.x + 30, ty: PEAKS_OT.y + 41, do: 'idle' }, { phase: 'night', tx: PEAKS_OT.x + 27, ty: PEAKS_OT.y + 44, do: 'sleep' }] },
    { name: 'Mason Garrow', x: pkx(26) + TILE / 2, y: pky(37) + TILE / 2, facing: 'down', speed: 36, expression: 'neutral', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_buzzcut_black', 'beard_gray', 'shirt_amber', 'pants_black', 'ward_boots_black'],
      greeting: ["*chips at a block, not looking up* Every wall in this town passed through my hands. Mind you don't lean on the fresh courses."],
      topics: [
        { q: 'The stonework', a: [`"Terraces, walls, the keep-road kerbs. Stone holds where timber rots — and up here, that's the whole difference."`] },
        { q: 'The Stonewright', a: [`"She drafts, I cut. We've raised half the peaks between us and argued over every joint."`] },
      ],
      schedule: [{ phase: 'dawn', tx: PEAKS_OT.x + 26, ty: PEAKS_OT.y + 37, do: 'tend' }, { phase: 'day', tx: PEAKS_OT.x + 27, ty: PEAKS_OT.y + 36, do: 'tend' }, { phase: 'dusk', tx: PEAKS_OT.x + 26, ty: PEAKS_OT.y + 38, do: 'idle' }, { phase: 'night', tx: PEAKS_OT.x + 25, ty: PEAKS_OT.y + 39, do: 'sleep' }] },
    // CRAG-CHILD — protected (HARD RULE: kids unharmable/untargetable); pinned to the safe town hub.
    { name: 'Crag-child Pib', x: pkx(31) + TILE / 2, y: pky(43) + TILE / 2, facing: 'down', speed: 58, scale: 0.95, kid: true, protected: true, expression: 'happy', parts: ['child_body_rust', 'child_head', 'child_hair_natural'],   // L1: clothed child + seated child hair (ivory skin matches the one child head)
      greeting: ["I can name every peak! ...That one's Big Tooth. That one's the Other Tooth. I'm still working on the rest.", "Da says don't climb the scree. So I only climb the SMALL scree."],
      schedule: [{ phase: 'dawn', tx: PEAKS_OT.x + 31, ty: PEAKS_OT.y + 43, do: 'idle' }, { phase: 'day', tx: PEAKS_OT.x + 30, ty: PEAKS_OT.y + 42, do: 'idle' }, { phase: 'dusk', tx: PEAKS_OT.x + 32, ty: PEAKS_OT.y + 43, do: 'chat' }, { phase: 'night', tx: PEAKS_OT.x + 31, ty: PEAKS_OT.y + 44, do: 'sleep' }] },
    // THE KEEPER — peaks_merchant stock on the frozen shop system. Posted at the plaza stall (no schedule).
    { name: 'Pedlar Hesk', x: pkx(32) + TILE / 2, y: pky(38) + TILE / 2, facing: 'down', speed: 0, expression: 'neutral', parts: ['body_deep', 'head_deep', 'brows_chestnut', 'cut_afro_chestnut', 'shirt_plum', 'ward_cardigan_oak', 'pants_brown', 'shoes_brown', 'ward_glasses'], shop: 'peaks_merchant',
      greeting: ['"Mountain goods for mountain coin. Mail that turns a crag-ram\'s horn, draughts that turn a bad day. What\'ll it be?"'],
      topics: [
        { q: 'Your wares', a: [`"Peak mail, a proper crag maul, sky-iron charms for luck on the slopes — and major draughts. You'll want those past the ring."`] },
        { q: 'The road down', a: [`"South, the foothill road to Greenhollow — long, but gentle for these parts. Stonereach's closer if it's only bread you're after."`] },
      ] },
  ],
};

// ============================================================================
// FOOTHILL ROUTE — the GH↔Peaks channelled, LEGIBLE, FORKING lane (WORLD-BLUEPRINT
// §2: a framed lane that READS as the way up — NOT an open field; the Phase-5b lesson).
// Bridges GH's NORTH edge (y288) to the Peaks SOUTH mouth (y278) — the 10-tile foothill
// band. A trunk from the GH N-trailhead (~x313) rises, then FORKS: a gentle QUARRY-ROAD
// (NW, to the mine/town) vs a steeper KEEP-ROAD (NE, toward Cinder Keep); a short SPUR
// hides a cache. Walled by cliff faces + scrub (off-lane = solid tile-colliders, no
// seams). ENTRY GATE: a fresh ROCKFALL seals the Peaks mouth until you bear shard_1
// (the Marsh truth) — gating.js: Peaks requires shard_1. No soft-lock (shard_1 is earned
// in the open Marsh). Safe travel corridor (combat stays in the Peaks).
// ============================================================================
const FH_W = 30, FH_H = 10;
const FOOTHILL_ORIGIN = { x: (GH_ORIGIN.x / TILE + 15) * TILE, y: (GH_ORIGIN.y / TILE - FH_H) * TILE }; // x303..333 (= Peaks mouth), y278..288 (GH.N)
const fhx = (tx) => FOOTHILL_ORIGIN.x + tx * TILE, fhy = (ty) => FOOTHILL_ORIGIN.y + ty * TILE;
const FH_OT = { x: FOOTHILL_ORIGIN.x / TILE, y: FOOTHILL_ORIGIN.y / TILE };
// lane centrelines in foothill-local tiles (y: 0=N/Peaks … 9=S/Greenhollow; x: 0..29)
const _FH_TRUNK  = [[10, 9], [10, 7.5], [11, 6.5], [12, 6]];                 // from the GH N-trailhead up to the fork
const _FH_QUARRY = [[12, 6], [10, 5], [8, 3.6], [7, 2], [6, 0.3]];           // gentle: exits NW (mine/town side)
const _FH_KEEP   = [[12, 6], [15, 5], [17, 3.6], [18, 2], [18, 0.3]];        // steeper: exits NE (toward the keep)
const _FH_SPUR   = [[8, 3.6], [6, 3.2], [5, 2.9]];                           // short dead-end spur → the hidden cache
const _FH_LANES = [_FH_TRUNK, _FH_QUARRY, _FH_KEEP, _FH_SPUR];
const _fhLaneDist = (x, y) => { let m = 99; for (const p of _FH_LANES) for (let i = 0; i < p.length - 1; i++) m = Math.min(m, _distToSeg(x, y, p[i], p[i + 1])); return m; };
const FH_LANE_R = 1.2;
const _fhWalk = (() => { const w = []; for (let y = 0; y < FH_H; y++) { w[y] = []; for (let x = 0; x < FH_W; x++) w[y][x] = _fhLaneDist(x, y) <= FH_LANE_R; } return w; })();
function _buildFoothillColliders() {
  const rects = [];
  for (let y = 0; y < FH_H; y++) for (let x = 0; x < FH_W; x++) if (!_fhWalk[y][x]) rects.push({ x: fhx(x) + TILE / 2, y: fhy(y) + TILE / 2, w: TILE, h: TILE });
  return rects;
}
function _buildFoothillProps() {
  const props = [];
  let seed = 0xf007a1 >>> 0; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // A VARIED, COMPOSED treeline frames the lane (not a hedge of identical pines): per off-lane
  // tile, roll a growth TYPE — big/medium canopy · sapling+undergrowth · low undergrowth-only
  // (a silhouette GAP = breathing room) · the odd crag up high — with size jitter (scale),
  // species mix (oak/pine), and OFF-GRID position jitter (kills the row look). Every off-lane
  // tile is still visually covered; collision stays the invisible tile-collider (channel intact).
  for (let y = 0; y < FH_H; y++) for (let x = 0; x < FH_W; x++) {
    if (_fhWalk[y][x]) continue;
    const stony = y <= 3;                                  // toward the Peaks the growth thins to stony scrub
    const px = fhx(x) + TILE / 2 + (rnd() * 16 - 8), py = fhy(y) + TILE / 2 + (rnd() * 12 - 6);
    const coolPine = stony ? 0x9aa6ae : undefined, coolBush = stony ? 0x9aa0a8 : undefined;
    const r = rnd();
    if (stony && r < 0.22) {
      props.push({ key: 'prop_rock_crag', x: px, y: py + TILE / 2, solid: false, tint: STONE_TINT, scale: 0.65 + rnd() * 0.4 });
    } else if (r < 0.48) {                                 // BIG / MEDIUM canopy
      const big = rnd() < 0.45, pine = stony || rnd() < 0.5;
      props.push({ key: pine ? 'prop_tree_pine' : 'prop_tree_oak', x: px, y: py + TILE / 2, solid: false, flip: rnd() < 0.5, scale: big ? 1.08 + rnd() * 0.32 : 0.82 + rnd() * 0.22, tint: pine ? coolPine : undefined });
      if (rnd() < 0.5) props.push({ key: 'prop_bush', x: px + (rnd() * 14 - 7), y: py + TILE / 2 - 2, solid: false, scale: 0.75 + rnd() * 0.3, tint: coolBush });
    } else if (r < 0.76) {                                 // SAPLING + undergrowth (lower silhouette)
      props.push({ key: rnd() < 0.5 ? 'prop_tree_oak' : 'prop_tree_pine', x: px, y: py + TILE / 2, solid: false, flip: rnd() < 0.5, scale: 0.5 + rnd() * 0.22, tint: stony ? coolPine : undefined });
      props.push({ key: 'prop_bush', x: px + (rnd() * 12 - 6), y: py + 6, solid: false, scale: 0.72 + rnd() * 0.3, tint: coolBush });
    } else {                                               // UNDERGROWTH-only — a low gap (breathing room)
      props.push({ key: 'prop_bush', x: px, y: py, solid: false, scale: 0.7 + rnd() * 0.4, tint: coolBush });
      if (rnd() < 0.5) props.push({ key: 'prop_bush', x: px + (rnd() * 14 - 7), y: py + (rnd() * 10 - 5), solid: false, scale: 0.55 + rnd() * 0.3, tint: coolBush });
    }
  }
  props.push({ key: 'prop_sign', x: fhx(12) + TILE / 2 + 6, y: fhy(6) + TILE / 2, solid: false, text: 'THE FORK — left (NW) to the quarry road; right (NE) the steep climb to Cinder Keep. Both reach the Peaks town.' });   // the fork waystone
  return props;
}
// gate rockfall: seal the two lane mouths (top row) into the Peaks until shard_1 is borne
function _buildFoothillGateColliders() {
  const rects = [];
  for (let y = 0; y <= 1; y++) for (let x = 0; x < FH_W; x++) if (_fhWalk[y][x]) rects.push({ x: fhx(x) + TILE / 2, y: fhy(y) + TILE / 2, w: TILE, h: TILE });
  return rects;
}

export const FOOTHILL_ROUTE = {
  key: 'Foothill',
  origin: FOOTHILL_ORIGIN,
  bounds: { x: FOOTHILL_ORIGIN.x, y: FOOTHILL_ORIGIN.y, w: FH_W * TILE, h: FH_H * TILE },
  safeZone: true,
  route: true,                           // CHANNELLED route — verify.mjs open-block gate applies
  widthTiles: FH_W, heightTiles: FH_H,
  originTile: FH_OT,
  mapColor: 0x7d8466,                    // foothill green-grey on the minimap
  terrain: { patches: [{ set: 'dirt', rects: [
    [9, 6, 3, 4],                        // trunk + GH trailhead
    [6, 3, 3, 3], [5, 1, 3, 2],          // quarry branch
    [14, 4, 4, 2], [17, 1, 2, 3],        // keep branch
    [5, 3, 2, 1],                        // the spur
  ] }] },
  props: _buildFoothillProps(),
  colliders: _buildFoothillColliders(),
  decalLayers: [
    { seed: 0x10cc, count: 30, pool: ['decal_tuft', 'decal_grass_lush', 'decal_clover', 'decal_dirt_patch'] },
    { seed: 0x20cc, count: 14, pool: ['decal_dirt_patch', 'decal_grass_tall'] },
  ],
  chests: [{ id: 'foothill_cache', x: fhx(5) + TILE / 2, y: fhy(2.9) + TILE / 2, gold: 35, line: 'Off the spur, behind a crag — a climber\'s cache. Thirty-five gold.' }],
  // ENTRY GATE (gating.js: Peaks requires shard_1). Rockfall blocks the Peaks mouth until borne.
  gate: {
    deed: 'shard_1',
    colliders: _buildFoothillGateColliders(),
    sign: { x: fhx(12) + TILE / 2, y: fhy(1.4) + TILE / 2 },
    lockedMsg: 'A fresh ROCKFALL chokes the pass into the Peaks — the Order\'s work. They say the Marsh\'s truth (Shard I) is what shifts it.',
  },
  npcs: [{
    name: 'Pell', x: fhx(12.2) + TILE / 2, y: fhy(8) + TILE / 2, facing: 'left',   // beside the trailhead, not dead-centre on the 3-wide trunk (you walked into him going up the road)
    speed: 0, expression: 'neutral',
    parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_amber', 'pants_black', 'shoes_brown'],
    greeting: [
      'Headed up? The trail forks past the cairn — quarry-road\'s the gentle way, keep-road\'s the climb.',
      'Mind the top, though. The Order brought half the cliff down across the pass. No one\'s through since.',
    ],
  }],
};

// =============================================================================
// GREYBOX REGION BUILDER — the v2 nav-FIRST skeleton (WORLD-SKELETON milestone, §8.3).
// A spec of walkable corridor rects (local tiles) → a `route` region: corridors cut into a
// SOLID FILL (a per-tile collider for every non-walkable tile = the channel walls, the Foothill
// pattern the gates expect), an entry GATE (keyed to a tool, per gating.js), a dungeon GRANT
// point (records the tools/shards so the gate-chain stays walkable), and a `nav` grid for the
// runtime navGates. NO art/props — structure + walkability only (Van walks + checks the layout
// BEFORE the art pass). Greybox terrain = a plain `dirt` patch on the corridors so the path reads.
// =============================================================================
function greyboxRegion(spec) {
  const { key, otx, oty, W, H, walk, gate, grant, mapColor } = spec;
  const ox = otx * TILE, oy = oty * TILE;
  const inWalk = (tx, ty) => walk.some(([x, y, w, h]) => tx >= x && tx < x + w && ty >= y && ty < y + h);
  const inGate = (tx, ty) => gate && tx >= gate.tx && tx < gate.tx + gate.w && ty >= gate.ty && ty < gate.ty + gate.h;
  const walkable = [], gated = [];
  for (let ty = 0; ty < H; ty++) {
    walkable[ty] = new Uint8Array(W); gated[ty] = new Uint8Array(W);
    for (let tx = 0; tx < W; tx++) { const w = inWalk(tx, ty) ? 1 : 0; walkable[ty][tx] = w; if (w && inGate(tx, ty)) gated[ty][tx] = 1; }
  }
  const colliders = [];   // SOLID FILL: one collider per non-walkable tile (the channel walls)
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++)
    if (!inWalk(tx, ty)) colliders.push({ x: ox + tx * TILE + TILE / 2, y: oy + ty * TILE + TILE / 2, w: TILE, h: TILE });
  let gateObj = null, gatedColliders = [];
  if (gate) {
    const gc = [];
    for (let j = 0; j < gate.h; j++) for (let i = 0; i < gate.w; i++) { const tx = gate.tx + i, ty = gate.ty + j; gc.push({ x: ox + tx * TILE + TILE / 2, y: oy + ty * TILE + TILE / 2, w: TILE, h: TILE }); }
    gateObj = { deed: gate.deed, colliders: gc, sign: { x: ox + (gate.tx + gate.w / 2) * TILE, y: oy + (gate.ty + gate.h / 2) * TILE }, lockedMsg: gate.msg };
    gatedColliders = gc.map((c) => ({ ...c, gate: gate.deed }));
  }
  const grantObj = grant ? { x: ox + grant.tx * TILE + TILE / 2, y: oy + grant.ty * TILE + TILE / 2, deeds: grant.deeds, label: grant.label } : null;
  return {
    key, origin: { x: ox, y: oy }, widthTiles: W, heightTiles: H,
    bounds: { x: ox, y: oy, w: W * TILE, h: H * TILE }, route: true, greybox: true, mapColor,
    terrain: { patches: [{ set: 'dirt', rects: walk.map((r) => [...r]) }] },
    colliders, gate: gateObj, gatedColliders, grant: grantObj, props: [], npcs: [], chests: [],
    nav: { walkable, gated, W, H },
  };
}

// ============================================================================
// THE EAST ROAD (docs/EAST-ROAD-SPEC.md; WORLD-LAYOUT-MASTER §3: tile 340,296, 64 x 32) — world phase 2, spoke 1.
// Greenhollow's east edge to the Coast, built with the West Belt's method (routeBuilder.js). Road-local tiles: x 0 = the
// Greenhollow edge … 63 = the Coast edge; y 0 = the gorge river (north) … 31 = the brook (south).
//  · CLIFF PATH (north, quicker): along the gorge rim, past the fallen-rock field gate (the push-block puzzle in the
//    boulder yard) and over the gorge chest (tease, grapple).
//  · FARM LANE (south, the main road, always open): hedged fields, the HALFWAY FIRE rest yard, the milestone cache spur
//    (secret), the barley cart track (false trail, ends at a scarecrow), the fisher's tin under the bridge (secret),
//    the wreck in the brook mouth (tease, hookshot).
//  · DROP: a one-way ledge from the cliff path down to the farm lane, Greenhollow side (the shortcut home).
//  · LANDMARK: the Windbent Pine between the lanes. The far end meets the Coast's river-gorge (the grapple gate).
// ============================================================================
export const COAST_OTX = 404;                           // the Coast, moved out east to the end of the road
const ER_OT = { x: 340, y: 296 }, ER_W = 64, ER_H = 32;
const ER_ORIGIN = { x: ER_OT.x * TILE, y: ER_OT.y * TILE };
const erx = (tx) => ER_ORIGIN.x + tx * TILE, ery = (ty) => ER_ORIGIN.y + ty * TILE;
const _ER = {
  trunkW: [[0, 9], [4, 9.3], [8, 10.5]],
  cliff: [[8, 10.5], [12, 8], [17, 6.5], [23, 6], [29, 6], [35, 6], [41, 6], [47, 6.5], [52, 8.5], [56, 11]],
  farm: [[8, 10.5], [10, 14], [14, 18], [19, 21], [25, 23], [31, 23.5], [37, 23], [43, 21.5], [48, 18.5], [52, 15], [56, 11]],
  trunkE: [[56, 11], [59, 10], [63, 9.5]],
  drop: [[16, 7], [16.3, 10], [16.8, 14], [17, 19.5]],
  milestone: [[12, 17], [9.5, 20], [8, 23.5]],
  fisher: [[46, 20.5], [46.5, 24.5], [47, 27.5]],
  barley: [[33, 23.5], [33.5, 27], [34, 29.5]],
};
const _ER_OPEN = [[23, 1, 7, 5], [26, 18, 7, 5]];        // the boulder yard (off the cliff path), the rest yard (off the farm lane)
const _ER_POOLS = [{ tx: 4, ty: 0, w: 15, h: 2 }, { tx: 49, ty: 27, w: 12, h: 3 }];   // the gorge river, the brook mouth
const _ER_ROUTE = buildRoute({ origin: ER_ORIGIN, W: ER_W, H: ER_H, TILE, lanes: Object.values(_ER),
  main: [_ER.trunkW, _ER.cliff, _ER.farm, _ER.trunkE, _ER.drop], open: _ER_OPEN, pools: _ER_POOLS, hide: [[11, 18], [46, 22]],
  seed: 0xea57f00d,
  // farmland oaks on the Greenhollow side, wind-cut pines toward the sea
  biome: (x) => { const sea = x >= 44; return { tree: sea ? 'prop_tree_pine' : 'prop_tree_oak', bushTint: sea ? 0x9fae8e : undefined, treeTint: (edge) => (sea ? 0x8fa6a0 : (edge ? undefined : 0xb2bf96)) }; } });
export const EAST_ROAD_LEDGES = [{ tx: 15, ty: 12, w: 4 }];   // hop DOWN (south) from the cliff path to the farm lane; no climbing back
// THE FALLEN-ROCK GATE (push-block, the Belt's kit): the boulder onto the weight-plate lifts the field gate across the cliff path.
export const EAST_ROAD_PUZZLES = [{ id: 'er_rockgate', pieces: [
  { id: 'er_rock_block', type: 'block', tx: 26, ty: 3 },
  { id: 'er_rock_plate', type: 'plate', tx: 24, ty: 3, heavy: true },
  { id: 'er_rock_gate', type: 'gate', tx: 31, ty: 5, h: 3, opens: { all: ['er_rock_plate'] }, latch: true },
] }];
function _buildEastRoadProps() {
  const P = _ER_ROUTE.props.slice(), add = (key, x, y, o = {}) => P.push({ key, x: erx(x), y: ery(y), solid: true, ...o });
  // LANDMARK: the Windbent Pine between the lanes, seen from both ends
  add('prop_tree_pine', 40, 15, { solid: false, scale: 1.9, tint: 0x7f9a8c });
  // waystones
  add('prop_sign', 9.6, 12.6, { solid: false, text: 'EAST ROAD. The cliff path is quicker, if the fallen rock has been shifted. The farm lane is longer and always open. Both reach the sea.' });
  add('prop_sign', 32.8, 18.6, { solid: false, text: 'THE HALFWAY FIRE. Farmers rest here on market days. The ledge off the cliff path drops straight down to the lane; nobody climbs back up it.' });
  // REST SPOT
  add('prop_firepit_cold', 29.5, 20);
  add('prop_bench', 27.6, 19.2);
  add('prop_v_woodpile', 31.6, 21.4);
  // the BOULDER YARD (puzzle): a sign that teaches it, rubble
  add('prop_sign', 29.4, 4.4, { solid: false, text: 'A rockfall closed this gate. Someone rigged the old weight-plate to lift it: a heavy stone on the plate, and the gate stands open.' });
  add('prop_rock_small', 23.4, 1.4); add('prop_rock_crag', 29.6, 1.2);
  // FARMLAND along the lane: hay, a trough, a wheelbarrow, fences
  add('prop_v_hay_round', 21.5, 25.4); add('prop_v_hay_pile', 24, 25.8); add('prop_v_trough_hay', 13.6, 22.6);
  add('prop_v_wheelbarrow', 39.2, 25.4); add('prop_v_hay_round', 41.4, 25.6);
  for (let x = 26; x <= 31; x += 1.5) add('prop_fence', x, 25.2);
  // SECRET 1: the milestone cache (the spur behind the pale bush off the farm lane)
  add('prop_rock_crag', 6.2, 24.6, { scale: 0.7, tint: 0xb8b0a0 });
  // the FALSE TRAIL: the barley cart track ends at a scarecrow
  add('prop_v_scarecrow', 32.4, 30.2);
  // SECRET 2: the fisher's tin under the bridge, by the brook
  add('prop_dock', 50.5, 27.6, { solid: false });
  // TEASE 1: the gorge chest, on a rock in the river (a grapple anchor on the far rim)
  add('prop_rock_small', 12.6, 1.1, { solid: false }); add('prop_chest', 11.6, 0.8, { solid: false });
  add('prop_sign', 13.2, 4.2, { solid: false, text: 'A chest on a rock in the gorge river, out of reach. There is an anchor-ring on the far rim. A grapple-line would bite there.' });
  // TEASE 2: the wreck in the brook mouth, its hold still shut
  add('prop_wreck', 57.5, 28.4, { solid: false });
  add('prop_driftwood', 52.6, 26.3, { solid: false }); add('prop_driftwood', 55.2, 26.6, { solid: false, flip: true, scale: 0.8 });   // the sea's leavings at the brook mouth
  add('prop_sign', 50.4, 18.2, { solid: false, text: 'Down where the brook meets the sea, a wreck lies on its side, its hold still shut. Something that could pull a hatch from across the water would open it.' });
  return P;
}
export const EAST_ROAD = {
  key: 'EastRoad',
  origin: ER_ORIGIN,
  bounds: { x: ER_ORIGIN.x, y: ER_ORIGIN.y, w: ER_W * TILE, h: ER_H * TILE },
  safeZone: false,
  route: true,
  widthTiles: ER_W, heightTiles: ER_H,
  originTile: ER_OT,
  terrain: { patches: [{ set: 'dirt', rects: _ER_ROUTE.trail }] },
  props: _buildEastRoadProps(),
  colliders: _ER_ROUTE.colliders,
  pools: _ER_POOLS,
  waterTint: 0x6f8ea6, decalTint: null,
  decalLayers: [
    { seed: 0x30ea, count: 170, pool: ['decal_tuft', 'decal_grass_lush', 'decal_clover', 'decal_flower_white', 'decal_grass_tall'] },
    { seed: 0x40ea, count: 50, pool: ['decal_dirt_patch', 'decal_tuft', 'decal_fern'] },
  ],
  chests: [
    { id: 'er_milestone_cache', x: erx(8.2), y: ery(23.9), gold: 25, line: 'Under the old milestone, in a dry hollow: a drover\'s purse. Twenty-five gold.' },
    { id: 'er_scarecrow_tin', x: erx(35.2), y: ery(29.6), gold: 5, line: 'The scarecrow wears a better coat than you, and keeps five coins in its pocket. It does not need them.' },
    { id: 'er_fisher_tin', x: erx(47.2), y: ery(27.9), gold: 15, line: 'Wedged under the bridge planks, a fisher\'s tin: fifteen gold and a lucky hook.' },
  ],
  anatomy: { lanes: ['cliff path', 'farm lane'], puzzles: ['er_rockgate'], secrets: ['er_milestone_cache', 'er_fisher_tin'],
    falseTrail: 'er_scarecrow_tin', teases: ['er_gorge_chest', 'er_brook_wreck'], rest: 'prop_firepit_cold', shortcut: 'ledge', landmark: 'the Windbent Pine' },
  // ENCOUNTERS (grown-ups only): all on the far half, so the first steps out of Greenhollow are calm
  combat: {
    enabled: true,
    enemies: [
      { id: 'charger', name: 'Barley Adder', tx: ER_OT.x + 38, ty: ER_OT.y + 23, placeId: 'er_adder' },
      { id: 'swarm', name: 'Bridge Bats', tx: ER_OT.x + 49, ty: ER_OT.y + 18, placeId: 'er_bats' },
      { id: 'ranged', name: 'Cliff Watcher', tx: ER_OT.x + 45, ty: ER_OT.y + 6, placeId: 'er_watcher' },
    ],
    safe: { x: erx(29.5), y: ery(20.5), r: 4.5 * TILE },
    spawn: { x: erx(2), y: ery(9.5) },
  },
  puzzles: EAST_ROAD_PUZZLES,
  ledges: EAST_ROAD_LEDGES,
  npcs: [],
};

// --- TIDEWRECK COAST (E of the East Road; seam tile 404; its west edge is the grapple-gated river-gorge) ---
export const TIDEWRECK_COAST = greyboxRegion({
  key: 'Coast', otx: COAST_OTX, oty: 288, W: 36, H: 28, mapColor: 0x3b6e7a,
  gate: { tx: 0, ty: 15, w: 2, h: 5, deed: 'tool_grapple', msg: 'A river-gorge cuts the road — too wide to cross. The grapple-line earned in the Peaks would carry you over.' },
  walk: [
    [0, 16, 9, 4],     // entry river-road (W) → main spine
    [4, 16, 28, 4],    // main E-W spine
    [10, 4, 6, 13],    // N fork → the harbour
    [8, 4, 8, 6],      // Saltbreak harbour TOWN junction (8×6)
    [2, 8, 4, 9],      // a NW secret spur (cache)
    [22, 19, 5, 8],    // S fork → the Drowned Vault
    [19, 21, 9, 6],    // Drowned Vault dungeon node (hookshot + shard_3)
    [26, 13, 8, 6],    // E coastal cliff path (a tease)
    [28, 19, 6, 3],    // the BEACH under the cliff path (joins the Vault fork: a loop) …
    [28, 22, 2, 3],    // … running down past the wreck, which lies on the sea side of it (30-33, 22-24)
    [21, 9, 3, 7],     // the HEADLAND path north off the spine, up to the lighthouse on the point
  ],
  // (the greybox grant square is gone — M14 is played inside dgn_vault, entered at the reef-throat (23,24))
});

// --- EMBERWOOD (S of Greenhollow; seam GH.S tile 328; hookshot-gated ashen chasm) ------------
export const EMBERWOOD = greyboxRegion({
  key: 'Emberwood', otx: 288, oty: 328, W: 36, H: 28, mapColor: 0x6e3b2e,
  gate: { tx: 31, ty: 0, w: 3, h: 2, deed: 'tool_hookshot', msg: 'A scorched chasm splits the wood. The hookshot from the Coast would span it.' },
  walk: [
    [31, 0, 3, 10],    // entry chasm-road (N) → spine
    [6, 8, 28, 4],     // main E-W spine
    [6, 8, 8, 7],      // Emberwood CAMP town junction
    [18, 11, 4, 14],   // S fork → Ember Hollow
    [14, 20, 9, 7],    // Ember Hollow dungeon node (firefrost + shard_4)
    [26, 11, 7, 9],    // E fever-grove spur (secret)
  ],
  // (the greybox grant square is gone — M16 is played inside dgn_hollow, entered at (18,23))
});

// CONNECTED-OVERWORLD ENTRANCES (Van's E + S layout) — greyboxRegion doesn't take interactables, so
// attach them here (walkable spine tiles, reusing the built town content). Coast (E): Saltbreak harbour
// + Cribbins Cove. Emberwood (S): Thornwell (fever-grove spur). Doors are walk-in; on the connected world.
// THE COAST'S LOOK (EAST-ROAD-SPEC slice 1 item 4; the cast and full dressing are slice 2): sand underfoot, the sea
// along the east edge, a harbour pool below Saltbreak's gate, the wreck on the beach with flotsam, a shore of wind-cut
// pines and scrub instead of the inland oak wood.
{ const cx = (tx) => COAST_OTX * TILE + tx * TILE, cy = (ty) => 288 * TILE + ty * TILE, C = TIDEWRECK_COAST;
  C.terrain.patches[0].set = 'sand';
  C.terrain.patches[0].rects.push([30, 22, 4, 3], [21, 7, 3, 2]);   // sand under the wreck and the lighthouse's footing too (both lie off the walkable sand)
  // the sea: a bay north of the cliff path (the path is its shore), the strip past the beach, the shallows south of the
  // wreck; and the harbour pool below Saltbreak's gate
  C.pools = [{ tx: 24, ty: 0, w: 12, h: 13 }, { tx: 34, ty: 13, w: 2, h: 15 }, { tx: 30, ty: 25, w: 4, h: 3 }, { tx: 16, ty: 2, w: 6, h: 4 }];
  C.waterTint = 0x7fa6c0;
  C.dressTrees = ['prop_tree_pine', 'prop_tree_pine', 'prop_bush'];   // the greybox fill: shore scrub, no oaks
  C.dressTint = 0x9cb0a8;
  C.dressClear = [[27, 18, 7, 9], [15, 1, 8, 6], [20, 3, 4, 6]];   // + the lighthouse's footing on the point   // keep the fill off the beach and the harbour (the wreck, the boat)
  C.decalLayers = [{ seed: 0xc0a5, count: 70, pool: ['decal_dirt_patch', 'decal_tuft', 'decal_grass_tall'] }];
  C.props = [
    // LANDMARK: Holden's lighthouse on the point (the Harbourmaster's 'Old Holden keeps the light'), seen across the bay;
    // its lamp burns at night. Its feet sit on row 8, just above the headland path (rows 9-15).
    { key: 'prop_lighthouse', x: cx(22.5), y: cy(9) - 114, solid: true,
      nightGlow: { key: 'prop_lighthouse_glow', dx: 0, dy: -68, scale: 2.6, alpha: 0.95, pulse: 900, tint: 0xffb060 } },
    { key: 'prop_sign', x: cx(20.6), y: cy(10.4), solid: false, text: 'THE POINT LIGHT. Kept by Holden. Ring before you climb; he does not like surprises.' },
    { key: 'prop_driftwood', x: cx(28.9), y: cy(20.4), solid: false },
    { key: 'prop_driftwood', x: cx(24.6), y: cy(18.6), solid: false, flip: true },
    { key: 'prop_driftwood', x: cx(28.6), y: cy(24.3), solid: false, scale: 0.8 },
    { key: 'prop_wreck', x: cx(32.4), y: cy(21.6), solid: true },
    { key: 'prop_barrel_broken', x: cx(29.2), y: cy(23.6), solid: false },
    { key: 'prop_crate_broken', x: cx(30.6), y: cy(24.4), solid: false },
    { key: 'prop_rock_small', x: cx(28.6), y: cy(20.2), solid: false },
    { key: 'prop_rock_small', x: cx(29.3), y: cy(25.7), solid: false },
    { key: 'prop_dock', x: cx(16.5), y: cy(5.2), solid: false },
    { key: 'prop_boat', x: cx(19.4), y: cy(3.4), solid: false },
    { key: 'prop_sign', x: cx(5.6), y: cy(15.4), solid: false, text: 'THE TIDEWRECK COAST. Saltbreak harbour up the north road; Cribbins Cove on along the shore. Keep off the reef when the tide is out.' },
  ];
  // THE COAST'S PEOPLE (EAST-ROAD-SPEC slice 2): the keeper at his light, a netmender on the beach, the tide-warden
  // at the road's mouth, a beachcomber by the harbour pool. All grown-up world (the child never gets here).
  const at = (tx, ty) => ({ tx, ty, x: cx(tx) + TILE / 2, y: cy(ty) + TILE / 2 });
  C.npcs = [
    // (Holden McGroin sits up in his lamp room: LIGHTHOUSE_F2)
    { ...at(29, 19), facing: 'right', name: 'Wenna the Netmender', speed: 0, expression: 'neutral',
      parts: ['body_fem_tan', 'head_fem_tan', 'brows_chestnut', 'cut_long_ginger', 'ward_cardigan_oak_fem', 'ward_overalls_denim_fem', 'ward_boots_leather_fem'],
      greeting: ['*needle going, not looking up* Mind the floats. Every one you step on is an hour of my life.', 'Inland folk always stare at the wreck first. Then the sea. Then they ask where the road goes.'],
      topics: [
        { q: 'The wreck', a: [`"The Tidewreck. Named the whole coast after her. Came in on a spring tide before my mother was born and never left. The gulls own her now."`] },
        { q: 'The reef', a: [`"There's a black throat in the reef down south, drowned to the lip most days. It only breathes at the lowest ebb. The Harbourmaster keeps the tide tables. Ask him, not me."`] },
        { q: 'Driftwood', a: [`"The sea pays in wood. Dry it, burn it, sell the straight bits to Saltbreak for boat ribs. The crooked bits I keep. They have more to say."`] },
      ] },
    { ...at(7, 19), facing: 'up', name: 'Tidewarden Ossery', speed: 0, expression: 'neutral',
      parts: ['body_tan', 'head_tan', 'brows_chestnut', 'cut_buzzcut_black', 'ward_polo_navy', 'ward_cuffed_tan', 'ward_boots_black'],
      greeting: ['*a warden\'s badge, a tired face* You came over the gorge? Then you\'ve a grapple and a reason. Keep both to yourself and we\'ll get on.', 'Saltbreak\'s up the north road. Cribbins is along the shore. Neither likes trouble.'],
      topics: [
        { q: 'The road east', a: [`"Farm lane's safe as houses, cliff path's quicker if someone's shifted the rockfall. Adders in the barley in summer. And the bats under the brook bridge — mind your head."`] },
        { q: 'Smugglers', a: [`"Officially? There are none. Unofficially, a man called Jass runs half the harbour and I'm paid too little to notice. Don't make me notice."`] },
        { q: 'The lighthouse', a: [`"Holden's light. Up the headland path. He won't say it, but he likes the company. Don't stay past dark unless you like stairs."`] },
      ] },
    { ...at(14, 8), facing: 'left', name: 'Tam the Beachcomber', speed: 0, expression: 'happy',
      parts: ['body_ivory', 'head_old_ivory', 'brows_chestnut', 'cut_messy1_white', 'ward_vneck_wine', 'ward_shorts_tan', 'ward_boots_leather', 'ward_eyepatch'],
      greeting: ['*holding up a green glass float like a jewel* Look at that. The sea made that. Well. Somebody made it. The sea delivered it.', 'Every tide brings something. Mostly kelp. Once, a boot with nobody in it, thank the Flame. Mostly kelp.'],
      topics: [
        { q: 'Finds', a: [`"Bottles, floats, a brass button off a king's coat. Best thing I ever found was a whole cask of wine. Second best thing was the morning after."`] },
        { q: 'The wreck in the brook', a: [`"Back up the road, where the brook meets the sea — there's a little wreck on her side, hold still shut. Something heavy in it, by the way she sits. I can't reach it. Maybe you'll have the knack, one day."`] },
      ] },
  ]; }

TIDEWRECK_COAST.interactables = [
  // the tide caves: the black throat at the east end of the cliff path (ST2 is played inside: cave_tide)
  { via: 'door', key: 'prop_door', marker: 'prop_cave_open', tint: 0x6a9aa4, scale: 0.6, solid: false, x: (COAST_OTX + 32) * TILE + TILE / 2, y: (288 + 14) * TILE + TILE / 2, to: 'cave_tide', prompt: 'The tide caves' },
  // Holden's lighthouse: walk up the headland path into its painted door (an invisible walk-in trigger, as every house)
  { via: 'door', key: 'prop_door', solid: false, x: (COAST_OTX + 22) * TILE + TILE / 2, y: (288 + 9) * TILE + TILE / 2, to: 'lighthouse_f1', prompt: 'Enter the lighthouse' },
  { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: (COAST_OTX + 12) * TILE + TILE / 2, y: 294 * TILE + TILE / 2, to: 'city_saltbreak', prompt: 'Enter Saltbreak' },
  { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: (COAST_OTX + 15) * TILE + TILE / 2, y: 305 * TILE + TILE / 2, to: 'vil_cribbins', prompt: 'Enter Cribbins Cove' },
  { via: 'door', key: 'prop_door', marker: 'prop_cave_open', tint: 0x6a9aa4, scale: 0.8, solid: false, x: (COAST_OTX + 23) * TILE + TILE / 2, y: 312 * TILE + TILE / 2, to: 'dgn_vault', prompt: 'The Drowned Vault',
    gate: { quest: 'M13', done: true, msg: 'A black throat in the reef, drowned to the lip. Someone in Saltbreak will know when this tide ebbs.' } },
];
{ const ex = (tx) => 288 * TILE + tx * TILE + TILE / 2, ey = (ty) => 328 * TILE + ty * TILE + TILE / 2;
  EMBERWOOD.npcs = [{ tx: 9, ty: 13, x: ex(9), y: ey(13), facing: 'down', name: 'Vinizar the Glad', speed: 0, expression: 'happy', adultOnly: true, quest: 'CAM6',   // CAM6 The Chill Prophet
    parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_auburn', 'beard_gray', 'shirt_leather', 'pants_brown', 'shoes_brown'],
    greeting: ['*raising a cup of what was water a moment ago* Sit! There is always bread. There is ALWAYS bread.'] }]; }
EMBERWOOD.interactables = [
  { via: 'door', key: 'prop_door', marker: 'prop_sign', tint: 0x9a8f6a, solid: false, x: 317 * TILE + TILE / 2, y: 343 * TILE + TILE / 2, to: 'vil_thornwell', prompt: 'Enter Thornwell' },
  { via: 'door', key: 'prop_door', marker: 'prop_cave_open', tint: 0xa07060, scale: 0.8, solid: false, x: 306 * TILE + TILE / 2, y: 351 * TILE + TILE / 2, to: 'dgn_hollow', prompt: 'Ember Hollow',
    gate: { quest: 'M15', done: true, msg: 'Heat and killing cold pour out of the hollow by turns. The settlers in Thornwell will know what it takes to go in.' } },
];

// --- HOLLOW SPIRE (N of the Peaks; seam Peaks.N tile 218; firefrost+4-shard ascent) ----------
export const HOLLOW_SPIRE = greyboxRegion({
  key: 'Spire', otx: 288, oty: 178, W: 36, H: 40, mapColor: 0xb8c2d0,
  gate: { tx: 31, ty: 38, w: 3, h: 2, deed: 'tool_firefrost', msg: 'The frozen ascent bars the way — only firefrost, and the four shards together, open the Spire.' },
  walk: [
    [31, 31, 3, 9],    // entry (S, from the Peaks)
    [14, 30, 20, 4],   // switchback 1
    [14, 14, 4, 20],   // up the W flank
    [14, 14, 18, 4],   // switchback 2
    [28, 4, 4, 14],    // up the E flank
    [10, 2, 20, 6],    // the SUMMIT — Binding Chamber (shard_5) — meets the E flank at x28-29
    [8, 18, 7, 7],     // a hidden side-ledge (secret) — meets the W flank at x14 (kept ≤8 to stay channelled)
  ],
  // (the greybox grant square is gone — Shard V is won in the Binding Chamber, dgn_spire, at the summit)
});
// THE SPIRE'S PEOPLE + WAY IN. Sela waits at the foot of the ascent once the fourth shard is found (M17, hosted
// here); the Binding Chamber's door sits at the summit, opened by the climb (M18).
{ const sx = (tx) => 288 * TILE + tx * TILE + TILE / 2, sy = (ty) => 178 * TILE + ty * TILE + TILE / 2;
  HOLLOW_SPIRE.npcs = [{ tx: 31, ty: 34, x: sx(31), y: sy(34), facing: 'right', name: 'Sela', adultOnly: true, speed: 0, expression: 'neutral', quest: 'M17',
    showAfter: 'M16', hideAfter: 'M17',
    parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_parted_gray', 'shirt_plum', 'pants_brown', 'shoes_brown_fem'],
    greeting: ['*the oracle stands where the ice begins, hands folded, as if she has been waiting a long time* Four shards. Come here, child.'] }];
  HOLLOW_SPIRE.interactables = [
    { via: 'door', key: 'prop_door', marker: 'prop_cave_open', tint: 0xb8c2d0, scale: 0.8, solid: false, x: sx(18), y: sy(3), to: 'dgn_spire', prompt: 'The Binding Chamber',
      gate: { quest: 'M18', done: true, msg: 'A door of old, white stone, warm to the touch. Something on the other side is breathing. Not yet — the climb is not finished.' } }];
}

// =============================================================================
// INTERIOR / AREA-TRANSITION system (Phase 0). An interior is just a REGION placed in a reserved,
// far corner of the world (tiles 520+, away from every overworld region) — so the proven streaming,
// _buildRegion, pixel-truth collision, depth-sort, interaction-classes, navGates and SAVE deltas all
// apply UNCHANGED. A `via:'door'` interactable teleports the player in/out (OverworldScene._enterArea);
// floors are just more interior regions reached by stairs. `interior:true` enclosed rooms (walls all
// round, walkable inside), greybox (a floor patch — Phase 2/3 art them). spawn = where you appear inside.
// =============================================================================
// DOOR SPRITE OFFSET — push a door's VISUAL one tile toward its room's nearest wall so it reads as a
// doorway IN the wall (not free-standing mid-floor). The walk-trigger tile (door.x/y) is unchanged.
const ROOM_SPECS_PENDING = [];
export { ROOM_SPECS_PENDING as ROOM_SPEC_LIST };
function doorWallOffset(tx, ty, W, H) {
  // INSET the interior exit door further INTO its wall (Van's note) — push it 1.35 tiles toward the wall so
  // it reads as a doorway recessed in the wall, not sitting proud of it.
  const D = Math.round(TILE * 0.7);   // a gentle inset — the door sits in the wall EDGE, not buried past it (1.35T pushed the exit door a full tile into the wall: buried + awkward at the threshold)
  const toL = tx, toR = (W - 1) - tx, toT = ty, toB = (H - 1) - ty, m = Math.min(toL, toR, toT, toB);
  if (m === toB) return { spriteDy: D }; if (m === toT) return { spriteDy: -D };
  if (m === toR) return { spriteDx: D }; return { spriteDx: -D };
}
function interiorRegion(spec) {
  ROOM_SPECS_PENDING.push(spec);
  const { key, otx, oty, W, H, doors = [], chests = [], furniture = [], npcs = [], spawn, floor = 'dirt', mapColor = 0x2a2620, groundTint = null, room = null } = spec;
  const ox = otx * TILE, oy = oty * TILE;
  const walkable = [], gated = [], colliders = [], props = [];
  for (let ty = 0; ty < H; ty++) {
    walkable[ty] = new Uint8Array(W); gated[ty] = new Uint8Array(W);
    for (let tx = 0; tx < W; tx++) {
      const wall = tx === 0 || ty === 0 || tx === W - 1 || ty === H - 1;
      walkable[ty][tx] = wall ? 0 : 1;
      if (wall) colliders.push({ x: ox + tx * TILE + TILE / 2, y: oy + ty * TILE + TILE / 2, w: TILE, h: TILE });
    }
  }
  // FURNITURE — a solid piece carves its tile out of the nav (collider + non-walkable) so navGates
  // still validate the body routes around it; the prop itself is drawn solid:false (the collider blocks).
  for (const f of normalizeRoom(spec)) {   // ROOM PLACEMENT RULES (roomRules.js) — wall-backed pull-back, hung-item window clearance
    const wx = ox + f.tx * TILE + TILE / 2, wy = oy + f.ty * TILE + TILE / 2;
    // BASE-ANCHORED (oy:1): the prop sits ON tile (f.tx,f.ty) and grows UP, so tall items never clip the
    // back wall or split. The carved/solid tile is the BASE (f.ty) — the front face the player bumps.
    props.push({ key: f.key, x: wx + (f.dx || 0), y: wy + TILE / 2 + (f.dy || 0), solid: false, scale: f.scale || 1, tint: f.tint, oy: 1, flat: !!f.flat, glow: f.glow });
    if (f.solid) {
      // COLLIDER FROM THE SPRITE (BUILD-RULES B4; Van 2026-12-11 "collision that doesn't make sense"): was a fixed
      // 1×1 tile whatever the piece — you walked through half a table and bumped air beside a stool. Now: the
      // OPAQUE width (scaled) × a ground-depth band (≤ 22px) whose bottom is the piece's base. Nav carves every
      // tile it covers so routes still validate.
      const ob = OPAQUE_BOUNDS[f.key], d = PROPS[f.key], sc = f.scale || 1;
      let cw = TILE, ch = TILE, cx = wx + (f.dx || 0), cb = wy + TILE / 2 + (f.dy || 0);
      if (ob && d) {
        cw = Math.max(12, (ob.x1 - ob.x0 + 1) * sc); ch = Math.max(12, Math.min(22, (ob.y1 - ob.y0 + 1) * sc));
        cx = wx + (f.dx || 0) + (((ob.x0 + ob.x1 + 1) / 2) - d.width / 2) * sc;
        cb = wy + TILE / 2 + (f.dy || 0) - (d.height - 1 - ob.y1) * sc;     // base = the lowest opaque row
      }
      // a wall-backed piece on the back row keeps that WHOLE row tile solid (no squeeze-strip between it and row 2)
      if (ROOM_RULES.WALL_BACKED.test(f.key) && f.ty === 1) { cb = wy + TILE / 2; ch = TILE; }
      colliders.push({ x: cx, y: cb - ch / 2, w: cw, h: ch });
      const tx0 = Math.floor((cx - cw / 2 + 1) / TILE), tx1 = Math.floor((cx + cw / 2 - 1) / TILE), ty0 = Math.floor((cb - ch + 1) / TILE), ty1 = Math.floor((cb - 1) / TILE);
      walkable[f.ty][f.tx] = 0;
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (walkable[ty] && tx > 0 && tx < W - 1 && ty > 0 && ty < H - 1) walkable[ty][tx] = 0;
    }
  }
  // FRONT-WALL EXIT in a built room = an OPENING (Van 2026-12-11 "maybe just an opening from inside coming out"):
  // no door slab poking out of the wall — the wall is cut and you see the path outside (OverworldScene._buildExitOpening).
  const isFront = (d) => (H - 1 - d.ty) <= Math.min(d.tx, d.ty, W - 1 - d.tx);
  const isTop = (d) => d.ty <= 1;   // a way out through the TOP edge (the towns' road out, top-left)
  const interactables = doors.map((d) => ({ via: 'door', key: 'prop_door', solid: false, x: ox + d.tx * TILE + TILE / 2, y: oy + d.ty * TILE + TILE / 2, to: d.to, prompt: d.label || 'Go', gate: d.gate || null, stairs: !!d.stairs, opening: !!d.opening || (d.to === 'back' && !d.stairs && !d.marker && (isFront(d) || isTop(d))), openingSide: (d.to === 'back' && !isFront(d) && isTop(d)) ? 'top' : 'bottom', ...(d.marker ? { marker: d.marker, scale: d.scale, spriteDy: 0 } : doorWallOffset(d.tx, d.ty, W, H)) }));   // a marker stands ON its floor tile (a back-wall inset clipped it off-camera)   // d.marker: a non-door way through (a cave's tunnel down)
  const chestData = chests.map((c) => ({ ...c, id: c.id, x: ox + c.tx * TILE + TILE / 2, y: oy + c.ty * TILE + TILE / 2, gold: c.gold || 15, private: !!c.private }));
  return {
    key, origin: { x: ox, y: oy }, widthTiles: W, heightTiles: H, bounds: { x: ox, y: oy, w: W * TILE, h: H * TILE },
    route: true, interior: true, mapColor, groundTint,
    // ROOM (RELEASE-PLAN-45 step 3): a built room — plank floor + a back wall face with wainscot + windows + wall caps
    // (drawn by OverworldScene._buildRoom). Rooms WITHOUT `room` keep the old autotiled floor patch.
    terrain: { patches: room ? [] : [{ set: floor, rects: [[1, 1, W - 2, H - 2]] }] },
    room,
    colliders, props,
    npcs: npcs.map((n) => ({ ...n, x: ox + n.tx * TILE + TILE / 2, y: oy + n.ty * TILE + TILE / 2 })),
    chests: chestData, interactables,
    doorTiles: doors.map((d) => ({ tx: d.tx, ty: d.ty, stairs: !!d.stairs })),   // LOGICAL door tiles (un-inset) for the furniture-zone gate
    spawn: { x: ox + spawn.tx * TILE + TILE / 2, y: oy + spawn.ty * TILE + TILE / 2 },
    nav: { walkable, gated, W, H },
  };
}

// villager parts presets for interior residents/keepers (composed from PARTS; no named-overworld-NPC dup)

const KEEP_OLD = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'shirt_leather', 'pants_brown', 'shoes_brown'];
const KEEP_FEM = ['body_fem', 'head_fem', 'brows_chestnut', 'hair_bob_blonde', 'shirt_forest', 'pants_brown', 'shoes_brown_fem'];
const KEEP_SMITH = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_leather', 'pants_brown', 'shoes_brown'];

// The Copper Tankard — floor 1 (front room) + floor 2 (rooms upstairs). And a 2-floor test dungeon.
export const TANKARD_F1 = interiorRegion({
  key: 'tankard_f1', otx: 520, oty: 520, W: 14, H: 10, floor: 'dirt', mapColor: 0x6b4a2e, spawn: { tx: 3, ty: 8 },
  room: { floor: 'dark', wall: 'brown', panel: 'dark', windows: [5, 8] },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 2, ty: 8, to: 'back', label: 'Leave (back outside)' }, { tx: 11, ty: 1, to: 'tankard_f2', label: 'Upstairs →', stairs: true }],
  furniture: [
    { tx: 2, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 }, { tx: 5, ty: 4, key: 'prop_table', solid: true, scale: 0.7 }, { tx: 8, ty: 6, key: 'prop_table', solid: true, scale: 0.7 },
    // a lived-in common room: the hearth rug, kegs + crockery behind the keeper, a painting between the windows
    { tx: 5, ty: 4, key: 'prop_rug_rose', flat: true, scale: 0.8, dx: 8 }, { tx: 7, ty: 1, key: 'prop_painting_falls', flat: true, dy: -42, dx: -16 },
    { tx: 9, ty: 1, key: 'prop_barrel', solid: true }, { tx: 10, ty: 1, key: 'prop_barrel', solid: true }, { tx: 12, ty: 1, key: 'prop_shelf_dishes', solid: true },
    { tx: 7, ty: 6, key: 'prop_chair_side', solid: true }, { tx: 1, ty: 4, key: 'prop_plant_fern', solid: true, dx: 4 },
    { tx: 11, ty: 5, key: 'prop_table', solid: true, scale: 0.7 }, { tx: 12, ty: 7, key: 'prop_barrel', solid: true }, { tx: 4, ty: 5, key: 'prop_stool', solid: true }, { tx: 6, ty: 5, key: 'prop_stool', solid: true },
  ],
  // Wayne Kerr holds the corner table (SG5 The Tankard Songs)
  npcs: [{ tx: 10, ty: 5, facing: 'right', name: 'Wayne Kerr', speed: 0, expression: 'happy', quest: 'SG5', parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_black', 'beard_gray', 'shirt_forest', 'pants_brown', 'shoes_brown'], greeting: ['*raises a tankard at nobody in particular* This corner is MINE. The songs are everybody\'s.'] }, { tx: 12, ty: 4, facing: 'down', name: 'Tavernkeeper', speed: 0, expression: 'happy', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_auburn', 'beard_gray', 'shirt_maroon', 'pants_black', 'shoes_brown'], greeting: ['The keeper polishes a tankard. "Ale or a room? Rooms are upstairs."'] }],
  chests: [{ tx: 7, ty: 5, id: 'tankard_f1_chest', gold: 20 , private: true }],
});
export const TANKARD_F2 = interiorRegion({
  key: 'tankard_f2', otx: 590, oty: 520, W: 14, H: 10, floor: 'dirt', mapColor: 0x7a5638, spawn: { tx: 11, ty: 2 },
  room: { floor: 'mid', wall: 'tan', panel: 'dark', windows: [4, 7] },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 10, ty: 1, to: 'back', label: 'Downstairs ↓', stairs: true }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 5, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 8, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 },
    { tx: 11, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 },
  ],
  chests: [{ tx: 6, ty: 5, id: 'tankard_f2_chest', gold: 30 , private: true }],
  // HONEST ROLO, the fence (docs/FENCE-SPEC.md): rents the front room; adult era only; deals with the shady, plays dumb otherwise
  npcs: [{ tx: 3.5, ty: 4.2, facing: 'down', name: 'Honest Rolo', speed: 0, expression: 'neutral', adultOnly: true, shop: 'rolo_fence',
    parts: ['body_ivory', 'head_plump', 'brows_chestnut', 'hair_parted_gray', 'shirt_leather', 'pants_black', 'shoes_brown'],
    greeting: ['*counts something under the blanket, very fast* Never heard of you, friend. Lovely weather for it.'],
    topics: [
      { q: 'What are you selling?', a: ['"Selling? Me? I\'m a simple traveller. A traveller with a very heavy satchel."', '"I only talk business with people who\'ve... got some business. You look honest. It\'s a shame."'] },
      { q: 'Why "Honest" Rolo?', a: ['"Because I\'ve never once lied about what I am." *a long pause* "Which is honest."'] },
    ] }],
});
export const TEST_CAVE_F1 = interiorRegion({
  key: 'cave_f1', otx: 520, oty: 590, W: 14, H: 10, floor: 'rock', mapColor: 0x4a4540, spawn: { tx: 3, ty: 8 },
  // THE BOARDED CAVE (GH4) — a real cave, not a room: rock heaps along the walls, the way down a dark tunnel-mouth
  // in the back wall (no wooden house doors in a cave), daylight back out through the front.
  doors: [{ tx: 2, ty: 8, to: 'back', label: 'Climb back out', opening: true }, { tx: 11, ty: 2, to: 'cave_f2', label: 'Go deeper ↓', marker: 'prop_cave_open', scale: 0.55 }],
  chests: [{ tx: 7, ty: 5, id: 'cave_f1_chest', gold: 15 }],
  furniture: [{ key: 'prop_rock_boulder', tx: 1, ty: 2, solid: true, scale: 0.8, tint: 0x9a958e }, { key: 'prop_rock_small', tx: 5, ty: 1, solid: true, tint: 0x9a958e },
    { key: 'prop_rock_small', tx: 12, ty: 5, solid: true, tint: 0x9a958e }, { key: 'prop_rock_boulder', tx: 12, ty: 8, solid: true, scale: 0.7, tint: 0x9a958e },
    { key: 'prop_rock_small', tx: 8, ty: 8, solid: true, scale: 0.8, tint: 0x9a958e }, { key: 'prop_crate', tx: 4, ty: 4, solid: true, tint: 0x9a8f80 }],
});
export const TEST_CAVE_F2 = interiorRegion({
  key: 'cave_f2', otx: 590, oty: 590, W: 14, H: 10, floor: 'rock', mapColor: 0x3f3a36, spawn: { tx: 10, ty: 3.5 },
  // the chamber beneath the chapel: the weeping-flame shrine (GH4 site, west wall), a dead ember-seat, old bones
  doors: [{ tx: 10, ty: 2, to: 'back', label: 'Climb up ↑', marker: 'prop_cave_open', scale: 0.55 }],
  chests: [{ tx: 11, ty: 7, id: 'cave_f2_chest', gold: 40 }],
  furniture: [{ key: 'prop_rock_boulder', tx: 1, ty: 7, solid: true, scale: 0.8, tint: 0x9a958e }, { key: 'prop_rock_small', tx: 7, ty: 1, solid: true, tint: 0x9a958e },
    { key: 'prop_rock_small', tx: 12, ty: 3, solid: true, scale: 0.8, tint: 0x9a958e }, { key: 'prop_candle', tx: 3, ty: 4, tint: 0x8a8070 }, { key: 'prop_candle', tx: 5, ty: 4, tint: 0x8a8070 },
    { key: 'prop_grave_headstone', tx: 7, ty: 8, solid: true, tint: 0x8a8478 }],
});
// =============================================================================
// CONTENT-SIZED WORLD LAYOUT (greybox, walkable) — the WORLD-MAP-PLAN built as separate enterable
// scenes (the approved structure: overworld + separate scenes). griddedSettlement() auto-BLOCKS OUT a
// place at its content-sized footprint: a STREET GRID (walkable lanes every `pitch` tiles, `street`
// wide) with BUILDING-FOOTPRINT blocks (solid) between → a city reads as streets + districts, a village
// as a few blocks + a lane. Walls all round; the entry door at the spawn; district CHESTS (markers).
// navGate-validated (the street grid connects spawn → exit + every chest). Greybox only — NO art.
// =============================================================================
const SOLID_DRESS = /^prop_(barrel|crate|well|cart|wagon|rock|boulder|statue|fountain|anvil|wreck|stump|log)/;   // town dressing that BLOCKS (docks, signs, flowers, decals stay walkable)
function griddedSettlement(spec) {
  const { key, otx, oty, W, H, pitch = 7, street = 2, floor = 'dirt', mapColor = 0x3a3a3a, label, doors = [], chests = [],
    groundTint = null, buildings = [], npcs = [], dressing = [], spawnTile = null, groundWash = [] } = spec;
  const ox = otx * TILE, oy = oty * TILE;
  const walkable = [], gated = [], colliders = [], props = [], floorRects = [];
  const dressed = buildings.length > 0;   // a finished town (real buildings) suppresses the greybox footprint-markers
  for (let ty = 0; ty < H; ty++) {
    walkable[ty] = new Uint8Array(W); gated[ty] = new Uint8Array(W);
    for (let tx = 0; tx < W; tx++) {
      const wall = tx === 0 || ty === 0 || tx === W - 1 || ty === H - 1;
      const onStreet = (tx % pitch) < street || (ty % pitch) < street;   // the street lattice
      const w = !wall && onStreet;
      walkable[ty][tx] = w ? 1 : 0;
      const wx = ox + tx * TILE + TILE / 2, wy = oy + ty * TILE + TILE / 2;
      if (!wall) floorRects.push([tx, ty, 1, 1]);   // FLOOR the WHOLE interior (continuous ground — the building blocks are floored under the buildings, NOT black void)
      if (!w) { colliders.push({ x: wx, y: wy, w: TILE, h: TILE });   // every non-walkable tile (walls + blocks) is a solid collider
        if (!dressed && !wall && (tx % pitch) === street && (ty % pitch) === street) props.push({ key: 'prop_sign', x: wx, y: wy, solid: false, scale: 0.5, tint: 0x8a96a8 }); } // greybox footprint marker (only when not dressed)
    }
  }
  // REAL buildings dressed onto the block footprints (visual — the block tiles already collide) + decor.
  for (const b of buildings) props.push({ key: b.key, x: ox + b.tx * TILE + TILE / 2, y: oy + b.ty * TILE + TILE / 2 + (b.dy || 0), solid: false, scale: b.scale || 1, tint: b.tint, frost: !!b.frost });
  for (const d of dressing) {
    props.push({ key: d.key, x: ox + d.tx * TILE + TILE / 2, y: oy + d.ty * TILE + TILE / 2 + (d.dy || 0), solid: false, scale: d.scale || 1, tint: d.tint, frost: !!d.frost });
    // SOLID DRESSING (Van 2026-12-12 'object collision'): a town's barrels, crates, carts, wells were drawn with NO collider
    // (you walked through them). Same rule as interior furniture (BUILD-RULES B4): the opaque width x a ground band at
    // the base, centred on the sprite (drawn at its centre here), and the tile under it is carved from the nav grid.
    const ob = OPAQUE_BOUNDS[d.key], pd = PROPS[d.key], sc = d.scale || 1;
    if ((d.solid ?? SOLID_DRESS.test(d.key)) && ob && pd) {
      const cw = Math.max(12, (ob.x1 - ob.x0 + 1) * sc), chh = Math.max(10, Math.min(20, (ob.y1 - ob.y0 + 1) * sc));
      const cx = ox + d.tx * TILE + TILE / 2 + (((ob.x0 + ob.x1 + 1) / 2) - pd.width / 2) * sc;
      const cb = oy + d.ty * TILE + TILE / 2 + (d.dy || 0) + ((ob.y1 + 1) - pd.height / 2) * sc;   // the base (sprite centred on its tile)
      colliders.push({ x: cx, y: cb - chh / 2, w: cw, h: chh });
      const bty = Math.floor((cb - 1 - oy) / TILE), btx = Math.floor((cx - ox) / TILE);
      if (walkable[bty] && btx > 0 && btx < W - 1) walkable[bty][btx] = 0;
    }
  }
  // the town's way OUT is an OPENING in its border (Van 2026-12-12: every way out is the new opening, no door slab)
  const interactables = doors.map((d) => ({ via: 'door', key: 'prop_door', solid: false, x: ox + d.tx * TILE + TILE / 2, y: oy + d.ty * TILE + TILE / 2, to: d.to, prompt: d.label || 'Go', gate: d.gate || null, stairs: !!d.stairs, ...doorWallOffset(d.tx, d.ty, W, H),
    ...(d.to === 'back' && !d.stairs ? { opening: true, openingSide: d.ty <= 1 ? 'top' : 'bottom' } : {}) }));
  const chestData = chests.map((c) => ({ ...c, id: c.id, x: ox + c.tx * TILE + TILE / 2, y: oy + c.ty * TILE + TILE / 2, gold: c.gold || 20, private: !!c.private }));
  const sp = spawnTile || { tx: 1, ty: 1 };
  return {
    key, label, origin: { x: ox, y: oy }, widthTiles: W, heightTiles: H, bounds: { x: ox, y: oy, w: W * TILE, h: H * TILE },
    route: true, interior: true, settlement: true, mapColor, groundTint,
    terrain: { patches: [{ set: floor, rects: floorRects }] },
    colliders, props, groundWash,
    npcs: npcs.map((n) => ({ ...n, x: ox + n.tx * TILE + TILE / 2, y: oy + n.ty * TILE + TILE / 2 })),
    chests: chestData, interactables,
    spawn: { x: ox + sp.tx * TILE + TILE / 2, y: oy + sp.ty * TILE + TILE / 2 },
    nav: { walkable, gated, W, H },
  };
}

// THE HALVED-SCOPE WORLD: 1 city + 2 towns + 5 villages + 2 dungeons (greybox, walkable). Far band
// (tiles 400+), entered by doors from Greenhollow's WORLD-LAYOUT board (reachable + walkable).
// SALTBREAK (the Coast city) — BUILT from the locked spec (MASTER-WORLD-SPEC §2 + the audit): a storm harbour
// of smugglers vs harbour authority. Dressed onto the FROZEN griddedSettlement/door pattern (as Fenwick/Mirefen),
// pitch 7 kept so the 4 district chest-seeds (docks 7,7 · market 28,14 · mansion 49,28 · backstreet 14,28) stay on
// walkable lanes. Cast + shop placed per spec roles. NOTE: the LIGHTHOUSE building is an art GAP (no lighthouse
// sprite) → omitted, flagged; M13/M14/ST quests need the Coast quest-set loaded into the runtime QuestEngine
// (a separate wiring item) to be live-startable — the Harbourmaster is placed + talkable now.
const COAST_FOLK = [
  ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_leather', 'pants_black', 'shoes_brown'], // weathered Harbourmaster (authority)
  ['body_tan', 'head_tan', 'brows_chestnut', 'hair_black', 'shirt_amber', 'pants_brown', 'shoes_brown'],                           // Hugh Jass (smuggler)
  ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_teal', 'pants_brown', 'shoes_brown'],    // Holden McGroin (old keeper)
  ['body_deep', 'head_deep', 'brows_chestnut', 'hair_black', 'shirt_forest', 'pants_brown', 'shoes_brown_fem'],                     // a fisher / market trader
];
const _SB_DRESS = [];
for (let x = 4; x <= 11; x++) _SB_DRESS.push({ tx: x, ty: 3, key: 'prop_dock' });                                                    // the boardwalk along the N waterfront
_SB_DRESS.push({ tx: 16, ty: 2, key: 'prop_wreck', scale: 0.85 });                                                                   // the namesake beached shipwreck
_SB_DRESS.push({ tx: 9, ty: 2, key: 'prop_boat' });                                                                                  // a rowboat at the dock
_SB_DRESS.push({ tx: 5, ty: 5, key: 'prop_barrel' }, { tx: 12, ty: 5, key: 'prop_barrel', tint: 0x8a7a6a }, { tx: 23, ty: 13, key: 'prop_barrel' }, { tx: 12, ty: 26, key: 'prop_barrel', tint: 0x6a6258 });
export const CITY_SALTBREAK = griddedSettlement({ key: 'city_saltbreak', label: 'SALTBREAK (city)', otx: 400, oty: 400, W: 56, H: 40, pitch: 7, street: 2, mapColor: 0x4a6e8a,
  floor: 'dirt', groundTint: 0xb3ab97, spawnTile: { tx: 4, ty: 1 },   // sandy-grey shore tint; arrive on the quayside
  doors: [
    { tx: 1, ty: 1, to: 'back', label: 'Leave Saltbreak' },
    { tx: 28, ty: 11, to: 'gh_store', label: 'Enter the market' },     // the market hall (existing store interior + shop)
    { tx: 32, ty: 21, to: 'house_v2', label: 'Enter the tavern' },     // the dockside tavern
    { tx: 49, ty: 25, to: 'house_v5', label: 'Enter the manor' },      // the merchant mansion (inland SE)
    { tx: 14, ty: 25, to: 'house_v3', label: 'Enter the tenement' },   // a backstreet tenement
  ],
  buildings: [
    { tx: 25, ty: 11, key: 'prop_house_paneled', scale: 0.66, tint: 0x9aa6ac, dy: -6 },   // MARKET hall (central)
    { tx: 32, ty: 18, key: 'prop_house_paneled', scale: 0.66, tint: 0x8a8478, dy: -6 },   // TAVERN
    { tx: 46, ty: 25, key: 'prop_house_a', scale: 0.6, tint: 0xa6a09a, dy: -8 },          // MANSION (inland SE)
    { tx: 11, ty: 25, key: 'prop_house_b', scale: 0.64, tint: 0x6e6a64, dy: -6 },         // BACKSTREET tenement (underworld, dark)
    { tx: 18, ty: 25, key: 'prop_house_b', scale: 0.64, tint: 0x726c66, dy: -6 },         // BACKSTREET tenement
    { tx: 39, ty: 11, key: 'prop_house_b', scale: 0.62, tint: 0x8a857c, dy: -6 },         // a housing row
  ],
  dressing: _SB_DRESS,
  npcs: [
    { tx: 8, ty: 7, facing: 'down', name: 'Harbourmaster', speed: 0, expression: 'neutral', parts: ['body_deep', 'head_deep', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_teal', 'pants_black', 'shoes_brown'], quests: ['M13'],
      greeting: ['*squints out at the grey swell* Another inland face. Mind yourself here — half this town runs honest nets and the other half runs Hugh Jass\'s contraband, and the two are a bad word from blood.', "Storm's always coming in off the Tidewreck. Keep your feet on the boards and your nose out of the backstreets."],
      topics: [
        { q: 'The smugglers', a: [`"Hugh Jass and his crew. Run goods past the king's tithe through the tide-caves. Half the harbour looks the other way — the other half I'd hang if the law reached this far out."`] },
        { q: 'The lighthouse', a: [`"Old Holden keeps the light on the point. Kept it for his boy, once — the sea took the lad and Holden kept the lamp anyway. Go easy on him."`] },
        { q: 'The drowned oracle', a: [`"*lowers his voice* They say one of the Flame's own oracles refused the lie and washed up here, years back. Her papers are up in the lighthouse, if Holden lets you look. Some truths the sea keeps better than the temple."`] },
      ] },
    // (15,23), not (14,24): he stood on the tenement door's approach, so walking up to talk stepped you INTO the house
    { tx: 15, ty: 23, facing: 'down', name: 'Hugh Jass', speed: 35, expression: 'neutral', parts: COAST_FOLK[1], quest: 'ST1',
      greeting: ['*leaning in a backstreet doorway, eyeing the lane* You\'re not harbour law. Good. A body can make honest coin the dishonest way down here — if a body\'s got the nerve.', "Keep it quiet and we'll get along. The Harbourmaster's got eyes; I've got more."],
      topics: [
        { q: 'Contraband', a: [`"Tide-caves open at the ebb. Goods in, tithe-free, before the harbourmaster's done his rounds. Risk and reward, same as everything. You in?"`] },
        { q: 'The Harbourmaster', a: [`"Honest as the day's long and twice as dull. He'd love to see me swing. Won't, though — this town runs on what I move."`] },
      ] },
    // (Holden McGroin keeps his light on the Coast's point now: TIDEWRECK_COAST.npcs)
    { tx: 28, ty: 13, facing: 'down', name: 'Market trader Pell', speed: 0, expression: 'happy', parts: COAST_FOLK[3],
      greeting: ["Saltbreak market — tideglass, frostweave, and a hot pie if the morning's gone long. What'll it be?"],
      topics: [
        { q: 'Show me your wares', openshop: 'saltbreak_market', a: [`"Coast goods and contraband's cheaper cousin. Coin first, friend."`] },
        { q: 'The town', a: [`"Loud, salt-bitten, and half-honest. You'll either love it or be robbed by it. Sometimes both before noon."`] },
      ] },
    { tx: 26, ty: 8, facing: 'down', name: 'General Petibon', speed: 0, expression: 'happy', adultOnly: true, quest: 'CAM3',   // CAM3 The Short General
      parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_black', 'shirt_blue', 'pants_black', 'shoes_brown'],
      greeting: ['*one hand tucked in his coat* At ease. Everyone is at ease, below me.'] },
    { tx: 29, ty: 22, facing: 'right', name: 'Big Sal', speed: 0, expression: 'happy', adultOnly: true, quest: 'EDG1',   // EDG1 The Midnight Raid
      parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_ginger', 'shirt_maroon', 'pants_brown', 'shoes_brown_fem'],
      greeting: ['*raises a tankard the size of a bucket* Saltbreak born or Saltbreak sworn? Neither? We can fix that.'] },
    // the coast's bounty board, by the tavern door (ST4 The Wreck Wraith) — the same guild as the Peaks board
    { tx: 35, ty: 22, facing: 'left', name: 'Bounty-Master', speed: 0, expression: 'neutral', quest: 'ST4',
      parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_black', 'shirt_leather', 'pants_black', 'ward_boots_black', 'ward_eyepatch'],
      greeting: ['*tacks a fresh notice to the board* Guild work, coast rates. Read before you ask.'] },
    { tx: 22, ty: 8, facing: 'down', name: 'Shy Fisher', speed: 30, quest: 'EDG2', expression: 'neutral', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_blond', 'shirt_teal', 'pants_brown', 'shoes_brown'],
      greeting: ["*mending a net, barely looking up* ...Storm's coming. Always is. Mind the boards."],
      topics: [{ q: 'The nets', a: [`"Honest work, this. The sea gives if you don't grab. ...Not everyone here believes that."`] }] },
  ],
  chests: [{ tx: 5, ty: 7, id: 'saltbreak_docks', gold: 40 , owner: null }, { tx: 30, ty: 14, id: 'saltbreak_market', gold: 35 , owner: null }, { tx: 49, ty: 28, id: 'saltbreak_mansion', gold: 50 , owner: 'the mansion\'s master' }, { tx: 14, ty: 28, id: 'saltbreak_under', gold: 30 , owner: null }] });
export const TOWN_STONEREACH = griddedSettlement({ key: 'town_stonereach', label: 'Stonereach (town)', otx: 400, oty: 446, W: 36, H: 28, pitch: 8, street: 2, mapColor: 0x8a93a8,
  doors: [{ tx: 1, ty: 1, to: 'back', label: 'Leave Stonereach' }], chests: [{ tx: 8, ty: 8, id: 'stonereach_hall', gold: 30 , owner: 'the Stonereach hall' }, { tx: 24, ty: 16, id: 'stonereach_mine', gold: 25 , owner: null }],
  npcs: [   // CAM1 The Cynic in the Marble Hall: a lord too proud of his floor, and the barrel-philosopher who spits on it
    { tx: 12, ty: 16, facing: 'down', name: 'Lord Pellamy', speed: 0, expression: 'happy', adultOnly: true, quest: 'CAM1',
      parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_auburn', 'shirt_plum', 'pants_black', 'shoes_brown'],
      greeting: ['Tidewreck marble, every slab. Do wipe your feet.'] },
    { tx: 14, ty: 17, facing: 'left', name: 'Diogo the Barrel', speed: 0, expression: 'neutral', adultOnly: true,
      parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_leather', 'pants_brown', 'shoes_brown'],
      greeting: ['*from inside a barrel* Stand out of my light.'] },
  ] });
const MARSH_FOLK = [   // item 4: skin-tone + hair-colour variety across the marsh folk
  ['body_tan', 'head_tan', 'brows_chestnut', 'hair_black', 'shirt_leather', 'pants_brown', 'shoes_brown_fem'],         // Hagga-ish (tan, black)
  ['body_deep', 'head_deep', 'brows_chestnut', 'hair_black', 'shirt_forest', 'pants_brown', 'shoes_brown'],            // a fisher (deep skin)
  ['body_fem', 'head_fem', 'brows_chestnut', 'hair_parted_gray', 'shirt_teal', 'pants_brown', 'shoes_brown_fem'],      // a bog-woman (grey, teal)
  ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_ginger', 'shirt_blue', 'pants_black', 'shoes_brown'],           // a marsh lad (ginger)
];
export const TOWN_MIREFEN = griddedSettlement({ key: 'town_mirefen', label: 'Mirefen (town)', otx: 442, oty: 446, W: 34, H: 26, pitch: 8, street: 2, mapColor: 0x56988c,
  floor: 'dirt', groundTint: 0x7a8470, spawnTile: { tx: 4, ty: 1 },
  doors: [{ tx: 1, ty: 1, to: 'back', label: 'Leave Mirefen' }, { tx: 9, ty: 9, to: 'mirefen_hut', label: "Enter Yssa's hut" }],
  // weathered marsh-houses dressed onto the block footprints, bog-grey-green tinted
  buildings: [
    { tx: 5, ty: 5, key: 'prop_house_b', tint: 0x7c8470, dy: -6 },
    { tx: 13, ty: 5, key: 'prop_house_paneled', tint: 0x6e7860, dy: -6 },   // the moot-hall
    { tx: 21, ty: 5, key: 'prop_house_a', tint: 0x747c68, dy: -8 },
    { tx: 29, ty: 6, key: 'prop_house_b', tint: 0x6c7458, dy: -6 },
    { tx: 13, ty: 13, key: 'prop_house_b', tint: 0x788066, dy: -6 },
    { tx: 21, ty: 13, key: 'prop_house_paneled', tint: 0x707860, dy: -6 },
    { tx: 29, ty: 13, key: 'prop_house_b', tint: 0x6e7658, dy: -6 },
    { tx: 13, ty: 21, key: 'prop_house_a', tint: 0x727a66, dy: -8 },
    { tx: 22, ty: 21, key: 'prop_house_b', tint: 0x6c7458, dy: -6 },
    { tx: 5, ty: 13, key: 'prop_house_paneled', tint: 0x747e66, dy: -6 },   // fill the bare blocks
    { tx: 5, ty: 21, key: 'prop_house_b', tint: 0x788066, dy: -6 },
    { tx: 29, ty: 21, key: 'prop_house_a', tint: 0x6e7660, dy: -8 },
  ],
  dressing: [
    { tx: 28, ty: 17, key: 'prop_tree_pine', tint: 0x5b6358 },
    { tx: 8, ty: 16, key: 'prop_barrel', tint: 0x8a7a6a }, { tx: 17, ty: 9, key: 'prop_barrel', tint: 0x8a7a6a },
    { tx: 16, ty: 17, key: 'prop_bush', scale: 0.7, tint: 0x6b7560 }, { tx: 25, ty: 16, key: 'prop_bush', scale: 0.7, tint: 0x6b7560 },
    { tx: 6, ty: 8, key: 'prop_sign', scale: 0.8, tint: 0x9a8f6a },
  ],
  npcs: [
    { tx: 8, ty: 4, facing: 'down', name: 'Marsh-wife Bett', speed: 40, expression: 'neutral', parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_parted_gray', 'shirt_teal', 'pants_brown', 'shoes_brown_fem']},
    { tx: 16, ty: 8, facing: 'down', name: 'Fisher Coll', speed: 40, expression: 'neutral', parts: ['body_deep', 'head_deep', 'brows_chestnut', 'hair_black', 'shirt_forest', 'pants_brown', 'shoes_brown']},
    { tx: 9, ty: 16, facing: 'right', name: 'Old Mire', speed: 0, expression: 'sad', parts: MARSH_FOLK[0] },
    { tx: 24, ty: 9, facing: 'down', name: 'Reed-boy Tam', speed: 55, expression: 'happy', parts: MARSH_FOLK[3] },
  ],
  chests: [{ tx: 8, ty: 8, id: 'mirefen_elder', gold: 22 , owner: 'the Elder' }] });
// A FURNISHED Mirefen home (Elder Yssa's hut) — the proven interiorRegion+furniture pipeline, marsh-themed
// (weathered, dim). Walk in from the Mirefen street; walk out returns to the town (return-stack).
export const MIREFEN_HUT = interiorRegion({
  key: 'mirefen_hut', otx: 490, oty: 560, W: 11, H: 9, floor: 'dirt', mapColor: 0x3a4640, groundTint: 0x8a9088, spawn: { tx: 5, ty: 7 },
  room: { floor: 'dark', wall: 'brown', panel: 'dark', windows: [3] },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 7, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 8, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 }, { tx: 4, ty: 5, key: 'prop_table', solid: true, scale: 0.6 },
    { tx: 2, ty: 6, key: 'prop_plant_fern', solid: false, scale: 0.9 },   // a potted marsh-fern (was a garden bush growing indoors)
  ],
  // (no NPC: Yssa keeps the boardwalk outside all day; she was ALSO standing in here — one person in two places)
  npcs: [],
  chests: [{ tx: 9, ty: 5, id: 'mirefen_hut_chest', gold: 18 , private: true }],
});
const village = (key, label, otx, oty, color) => griddedSettlement({ key, label, otx, oty, W: 20, H: 16, pitch: 9, street: 2, mapColor: color, doors: [{ tx: 1, ty: 1, to: 'back', label: 'Leave ' + label }], chests: [{ tx: 9, ty: 9, id: key + '_chest', gold: 16, owner: null }] });
// FENWICK — a real small marsh-edge village (dressed). NOTE: its intended entry is the ⚡electric spur
// (Mirefen↔Fenwick) — DEFERRED to the abilities session; for now it stays reachable via the walk approach
// from the GH board (the door above) so the place is NOT orphaned. Flag: gate the board-door on electric
// once that ability exists.
export const VILLAGE_1 = griddedSettlement({ key: 'vil_fenwick', label: 'Fenwick', otx: 480, oty: 446, W: 20, H: 16, pitch: 9, street: 2, mapColor: 0x6e8a7a,
  floor: 'dirt', groundTint: 0x7e8872, spawnTile: { tx: 4, ty: 1 },
  doors: [{ tx: 1, ty: 1, to: 'back', label: 'Leave Fenwick' }, { tx: 5, ty: 10, to: 'fenwick_home', label: 'Enter the cottage' }],
  buildings: [
    { tx: 5, ty: 5, key: 'prop_house_b', tint: 0x7e8672, dy: -6 },
    { tx: 14, ty: 5, key: 'prop_house_paneled', tint: 0x728060, dy: -6 },
    { tx: 14, ty: 12, key: 'prop_house_b', tint: 0x76806a, dy: -6 },
    { tx: 5, ty: 12, key: 'prop_house_a', tint: 0x748068, dy: -8 },   // fill the SW block
  ],
  dressing: [
    { tx: 17, ty: 9, key: 'prop_barrel', tint: 0x8a7a6a },
    { tx: 8, ty: 11, key: 'prop_bush', scale: 0.7, tint: 0x6b7560 }, { tx: 11, ty: 3, key: 'prop_sign', scale: 0.8, tint: 0x9a8f6a },
  ],
  // AMBIENT LIFE (WS2) — marsh-edge village folk made talkable + alive on the frozen dialog system. No
  // shop here (economy gives Fenwick no keeper); speed-based wander keeps them on the walkable streets
  // (griddedSettlement does not offset schedule tiles, so these rely on wander, not phase schedules).
  npcs: [
    { tx: 8, ty: 1, facing: 'down', name: 'Fen-warden Harl', speed: 40, expression: 'neutral', parts: ['body_deep', 'head_deep', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_leather', 'pants_black', 'shoes_brown'],
      greeting: ['*leans on a staff, watching the reed-line* Fenwick. Last dry ground before the fen swallows it. Keep to the planks and you keep your boots.', "We don't bar the road, but we watch it. Strangers who mean well have nothing to fear from me."],
      topics: [
        { q: 'The village', a: [`"A dozen souls on the last firm ground. We fish the fringe, cut reed, and trade what the bog spares us. It's enough."`] },
        { q: 'The black water', a: [`"East, where the ground stops pretending. Looks like meadow, drinks like a grave. Children know to stay this side of the warden-stones."`] },
        { q: 'Mirefen', a: [`"Our nearest neighbours, up the bog-road. Stilt-houses and stubborn folk. We trade fish for their iron and pretend not to fear the witch they keep."`] },
      ] },
    { tx: 10, ty: 9, facing: 'down', name: 'Widow Sedge', speed: 0, expression: 'sad', parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_auburn', 'shirt_maroon', 'pants_brown', 'shoes_brown_fem'],
      greeting: ['*sits by a cold doorstep, hands folded* My man went to cut reed three winters past. The fen kept him. I keep his chair.', "Talk if you like. The quiet in this house is too loud some days."],
      topics: [
        { q: 'Your husband', a: [`"He knew the fen better than his own hands — and it took him anyway. That's the bog. It doesn't hate you. It just doesn't care."`] },
        { q: 'Staying on', a: [`"Where would I go? His grave's the fen, his chair's by my fire. A widow stays where her grief is buried. ...Mind the black water, you."`] },
      ] },
  ],
  chests: [{ tx: 7, ty: 9, id: 'vil_fenwick_chest', gold: 16, owner: null }] });
// Fenwick's furnished cottage (proven pipeline)
export const FENWICK_HOME = interiorRegion({
  key: 'fenwick_home', otx: 512, oty: 560, W: 10, H: 8, floor: 'dirt', mapColor: 0x3a4640, groundTint: 0x8a9088, spawn: { tx: 5, ty: 6 },
  room: { floor: 'warm', wall: 'tan', panel: 'dark', windows: [3] },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 7, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_table', solid: true, scale: 0.6 },
  ],
  npcs: [{ tx: 5, ty: 4, facing: 'down', name: 'Fenwick child', speed: 0, expression: 'happy', kid: true, protected: true, scale: 0.95, parts: ['child_body_tan_green', 'child_head', 'child_hair_black'] }],
  chests: [{ tx: 8, ty: 5, id: 'fenwick_home_chest', gold: 14 , private: true }],
});
export const VILLAGE_2 = village('vil_cribbins', 'Cribbins Cove', 504, 446, 0x4a90cf);
export const VILLAGE_3 = village('vil_cragfoot', 'Cragfoot', 528, 446, 0x93a0b8);
// oty 480 (was 466) — clears the oty446 town row (Stonereach/Mirefen are 26-28 tall and bled down to
// y472-474, overlapping these scenes → entering one landed you in the other). Far-band scenes must not
// overlap (each is a separate enterable area; regionAt picks ONE).
export const VILLAGE_4 = village('vil_oasis', 'Mirage Oasis', 400, 480, 0xd4ad6a);
// THORNWELL — the settlement CAUGHT between the wood's fever (M15): the WEST half charred and ash-grey, the EAST half
// rimed white with frost, a thin green street down the middle. The Settler meets you at the gate and gives M15.
// (Spec size 34x28 — kept at the 20x16 greybox footprint for now: DEFERRED, see DEFERRED.md.)
export const VILLAGE_5 = griddedSettlement({ key: 'vil_thornwell', label: 'Thornwell', otx: 424, oty: 480, W: 20, H: 16, pitch: 9, street: 2, mapColor: 0x6a5a48,
  floor: 'dirt', groundTint: 0x8a8272, spawnTile: { tx: 4, ty: 1 },
  // the split, on the ground too: ash-grey west, rime-white east, the two-tile street down the middle left bare
  groundWash: [{ tx: 1, ty: 1, w: 8, h: 14, color: 0x241e1a, alpha: 0.42 }, { tx: 11, ty: 1, w: 8, h: 14, color: 0xeef6ff, alpha: 0.17 }],
  doors: [{ tx: 1, ty: 1, to: 'back', label: 'Leave Thornwell' }],
  buildings: [
    { tx: 5, ty: 5, key: 'prop_house_b', tint: 0x5a3e34, dy: -6 },        // burnt
    { tx: 5, ty: 12, key: 'prop_house_a', tint: 0x5a3e34, dy: -8 },       // burnt
    { tx: 14, ty: 5, key: 'prop_house_paneled', tint: 0x7ea6d6, dy: -6, frost: true }, // frozen (rimed white: the frost overlay)
    { tx: 14, ty: 12, key: 'prop_house_b', tint: 0x7ea6d6, dy: -6, frost: true },      // frozen
  ],
  dressing: [
    { tx: 2, ty: 9, key: 'prop_bush', scale: 0.7, tint: 0x3a2a24 }, { tx: 8, ty: 13, key: 'prop_bush', scale: 0.6, tint: 0x3a2a24 },
    { tx: 17, ty: 9, key: 'prop_bush', scale: 0.7, tint: 0x80b8e8, frost: true }, { tx: 11, ty: 13, key: 'prop_bush', scale: 0.6, tint: 0x80b8e8, frost: true },
    { tx: 8, ty: 3, key: 'prop_barrel', tint: 0x6a5446 }, { tx: 11, ty: 3, key: 'prop_sign', scale: 0.8, tint: 0x9a8f6a },
  ],
  npcs: [
    { tx: 6, ty: 1, facing: 'down', name: 'Settler', speed: 0, expression: 'sad', quest: 'M15', quests: ['SE2'],
      parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_black', 'shirt_maroon', 'pants_black', 'shoes_brown'],
      greeting: ['*soot down one cheek, frost-burn up the other arm* Mind the left side of the street. And the right.'] },
    { tx: 10, ty: 9, facing: 'down', name: 'Elder Ash', speed: 0, expression: 'neutral', quest: 'PH4',
      parts: ['body_deep', 'head_deep', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_forest', 'pants_black', 'shoes_brown'],
      greeting: ['*stands on the green line down the middle, the only place both feet are comfortable* We were one village, once. Now the street is a border.',
        'The burnt side blames the frozen side. The frozen side blames the burnt. The wood is laughing at both.'],
      topics: [
        { q: 'The fever', a: ['"Ten years back the wood started running hot and cold. Not weather: a fever. Something under the Hollow is sick, and we are its sweat."'] },
        { q: 'Ember Hollow', a: ['"South-west, past the last green. No one who went in has come back the same. If you go, go knowing fire AND frost, or not at all."'] },
      ] },
  ],
});
// THE SUNKEN SHRINE (M9) — a real two-room dungeon, not a street grid (it was a gridded 'town' of house blocks).
// NAVE: you wade in from the Marsh; black water fills the far end (the drowned sanctuary + altar beyond it). The
// drowned keeper's bones hold the shrine-lantern (west); the sunken sconces at the water's edge raise the
// water-stair (east), sealed until they're lit. ARENA (below): the still pool where the Drowned Guardian waits.
const SHRINE_ROCK = 0x6f7a78, SHRINE_WATER = Array.from({ length: 16 }, (_, i) => [3, 4].map((ty) => ({ tx: i + 1, ty, key: 'prop_seawater', solid: true, flat: true, tint: 0x7a9a98 }))).flat();
export const DUNGEON_SHRINE = interiorRegion({ key: 'dgn_shrine', otx: 450, oty: 480, W: 18, H: 14, floor: 'rock', mapColor: 0x2f3a3a, groundTint: 0x7d8f8c, spawn: { tx: 9, ty: 12 },
  doors: [{ tx: 9, ty: 12, to: 'back', label: 'Wade back out', opening: true },
    { tx: 16, ty: 8, to: 'dgn_shrine_inner', label: 'Down the water-stair', marker: 'prop_cave_open', scale: 0.55,
      gate: { quest: 'M9', step: 'boss', msg: 'Black water fills the stairwell to the brim. The sconces along the edge are drowned and dark.' } }],
  chests: [{ tx: 14, ty: 9, id: 'shrine_shard', gold: 45 }],
  furniture: [...SHRINE_WATER,
    { key: 'prop_altar', tx: 9, ty: 1, solid: true, scale: 0.8, tint: 0x8aa0a0 },
    { key: 'prop_candle', tx: 5, ty: 5, tint: 0x6a7070 }, { key: 'prop_candle', tx: 13, ty: 5, tint: 0x6a7070 },
    { key: 'prop_grave_open', tx: 3, ty: 9, tint: 0x8a9490 },
    { key: 'prop_rock_boulder', tx: 1, ty: 11, solid: true, scale: 0.8, tint: SHRINE_ROCK }, { key: 'prop_rock_small', tx: 6, ty: 11, solid: true, tint: SHRINE_ROCK },
    { key: 'prop_rock_small', tx: 12, ty: 7, solid: true, scale: 0.8, tint: SHRINE_ROCK }, { key: 'prop_rock_boulder', tx: 16, ty: 11, solid: true, scale: 0.7, tint: SHRINE_ROCK }],
});
export const DUNGEON_SHRINE_INNER = (() => {
  const r = interiorRegion({ key: 'dgn_shrine_inner', otx: 450, oty: 500, W: 16, H: 14, floor: 'rock', mapColor: 0x263232, groundTint: 0x6f807e, spawn: { tx: 8, ty: 3.5 },
    doors: [{ tx: 8, ty: 2, to: 'back', label: 'Climb the water-stair', marker: 'prop_cave_open', scale: 0.55 }],
    furniture: [
      { key: 'prop_rock_crag', tx: 2, ty: 3, solid: true, scale: 0.8, tint: SHRINE_ROCK }, { key: 'prop_rock_crag', tx: 13, ty: 3, solid: true, scale: 0.8, tint: SHRINE_ROCK },
      { key: 'prop_rock_boulder', tx: 2, ty: 11, solid: true, scale: 0.8, tint: SHRINE_ROCK }, { key: 'prop_rock_boulder', tx: 13, ty: 11, solid: true, scale: 0.8, tint: SHRINE_ROCK },
      { key: 'prop_candle', tx: 5, ty: 4, tint: 0x6a7070 }, { key: 'prop_candle', tx: 11, ty: 4, tint: 0x6a7070 },
      { key: 'prop_grave_headstone', tx: 1, ty: 7, solid: true, tint: 0x8a9490 }, { key: 'prop_grave_headstone', tx: 14, ty: 7, solid: true, tint: 0x8a9490 },
      // the STILL POOL (shallow — you wade in; the Guardian rises from it): flat water, walkable
      ...[6, 7, 8, 9, 10].flatMap((tx) => [6, 7].map((ty) => ({ key: 'prop_seawater', tx, ty, flat: true, tint: 0x5f8a8a }))),
      // four broken pillars ring the pool: cover to dodge the Guardian's volley around (and a sanctum, not a field)
      { key: 'prop_rock_small', tx: 5, ty: 6, solid: true, tint: SHRINE_ROCK }, { key: 'prop_rock_small', tx: 11, ty: 6, solid: true, tint: SHRINE_ROCK },
      { key: 'prop_rock_small', tx: 5, ty: 10, solid: true, tint: SHRINE_ROCK }, { key: 'prop_rock_small', tx: 11, ty: 10, solid: true, tint: SHRINE_ROCK }],
  });
  return { ...r, safeZone: false, combat: { enabled: true, spawn: { x: r.spawn.x, y: r.spawn.y }, enemies: [], bossSpawn: { tx: 450 + 8, ty: 500 + 6 } } };
})();
// THE DROWNED VAULT (M14) — a real two-room dungeon (the Coast had a glowing greybox square that simply GAVE you the
// hookshot + Shard III). NAVE: the sunken reliquary with the hookshot (west), the flooded nave you hookshot across
// (centre), the sluice-stair down (east) sealed until you've crossed. HEART (below): the Tideward among broken spikes,
// the betrayer's reliquary in the back wall.
const VAULT_ROCK = 0x6a7e84, VAULT_WATER = Array.from({ length: 16 }, (_, i) => [3, 4, 5].map((ty) => ({ tx: i + 1, ty, key: 'prop_seawater', solid: true, flat: true, tint: 0x6a9aa4 }))).flat();
export const DUNGEON_VAULT = interiorRegion({ key: 'dgn_vault', otx: 500, oty: 480, W: 18, H: 14, floor: 'rock', mapColor: 0x2a3a40, groundTint: 0x74888e, spawn: { tx: 9, ty: 12 },
  doors: [{ tx: 9, ty: 12, to: 'back', label: 'Climb out before the tide', opening: true },
    { tx: 16, ty: 8, to: 'dgn_vault_inner', label: 'Down the sluice-stair', marker: 'prop_cave_open', scale: 0.55, tint: 0x6a9aa4,
      gate: { quest: 'M14', step: 'boss', msg: 'The sluice-gate is rusted shut, and the far bank is drowned. Something with a long reach could haul it open.' } }],
  chests: [{ tx: 14, ty: 10, id: 'vault_cache', gold: 52 }],
  furniture: [...VAULT_WATER,
    { key: 'prop_box_open', tx: 3, ty: 9, solid: true, tint: 0x7a9098 },
    { key: 'prop_candle', tx: 5, ty: 7, tint: 0x6a7a80 }, { key: 'prop_candle', tx: 13, ty: 7, tint: 0x6a7a80 },
    { key: 'prop_rock_boulder', tx: 1, ty: 11, solid: true, scale: 0.8, tint: VAULT_ROCK }, { key: 'prop_rock_small', tx: 6, ty: 11, solid: true, tint: VAULT_ROCK },
    { key: 'prop_rock_small', tx: 12, ty: 8, solid: true, scale: 0.8, tint: VAULT_ROCK }, { key: 'prop_rock_boulder', tx: 16, ty: 11, solid: true, scale: 0.7, tint: VAULT_ROCK }],
});
export const DUNGEON_VAULT_INNER = (() => {
  const r = interiorRegion({ key: 'dgn_vault_inner', otx: 500, oty: 500, W: 16, H: 14, floor: 'rock', mapColor: 0x22323a, groundTint: 0x667a82, spawn: { tx: 8, ty: 3.5 },
    doors: [{ tx: 8, ty: 2, to: 'back', label: 'Up the sluice-stair', marker: 'prop_cave_open', scale: 0.55, tint: 0x6a9aa4 }],
    furniture: [
      { key: 'prop_grave_open', tx: 12, ty: 3, tint: 0x8a9a9a },   // the betrayer's reliquary
      { key: 'prop_rock_crag', tx: 2, ty: 3, solid: true, scale: 0.8, tint: VAULT_ROCK },
      { key: 'prop_rock_boulder', tx: 2, ty: 11, solid: true, scale: 0.8, tint: VAULT_ROCK }, { key: 'prop_rock_boulder', tx: 13, ty: 11, solid: true, scale: 0.8, tint: VAULT_ROCK },
      // a shallow tide-pool the Tideward coils in (walkable)
      ...[6, 7, 8, 9, 10].flatMap((tx) => [7, 8].map((ty) => ({ key: 'prop_seawater', tx, ty, flat: true, tint: 0x5a8a94 }))),
      // the broken SPIKES (rust-red stone) — four, ringing the pool: cover, and where the hookshot slams it
      { key: 'prop_rock_small', tx: 5, ty: 6, solid: true, tint: 0x8a6a5a }, { key: 'prop_rock_small', tx: 11, ty: 6, solid: true, tint: 0x8a6a5a },
      { key: 'prop_rock_small', tx: 5, ty: 10, solid: true, tint: 0x8a6a5a }, { key: 'prop_rock_small', tx: 11, ty: 10, solid: true, tint: 0x8a6a5a }],
  });
  return { ...r, safeZone: false, combat: { enabled: true, spawn: { x: r.spawn.x, y: r.spawn.y }, enemies: [], bossSpawn: { tx: 500 + 8, ty: 500 + 7 } } };
})();
// EMBER HOLLOW (M16) — a real two-room dungeon (Emberwood had a glowing greybox square that simply GAVE you fire/frost
// + Shard IV). THE WOUND: the split altar of ember + ice holding FIRE/FROST (west), the river that is half lava, half
// black ice (rows 3-4) you burn/freeze a way across (centre), the root-stair down (east) sealed until you've crossed.
// THE HEART (below): the Feverheart on ground split hot and cold; the fourth shard on the altar in the back wall —
// and there, the permanent choice (mercy / seize / take).
const HOLLOW_CHAR = 0x6a5048, HOLLOW_ICE = 0xb8d0dc,
  HOLLOW_RIVER = Array.from({ length: 16 }, (_, i) => [3, 4].map((ty) => (i < 8 ? { tx: i + 1, ty, key: 'prop_lava', solid: true, flat: true } : { tx: i + 1, ty, key: 'prop_seawater', solid: true, flat: true, tint: 0xc8e4f4 }))).flat();
export const DUNGEON_HOLLOW = interiorRegion({ key: 'dgn_hollow', otx: 526, oty: 480, W: 18, H: 14, floor: 'rock', mapColor: 0x4a3030, groundTint: 0x8a7a76, spawn: { tx: 9, ty: 12 },
  doors: [{ tx: 9, ty: 12, to: 'back', label: 'Back out of the wound', opening: true },
    { tx: 16, ty: 8, to: 'dgn_hollow_inner', label: 'Down the root-stair', marker: 'prop_cave_open', scale: 0.55, tint: 0xa89088,
      gate: { quest: 'M16', step: 'boss', msg: 'Fire roars up the root-stair on one side and ice chokes the other. Nothing gets through without mastering both.' } }],
  chests: [{ tx: 14, ty: 10, id: 'hollow_cache', gold: 56 }],
  furniture: [...HOLLOW_RIVER,
    { key: 'prop_altar', tx: 3, ty: 9, solid: true, scale: 0.8, tint: 0xc0a090 },   // the split altar of ember and ice
    { key: 'prop_rock_boulder', tx: 1, ty: 11, solid: true, scale: 0.8, tint: HOLLOW_CHAR }, { key: 'prop_rock_small', tx: 6, ty: 11, solid: true, tint: HOLLOW_CHAR },
    { key: 'prop_rock_small', tx: 12, ty: 7, solid: true, scale: 0.8, tint: HOLLOW_ICE }, { key: 'prop_rock_boulder', tx: 16, ty: 11, solid: true, scale: 0.7, tint: HOLLOW_ICE }],
});
export const DUNGEON_HOLLOW_INNER = (() => {
  const r = interiorRegion({ key: 'dgn_hollow_inner', otx: 526, oty: 500, W: 16, H: 14, floor: 'rock', mapColor: 0x3a2a2a, groundTint: 0x7a6e6c, spawn: { tx: 8, ty: 3.5 },
    doors: [{ tx: 8, ty: 2, to: 'back', label: 'Up the root-stair', marker: 'prop_cave_open', scale: 0.55, tint: 0xa89088 }],
    furniture: [
      { key: 'prop_altar', tx: 12, ty: 1, solid: true, scale: 0.8, tint: 0xd0b0a0 },   // the fourth shard's altar
      { key: 'prop_rock_crag', tx: 2, ty: 3, solid: true, scale: 0.8, tint: HOLLOW_CHAR },
      { key: 'prop_rock_boulder', tx: 2, ty: 11, solid: true, scale: 0.8, tint: HOLLOW_CHAR }, { key: 'prop_rock_boulder', tx: 13, ty: 11, solid: true, scale: 0.8, tint: HOLLOW_ICE },
      // the ground the Feverheart stands on: scorched on the west, frozen on the east (walkable)
      ...[5, 6, 7].flatMap((tx) => [7, 8].map((ty) => ({ key: 'prop_lava', tx, ty, flat: true, tint: 0x4a3a36 }))),   // cooled crust (walkable)
      ...[8, 9, 10].flatMap((tx) => [7, 8].map((ty) => ({ key: 'prop_seawater', tx, ty, flat: true, tint: 0xa8c8d8 }))),
      // four pillars, two charred, two iced: cover
      { key: 'prop_rock_small', tx: 4, ty: 6, solid: true, tint: HOLLOW_CHAR }, { key: 'prop_rock_small', tx: 11, ty: 6, solid: true, tint: HOLLOW_ICE },
      { key: 'prop_rock_small', tx: 4, ty: 10, solid: true, tint: HOLLOW_CHAR }, { key: 'prop_rock_small', tx: 11, ty: 10, solid: true, tint: HOLLOW_ICE }],
  });
  return { ...r, safeZone: false, combat: { enabled: true, spawn: { x: r.spawn.x, y: r.spawn.y }, enemies: [], bossSpawn: { tx: 526 + 8, ty: 500 + 7 } } };
})();
// CINDER KEEP (M12) — a real two-room dungeon (it was a street-grid 'town' of house blocks, and a sign at the gate
// simply GAVE you the grapple + Shard II without M12 ever running). HALL: the old armoury — the Order's grapple on a
// fallen guardian (west), the sheer back wall you grapple up (centre), the stair to the sanctum (east) sealed until
// you've climbed. SANCTUM (above): the Keep Sentinel, four broken pillars, the Order's records vault in the back wall.
const KEEP_STONE = 0x8a8a94;
export const DUNGEON_KEEP = interiorRegion({ key: 'dgn_keep', otx: 476, oty: 480, W: 18, H: 14, floor: 'rock', mapColor: 0x3a3a40, groundTint: 0x8c8c96, spawn: { tx: 9, ty: 12 },
  doors: [{ tx: 9, ty: 12, to: 'back', label: 'Leave the Keep', opening: true },
    { tx: 16, ty: 8, to: 'dgn_keep_inner', label: 'Up to the sanctum', marker: 'prop_cave_open', scale: 0.55, tint: 0x8a8a94,
      gate: { quest: 'M12', step: 'boss', msg: 'Rubble chokes the stair to the sanctum. The only way up is the sheer wall itself — if you had a line to throw.' } }],
  chests: [{ tx: 14, ty: 10, id: 'keep_shard', gold: 48 }],
  furniture: [
    { key: 'prop_cliff_face', tx: 6, ty: 1, solid: true, tint: KEEP_STONE }, { key: 'prop_cliff_face', tx: 12, ty: 1, solid: true, tint: KEEP_STONE },
    { key: 'prop_grave_large', tx: 3, ty: 9, solid: true, tint: 0x9a9aa4 },
    { key: 'prop_anvil', tx: 2, ty: 5, solid: true, tint: 0x9090a0 }, { key: 'prop_barrel', tx: 15, ty: 3, solid: true, tint: 0x8a8070 },
    { key: 'prop_crate', tx: 2, ty: 11, solid: true, tint: 0x8a8070 }, { key: 'prop_crate', tx: 15, ty: 11, solid: true, tint: 0x8a8070 },
    { key: 'prop_rock_small', tx: 6, ty: 7, solid: true, tint: KEEP_STONE }, { key: 'prop_rock_small', tx: 12, ty: 6, solid: true, tint: KEEP_STONE }],
});
export const DUNGEON_KEEP_INNER = (() => {
  const r = interiorRegion({ key: 'dgn_keep_inner', otx: 476, oty: 500, W: 16, H: 14, floor: 'rock', mapColor: 0x302f36, groundTint: 0x7c7c88, spawn: { tx: 8, ty: 3.5 },
    doors: [{ tx: 8, ty: 2, to: 'back', label: 'Down to the hall', marker: 'prop_cave_open', scale: 0.55, tint: 0x8a8a94 }],
    furniture: [
      { key: 'prop_box_open', tx: 12, ty: 2, solid: true, tint: 0x9a8a78 }, { key: 'prop_crate', tx: 13, ty: 2, solid: true, tint: 0x8a8070 },   // the records vault: an iron-bound strongbox of ledgers
      { key: 'prop_rock_crag', tx: 2, ty: 3, solid: true, scale: 0.8, tint: KEEP_STONE },
      { key: 'prop_rock_boulder', tx: 2, ty: 11, solid: true, scale: 0.8, tint: KEEP_STONE }, { key: 'prop_rock_boulder', tx: 13, ty: 11, solid: true, scale: 0.8, tint: KEEP_STONE },
      { key: 'prop_candle', tx: 5, ty: 4, tint: 0x8a8a94 }, { key: 'prop_candle', tx: 11, ty: 4, tint: 0x8a8a94 },
      // four broken pillars: cover from the Sentinel's bolt-volley (and a sanctum, not a field)
      { key: 'prop_rock_small', tx: 5, ty: 6, solid: true, tint: KEEP_STONE }, { key: 'prop_rock_small', tx: 11, ty: 6, solid: true, tint: KEEP_STONE },
      { key: 'prop_rock_small', tx: 5, ty: 10, solid: true, tint: KEEP_STONE }, { key: 'prop_rock_small', tx: 11, ty: 10, solid: true, tint: KEEP_STONE }],
  });
  return { ...r, safeZone: false, combat: { enabled: true, spawn: { x: r.spawn.x, y: r.spawn.y }, enemies: [], bossSpawn: { tx: 476 + 8, ty: 500 + 7 } } };
})();
export const WORLD_LAYOUT = [CITY_SALTBREAK, TOWN_STONEREACH, TOWN_MIREFEN, VILLAGE_1, VILLAGE_2, VILLAGE_3, VILLAGE_4, VILLAGE_5];   // (the Sunken Shrine + Cinder Keep are real interiors now — INTERIORS)

// GREENHOLLOW town interiors (Phase 2) — furnished with the available prop set (the forge anvil, barrels,
// the fountain-as-font, the fence-as-counter/pew, a potted bush, chests). FLAG (HARD RULE 9): proper
// interior furniture — beds, tables, shelves, hearths, an altar — is an ART need for the finished polish;
// greybox-furnished with real props for now, never colour-boxed. Each: walls all round, the front door
// at the spawn, furniture wall-hugging so the body walks the room (navGates-validated, interiors.test).
export const GH_FORGE = interiorRegion({
  key: 'gh_forge', otx: 440, oty: 615, W: 12, H: 9, floor: 'dirt', mapColor: 0x4a3a2e, spawn: { tx: 6, ty: 7 },
  room: { floor: 'dark', wall: 'slate', windows: [6], cap: 0x1c1a1e, capHi: 0x4a4650, wallTint: 0x9a96a6 },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 6, ty: 7, to: 'back', label: 'Leave the forge' }],
  furniture: [
    // the working heart: a LIT hearth against the back wall with its bellows, the anvil in front of it
    { tx: 3, ty: 1, key: 'prop_forge_lit', solid: true, scale: 0.6 }, { tx: 5, ty: 1, key: 'prop_bellows', dx: -6, dy: -2 },
    { tx: 4, ty: 3, key: 'prop_anvil', solid: true, scale: 1.3 }, { tx: 2, ty: 3, key: 'prop_grindstone', solid: true },
    // the trade wall: the smith's bench of tools + the stocked shelf
    { tx: 8, ty: 1, key: 'prop_smith_bench', solid: true, scale: 0.8 }, { tx: 10, ty: 1, key: 'prop_shelf', solid: true, scale: 0.7 },
    { tx: 10, ty: 4, key: 'prop_barrel', solid: true }, { tx: 2, ty: 5, key: 'prop_barrel', solid: true, scale: 0.9 },
    { tx: 10, ty: 2, key: 'prop_crate', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_crate', solid: true, scale: 0.9 },   // stock: a goods cluster (ironmongery) so the forge reads stocked
  ],
  // the counter is HODGE'S APPRENTICE (Van 2026-12-14, Q2 yes): named, young, and says so
  npcs: [{ tx: 6, ty: 2, facing: 'down', name: 'Ludo', speed: 0, expression: 'happy', parts: ['body_tan', 'head_tan', 'brows_chestnut', 'cut_cowlick_chestnut', 'ward_tee_ochre', 'ward_overalls_brown', 'ward_boots_black'], shop: 'hodge_forge',
    greeting: ['Ludo wipes soot on his overalls. "Hodge\'s apprentice, me. The master\'s at his anvil; I mind the counter. Steel\'s honest work. What do you need?"', '"Don\'t tell Hodge I polished that one twice. He says once is honest and twice is vanity."'] }],
  chests: [{ tx: 9, ty: 5, id: 'gh_forge_chest', gold: 25 , private: true }],
});
export const GH_STORE = interiorRegion({
  key: 'gh_store', otx: 470, oty: 615, W: 12, H: 9, floor: 'dirt', mapColor: 0x5a4a32, spawn: { tx: 6, ty: 7 },
  room: { floor: 'light', wall: 'cream', panel: 'dark', windows: [5, 7] },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 6, ty: 7, to: 'back', label: 'Leave the store' }],
  furniture: [
    // the back wall is all STOCK: crockery + goods shelves either side of the windows
    { tx: 1, ty: 1, key: 'prop_shelf_dishes', solid: true, dx: 4 }, { tx: 2, ty: 1, key: 'prop_shelf_goods', solid: true, dx: 4 },
    { tx: 3, ty: 1, key: 'prop_shelf_dishes', solid: true, dx: 4 }, { tx: 9, ty: 1, key: 'prop_shelf_goods', solid: true },
    { tx: 10, ty: 1, key: 'prop_shelf_dishes', solid: true },
    // the counter with goods on it (the keeper stands behind it)
    { tx: 5, ty: 4, key: 'prop_table', solid: true, scale: 0.8 }, { tx: 4, ty: 4, key: 'prop_bread_loaf', dx: 10, dy: -22 },
    { tx: 6, ty: 4, key: 'prop_box_open', dx: 0, dy: -22 }, { tx: 2, ty: 3, key: 'prop_basket_cloth', solid: true }, { tx: 10, ty: 4, key: 'prop_barrel', solid: true }, { tx: 2, ty: 5, key: 'prop_crate', solid: true },
    { tx: 8, ty: 2, key: 'prop_crate', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_barrel', solid: true, scale: 0.9 },   // stock: sacks/goods so Pem's store reads stocked, not bare
  ],
  // PEM'S FAMILY STORE (Van 2026-12-14, Q1 yes): the keeper is Pem's mum. Pem stays the late-game reveal: she only hints.
  npcs: [{ tx: 6, ty: 3, facing: 'down', name: 'Mags Pembrook', speed: 0, expression: 'happy', parts: ['body_fem_bronze', 'head_fem_bronze', 'brows_chestnut', 'cut_bob_dark_brown', 'ward_btn_linen_fem', 'ward_cardigan_oak_fem', 'pants_brown', 'shoes_brown_fem'], shop: 'pem_store',
    greeting: ['"Pembrook\'s. Folk call it Pem\'s, after my youngest. Never home, that one; off scratching the family name on rocks, I shouldn\'t wonder. Mind the shelves: coin first, then the goods."', '"If you see my Pem out there, tell them their supper\'s gone cold. Three years cold."'] }],
  chests: [{ tx: 9, ty: 5, id: 'gh_store_chest', gold: 20 , private: true }],
});
export const GH_CHAPEL = interiorRegion({
  key: 'gh_chapel', otx: 500, oty: 615, W: 11, H: 12, floor: 'dirt', mapColor: 0x4a4658, spawn: { tx: 5, ty: 10 },
  room: { floor: 'pale', wall: 'cream', panel: 'cream', windows: [2, 8], cap: 0x2a2630, capHi: 0x5c5668 },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 5, ty: 10, to: 'back', label: 'Leave the chapel' }],
  furniture: [
    { tx: 5, ty: 2, key: 'prop_altar', solid: true },
    // the sanctuary: candles flank the shrine, potted trees in the corners (a kept, quiet place)
    { tx: 3, ty: 2, key: 'prop_end_table', solid: true }, { tx: 3, ty: 2, key: 'prop_candle', dy: -16 },
    { tx: 7, ty: 2, key: 'prop_end_table', solid: true }, { tx: 7, ty: 2, key: 'prop_candle', dy: -16 },
    { tx: 1, ty: 1, key: 'prop_plant_tree', solid: true, dx: 4 }, { tx: 9, ty: 1, key: 'prop_plant_tree', solid: true, dx: -4 },
    // pews, stained to dark wood (the padded-bench art tinted so the rows read as one timber, not cushions)
    { tx: 2, ty: 5, key: 'prop_bench', solid: true, scale: 0.9, tint: 0x9a7458 }, { tx: 7, ty: 5, key: 'prop_bench', solid: true, scale: 0.9, tint: 0x9a7458 },
    { tx: 2, ty: 7, key: 'prop_bench', solid: true, scale: 0.9, tint: 0x9a7458 }, { tx: 7, ty: 7, key: 'prop_bench', solid: true, scale: 0.9, tint: 0x9a7458 },
  ],
  npcs: [{ tx: 5, ty: 4, facing: 'down', name: 'Chaplain', speed: 0, expression: 'sad', parts: ['body_tan', 'head_tan', 'brows_chestnut', 'hair_parted_gray', 'shirt_plum', 'pants_black', 'shoes_brown'], greeting: ['The chaplain bows. "Light keep you. Sit, if your heart is heavy."'] }],
  chests: [{ tx: 9, ty: 9, id: 'gh_chapel_chest', gold: 15 , private: true }],
});
export const GH_HOME1 = interiorRegion({
  key: 'gh_home1', otx: 530, oty: 615, W: 10, H: 8, floor: 'dirt', mapColor: 0x5a4636, spawn: { tx: 5, ty: 6 },
  room: { floor: 'mid', wall: 'tan', panel: 'dark', windows: [3] },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 7, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_table', solid: true, scale: 0.6 },
    { tx: 3, ty: 5, key: 'prop_rug_rose', flat: true, scale: 0.7, dx: 6 }, { tx: 2, ty: 5, key: 'prop_chair_side', dy: -2 },
    { tx: 1, ty: 5, key: 'prop_plant_fern', solid: true, dx: 4 }, { tx: 8, ty: 2, key: 'prop_basket_round', solid: true }, { tx: 3, ty: 1, key: 'prop_painting_falls', flat: true, dy: -56, dx: 6 },
  ],
  npcs: [{ tx: 4, ty: 3, facing: 'down', name: 'Resident', speed: 0, expression: 'neutral', parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_black', 'shirt_amber', 'pants_brown', 'shoes_brown_fem'], greeting: ['"Oh — a visitor. Mind the mess."'] }],
  chests: [{ tx: 8, ty: 5, id: 'gh_home1_chest', gold: 18 , private: true }],
});
export const GH_HOME2 = interiorRegion({
  key: 'gh_home2', otx: 560, oty: 615, W: 10, H: 8, floor: 'dirt', mapColor: 0x4e4a38, spawn: { tx: 5, ty: 6 },
  room: { floor: 'light', wall: 'cream', panel: 'dark', windows: [3] },   // built room (RELEASE-PLAN-45)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 7, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_table', solid: true, scale: 0.6 },
    { tx: 3, ty: 5, key: 'prop_rug_teal', flat: true, scale: 0.7, dx: 6 }, { tx: 2, ty: 5, key: 'prop_chair_side', dy: -2 },
    { tx: 1, ty: 5, key: 'prop_plant_pot', solid: true, dx: 4 }, { tx: 8, ty: 2, key: 'prop_basket_round', solid: true }, { tx: 3, ty: 1, key: 'prop_painting_falls', flat: true, dy: -56, dx: 6 },
  ],
  chests: [{ tx: 8, ty: 5, id: 'gh_home2_chest', gold: 16 , private: true }],
  // MAREN'S COTTAGE (GH2 "Nobody Answered"): she is abed here, too ill to reach the door
  npcs: [
    { tx: 2, ty: 1.3, facing: 'down', name: 'Maren', adultOnly: true, speed: 0, abed: true, ghost: true, expression: 'sad', parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_parted_gray', 'shirt_maroon', 'pants_brown', 'shoes_brown_fem'],   // item 6: distinct from Mara (was MARA's skin)
      // DEAD-END FIX (cohesion #5): comforted_child (M5/GH2 — knelt and steadied the frightened kids) had no read.
      greetByDeed: [
        { deed: 'comforted_child', lines: ["My grandkids still talk of you — how you knelt right down to their height and steadied them when they were so frightened. A small thing. ...Children never forget who got DOWN to them. Nor do their grans."] },
      ],
      greetByKarma: {
        good: ["The kids tell everyone how you came when no one answered. ...Bless you, love. I'll not forget it."],
        neutral: ["*a thin, tired smile* I'm on the mend, thanks to that fenwort. The young ones were so frightened."],
        bad: ["...You're the one who put my door through, they say. A sick old woman's door. Mind how you go."] },
      // PURITY: a frail elder reads the aura you carry, kind-handed or cold, apart from any one good or ill deed.
      greetByPurity: {
        pure: ["*she takes your hand in both of hers* There's a CLEAN light on you, child. I can feel it from the cot. Whatever you've done, you carry grace. Sit a moment with an old woman."],
        corrupt: ["*she draws the blanket up, will not take your hand* ...There's a cold come in with you. I don't know what you've let into your heart, but I feel it across the room. ...Don't stay long."] } },
  ],
});

// GENERIC ENTERABLE INTERIORS — the UNIFORM door system routes any building WITHOUT a bespoke interior to
// one of these (shared via the return-stack, so each building keeps its own exit). Guarantees "every
// building is enterable, everywhere" without authoring a unique room per house. (DOOR-SYSTEM uniform pass.)
// THE 5 GENERIC-HOME VARIANTS (SPEC-INTERIORS v2: distinct purpose-fit homes, rotated so no two adjacent
// homes are identical — R1 home row · R2 ≥1-tile clear paths + clear door zone + reachable chest · R4 GH
// warm-wood floors). _resolveBuildingDoor rotates a generic home across these by a position hash.
export const HOUSE_GENERIC = interiorRegion({   // v1 — cosy cottage
  key: 'house_generic', otx: 600, oty: 615, W: 10, H: 8, floor: 'stone', mapColor: 0x4e4636, groundTint: 0x6a5e4c, spawn: { tx: 5, ty: 6 },
  room: { floor: 'warm', wall: 'tan', panel: 'dark', windows: [3] },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 7, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_table', solid: true, scale: 0.6 },
  ],
  chests: [{ tx: 8, ty: 5, id: 'house_generic_chest', gold: 10, private: true }],
});
export const HOUSE_V2 = interiorRegion({   // v2 — bookish / wardrobe
  key: 'house_v2', otx: 600, oty: 560, W: 10, H: 8, floor: 'dirt', mapColor: 0x46443a, groundTint: 0x6e6450, spawn: { tx: 5, ty: 6 },
  room: { floor: 'dark', wall: 'brown', panel: 'dark', windows: [2, 5.5] },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 4, ty: 1, key: 'prop_cabinet', solid: true, scale: 0.85 },
    { tx: 7, ty: 1, key: 'prop_cabinet', solid: true, scale: 0.85, tint: 0x9a8a6a }, { tx: 5, ty: 4, key: 'prop_table', solid: true, scale: 0.6 },
  ],
  chests: [{ tx: 1, ty: 5, id: 'house_v2_chest', gold: 12, private: true }],
  npcs: [{ tx: 7, ty: 4, facing: 'left', name: 'Old Crannock', speed: 0, expression: 'happy', quest: 'PH2', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_teal', 'pants_black', 'shoes_brown'], greeting: ['*taps the table* Sit. Every bet in Saltbreak gets settled at this table, sooner or later.'] }],   // PH2 The Barber of Saltbreak
});
export const HOUSE_V3 = interiorRegion({   // v3 — humble / storeroom
  key: 'house_v3', otx: 612, oty: 560, W: 10, H: 8, floor: 'dirt', mapColor: 0x504636, groundTint: 0x73654c, spawn: { tx: 5, ty: 6 },
  room: { floor: 'mid', wall: 'tan', panel: 'dark', windows: [4] },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 7, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 2, ty: 5, key: 'prop_crate', solid: true }, { tx: 3, ty: 5, key: 'prop_crate', solid: true, scale: 0.9 }, { tx: 7, ty: 5, key: 'prop_barrel', solid: true },
  ],
  chests: [{ tx: 4, ty: 1, id: 'house_v3_chest', gold: 9, private: true }],
});
export const HOUSE_V4 = interiorRegion({   // v4 — family (two beds)
  key: 'house_v4', otx: 624, oty: 560, W: 10, H: 8, floor: 'stone', mapColor: 0x4a463c, groundTint: 0x6c6250, spawn: { tx: 5, ty: 6 },
  room: { floor: 'light', wall: 'cream', panel: 'dark', windows: [3, 7] },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 7, ty: 2, key: 'prop_bed', solid: true, scale: 0.9, tint: 0xc8b8a0 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 }, { tx: 3, ty: 5, key: 'prop_table', solid: true, scale: 0.6 },
  ],
  chests: [{ tx: 8, ty: 5, id: 'house_v4_chest', gold: 11, private: true }],
});
export const HOUSE_V5 = interiorRegion({   // v5 — tidy / hearth-front
  key: 'house_v5', otx: 588, oty: 560, W: 10, H: 8, floor: 'stone', mapColor: 0x524a3a, groundTint: 0x70654e, spawn: { tx: 5, ty: 6 },
  room: { floor: 'pale', wall: 'cream', panel: 'cream', windows: [6, 8], cap: 0x2a2630, capHi: 0x5c5668 },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 7, ty: 2, key: 'prop_bed', solid: true, scale: 0.9 }, { tx: 4, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 2, ty: 1, key: 'prop_cabinet', solid: true, scale: 0.85 }, { tx: 5, ty: 4, key: 'prop_table', solid: true, scale: 0.6 },
  ],
  chests: [{ tx: 1, ty: 5, id: 'house_v5_chest', gold: 10, private: true }],
});
const HOME_VARIANTS = ['house_generic', 'house_v2', 'house_v3', 'house_v4', 'house_v5'];
// GH3 ORCHARD DEN — the slice's FIRST real fight (THE-SLICE step 5 / ROADMAP 0.1). A small combat ARENA reached
// by cutting into the orchard's bramble-choked back rows (GH3). interior + safeZone:false + combat → the entered-
// region build runs _buildRegionCombat → the orchard-teeth (chargers) spawn + the full feel loop applies. Kept a
// separate arena so the GH town stays a safe hub (its safeZone is untouched). Cleared → the GH3 mercy/cull fork.
export const GH_ORCHARD_DEN = (() => {
  const r = interiorRegion({ key: 'gh_orchard_den', otx: 660, oty: 600, W: 14, H: 12, floor: 'dirt', mapColor: 0x2a2016, groundTint: 0x4a3d2c, spawn: { tx: 7, ty: 10 },
    doors: [{ tx: 7, ty: 10, to: 'back', label: 'Climb back out of the den' }],
    // DEN STRUCTURE — a bramble/rock CHOKE band (GH3's "bramble-choked back rows") with a 2-tile mouth at the
    // spawn column funnels the player UP into the lair (channelled, not an open field), plus crags + the dead
    // orchard tree for cover. Mouth = local x6,7 (aligned to spawn x7). Clear of the fight tiles (local 4,3 / 9,3 / 7,5).
    furniture: [
      { tx: 2, ty: 7, key: 'prop_bush', solid: true }, { tx: 3, ty: 7, key: 'prop_bush', solid: true },
      { tx: 4, ty: 6, key: 'prop_rock_small', solid: true }, { tx: 5, ty: 7, key: 'prop_bush', solid: true },
      { tx: 8, ty: 7, key: 'prop_bush', solid: true }, { tx: 9, ty: 6, key: 'prop_rock_small', solid: true },
      { tx: 10, ty: 7, key: 'prop_bush', solid: true }, { tx: 11, ty: 7, key: 'prop_bush', solid: true },
      { tx: 2, ty: 2, key: 'prop_rock_crag', solid: true, scale: 0.9 }, { tx: 11, ty: 2, key: 'prop_rock_crag', solid: true, scale: 0.9 },
      { tx: 6, ty: 3, key: 'prop_tree_oak', solid: true, scale: 0.8 },
    ] });
  return { ...r, safeZone: false, combat: { enabled: true, spawn: { x: r.spawn.x, y: r.spawn.y },
    enemies: [
      { id: 'charger', tx: 664, ty: 603, placeId: 'den_teeth_1' },
      { id: 'charger', tx: 669, ty: 603, placeId: 'den_teeth_2' },
      { id: 'charger', tx: 667, ty: 605, placeId: 'den_teeth_3' },
    ] } };
})();
export const FORGE_GENERIC = interiorRegion({
  key: 'forge_generic', otx: 612, oty: 615, W: 10, H: 8, floor: 'dirt', mapColor: 0x4a3a2e, spawn: { tx: 5, ty: 6 },
  room: { floor: 'dark', wall: 'slate', windows: [6], cap: 0x1c1a1e, capHi: 0x4a4650, wallTint: 0x9a96a6 },   // built walls + an opening exit (Van 2026-12-12: these rendered as walled-less dirt caves)
  doors: [{ tx: 5, ty: 6, to: 'back', label: 'Step outside' }],
  furniture: [
    { tx: 2, ty: 1, key: 'prop_table', solid: true, scale: 0.7 }, { tx: 4, ty: 3, key: 'prop_anvil', solid: true, scale: 1.3 }, { tx: 8, ty: 2, key: 'prop_barrel', solid: true },
  ],
  chests: [{ tx: 8, ty: 5, id: 'forge_generic_chest', gold: 14 , private: true }],
});

// THE LOST CEMETERY (Van's new node, MASTER-WORLD-SPEC §0.5) — the Marsh's grief/night vignette. An
// enclosed walled graveyard (eerie murky tint) of grave markers (LPC Grave Markers Rework, CC-BY-SA/GPL)
// + the founder's ornate stone + the angel statue; a fresh OPEN grave with a mourner tending it. Entered
// by walking through the lych-gate from the GH world-board (a Marsh-band place). navGate-validated.
const MOURNER = ['body_fem', 'head_fem', 'brows_chestnut', 'hair_parted_gray', 'shirt_leather', 'pants_brown', 'shoes_brown_fem'];
export const LOST_CEMETERY = interiorRegion({
  key: 'lost_cemetery', otx: 430, oty: 560, W: 22, H: 16, floor: 'dirt', mapColor: 0x2a2e2a, groundTint: 0x6a7068,
  spawn: { tx: 11, ty: 14 },
  doors: [{ tx: 11, ty: 14, to: 'back', label: 'Leave the cemetery' }],
  furniture: [
    // the founder's grave + two mourning angels at the head
    { tx: 10, ty: 2, key: 'prop_grave_large', solid: true, dy: -10 },
    { tx: 5, ty: 2, key: 'prop_altar', solid: true, dy: -8, tint: 0x9aa0a0 }, { tx: 16, ty: 2, key: 'prop_altar', solid: true, dy: -8, tint: 0x9aa0a0 },
    // rows of headstones (aisles between)
    { tx: 3, ty: 5, key: 'prop_grave_headstone', solid: true, dy: -4 }, { tx: 6, ty: 5, key: 'prop_grave_cross', solid: true, dy: -8 },
    { tx: 9, ty: 5, key: 'prop_grave_headstone', solid: true, dy: -4 }, { tx: 12, ty: 5, key: 'prop_grave_cross', solid: true, dy: -8 },
    { tx: 15, ty: 5, key: 'prop_grave_headstone', solid: true, dy: -4 }, { tx: 18, ty: 5, key: 'prop_grave_woodcross', solid: true, dy: -6 },
    { tx: 4, ty: 8, key: 'prop_grave_cross', solid: true, dy: -8 }, { tx: 8, ty: 8, key: 'prop_grave_headstone', solid: true, dy: -4 },
    { tx: 12, ty: 8, key: 'prop_grave_woodcross', solid: true, dy: -6 }, { tx: 16, ty: 8, key: 'prop_grave_headstone', solid: true, dy: -4 },
    { tx: 3, ty: 11, key: 'prop_grave_woodcross', solid: true, dy: -6 }, { tx: 7, ty: 11, key: 'prop_grave_headstone', solid: true, dy: -4 },
    // the fresh OPEN grave (the vignette) — a mourner kneels beside it
    { tx: 17, ty: 10, key: 'prop_grave_open', solid: true, dy: -8 },
    { tx: 19, ty: 12, key: 'prop_bush', solid: false, scale: 0.6, tint: 0x6b7560 }, { tx: 2, ty: 3, key: 'prop_bush', solid: false, scale: 0.6, tint: 0x6b7560 },
    { tx: 11, ty: 13, key: 'prop_sign', solid: false, text: 'THE LOST CEMETERY — they buried the drowned here, before Mirefen forgot their names. Tread softly; the marsh keeps its own.' },
  ],
  npcs: [
    { tx: 15, ty: 11, facing: 'right', name: 'Mother Cray', speed: 0, expression: 'sad', parts: MOURNER,
      greeting: ['Another name the water took. I dig the graves now — no one else remembers how. Stay if you like. The dead are poor company, but honest.'] },
  ],
  chests: [{ tx: 19, ty: 4, id: 'cemetery_offering', gold: 22 , owner: 'the dead' }],
});

// MARA'S COTTAGE (childhood sys 2) — the family home where the CHILD wakes to open the game. Warm + small:
// the child's bed (the wake-up), Mara's hearth, a table. Mara greets + sets the morning in motion (M1). The
// door steps out into Greenhollow. The Mara here matches the GH Mara's look.
export const MARA_COTTAGE = interiorRegion({
  key: 'mara_cottage', otx: 440, oty: 632, W: 11, H: 9, floor: 'dirt', mapColor: 0x6a5238, groundTint: null, spawn: { tx: 5, ty: 7 },
  // A BUILT ROOM (RELEASE-PLAN-45 step 3): warm planks, tan plaster over dark wainscot, two windows on the back wall.
  room: { floor: 'warm', wall: 'tan', panel: 'dark', windows: [3, 6.375] },   // 2nd window centred in the wall gap between dresser + hearth (room rule R3)
  doors: [{ tx: 5, ty: 7, to: 'back', label: 'Out into Greenhollow' }],
  furniture: [
    // back wall: the child's bed in the corner, the dresser, Mara's hearth, a tall clock + the pot rack by the hearth
    { tx: 1, ty: 2, key: 'prop_bed', solid: true, scale: 0.78, dx: 4 },
    { tx: 5, ty: 1, key: 'prop_dresser', solid: true, scale: 0.85 },
    { tx: 8, ty: 1, key: 'prop_fireplace', solid: true, scale: 0.78 },
    { tx: 9, ty: 1, key: 'prop_clock_tall', solid: true, scale: 0.9 },
    { tx: 6, ty: 1, key: 'prop_painting_falls', flat: true, dy: -56 },   // hung ABOVE the dresser, never behind it (Van 2026-12-14; BUILD-RULES I43)
    // the living middle: a rug under the table + chairs, bread on the board, the spinning wheel by the light
    { tx: 4, ty: 5, key: 'prop_rug_rose', flat: true, scale: 0.8, dx: 8 },
    { tx: 4, ty: 5, key: 'prop_table', solid: true, scale: 0.62 },
    { tx: 3, ty: 5, key: 'prop_chair_side', scale: 0.9, dy: -4 },
    { tx: 2, ty: 4, key: 'prop_plant_pot', solid: true, scale: 0.8 },
    { tx: 1, ty: 4, key: 'prop_end_table', solid: true, dx: 6 }, { tx: 1, ty: 4, key: 'prop_candle', dx: 6, dy: -16 },
    // the edges: a barrel + baskets by the hearth, a plant by the door
    { tx: 9, ty: 5, key: 'prop_barrel', solid: true, scale: 0.8 },
    { tx: 9, ty: 6, key: 'prop_basket_round', solid: true, scale: 0.8 },
    { tx: 1, ty: 6, key: 'prop_plant_fern', solid: true, scale: 0.85 },
    { tx: 8, ty: 7, key: 'prop_basket_low', scale: 0.8 },
  ],
  npcs: [
    { tx: 6, ty: 4, facing: 'down', name: 'Mara', speed: 0, expression: 'happy',
      parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_bob_blonde', 'shirt_forest', 'pants_brown', 'shoes_brown_fem'], quests: ['M1'] },
    // L2 STORY-CLAIM: Bram is NOT here — Mara's M1 line says he's at the forge, so he is PLACED at the forge
    // (GH_FORGE npcs). The opening sends you out to find him there; his M1 forge-beat plays where he stands.
  ],
  chests: [],
});
// THE BINDING CHAMBER (M19-M20) — the Spire's summit room: the Warden of the Binding, the fifth shard's altar, and
// the god itself, 'vast beyond the room that cannot hold it' (pale stone, a ring of pillars, the light at the back).
const SPIRE_STONE = 0xc8ccd8, SPIRE_GOLD = 0xf0d890;
export const DUNGEON_SPIRE = (() => {
  const r = interiorRegion({ key: 'dgn_spire', otx: 552, oty: 480, W: 16, H: 14, floor: 'rock', mapColor: 0xb8c2d0, groundTint: 0xb4b2c0, spawn: { tx: 8, ty: 12 },
    doors: [{ tx: 8, ty: 12, to: 'back', label: 'Down the Spire', opening: true }],
    furniture: [
      { key: 'prop_altar', tx: 8, ty: 1, solid: true, scale: 0.8, tint: SPIRE_GOLD },   // the fifth shard's altar, before the god's light
      { key: 'prop_rock_crag', tx: 2, ty: 3, solid: true, scale: 0.8, tint: SPIRE_STONE }, { key: 'prop_rock_crag', tx: 13, ty: 3, solid: true, scale: 0.8, tint: SPIRE_STONE },
      { key: 'prop_rock_boulder', tx: 2, ty: 11, solid: true, scale: 0.8, tint: SPIRE_STONE }, { key: 'prop_rock_boulder', tx: 13, ty: 11, solid: true, scale: 0.8, tint: SPIRE_STONE },
      // four pillars: cover in the fight
      { key: 'prop_rock_small', tx: 4, ty: 6, solid: true, tint: SPIRE_STONE }, { key: 'prop_rock_small', tx: 11, ty: 6, solid: true, tint: SPIRE_STONE },
      { key: 'prop_rock_small', tx: 4, ty: 10, solid: true, tint: SPIRE_STONE }, { key: 'prop_rock_small', tx: 11, ty: 10, solid: true, tint: SPIRE_STONE },
      // the binding's sigil on the floor where the Warden stands (walkable)
      ...[7, 8, 9].flatMap((tx) => [7, 8].map((ty) => ({ key: 'prop_seawater', tx, ty, flat: true, tint: SPIRE_GOLD }))),
    ],
  });
  return { ...r, safeZone: false, combat: { enabled: true, spawn: { x: r.spawn.x, y: r.spawn.y }, enemies: [], bossSpawn: { tx: 552 + 8, ty: 480 + 5 } } };
})();
// THE POINT LIGHT (EAST-ROAD-SPEC slice 2b): the oil store below, the lamp room above, Holden at the top.
const _LH_ROOM = { floor: 'dark', wall: 'slate', cap: 0x1c1a1e, capHi: 0x4a4650, wallTint: 0x9a96a6 };
export const LIGHTHOUSE_F1 = interiorRegion({
  key: 'lighthouse_f1', otx: 620, oty: 520, W: 9, H: 8, floor: 'stone', mapColor: 0x6a6670, spawn: { tx: 4, ty: 5 },
  room: { ..._LH_ROOM, windows: [3] },
  doors: [{ tx: 4, ty: 6, to: 'back', label: 'Leave (back outside)' }, { tx: 7, ty: 1, to: 'lighthouse_f2', label: 'Up to the lamp →', stairs: true }],
  furniture: [
    // the oil store: casks of lamp-oil, spare glass and wick on the shelf, a coil-basket of rope (a keeper's stores: no chest)
    { tx: 1, ty: 1, key: 'prop_barrel', solid: true }, { tx: 2, ty: 1, key: 'prop_barrel', solid: true },
    { tx: 5, ty: 1, key: 'prop_shelf_goods', solid: true }, { tx: 1, ty: 4, key: 'prop_crate', solid: true },
    { tx: 1, ty: 5, key: 'prop_basket_round', solid: true }, { tx: 7, ty: 5, key: 'prop_barrel', solid: true },
  ],
  npcs: [], chests: [],
});
export const LIGHTHOUSE_F2 = interiorRegion({
  key: 'lighthouse_f2', otx: 640, oty: 520, W: 9, H: 7, floor: 'stone', mapColor: 0x76707a, spawn: { tx: 2, ty: 2 },
  room: { ..._LH_ROOM, windows: [3, 5] },
  doors: [{ tx: 1, ty: 1, to: 'back', label: 'Downstairs ↓', stairs: true }],
  furniture: [
    // the lamp: a lit candle on the table with a warm glow (the lamp-room's heart), the keeper's chair, his narrow bed
    { tx: 4, ty: 3, key: 'prop_table', solid: true, scale: 0.6 },
    { tx: 4, ty: 3, key: 'prop_candle', dy: -16, glow: { base: 0.7, scale: 1.4 } },
    { tx: 5, ty: 4, key: 'prop_chair_wood', solid: true }, { tx: 6, ty: 1, key: 'prop_bed', solid: true, scale: 0.8 },
  ],
  npcs: [
    // ST3's keeper, moved out of Saltbreak to his own lighthouse now it stands (ROADMAP: "Holden in-town stand-in")
    { tx: 6, ty: 3, facing: 'left', name: 'Holden McGroin', speed: 0, expression: 'sad', quest: 'ST3',
      parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_teal', 'pants_brown', 'shoes_brown'],
      greeting: ['*an old man, weather-scoured, watching the water* I keep the light for the boats. ...Kept it for my boy, once — he went out in a blow and the lamp wasn\'t enough.', "You climbed all this way for an old fool's lamp? Sit, then. The sea takes its time."],
      topics: [
        { q: 'Your boy', a: [`"Out in a winter blow. I lit the lamp and lit it and lit it. The sea doesn't care how bright you burn. ...I keep it for the next man's boy now."`] },
        { q: "The oracle's papers", a: [`"Aye, I have them. An oracle who wouldn't tell the warm lie — they drowned her quiet. I keep her words with my lamp. Someone should. Maybe you."`] },
        { q: 'The light', a: [`"Oil at dusk, wick trimmed at midnight, glass wiped at dawn. Forty years. You'd think it would get easier. It gets quieter."`] },
      ] },
  ],
  chests: [],
});
// THE TIDE CAVES (EAST-ROAD-SPEC slice 2c; ST2 "Tide-Cave Treasures"): the black throat at the end of the Coast's
// cliff path. Entry shelf -> tide flat A -> a dry shelf (coins) -> ring 1 over the deep channel -> shelf D -> tide flat
// B -> the islet -> ring 2 -> the hoard. The flats are dry at the ebb and drowned at the flood (R.tide); the rings pull
// you over with the hookshot (R.rings). The first flat and its shelf need no hookshot: the tide is taught first.
const TIDE_ROCK = 0x6a7e84;
const _deep = (x0, y0, w, h) => { const o = []; for (let ty = y0; ty < y0 + h; ty++) for (let tx = x0; tx < x0 + w; tx++) o.push({ tx, ty, key: 'prop_seawater', solid: true, flat: true, tint: 0x4f7f8c }); return o; };
export const CAVE_TIDE = (() => {
  const r = interiorRegion({ key: 'cave_tide', otx: 660, oty: 520, W: 22, H: 14, floor: 'rock', mapColor: 0x2a3a40, groundTint: 0x74888e, spawn: { tx: 3, ty: 11 },
    doors: [{ tx: 3, ty: 12, to: 'back', label: 'Back out to the shore', opening: true }],
    chests: [{ tx: 19, ty: 11, id: 'tide_cave_coins', gold: 34 }],
    furniture: [
      ..._deep(1, 7, 20, 2),                       // the deep channel right across the cave
      ..._deep(3, 1, 1, 6), ..._deep(4, 1, 8, 2),  // the moat round the hoard shelf, and the pool over flat B
      { key: 'prop_hook_ring', tx: 18, ty: 9 }, { key: 'prop_hook_ring', tx: 18, ty: 6 },
      { key: 'prop_hook_ring', tx: 4, ty: 4 }, { key: 'prop_hook_ring', tx: 2, ty: 4 },
      { key: 'prop_rock_boulder', tx: 1, ty: 9, solid: true, scale: 0.7, tint: TIDE_ROCK }, { key: 'prop_rock_small', tx: 6, ty: 9, solid: true, scale: 0.8, tint: TIDE_ROCK },
      { key: 'prop_rock_small', tx: 20, ty: 9, solid: true, scale: 0.8, tint: TIDE_ROCK }, { key: 'prop_rock_crag', tx: 20, ty: 2, solid: true, scale: 0.7, tint: TIDE_ROCK },
      { key: 'prop_rock_small', tx: 14, ty: 1, solid: true, scale: 0.8, tint: TIDE_ROCK },
      { key: 'prop_driftwood', tx: 17, ty: 12 }, { key: 'prop_driftwood', tx: 15, ty: 3 },
      { key: 'prop_box_open', tx: 1, ty: 6, solid: true, scale: 0.8, tint: 0x8a7a6a },   // the wrecker's broken crate by the hoard
    ],
  });
  return { ...r, safeZone: true,
    tide: { ebbMs: 5000, floodMs: 3500, warnMs: 1200, rects: [
      { x: 7, y: 9, w: 9, h: 4, back: { tx: 5, ty: 11 } },     // flat A: the sea carries you back to the entry shelf
      { x: 6, y: 3, w: 6, h: 4, back: { tx: 13, ty: 4 } },     // flat B: back to shelf D
    ] },
    rings: [
      { tx: 18, ty: 9, to: { tx: 18, ty: 6 } }, { tx: 18, ty: 6, to: { tx: 18, ty: 9 } },
      { tx: 4, ty: 4, to: { tx: 2, ty: 4 } }, { tx: 2, ty: 4, to: { tx: 4, ty: 4 } },
    ] };
})();
export const INTERIORS = [CAVE_TIDE, LIGHTHOUSE_F1, LIGHTHOUSE_F2, TANKARD_F1, TANKARD_F2, TEST_CAVE_F1, TEST_CAVE_F2, GH_FORGE, GH_STORE, GH_CHAPEL, GH_HOME1, GH_HOME2, HOUSE_GENERIC, HOUSE_V2, HOUSE_V3, HOUSE_V4, HOUSE_V5, FORGE_GENERIC, GH_ORCHARD_DEN, LOST_CEMETERY, MIREFEN_HUT, FENWICK_HOME, MARA_COTTAGE, DUNGEON_SHRINE, DUNGEON_SHRINE_INNER, DUNGEON_KEEP, DUNGEON_KEEP_INNER, DUNGEON_VAULT, DUNGEON_VAULT_INNER, DUNGEON_HOLLOW, DUNGEON_HOLLOW_INNER, DUNGEON_SPIRE, ...WORLD_LAYOUT];

export const REGIONS = [GREENHOLLOW, ASHEN_MARSH, WEST_BELT, SUNDERED_PEAKS, FOOTHILL_ROUTE, EAST_ROAD, TIDEWRECK_COAST, EMBERWOOD, HOLLOW_SPIRE, ...INTERIORS];
const inBounds = (b, x, y) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
/** The region whose bounds contain (x,y), or null (the green/bog belt between). */
export function regionAt(x, y) { for (const R of REGIONS) if (inBounds(R.bounds, x, y)) return R; return null; }
/** Is a world point inside Greenhollow's (safe) bounds? */
export function inGreenhollow(x, y) { return inBounds(GREENHOLLOW.bounds, x, y); }
export function inMarsh(x, y) { return inBounds(ASHEN_MARSH.bounds, x, y); }
export function inPeaks(x, y) { return inBounds(SUNDERED_PEAKS.bounds, x, y); }

// ---- THE GREEN→BOG SEAM: a CONTINUOUS ground-tint gradient (no per-chunk step).
// 0 (Greenhollow grass) east of the belt → 1 (bog) at/within Marsh. Lerps the grass
// toward BOG_TINT across the ~10-tile belt, gated to the regions' shared latitude band.
function bogness(x, y) {
  if (inMarsh(x, y)) return 1;
  const mEast = ASHEN_MARSH.bounds.x + ASHEN_MARSH.bounds.w, gWest = GREENHOLLOW.bounds.x;
  // only in the E–W corridor at the regions' latitude (else stays green)
  const yb = ASHEN_MARSH.bounds, band = (y >= yb.y - CHUNK_PX && y < yb.y + yb.h + CHUNK_PX);
  if (!band || x >= gWest) return 0;
  if (x <= mEast) return 1;
  return Math.max(0, Math.min(1, (gWest - x) / (gWest - mEast)));
}
const lerpCh = (a, b, t) => Math.round(a + (b - a) * t);
const tintLerp = (TINT, t) => {
  const r = (TINT >> 16) & 255, g = (TINT >> 8) & 255, b = TINT & 255;
  return (lerpCh(255, r, t) << 16) | (lerpCh(255, g, t) << 8) | lerpCh(255, b, t);
};

// ---- THE GREEN→STONE SEAM (N): grass → cold mountain ground. 1 inside the Peaks; a
// gradient across the 10-tile foothill band (the land RISES N), restricted to the
// foothill x-corridor so GH/Belt stay green (mirror of bogness for the W bog seam).
function stoneness(x, y) {
  if (inPeaks(x, y)) return 1;
  const fhX0 = FOOTHILL_ORIGIN.x - CHUNK_PX, fhX1 = FOOTHILL_ORIGIN.x + FH_W * TILE + CHUNK_PX;
  if (x < fhX0 || x >= fhX1) return 0;                      // only in the N foothill corridor
  const peaksS = SUNDERED_PEAKS.bounds.y + SUNDERED_PEAKS.bounds.h, ghN = GREENHOLLOW.bounds.y;
  if (y >= ghN) return 0;                                   // inside GH proper = still green
  if (y <= peaksS) return 1;                                // at/above the Peaks mouth = full stone
  return Math.max(0, Math.min(1, (ghN - y) / (ghN - peaksS)));
}
/** Ground tint for a chunk centre — grass → BOG_TINT (W) or STONE_TINT (N) across a seam. */
export function groundTintAt(x, y) {
  const s = stoneness(x, y); if (s > 0) return tintLerp(STONE_TINT, s);
  const t = bogness(x, y); if (t <= 0) return 0xffffff;
  return tintLerp(BOG_GROUND_MUL, t);
}
export { bogness, stoneness };

// a tiny seeded PRNG so each chunk's content is DETERMINISTIC (stable across reloads
// + identical for the same chunk every time it streams in — required for delta ids).
function rngFor(cx, cy) {
  let a = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const PROP_KINDS = ['prop_tree_oak', 'prop_tree_pine', 'prop_bush'];

/**
 * The content of one chunk, fully derived from its (cx,cy) — RESIDENT real art only.
 * Returns world-coord positions. `id`s are STABLE per chunk so SaveManager deltas
 * (picked orbs) match on reload.
 */
const DECAL_KINDS = ['decal_clover', 'decal_flower_pink', 'decal_flower_white', 'decal_flower_blue', 'decal_tuft', 'decal_grass_lush'];
// chunk-distance from Greenhollow's bounds (0 = adjacent/over the village) — drives
// the green-belt treeline density RAMP so the depth-band BLEEDS outward (dense at the
// village edge → thinning into open belt), not a hard wall.
function distToGreenhollowChunks(cx, cy) {
  const b = GREENHOLLOW.bounds;
  const c0x = Math.floor(b.x / CHUNK_PX), c1x = Math.floor((b.x + b.w) / CHUNK_PX);
  const c0y = Math.floor(b.y / CHUNK_PX), c1y = Math.floor((b.y + b.h) / CHUNK_PX);
  const dx = cx < c0x ? c0x - cx : cx > c1x ? cx - c1x : 0;
  const dy = cy < c0y ? c0y - cy : cy > c1y ? cy - c1y : 0;
  return Math.max(dx, dy);
}

const BOG_DECALS = ['decal_fern', 'decal_fern', 'decal_dirt_patch', 'decal_tuft', 'decal_grass_tall'];   // reedy/muddy bog dressing

export function chunkContent(cx, cy) {
  const rnd = rngFor(cx, cy);
  const ox = cx * CHUNK_PX, oy = cy * CHUNK_PX, cxp = ox + CHUNK_PX / 2, cyp = oy + CHUNK_PX / 2;
  const bog = bogness(cxp, cyp);                                  // 0 green belt → 1 bog (the seam)
  // GREEN-BELT treeline that BLEEDS from the village (thins outward); the wet bog belt
  // thins trees further (a soggy reedy fringe, not woodland).
  const d = distToGreenhollowChunks(cx, cy);
  const ramp = (d <= 0 ? 0 : Math.max(0.35, 1 - (d - 1) * 0.22)) * (1 - 0.6 * bog);
  const props = [];
  // CLUSTERED woodland with CLEARINGS (not a uniform fill): a few clump-centres per chunk; trees
  // gather near them with a falloff, the gaps between read as breathing-room clearings. Each tree
  // varies in SIZE (scale, skewed small with occasional big canopy), SPECIES (oak/pine/bush) and
  // is randomly H-FLIPPED — so no two read the same and the treeline composes, not repeats.
  const centers = [];
  const nClusters = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < nClusters; i++) centers.push([rnd() * CHUNK_PX, rnd() * CHUNK_PX]);
  const count = Math.round((9 + rnd() * 9) * ramp);
  for (let i = 0; i < count; i++) {
    const c = centers[(rnd() * centers.length) | 0];
    const ang = rnd() * Math.PI * 2, rad = (rnd() * rnd()) * (CHUNK_PX * 0.42);   // gaussian-ish clump
    const x = Math.max(6, Math.min(CHUNK_PX - 6, c[0] + Math.cos(ang) * rad));
    const y = Math.max(6, Math.min(CHUNK_PX - 6, c[1] + Math.sin(ang) * rad));
    const sz = rnd(), scale = 0.6 + sz * sz * 0.85;        // skew small; the rare big canopy
    let key;
    if (bog > 0.5) key = 'prop_tree_pine';
    else if (scale < 0.78) key = rnd() < 0.45 ? 'prop_bush' : (rnd() < 0.5 ? 'prop_tree_oak' : 'prop_tree_pine');
    else key = rnd() < 0.55 ? 'prop_tree_oak' : 'prop_tree_pine';
    props.push({ key, x: ox + x, y: oy + y, scale: key === 'prop_bush' ? 0.7 + rnd() * 0.5 : scale, flip: rnd() < 0.5 });
  }
  // GROUND DRESSING — flowers/tufts in green; reeds/mud toward the bog (seam bleed)
  const decals = [];
  const dn = 4 + Math.floor(rnd() * 6);
  for (let i = 0; i < dn; i++) {
    const pool = rnd() < bog ? BOG_DECALS : DECAL_KINDS;
    decals.push({ key: pool[(rnd() * pool.length) | 0], x: ox + rnd() * CHUNK_PX, y: oy + rnd() * CHUNK_PX });
  }
  return { props, decals };
}
