// =============================================================================
// GREENHOLLOW VALE — the hub region, DATA ONLY. v3: SPACE-FIRST. Designed as
// ENCLOSED SPACES (an off-centre gravel PLAZA, lanes, fenced yards, a farm margin)
// that buildings + fences wrap — not paths-on-a-field. Real LPC autotile terrain
// feathers every grass↔path/soil seam. A 3-deep BOUNDARY DEPTH BAND (undergrowth →
// front trees → dark receding trees) walls all edges with the next area hinted
// beyond, and the road exits as a narrowing TRAILHEAD, not a gap in a wall.
// Path hierarchy: gravel plaza → packed-dirt main road → light-dirt lanes → a worn
// desire-path. SAFE ZONE. The named cast live + work in their districts.
// =============================================================================

const HERO = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_chestnut', 'shirt_blue', 'pants_black', 'shoes_brown'];
const MARA = ['body_fem', 'head_fem', 'brows_chestnut', 'hair_bob_blonde', 'shirt_forest', 'ward_cardigan_oak_fem', 'pants_brown', 'shoes_brown_fem'];
const BRAM = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'beard_gray', 'shirt_leather', 'pants_black', 'shoes_brown'];
// WARDROBE VARIETY (town-feel 6) — distinct shirt colours across the cast (was a sea of leather/forest/blue).
// CAST VARIETY (item 4) — vary skin tone + hair COLOUR across the cast, not just shirt hue.
// ROLE LOOKS (Van 2026-12-14 "too generic and similar"): the villager wardrobe (ward_*, native ElizaWy) gives each role a
// silhouette (farmers in overalls, elders in cardigans + glasses, merchants buttoned with a bowtie) and the barber's cuts
// give every villager their own hair. The CAST-DISTINCT verify gate keeps any two grown-ups in a town from looking alike.
const HODGE = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_black', 'beard_gray', 'shirt_amber', 'pants_brown', 'ward_boots_black'];
const TAM = ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_cowlick_ginger', 'ward_tee_sky', 'ward_shorts_tan', 'shoes_brown'];
const PHIL = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'ward_btn_white', 'ward_bowtie', 'ward_cuffed_tan', 'shoes_brown'];
const FATLEY = ['body_fat', 'head_plump', 'brows_chestnut', 'hair_chestnut', 'shirt_maroon_fat', 'pants_black_fat', 'shoes_brown_fat'];   // heavy build (build_fat_body.py); no beard — the grey beard under chestnut hair read as a MASK (Van 2026-12-11)   // plump/jowly head (fetch) — reads heavier; body fat variant still a miss (muscular/commission)
const PEM = ['body_fem', 'head_fem', 'brows_chestnut', 'cut_bob_chestnut', 'ward_btn_linen_fem', 'ward_cuffed_tan_fem', 'shoes_brown_fem'];
const GUARD = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_parted_gray', 'shirt_leather', 'pants_black', 'shoes_brown', 'helm_kettle'];   // town guard — kettle helm (ElizaWy, OGA-BY) over the head

const W = 52, H = 40;
const fenceRun = (tx, ty, n) => Array.from({ length: n }, (_, i) => ({ key: 'prop_fence', tx: tx + i, ty, solid: true }));
// a planted HEDGE (solid bushes) — a diegetic district divider; `vert` runs it down.
const hedge = (tx, ty, n, vert = false) => Array.from({ length: n }, (_, i) => ({ key: 'prop_bush', tx: tx + (vert ? 0 : i), ty: ty + (vert ? i : 0), solid: true }));
// a daily SCHEDULE: [phase, tx, ty, activity] rows -> NpcLife data. Quest-givers'
// DAY spot == their old static spot (so quests stay reachable), with dawn/dusk/night
// variation; night spots sit OUTSIDE buildings (in front), so seek-paths stay clear.
const sched = (rows) => rows.map(([phase, tx, ty, d]) => ({ phase, tx, ty, do: d || 'idle' }));

// BOUNDARY DEPTH BAND (RELEASE-PLAN-45 step 6: an ORGANIC wood edge, not a planted hedge). The front row stays
// SOLID + continuous (a tree every 2 tiles, the containment line) but every tree is jittered, sized and species-mixed
// from a seeded hash; behind it 2-4 irregular back rows recede (smaller + darker); every few trees a CLUMP bulges
// in toward the village with undergrowth, so the silhouette reads as woodland. Gaps at the road TRAILHEADS
// (N to the peaks, W toward the marsh). Every prop stays in-bounds (tx 1..50, ty 2..36).
function depthBand() {
  const out = [];
  const oak = 'prop_tree_oak', pine = 'prop_tree_pine';
  const GLOOM = 0x6f7d6a, RIDGE = 0x9aa6b0, DEEP = 0x4f5e4a, MID = 0x7d8a72;
  let seed = 0x9e3779b1;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 10000) / 10000; };
  const clampX = (x) => Math.max(1, Math.min(50, x)), clampY = (y) => Math.max(2, Math.min(38.4, y));
  const T = (key, tx, ty, scale, tint) => out.push({ key, tx: clampX(tx), ty: clampY(ty), solid: true, scale, tint, flip: rnd() < 0.5 });
  const U = (tx, ty, tint) => out.push({ key: 'prop_bush', tx: clampX(tx), ty: clampY(ty), solid: true, tint });   // solid undergrowth
  const nGap = (tx) => tx >= 23 && tx <= 28;   // N trailhead (road to the crossroads/peaks)
  const wGap = (ty) => ty >= 16 && ty <= 20;   // W trailhead (toward the marsh)
  const pick = (pPine) => (rnd() < pPine ? pine : oak);
  // one edge: `along` positions, `at(i, depth)` → [tx, ty] (depth 0 = front, + = outward), `inward` sign for bulges
  const edge = (positions, at, inward, frontTint, pPine, bulgeMax) => {
    for (const a of positions) {
      const j = () => rnd() * 0.8 - 0.4;
      // FRONT row: continuous, varied (0.88-1.18 scale)
      let [x, y] = at(a, 0); T(pick(pPine), x + j(), y + j(), 0.88 + rnd() * 0.3, frontTint);
      // BACK rows: 2-4 deep, receding (smaller + darker), irregular spacing
      const depth = 2 + Math.floor(rnd() * 3);
      for (let d = 1; d <= depth; d++) {
        if (rnd() < 0.18) continue;   // a ragged back silhouette, not a block
        [x, y] = at(a + (rnd() - 0.5), d * 0.9); T(pick(pPine + 0.15), x + j(), y + j(), 0.82 - d * 0.08 + rnd() * 0.1, d >= 2 ? DEEP : frontTint);
      }
      // CLUMP: every ~3rd position a tree + undergrowth steps IN toward the village (breaks the straight line)
      if (rnd() < 0.34 && bulgeMax > 0) {
        const b = 1 + rnd() * bulgeMax;
        [x, y] = at(a + (rnd() - 0.5), -b); T(pick(pPine * 0.6), x, y, 0.8 + rnd() * 0.25, MID);
        [x, y] = at(a + (rnd() < 0.5 ? -0.8 : 0.8), -b * 0.6); U(x, y, frontTint);
      } else if (rnd() < 0.3) { [x, y] = at(a + 0.5, -1); U(x, y, frontTint); }
    }
  };
  const range = (from, to, step) => { const r = []; for (let v = from; v <= to; v += step) r.push(v); return r; };
  // WEST (marsh-gloom, pine-heavy) — front at tx 3, outward = -x
  edge(range(3, 36, 2).filter((ty) => !wGap(ty)), (ty, d) => [3 - d, ty], 1, GLOOM, 0.55, 1.4);
  // EAST (open wood, oak-heavy) — front at tx 48, outward = +x
  edge(range(3, 36, 2), (ty, d) => [48 + d, ty], -1, undefined, 0.35, 1.4);
  // NORTH (foothill ridge, pine-heavy) — front at ty 4, outward = -y
  edge(range(3, 49, 2).filter((tx) => !nGap(tx)), (tx, d) => [tx, 4 - d], 1, RIDGE, 0.65, 1.2);
  // SOUTH (meadow hedge, oak-heavy) — front at ty 35, outward = +y, no inward bulge. Behind the FARM (fields at
  // tx 6-19, ty 33-36) the wood line steps back to ty 37.6 so the fields, fences + scarecrow stay in the open.
  const farm = (tx) => tx >= 5 && tx <= 20;
  edge(range(3, 49, 2), (tx, d) => [tx, (farm(Math.round(tx)) ? 37.6 : 35) + Math.min(d, 1.2) * (farm(Math.round(tx)) ? 0.6 : 1)], -1, undefined, 0.25, 0);
  // trailhead framing — a couple of trees lean in at the gap shoulders so the road CURVES into the wood
  T(pine, 22, 4, 0.9, RIDGE); T(oak, 29, 5, 0.9, RIDGE);   // N trailhead shoulders
  T(pine, 3, 15, 0.9, GLOOM); T(oak, 4, 21, 0.9, GLOOM);   // W trailhead shoulders
  // QUEST SITES STAY IN THE OPEN (BUILD-RULES E5; Van's player-pass 2026-12-11: the coop pen and the orchard
  // saplings were hidden under the belt's canopy). Drop any tree whose canopy box (≈3×4.25 tiles × scale, above
  // its base) overlaps a site's 1-tile margin.
  const covers = (t, s) => {
    const sc = t.scale || 1, hw = 1.5 * sc, h = 4.25 * sc;
    const r = s.r || 1.2;
    return t.tx + hw > s.tx - r && t.tx - hw < s.tx + r && t.ty > s.ty - 1.2 && t.ty - h < s.ty + 1.2;
  };
  // bushes have no canopy but ARE solid: drop any on a site or its approach (a bush sat IN the M4 cave doorway)
  const blocks = (t, s) => { const r = s.r || 1.2; return Math.abs(t.tx - s.tx) < r && t.ty > s.ty - 1 && t.ty < s.ty + 2.5; };
  return out.filter((t) => !QUEST_SITES.some((s) => (t.key === 'prop_bush' ? blocks(t, s) : covers(t, s))));
}
// tiles that must read in the open (the M2 coop + saplings, the M3 purse) — see depthBand()
const QUEST_SITES = [{ tx: 6, ty: 27 }, { tx: 22, ty: 33 }, { tx: 19.5, ty: 17 }, { tx: 37, ty: 3, r: 2.6 }, { tx: 12.6, ty: 20, r: 1.8 }, { tx: 22.5, ty: 37.2, r: 2.4 }];   // + the M4 cave mouth (4 wide) + GH1's family on the green

export const WORLD = {
  widthTiles: W,
  heightTiles: H,

  // REAL autotile terrain: a grass base + overlay patches that feather into grass via
  // the [LPC] Terrains corner atlas. Path HIERARCHY by material: gravel (plaza/node) →
  // road = packed brown dirt (main street) → dirt = light tan (lanes) → soil (fields).
  terrain: {
    patches: [
      // the social heart: an OFF-CENTRE gravel PLAZA (upper-left of map centre)
      { set: 'gravel', rects: [[18, 12, 10, 7]] },
      // the MAIN ROAD (packed brown dirt) — curves N→plaza and S→farm
      { set: 'road', rects: [[24, 5, 3, 7], [20, 18, 5, 4], [22, 22, 5, 4], [24, 26, 5, 5], [22, 30, 7, 3]] },
      // LANES (light tan dirt) — to the homes district (E), the smithy (W), the farm
      { set: 'dirt', rects: [[27, 20, 7, 2], [33, 22, 9, 2], [40, 24, 7, 2], [12, 17, 7, 2], [8, 20, 5, 4], [12, 31, 10, 2]] },
      // a worn DESIRE-PATH (a 1-wide shortcut plaza→homes lane)
      { set: 'dirt', rects: [[29, 15, 1, 6]] },
      // FARM fields — SOIL (autotiled into the grass), fenced below
      { set: 'soil', rects: [[7, 33, 11, 4]] },
    ],
  },

  // lighter lived-in scatter (the autotiler now does the seams; this just supplements)
  decals: {
    count: 180, seed: 20260607,
    pool: ['decal_tuft', 'decal_tuft', 'decal_grass_lush', 'decal_grass_lush', 'decal_grass_tall',
      'decal_clover', 'decal_flower_pink', 'decal_flower_white', 'decal_flower_blue'],
  },
  ferns: { count: 16, seed: 4242, pool: ['decal_fern'] },
  dirt: { count: 14, seed: 13371, pool: ['decal_dirt_patch'] },

  // the BROOK — a banked pool in the SW meadow (between smithy and farm)
  pond: { tx: 4, ty: 29, w: 4, h: 3 },

  props: [
    // ---- the M4 CAVE MOUTH's hillside (the mouth itself is the entrance marker at 37,4): crags + boulders
    // either side so it reads as a cave in a rocky rise, not a box on the grass ----
    { key: 'prop_rock_crag', tx: 34, ty: 4, solid: true }, { key: 'prop_rock_crag', tx: 40, ty: 4, solid: true },
    { key: 'prop_rock_boulder', tx: 33, ty: 5, solid: true, scale: 0.7 }, { key: 'prop_rock_boulder', tx: 41.2, ty: 5, solid: true, scale: 0.65 },
    // GH1: the cold firepit on the green where Wren and Pip huddle (a dead grate in the adult arc; just ash as a child)
    { key: 'prop_firepit_cold', tx: 13, ty: 19.6, solid: true },
    // ---- the PLAZA (the off-centre social node) ----
    { key: 'prop_fountain', tx: 20, ty: 14, solid: true },          // the WELL — off-centre within the plaza
    { key: 'prop_sign', tx: 25, ty: 13, solid: true, text: 'GREENHOLLOW NOTICE BOARD — Hearthflame Festival at week\'s end, all welcome. Lost: one brown hen (answers to nothing). Mind the boarded cave past the meadow; the elders say stay clear.' },   // the NOTICE BOARD
    { key: 'prop_barrel', tx: 23, ty: 16, solid: true }, { key: 'prop_barrel', tx: 24, ty: 16, solid: true }, // market stalls (FLAG: a bench sprite would suit better)

    // ---- buildings FRONTING the plaza (enclosure) ----
    // DOOR-SYSTEM (docs/DOOR-SYSTEM.md): an enterable building carries `door:'<interior>'` — its front
    // wall gets ONE inset doorway gap (carved out of the solid base-band) + a dark threshold you walk INTO.
    { key: 'prop_house_paneled', tx: 19, ty: 9, solid: true, tint: 0xc4c4d0, door: 'gh_chapel', sign: 'prop_sign_chapel' },   // CHAPEL — fronts S
    { key: 'prop_house_paneled', tx: 29, ty: 15, solid: true, door: 'tankard_f1', sign: 'prop_sign_tavern' },                 // TAVERN — fronts S
    { key: 'prop_house_b', tx: 13, ty: 14, solid: true, tint: 0xd8c8a0, door: 'gh_store', sign: 'prop_sign_store' },         // Pem's STORE — fronts S
    { key: 'prop_chair_wood', tx: 16.9, ty: 16.1, solid: true },   // SNIPS' CHAIR (WARDROBE-SPEC §5): the barber works in the open air
    { key: 'prop_basket_cloth', tx: 20.2, ty: 16.6 },   // BOBBIN'S cloth basket (WARDROBE-SPEC slice 2)
    { key: 'prop_house_a', tx: 41, ty: 11, solid: true, door: { to: 'house_generic', state: 'closed', owner: 'the household' } },   // the MANOR — a CLOSED home (knock / try)

    // ---- the SMITHY district (set apart, W — heat + noise) ----
    { key: 'prop_forge', tx: 10, ty: 24, solid: true, door: 'gh_forge', sign: 'prop_sign_forge' },
    { key: 'prop_barrel', tx: 8, ty: 26, solid: true }, { key: 'prop_barrel', tx: 13, ty: 25, solid: true },
    { key: 'prop_anvil', tx: 13.8, ty: 23.8, solid: true },   // the anvil 'out front of the forge' the M1 tracker sends you to (was never placed); clear of the doorway

    // ---- HENRIETTA'S PEN (M2 "Chores + Mischief") — a small fenced coop in the SW meadow, by the brook.
    //      Real fence sprites (no coop sheet in the library → an honest readable pen, not a colour-box).
    //      The hen + the egg-nest are SPAWNED by the scene (childhood-coupled); see WORLD.m2 below + _buildM2.
    //      Open to the SOUTH (the gate at 6,27) so you walk Henrietta back IN. Clear of the forge approach. ----
    { key: 'prop_fence', tx: 5, ty: 26, solid: true }, { key: 'prop_fence', tx: 6, ty: 26, solid: true }, { key: 'prop_fence', tx: 7, ty: 26, solid: true },
    { key: 'prop_fence', tx: 5, ty: 27, solid: true }, { key: 'prop_fence', tx: 7, ty: 27, solid: true },   // side posts; 6,27 = the open gate

    // ---- DISTRICT DIVIDERS (Pillar 1: barriers create places) — short hedges in the
    //      OPEN GRASS between districts, breaking the long E/W sightlines so plaza /
    //      homes / smithy read as separate places. Placed clear of every lane + NPC +
    //      quest route (re-verified walkable live). FLAG: a dedicated hedge sprite would
    //      beat reusing bushes. ----
    ...hedge(31, 24, 5, true),   // plaza/center ↔ HOMES district (E), below the homes lane
    ...hedge(16, 23, 4, true),   // plaza/center ↔ SMITHY yard (W), clear of the smithy lane
    ...hedge(35, 31, 3),         // homes ↔ farm margin (a low planting break, SE)

    // ---- the HOMES district (SE), cottages fronting the curved lane, BACKING onto fenced yards ----
    { key: 'prop_house_b', tx: 34, ty: 24, solid: true, door: { to: 'mara_cottage', state: 'open', owner: 'Mara' } },   // THE FAMILY COTTAGE (childhood home) — the child wakes inside; the door is the cottage exterior (L3)
    { key: 'prop_house_b', tx: 41, ty: 28, solid: true, tint: 0xb8c8e0, door: { to: 'gh_home2', state: 'locked', owner: 'Maren' } },   // cottage — LOCKED (knock / break-down = bigger hit + alarm)
    { key: 'prop_house_b', tx: 46, ty: 23, solid: true, tint: 0xc8b890 },       // cottage (tan)
    ...fenceRun(28, 23, 3), ...fenceRun(49, 22, 3),                              // back-yard fences — relocated CLEAR of the cottage doors (were straddling gh_home1 + house_v5 entrances → part-walkthrough)

    // ---- the FARM margin (S): a homestead + FENCED fields with crop sprouts ----
    { key: 'prop_house_b', tx: 13, ty: 29, solid: true, tint: 0xc8b890 },        // the homestead
    ...fenceRun(7, 32, 4), ...fenceRun(16, 32, 2),                                // the field's top fence — SPLIT to leave a clear gateway at the homestead door (house_v3 @ 13,32)
    { key: 'prop_bush', tx: 8, ty: 34, solid: false }, { key: 'prop_bush', tx: 11, ty: 35, solid: false },  // (FLAG: real crop-growth-stage sprites + a TimeOfDay growth hook are asset/engine work)
    { key: 'prop_bush', tx: 14, ty: 34, solid: false }, { key: 'prop_bush', tx: 16, ty: 35, solid: false },
    // the orchard (a tended row of oaks by the farm)
    { key: 'prop_tree_oak', tx: 20, ty: 34, solid: true }, { key: 'prop_tree_oak', tx: 24, ty: 35, solid: true },
    // GH3: the orchard's BACK ROWS — a bramble-choke (solid, CUTTABLE: the billhook's job) round the den mouth
    // (the den itself is a quest SITE in greenhollow.slice.js GH3.cut, drawn in code)
    { key: 'prop_bush', tx: 21, ty: 36.3, solid: true, tint: 0x8a9a6a }, { key: 'prop_bush', tx: 22, ty: 36.1, solid: true, tint: 0x8a9a6a },
    { key: 'prop_bush', tx: 23, ty: 36.3, solid: true, tint: 0x8a9a6a }, { key: 'prop_bush', tx: 24, ty: 36.5, solid: true, tint: 0x8a9a6a },
    { key: 'prop_bush', tx: 20.2, ty: 37.4, solid: true, tint: 0x8a9a6a }, { key: 'prop_bush', tx: 24.9, ty: 37.5, solid: true, tint: 0x8a9a6a },

    // ---- VILLAGE LIFE (RELEASE-PLAN-45 step 6): every district shows its WORK — water by the homes, firewood
    //      by the smithy, harvest at the farm, feed by the hen pen. (Medieval Village Decorations, LPC) ----
    { key: 'prop_v_well', tx: 38, ty: 19, solid: true },                                                      // the homes' well (the fountain is the plaza's)
    { key: 'prop_v_woodpile', tx: 18.6, ty: 24.2, solid: true }, { key: 'prop_v_chop_block', tx: 19.7, ty: 25.3, solid: true },   // the smithy's fuel (2026-12-13: moved out from behind the farm barn's roof, where nobody could see it; the woodcutting chore's spot)
    { key: 'prop_v_scarecrow', tx: 12, ty: 34, solid: true },                                                 // the field's keeper
    { key: 'prop_v_hay_round', tx: 17, ty: 29, solid: true }, { key: 'prop_v_hay_pile', tx: 19, ty: 29.4, solid: true },   // beside the farm lane, NOT on it (they sealed the homestead's only path — Van 2026-12-11)
    { key: 'prop_v_wheelbarrow', tx: 18, ty: 33, solid: true },
    { key: 'prop_v_trough_hay', tx: 9, ty: 28, solid: true },                                                 // feed by Henrietta's pen

    // ---- a few interior shade trees + SOLID undergrowth to channel movement ----
    { key: 'prop_tree_oak', tx: 33, ty: 14, solid: true }, { key: 'prop_tree_oak', tx: 16, ty: 22, solid: true },
    { key: 'prop_bush', tx: 27, ty: 17, solid: true }, { key: 'prop_bush', tx: 18, ty: 19, solid: true },
    { key: 'prop_bush', tx: 36, ty: 21, solid: true }, { key: 'prop_bush', tx: 45, ty: 27, solid: true },
    { key: 'prop_bush', tx: 31, ty: 22, solid: true }, { key: 'prop_bush', tx: 12, ty: 20, solid: true },

    // ---- PHASE-2 flora enrichment (NON-SOLID decoration — zero nav impact; varied scale/tint for
    //      the variety rule: layered undergrowth + garden clumps that frame the lanes + soften edges) ----
    { key: 'prop_bush', tx: 6, ty: 37, solid: false, scale: 0.7, tint: 0x8fbf6a }, { key: 'prop_bush', tx: 9, ty: 38, solid: false, scale: 0.55, tint: 0xa8d27a },
    { key: 'prop_bush', tx: 18, ty: 37, solid: false, scale: 0.8, tint: 0x7fae5a }, { key: 'prop_bush', tx: 22, ty: 38, solid: false, scale: 0.6, tint: 0x9ac46e },
    { key: 'prop_bush', tx: 38, ty: 34, solid: false, scale: 0.7, tint: 0x8fbf6a }, { key: 'prop_bush', tx: 44, ty: 33, solid: false, scale: 0.5, tint: 0xa8d27a },
    { key: 'prop_bush', tx: 47, ty: 18, solid: false, scale: 0.65, tint: 0x86b864 }, { key: 'prop_bush', tx: 6, ty: 12, solid: false, scale: 0.6, tint: 0x9ac46e },
    { key: 'prop_bush', tx: 4, ty: 22, solid: false, scale: 0.75, tint: 0x7fae5a }, { key: 'prop_bush', tx: 48, ty: 30, solid: false, scale: 0.55, tint: 0xa8d27a },
    { key: 'prop_bush', tx: 23, ty: 19, solid: false, scale: 0.5, tint: 0xb6d886 }, { key: 'prop_bush', tx: 17, ty: 12, solid: false, scale: 0.5, tint: 0xb6d886 },
    { key: 'prop_bush', tx: 28, ty: 12, solid: false, scale: 0.55, tint: 0xa8d27a }, { key: 'prop_bush', tx: 39, ty: 17, solid: false, scale: 0.6, tint: 0x9ac46e },

    // ---- signs (shop + trailhead waystone) ----
    { key: 'prop_sign', tx: 12, ty: 17, solid: true, text: 'PEM\'S GENERAL STORE — provisions, tools, and a fair price for honest folk. Bring coin or barter.' },     // Pem's Store sign
    { key: 'prop_sign', tx: 31, ty: 17, solid: true, text: 'THE COPPER TANKARD — ale, hearth, and a song. Rooms upstairs. Mind the step.' },     // the Tankard sign
    { key: 'prop_sign', tx: 25, ty: 6, solid: true, text: 'WAYSTONE — North: the foothill road to the Sundered Peaks (the way is barred until the Marsh\'s truth is borne). West: the Ashen Marsh.' },      // the WAYSTONE at the N trailhead

    // ---- the boundary DEPTH BAND (generated; walls every edge, 3 rows deep) ----
    ...depthBand(),
  ],

  // SECRETS — 3 rewarding hidden spots, tucked into the new layout's nooks.
  chests: [
    { id: 'chest_wood', tx: 5, ty: 33, gold: 40, line: 'Tucked in a hollow at the wood\'s edge, behind the brook — a small cache of coin. Forty gold!' },
    { id: 'chest_manor', tx: 45, ty: 9, gold: 25, line: "Behind the manor wall, half-buried — someone's hidden stash. Twenty-five gold." , owner: 'the household' },
    { id: 'chest_tavern', tx: 32, ty: 14, gold: 15, line: 'Behind the Cracked Tankard, under a tarp — a publican\'s forgotten till. Fifteen gold.' , owner: 'the tavernkeeper' },
  ],

  // THE CAST — in their districts; M1–M4 + hub side quests + the social system.
  npcs: [
    // questNode:'chores' hosts M2's BRIEFING here (Mara sets the jobs; the doing is physical). M1/GH1 have no
    // 'chores' node, so it falls back to their own start — safe across all three quests Mara carries.
    { tx: 22, ty: 17, facing: 'down', name: 'Mara', speed: 70, expression: 'happy', parts: MARA, quests: ['GH1', 'M1', 'M2'], questNode: 'chores', questStart: true,
      done: ['Off you go then — and mind Old Edda, she\'s in a mood this morning.'],
      schedule: sched([['dawn', 20, 16, 'chat'], ['day', 22, 17, 'tend'], ['dusk', 24, 19, 'idle'], ['night', 24, 21, 'sleep']]) },
    // L2 STORY-CLAIM: Bram is AT THE FORGE (the building is at tx10,24) — exactly where Mara's M1 line sends
    // you. quests:['M1'] + questNode:'forge' host the M1 forge-beat HERE, with Bram present, once Mara starts it.
    // Bram stands 1.5 tiles OFF the forge doorstep (was ON it: E entered the forge — BUILD-RULES I2)
    { tx: 14.9, ty: 23.4, facing: 'left', name: 'Bram', childOnly: true, tempo: 'ambler', speed: 0,   /* AT HIS ANVIL, a fixture (he ambled to the forge doorway, where E entered the forge instead — first-hour audit 2026-12-13) */ expression: 'neutral', parts: BRAM,
      quests: ['M1'], questNode: 'forge', greeting: [
      "There's my little terror — up early for once! The forge is hot if you've come to watch me work.",
    ],
      // SHOP (child era): Bram offers the blunt PRACTICE SWORD via the real list+sell UI (openshop:bram_forge),
      // not a one-line buy. Coherent for a childOnly smith — steel is gated behind "earn some years" (Hodge sells
      // steel in the adult era). REACTIVE DEPTH (route nodes read the live ctx — karma deeds + gold):
      //  · FIRST meeting → a warm watch-me-work greeting BEFORE any sell (records `bram_greeted`);
      //  · RETURN visit with coin → straight to the wares;
      //  · RETURN visit while BROKE (gold < the 15g practice sword) → he softens to a "mind the edge / come back
      //    with coin" nudge instead of pitching a sword you can't buy.
      social: { start: 'enter', nodes: {
        enter: { route: [
          { when: (c) => !c.karma.hasDeed('bram_greeted'), to: 'firstmeet' },
          { when: (c) => c.inv && c.inv.gold < 15, to: 'broke' },
          { to: 'offer' },
        ] },
        firstmeet: { speaker: 'Bram', text: "Swinging your fists at the hens again? Sit a moment — watch how a real edge gets its bite. THEN we'll see about arming that arm of yours.",
          options: [
            { label: '(Watch him work, then ask about the wood sword.)', deed: 'bram_greeted', to: 'offer' },
            { label: '(Just watch a while.)', deed: 'bram_greeted', end: true },
          ] },
        offer: { speaker: 'Bram', text: "Every smith starts with wood. Blunt as a spoon, but it'll teach your arm the grip.",
          options: [
            { label: 'Look over his wares', set: 'openshop:bram_forge', end: true },
            { label: 'Ask about a real sword', to: 'steel' },
            { label: '(Maybe later.)', end: true },
          ] },
        broke: { speaker: 'Bram', text: "Back already? *glances at your thin purse* No coin, no wood even — mind the edge of wanting what you can't yet buy, lad. Come back when your purse has some jingle to it.",
          options: [
            { label: 'Ask about a real sword', to: 'steel' },
            { label: "(I'll go earn some.)", end: true },
          ] },
        steel: { speaker: 'Bram', text: "Steel? Hah — earn some years first. Master the practice blade, then we'll talk edges.", options: [{ label: '(Fair enough.)', end: true }] },
      } },
      schedule: sched([['dawn', 12, 25, 'idle'], ['day', 11, 26, 'hammer'], ['dusk', 13, 23, 'chat'], ['night', 15, 24, 'sleep']]) },
    { tx: 6.6, ty: 26.6, facing: 'right', name: 'Hodge',   /* 2026-12-13: moved a tile further from the forge doorway (was 48px from the doorstep) */   // at the forge's FRONT, left of the door (was 9,23: inside the forge's footprint, hidden behind its walls)
      tempo: 'ambler', speed: 0, expression: 'neutral', parts: HODGE, quest: 'SG3', quests: ['PH3'],
      greeting: ['The forge runs hot all day. Come back when you\'ve hands for real work.'],
      greetByKarma: {   // REACTIVITY: Hodge warms to the kind, cools to the cruel
        good: ["There's a face the town's glad to see. Sit by the heat a while.", 'Heard what you did for folk. Steel\'s honest, and so are you.'],
        neutral: ['The forge runs hot all day. Come back when you\'ve hands for real work.'],
        bad: ['*sets down the hammer, eyes hard* ...State your business and move along.', 'I\'ve heard the talk about you. The door\'s that way.'],
      },
      bark: '*the ring of hammer on anvil*',
      topics: [
        // OPEN the real forge shop (list + sell) from the topic menu — Hodge is a quest-giver AND a keeper, so his
        // shop rides a topic (openshop) instead of the bare n.shop path that would pre-empt SG3.
        { q: 'Show me your wares', openshop: 'hodge_forge', a: [`"Coin first, then the goods — and mind you don't finger the blades."`] },
        { q: 'About your steel', a: [`"Folded a hundred times. A blade off my anvil outlasts the arm that swings it."`, `"Bram taught me the trade, years back. I have passed him now — best not tell him I said so."`] },
        { q: 'News of the town', a: [`"Quiet, mostly. Pem's prices creep up, the guards drink at the Tankard. Same as ever."`, `"There's an old cave up the north hills. Tam won't shut up about it. I'd leave it be."`] },
        { q: 'Any work?', a: [`"Bring me iron ore and I'll see you right. Or buy a sword and stop pestering me."`] },
      ],
      schedule: sched([['dawn', 7.9, 26.4, 'idle'], ['day', 7.9, 26.4, 'hammer'], ['dusk', 13, 22, 'chat'], ['night', 7, 27, 'sleep']]) },
    { tx: 25, ty: 18, facing: 'down', name: 'Tam', tempo: 'brisk', speed: 70, expression: 'happy', parts: TAM, quests: ['GH2'],   // item 3: M2 moved to Mara (its giver) — M2 opens with Mara's line, so Mara must be who you talk to
      greeting: ['Race you to the old cave! ...if your ma ever lets you off chores.'],
      // CHILDHOOD ECHO (cohesion #1): as a grown-up Tam remembers the boarded-cave dare we shared as kids. Lines
      // surface only once their deed is set (i.e. in adulthood); as a child these don't match → the race line plays.
      greetByDeed: [
        { deed: 'dared_friend', adult: true, lines: ["*grins, older now* You DID it — dared one of us down that boarded cave, when we were small. We talked of nothing else a whole winter. ...You always were the brave one of us."] },
        { deed: 'cave_lore', adult: true, lines: ["You actually went down the old cave, didn't you. I never had the nerve. ...You went quiet after, though. I always wondered what you saw down there."] },
        { deed: 'chicken_kicked', adult: true, lines: ["*the old grin doesn't quite come* I remember you and that hen of Ada's, when we were knee-high. ...Hope the years took some of the mean off you."] },
        { deed: 'coin_gifted', adult: true, lines: ["You know what I still think about? That honey-twist. You found a coin by the fountain and spent it on ME. Best thing I ever tasted. ...I've never told you that."] },
      ],
      topics: [
        { q: 'The old cave', a: [`"Up the north hills! It's BOARDED but there's a gap. Bet there's treasure. ...Or a bear."`] },
        { q: 'Your friends', a: [`"Nettle's fast but I'm FASTER. Wisp just hums all day. Boring."`] },
      ],
      schedule: sched([['dawn', 22, 16, 'idle'], ['day', 25, 18, 'chat'], ['dusk', 28, 21, 'idle'], ['night', 28, 22, 'sleep']]) },
    { tx: 15, ty: 16, facing: 'down', name: 'Phil McCracken', speed: 70, expression: 'neutral', parts: PHIL, quest: 'M3', questNode: 'merchant',
      questWaiting: ['Phil pats every pocket he owns. "My purse — I had it by the fountain not a minute ago! Have you seen it, little one?"'],
      greeting: ['Coin\'s coin, friend. Mind you don\'t lose any.'],
      // DEAD-END FIX (cohesion #5): coin_gifted (M3 — gave the coin away, not kept, not returned) had no adult read.
      greetByDeed: [
        { deed: 'coin_returned', adult: true, lines: ["Well, if it isn't my honest little finder! Thirty coins, handed back without one missing. I tell that story at every market from here to the coast. ...Pem's store knows your face. I put in a good word every market day."] },
        { deed: 'coin_kept', adult: true, lines: ["*his hand drifts to his purse, and stays there* ...A fountain, a lost purse, and a small face that said it never saw a thing. I never proved it. I never forgot it, either."] },
        { deed: 'coin_gifted', adult: true, lines: ["I remember you small — you gave that coin clean away to someone worse off. Not returned, not pocketed. GAVE it. ...Soft-hearted. The world eats the soft-hearted, friend. But it remembers them kind, and so do I."] },
      ],
      schedule: sched([['dawn', 15, 16, 'tend'], ['day', 15, 16, 'tend'], ['dusk', 17, 18, 'chat'], ['night', 16, 18, 'sleep']]) },
    // MAREN — an ailing elder (GH2 "Nobody Answered"); the kids' gran. Static near her door, frail. After
    // GH2 she's on the mend (a warmer line). Reuses the elder-woman skin; her grandkids are the GH2 givers.
    // GH1's FAMILY on the green (the fork happens WITH them, not in narration): Wren hosts the fork node; Pip is
    // her small one (protected). They are Maren's household: once GH1 is settled they go home to her door (GH2).
    // OLD EDDA, the herb-wife (GH2's healer; Mara's 'mind Old Edda' in the childhood) — by her herb patch.
    { tx: 30, ty: 11.5, facing: 'down', name: 'Old Edda', speed: 0, expression: 'neutral', parts: ['body_fem', 'head_old_ivory', 'brows_chestnut', 'cut_long_white', 'ward_btn_linen_fem', 'ward_cardigan_heather_fem', 'pants_brown', 'shoes_brown_fem', 'ward_halfmoon'],
      greeting: ["*sorting bundles of dried herbs* Feverfew, yarrow, fenwort when I can get it. Mind the marsh, if you go west.", "Don't stand in my light, there's a good soul."] },
    { tx: 12.1, ty: 19.9, facing: 'right', name: 'Wren', adultOnly: true, moveAfter: { quest: 'GH1', tx: 44.3, ty: 31.3, facing: 'left' }, speed: 0, expression: 'sad', parts: ['body_fem_tan', 'head_fem_tan', 'brows_chestnut', 'cut_pixie_chestnut', 'ward_vneck_wine_fem', 'ward_cuffed_tan_fem', 'ward_boots_leather_fem'],
      greeting: ["*she pulls her shawl tighter round the little one* ...Cold one, isn't it."],
      greetByDeed: [   // ECHOES-SPEC: after GH1 the family remembers what you did with the fuel
        { deed: 'hearth_shared', adult: true, lines: ["*warm, and it shows* That fuel was meant for Mara, and you gave it to us. Pip slept the whole night through. ...I'll not forget it. None of us will."] },
        { deed: 'hearth_hoarded', adult: true, lines: ["*she doesn't look up* We stood on that green with nothing to burn, and you walked past with your arms full. We got through. No thanks to you."] },
      ] },
    { tx: 12.5, ty: 20.7, facing: 'right', name: 'Pip', adultOnly: true, moveAfter: { quest: 'GH1', tx: 43.4, ty: 31.7, facing: 'left' }, speed: 0, scale: 0.95, kid: true, protected: true, expression: 'sad', parts: ['child_body_green', 'child_head', 'child_hair_blond'],
      greeting: ["*teeth chattering* ...M-mum says the fire'll come back."],
      // ECHOES-SPEC: 'the kid who quotes your coin choice': once his fire is lit, Pip repeats the village's story of you
      greetByDeed: [
        { deed: 'hearth_shared', and: 'coin_returned', adult: true, lines: ["You're the fire one! Mum says when YOU were little you found a whole purse and gave it ALL back. All of it! ...I'd have kept one coin. Maybe two."] },
        { deed: 'hearth_shared', and: 'coin_kept', adult: true, lines: ["You're the fire one! ...Is it true you found Mister McCracken's purse when you were little and never gave it back? *whispers* Everyone says so. I won't tell."] },
        { deed: 'hearth_shared', and: 'coin_gifted', adult: true, lines: ["You're the fire one! Tam says you spent a found coin on a honey-twist for HIM, when you were both little. ...Will you buy ME one?"] },
        { deed: 'hearth_shared', adult: true, lines: ["You're the fire one! Our hearth's all crackly now. I can do my letters by it."] },
        { deed: 'hearth_hoarded', adult: true, lines: ["*he shuffles behind his mum's skirts and watches you, saying nothing*"] },
      ] },
    // MAREN lives in her cottage (gh_home2, worldmap.js) — bedridden in GH2, so she is placed INSIDE, not on the street.
    // BRACKEN — the orchard-keeper (GH3 "Teeth in the Orchard"). Weathered, proud of his trees.
    { tx: 21.4, ty: 32.2, facing: 'down', name: 'Bracken', adultOnly: true, tempo: 'ambler', speed: 64, expression: 'neutral', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_buzzcut_gray', 'beard_gray', 'ward_tee_ochre', 'ward_overalls_denim', 'ward_boots_leather'],   // his own look (was PHIL's: the two read as one man) quest: 'GH3',
      greeting: ['Forty years I\'ve kept this orchard. Never seen the like of what\'s in the back rows now.'],
      // DEAD-END FIX (cohesion #5): orchard_cleared (GH3 cull-them-all) had no adult read; now Bracken marks it
      // (contrast with mercy_shown, which his greetByKarma 'good' line already honours).
      greetByDeed: [
        { deed: 'orchard_covered', adult: true, lines: ["Funny thing. The day that apple thief got away, I found four coins on my gate post. Exactly what the apples were worth. ...I know it was you. Soft touch. I'd not have it any other way."] },
        { deed: 'orchard_punished', adult: true, lines: ["You brought me that apple thief by the ear. Did right by the law. ...The little blighter's been at my hens ever since. Revenge, he calls it."] },
        { deed: 'orchard_recruited', adult: true, lines: ["*squints at you* Apples keep walking off the back rows. Only since you've been back, mind. ...I'm not saying anything. I'm counting."] },
        { deed: 'orchard_cleared', lines: ["You cleared the whole den — every last one, pups and all. Thorough work; the back rows have stayed quiet since. ...Some'd have let the young ones go, mind. Not my place to say. The orchard's safe, and that's what I asked."] },
      ],
      greetByKarma: {
        good: ["The orchard's yours to walk any time — you earned it, going in there. Take an apple, go on."],
        neutral: ['Quiet in the back rows now, thanks to you. Take an apple if you\'re passing.'],
        bad: ['*keeps the billhook where he can reach it* ...The orchard\'s cleared. We\'re square. Move along.'] },
      schedule: sched([['dawn', 21, 32, 'tend'], ['day', 21, 32, 'tend'], ['dusk', 23, 31, 'idle'], ['night', 19, 31, 'sleep']]) },   // he keeps the ORCHARD (was stood at the east cottages)
    // ACOLYTE — tends the chapel ward (GH4 "The Boarded Cave"); uneasy, devout, relents once you've earned it.
    { tx: 18, ty: 12, facing: 'down', name: 'Acolyte', adultOnly: true, tempo: 'normal', speed: 60, expression: 'neutral', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_long_black', 'shirt_plum', 'pants_black', 'shoes_brown', 'ward_glasses'], quest: 'GH4',   // item 6: distinct robed acolyte (was MARA's skin)
      greeting: ['The Flame keep you. ...The boards on the old cave stay up. Tradition. Don\'t ask me why; I only tend the ward.'],
      // EMBER-SHRINE ECHO (cohesion #2): the GH4 shrine fork (tell / keep / desecrate) was purity-only — now the
      // Acolyte reads the SPECIFIC choice you made below the chapel. Checked before greetByKarma so the exact
      // decision wins over the morality tier.
      greetByDeed: [
        { deed: 'shrine_looted', lines: ['*will not meet your eye* You pried something loose from the shrine and carried it up into the light. ...The cold deepened in the chapel that day; I felt it through the stone. The Flame remembers what was taken from it. So do I.'] },
        { deed: 'shrine_told', lines: ['Because you told me what truly grieves beneath us — the weeping flame — I tend the ward changed, now. I cannot un-know it. ...I am not sure I thank you, but I will not lie to a fire again. That is your doing.'] },
        { deed: 'shrine_kept', lines: ['You went down, and came back, and said nothing — and I see the keeping of it on you. ...Some burdens are quieter carried alone, perhaps. The Flame keeps its silences. So, it seems, do you.'] },
        // DEAD-END FIX (cohesion #5): told_adult (M4 — brought the cave to a grown-up rather than sneaking down).
        { deed: 'told_adult', lines: ['You came to us as a child about the old cave, didn\'t you — told a grown-up, careful, instead of slipping down alone. ...A rare thing in a small one. The ward could use more who bring us the truth before the trouble finds us.'] },
      ],
      greetByKarma: {
        good: ['You\'ve done right by Greenhollow. ...What you found down there — I think of it every time I tend the ward. Thank you for telling me.'],
        neutral: ['The Flame keep you. ...Whatever you saw beneath us, you carry it well.'],
        bad: ['*will not meet your eye* ...You went down there and you took from it. From a SHRINE. The Flame sees, even when I look away.'] },
      // PURITY: the one who tends the ward reads the Flame's regard for you (the chapel flame itself tints to it).
      greetByPurity: {
        pure: ['*the ward-flame leans toward you as you near* The Flame KNOWS you, friend. It burns the gladder when you stand in the chapel. I have tended it forty years and never seen it so at ease. Walk in its grace.'],
        corrupt: ['*the ward-flame gutters low and blue as you approach* ...The Flame shrinks from you. I feel it through the stone. Whatever you have become, the fire reads it and recoils. ...State your business and go.'] },
      schedule: sched([['dawn', 18, 12, 'tend'], ['day', 18, 12, 'tend'], ['dusk', 19, 13, 'idle'], ['night', 19, 14, 'sleep']]) },
    // SELA, of the Oracles (adult) — sent the orphaned child west after the burning; present in the rebuilt town
    // for M7's charge. She hosts M7 (the adult-return beat also auto-opens on arrival; she's the in-world giver).
    { tx: 21, ty: 12, facing: 'down', name: 'Sela', adultOnly: true, speed: 0, expression: 'neutral', parts: ['body_fem_bronze', 'head_fem_bronze', 'brows_chestnut', 'cut_long_dark_brown', 'ward_polo_navy_fem', 'pants_brown', 'ward_boots_black_fem'], quest: 'M7', hideAfter: 'M16',   // she goes north to the Spire to meet you (M17)
      greeting: ['The west road gave you back to us. The Flame is tended again — by safer hands than a grieving child\'s. Walk easy in Greenhollow.'],
      done: ['Tend to the living, child. The dead keep their own counsel — and so, for now, do the Oracles.'],
      // PURITY: an oracle reads the Flame's mark on a soul — she watches the pure with hope, the corrupt with wary calm.
      greetByPurity: {
        pure: ['*she studies you a moment longer than is comfortable* The Flame favours you — I can see its mark, clear as a brand. The Oracles could use a soul that burns so clean. ...Remember you came back to us.'],
        corrupt: ['*her composure does not waver, but her eyes go cool and measuring* Something has dimmed in you since the west road. I read the Flame for a living, child — and the Flame does not trust what you have become. Nor, quite, do I.'] } },
    { tx: 42, ty: 16, facing: 'left', name: 'Old Sisyph', speed: 0, expression: 'happy', adultOnly: true, quest: 'CAM2',   // CAM2 The Stone That Won't Stay
      parts: ['body_deep', 'head_deep', 'brows_chestnut', 'cut_afro_gray', 'beard_gray', 'ward_btn_linen', 'ward_cardigan_oak', 'pants_brown', 'shoes_brown', 'ward_glasses'],
      greeting: ['*whistling, shoulder to a round stone* Nearly there. Always nearly there.'] },
    { tx: 36, ty: 12, facing: 'down', name: 'Baker', speed: 0, expression: 'happy', adultOnly: true, quest: 'CAM7',   // CAM7 Blow on the Pie
      parts: ['body_fem_brown', 'head_fem_brown', 'brows_chestnut', 'cut_bob_ginger', 'ward_btn_white_fem', 'ward_suspenders_fem', 'pants_brown', 'shoes_brown_fem'],
      greeting: ['*flour to the elbows* Fresh out the oven! Mind, they\'re hot.'] },
    // SEYMOUR BUTZ (PH6 Buridan's Mule) — a flustered carter on the east green, his mule stuck between two piles of hay
    { tx: 40, ty: 21, facing: 'left', name: 'Seymour Butz', speed: 0, expression: 'sad', adultOnly: true, quest: 'PH6',
      parts: ['body_tan', 'head_tan', 'brows_chestnut', 'cut_bedhead_black', 'ward_polo_navy', 'ward_shorts_tan', 'shoes_brown', 'ward_eyepatch'],
      greeting: ['*glaring at a mule that is glaring at two identical haystacks* Don\'t. Just... don\'t ask.'] },
    { tx: 33, ty: 18.3, facing: 'left', name: 'Bazy Lastard',   /* 2026-12-13: off the tavern doorstep (34px: E entered the Tankard instead of talking) */ tempo: 'dawdler', speed: 0, expression: 'neutral', parts: FATLEY, quest: 'SG1',
      greeting: ['*hic* Oi. You. ...nah, later. Me back\'s gone.'],
      schedule: sched([['dawn', 30, 18, 'idle'], ['day', 30, 18, 'chat'], ['dusk', 30, 18, 'chat'], ['night', 29, 18, 'idle']]) },   // the drunk never leaves the tavern
    // PEM is NOT placed here. Per LORE-CANON + SG2 ("PEM WOZ ERE"), Pem is a LATE-GAME reveal — an elusive
    // figure found ONLY by following the cross-region graffiti trail (the pem_clue_* deeds), never a standing
    // plaza NPC. The early Pem was a spoiler (SG2 handed over on sight). SG2 stays gated behind the four clues;
    // Pem's reveal placement lands with the cross-region clue trail (docs/DEFERRED.md). The trailhead hook is
    // the gate-graffiti clue + the kids' whisper below.
    // KIDS — PROTECTED (unharmable/untargetable, hard rule). Smaller villager skins (proper child art = a
    // deferred ULPC fetch). Playful, with interconnection lines (they talk about the grown-ups).
    { tx: 23, ty: 14, facing: 'down', name: 'Nettle', childOnly: true, tempo: 'brisk', speed: 78, scale: 0.95, kid: true, protected: true, expression: 'happy', parts: ['child_body_rust', 'child_head', 'child_hair_bob'],   // L1: clothed child body + seated child hair (ivory skin matches the one child head)
      greeting: ["Betcha can't catch me! ...Mum says don't bother Hodge when his hammer's going.", "There's 'PEM WOZ ERE' scratched on the gate again. Nobody's ever SEEN Pem. Spooky, eh?"],
      bark: 'Last one to the chapel\'s a rotten egg!',
      schedule: sched([['dawn', 23, 17, 'idle'], ['day', 18, 20, 'chat'], ['dusk', 17, 19, 'chat'], ['night', 34, 25, 'sleep']]) },   // item 4: plays the SW plaza edge by day (off the fountain), the cottage at night
    { tx: 27, ty: 17, facing: 'down', name: 'Wisp', childOnly: true, tempo: 'ambler', speed: 74, scale: 0.95, kid: true, protected: true, expression: 'happy', parts: ['child_body_blue', 'child_head', 'child_hair_natural'],   // L1: clothed child + seated child hair (was a "mini-Mara")
      greeting: ["Are you a knight? You walk like a knight.", "Old Bazy Lastard sleeps in the tavern. Mum says don't grow up like him."],
      bark: '*humming a little tune*',
      schedule: sched([['dawn', 27, 17, 'idle'], ['day', 31, 21, 'chat'], ['dusk', 30, 19, 'idle'], ['night', 34, 25, 'sleep']]) },   // item 4: plays the SE plaza edge by day (off Tam + the fountain)
    // THE GUARD PAIR (role: patrol route + post). Garrick walks a patrol (phase positions); Bess holds the
    // gate post. They confront a player carrying an unpaid FINE (witnessed break-in / occupied-home entry).
    { tx: 20, ty: 22, facing: 'down', name: 'Garrick', role: 'guard', tempo: 'normal', speed: 72, expression: 'neutral', parts: GUARD,
      greeting: ['Keep the peace and we\'ll have no trouble, you and I.', 'Quiet shift. The way I like it.'],
      bark: '*the creak of a leather belt and a slow patrol step*',
      topics: [
        { q: 'The watch', a: [`"Two of us hold Greenhollow — me on the walk, Bess on the gate. It's enough, most days."`] },
        { q: 'Any trouble?', a: [`"Break a door or barge into a home and I'll have a fine off you. Pay it and we're square."`, `"Keep your hands to yourself and your coin's your own. Simple as that."`] },
        { q: 'The gate', a: [`"Bess won't let a soul past she doesn't like the look of. Stern, that one. Good at it."`] },
      ],
      schedule: sched([['dawn', 16, 20, 'idle'], ['day', 24, 16, 'idle'], ['dusk', 30, 20, 'chat'], ['night', 20, 24, 'idle']]) },   // patrol = moves post by phase
    { tx: 22, ty: 27, facing: 'up', name: 'Bess', role: 'guard', tempo: 'normal', speed: 70, expression: 'neutral', parts: ['body_fem', 'head_fem', 'brows_chestnut', 'hair_auburn', 'shirt_leather', 'pants_black', 'ward_boots_black_fem', 'helm_kettle'],
      greeting: ['The gate\'s mine to watch. Move along, now.'],
      bark: '*stands the post, eyes on the road*',
      schedule: sched([['dawn', 22, 27, 'idle'], ['day', 22, 27, 'idle'], ['dusk', 22, 27, 'idle'], ['night', 22, 27, 'idle']]) },   // gate post (static)
    // REMAINING ROLES — farmer (edge field, till loop), wood-chopper (ambient), the joiner (named presence).
    // SNIPS THE BARBER (WARDROBE-SPEC §5): the open-air chair by Pem's store. Adults get a cut; a child gets a joke.
    { tx: 17.8, ty: 16.6, facing: 'left', name: 'Snips the Barber', speed: 0, expression: 'happy', stylist: 'barber',
      parts: ['body_tan', 'head_tan', 'brows_chestnut', 'cut_longhawk_ginger', 'ward_vneck_wine', 'ward_suspenders', 'ward_cuffed_tan', 'shoes_brown'],
      greeting: ['"Come back when there\'s more to cut than a fringe, sprout. And when you can reach the chair."'] },
    // BOBBIN THE TAILOR (WARDROBE-SPEC slice 2): Snips' neighbour in the stylists' corner. Adults get new colours; a child gets a joke.
    { tx: 19.4, ty: 16.9, facing: 'down', name: 'Bobbin the Tailor', speed: 0, expression: 'happy', stylist: 'tailor',
      parts: ['body_deep', 'head_deep', 'brows_chestnut', 'cut_curly_short_black', 'ward_btn_linen', 'ward_cardigan_heather', 'ward_bowtie', 'pants_brown', 'shoes_brown'],
      greeting: ['"Clothes for you? You\'d grow out of them by Tuesday, pet. Come back when you\'ve stopped growing."'] },
    { tx: 10, ty: 34, facing: 'down', name: 'Ada', role: 'farmer', tempo: 'ambler', speed: 66, expression: 'neutral', parts: ['body_deep', 'head_deep', 'brows_chestnut', 'cut_afro_black', 'ward_tee_sky_fem', 'ward_overalls_brown_fem', 'shoes_brown_fem'],
      greeting: [`The soil here is good, if you mind it. Mind it I do.`],
      greetByDeed: [   // sys 5 — the Fable trick: Ada remembers the runaway hen from when you were small
        { deed: 'chicken_helped', adult: true, lines: [`You caught my Henrietta gentle, years back — a child then. I've not forgotten a kindness. Anything you need, you ask.`] },
        { deed: 'chicken_kicked', adult: true, lines: [`*her eyes go flat* I know you. You booted my hen when you were a brat. A grown face on the same mean streak. ...What do you want.`] },
      ],
      bark: '*the scrape of a hoe through soil*',
      schedule: sched([['dawn', 10, 34, 'till'], ['day', 12, 35, 'till'], ['dusk', 14, 33, 'idle'], ['night', 13, 31, 'sleep']]) },
    { tx: 8, ty: 28, facing: 'right', name: 'Cob', role: 'chopper', tempo: 'normal', speed: 68, expression: 'neutral', parts: ['body_tan', 'head_tan', 'brows_chestnut', 'cut_messy1_ginger', 'ward_tee_ochre', 'ward_overalls_brown', 'ward_boots_leather'],
      greeting: [`*thunk* ...Firewood does not split itself, friend.`],
      greetByDeed: [   // sys 5 — Cob remembers the child who said hello round the square
        { deed: 'greeted_warmly', adult: true, lines: [`*thunk* ...You're the one who used to wave at everyone, small and grinning. Grew up alright, looks like. Good.`] },
      ],
      bark: '*thunk — the steady fall of an axe*',
      schedule: sched([['dawn', 8, 28, 'chop'], ['day', 8, 28, 'chop'], ['dusk', 10, 27, 'chat'], ['night', 9, 25, 'idle']]) },
    { tx: 16, ty: 25, facing: 'down', name: 'Mason', role: 'joiner', tempo: 'ambler', speed: 70, expression: 'neutral', parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_buzzcut_chestnut', 'ward_btn_linen', 'ward_suspenders', 'pants_black', 'ward_boots_black'],
      greeting: [`Doors, fences, roofs — if it's broke, I mend it. A joiner's never short of work in a town with rough hands.`],
      topics: [
        { q: 'Your trade', a: [`"Doors, fences, roofs — if it's broke, I mend it. Folk break plenty, so I'm never idle."`] },
        { q: 'Broken doors', a: [`"Someone forces a door, I am the one called to board it up and hang it true. Keeps me in bread."`] },
      ],
      bark: '*the rasp of a plane over wood*',
      schedule: sched([['dawn', 16, 25, 'idle'], ['day', 16, 25, 'hammer'], ['dusk', 18, 24, 'chat'], ['night', 17, 23, 'idle']]) },
  ],

  player: { tx: 22, ty: 19, facing: 'up', speed: 95, expression: 'neutral', parts: HERO },

  // M2 "Chores + Mischief" — PHYSICAL objective sites (LOCAL tiles; the scene offsets by the region origin).
  // Henrietta's chase is DONE, not narrated: you walk to the coop (eggs), the orchard (water), then chase +
  // CATCH the physical hen — each step advances via the objective engine / a real interact, never a dialogue
  // advance. pen/henHome sit inside the fenced coop above; eggs at the nest; water at the orchard saplings row.
  m2: {
    pen:     { tx: 6, ty: 27 },   // the open gate of the coop (south) — where you return her
    henHome: { tx: 6, ty: 27 },   // the hen's roost inside the pen (idle/peck when not being chased)
    eggs:    { tx: 6, ty: 27 },   // the egg-nest at the coop (interact: gather the eggs)
    water:   { tx: 22, ty: 33 },  // the orchard saplings row (interact: water them)
    roam:    { x0: 8, y0: 24, x1: 17, y1: 30 },   // the hen's flee bounds (open SW meadow; x0 8 keeps her out of the tree line)
  },
  // M3 'The Coin' — PHYSICAL: the dropped purse lies in the mud a few steps from Phil (Van's player-pass
  // 2026-12-11: it was pure narration started by talking to the merchant himself).
  m3: { purse: { tx: 19.5, ty: 17 } },
  // CHORES (docs/CHORES-SPEC.md §4): honest work, adult era. The work game's feel per spot; the employer's verdict.
  workSpots: [
    { job: 'smithing_help', tx: 13.8, ty: 24.7, prompt: 'Work the anvil for Hodge', sfx: 'sfx_hit', speed: 0.7, dayOnly: true, who: 'Hodge',
      closed: 'Hodge has banked the forge for the night.',
      lines: { great: 'You hit it like it owed you money. Good.', fair: 'Not bad. The steel will hold.', poor: "Steel's not dough. Again tomorrow." } },
    { job: 'woodcutting', tx: 19.7, ty: 26.1, prompt: 'Split logs for the forge', sfx: 'sfx_chop', speed: 1.0, who: 'Hodge',
      lines: { great: 'Tidy splits. You can come again.', fair: "That'll burn.", poor: 'That log will need therapy.' } },
    { job: 'fishing', tx: 6, ty: 32.1, prompt: 'Fish the brook', sfx: 'sfx_charge_impact', speed: 0.8, zone: 0.2, wander: 0.6,
      lines: { great: 'A fine catch!', fair: 'Supper, at least.', poor: 'The fish are laughing at you. Collectively.' } },
  ],

  base: HERO,
  maraParts: MARA, bramParts: BRAM,
  hodgeParts: HODGE, tamParts: TAM, philParts: PHIL, fatleyParts: FATLEY, pemParts: PEM,
};
