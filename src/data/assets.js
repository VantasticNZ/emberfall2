// =============================================================================
// THE ASSET MANIFEST  —  the SINGLE SOURCE OF TRUTH for all art.
// (Quality Bible, Part 0 #3: ART-AGNOSTIC.)
//
// CHARACTERS: ElizaWy "LPC Revised" base (github.com/ElizaWy/LPC) — a COMPLETE
//   character base with full faces (eyes+brows+nose+mouth) and built-in
//   EXPRESSIONS (happy/sad/angry/shock). Licence OGA-BY 3.0 / CC-BY-SA 3.0
//   (no anti-AI clause). Unlike the universal sheets, ElizaWy ships one sheet
//   PER ANIMATION (idle/walk/attack), 64px frames, rows = facing (N,W,S,E),
//   cols = frames. Body + head + hair + clothing + props all share this format
//   and the SAME poses, so every layer aligns pixel-perfectly (no offset).
//   Pre-fetched to /public/art/eliza/<layer>/<state>.png by scripts/fetch_eliza.sh.
// TILES/PROPS: ElizaWy LPC terrain (OGA-BY 3.0), baked by build_lpc_terrain.py.
// (Mana Seed remains BANNED; the sanderfrenken universal base was replaced by
//  ElizaWy's for proper full faces — see docs/ART-LICENSE-NOTE.md.)
// =============================================================================

export const ART_SOURCE = 'real';

import { OPAQUE_BOUNDS } from './opaqueBounds.js';
import { CUT_STYLES, CUT_COLOURS, SHIRT_COLOURS, TROUSER_COLOURS, shirtPart, trouserPart } from './look.js';   // the barber's cuts (lazy parts, below PARTS)   // precomputed opaque-pixel bounds (build_opaque_bounds.mjs) — pixel-truth colliders

export const TILE = 32;   // world tile px (LPC terrain native; tiled 1:1)
export const FRAME = 64;  // character frame px

// Row order within every ElizaWy animation sheet: North, West, South, East.
export const DIR_ROW = { up: 0, left: 1, down: 2, right: 3 };

// =============================================================================
// ANIMATION STATES — each maps to one ElizaWy per-animation sheet. `frames` =
// columns per row (== sheet width / FRAME); a facing picks the row.
// =============================================================================
export const ANIMS = {
  idle:   { frames: 3, rate: 4,  repeat: -1 },
  walk:   { frames: 8, rate: 16, repeat: -1 },   // base fps; scaled to speed (below)
  attack: { frames: 7, rate: 14, repeat: 0 },    // Combat 1h - Slash
};
export const STATES = ['idle', 'walk', 'attack'];

// NO-SLIDE WALK: the leg cadence must match the move speed or the feet skate
// (the jolty/slow look). ElizaWy's walk advances ~WALK_STRIDE px of ground per
// step; an 8-frame cycle is 2 steps. So fps = 4*speed/stride, applied as a
// per-character anims timeScale. `run` is just walking at runSpeed => a faster
// (still matched) cycle. WALK_STRIDE is tuned to the eye.
export const WALK_STRIDE = 21;

// One-shot action states (settle back to idle when done). `punch` = the UNARMED hit (no weapon): a forward
// arm JAB built from the STRIKE frames of the slash sheet (no overhead wind-up — so it reads as a blunt hit,
// not a weapon swing). The child (no weapon) uses it; an unarmed adult too. Hair stays locked (it reuses the
// per-frame-seated __attack frames the child-hair bake already locks).
export const ONESHOT = new Set(['attack', 'punch']);
// PUNCH frame indices within the (slash) attack row: strike → follow → recover. The wind-up frames (1-3,
// overhead) are DELIBERATELY skipped so there is no weapon-swing arc.
export const PUNCH_FRAMES = [4, 5, 6];

// EXPRESSIONS live on the head's Expressions sheet (expr.png): 12 expression
// COLUMNS x rows [legend, West, South, East]. North (back of head) has no face,
// so it falls back to the neutral idle head. Value = column index.
export const EXPRESSIONS = { neutral: 0, happy: 9, sad: 8, angry: 7, shock: 6 };
export const EXPR_COLS = 12;
export const EXPR_ROW = { left: 1, down: 2, right: 3 }; // 'up' => neutral head

// Draw order (low = behind).
const Z = {
  shieldBehind: 8, weaponBehind: 12, body: 20, shoes: 24, legs: 28, torso: 40,
  head: 50, brows: 55, beard: 57, hair: 60, weaponFront: 70, shieldFront: 72,
};

// =============================================================================
// PARTS — the paper-doll registry. A character is DATA: a list of parts. Each
// part fills one SLOT; equipping replaces the slot. A part contributes layers,
// each = { tex (folder under /art/eliza), z, expressive?, overrides? }.
//   expressive: the head — swaps to the expression face on idle (data-driven).
// (One outfit/skin is wired for the slice; colour/skin variants are more part
//  entries pointing at more /art/eliza/<folder>s — pure data, no logic change.)
// =============================================================================
export const PARTS = {
  body_ivory:    { slot: 'body',  label: 'Body',  layers: [{ tex: 'body', z: Z.body }] },
  // HEAVY BUILD (scripts/build_fat_body.py): the eliza body + its below-the-neck clothes, torso widened per frame
  // with one shared belly profile so the layers stay locked through walk/attack. Use the *_fat parts TOGETHER.
  body_fat:      { slot: 'body',  label: 'Body',  layers: [{ tex: 'body_fat', z: Z.body }] },
  pants_black_fat: { slot: 'legs', label: 'Pants', layers: [{ tex: 'pants_fat', z: Z.legs }] },
  shoes_brown_fat: { slot: 'feet', label: 'Shoes', layers: [{ tex: 'shoes_fat', z: Z.shoes }] },
  head_ivory:    { slot: 'head',  label: 'Head',  layers: [{ tex: 'head', z: Z.head, expressive: true }] },
  // FETCH: a PLUMP/jowly head (ULPC male_plump, CC-BY-SA/GPL, same ivory skin) for heavier-reading NPCs like
  // Bazy Lastard — sits ~2px higher than the eliza head, so oy:2 reseats it onto the body's neck. Non-expressive.
  head_plump:    { slot: 'head',  label: 'Head',  layers: [{ tex: 'head_plump', z: Z.head }] },   // oy 0: at oy 2 the jowls poked out under the hair (Van 2026-12-11 'someone stuck under him')
  brows_chestnut:{ slot: 'brows', label: 'Brows', layers: [{ tex: 'eyebrows', z: Z.brows }] },
  hair_chestnut: { slot: 'hair',  label: 'Hair',  layers: [{ tex: 'hair', z: Z.hair }] }, // hero — full "Natural"
  shirt_blue:    { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt', z: Z.torso }] },
  pants_black:   { slot: 'legs',  label: 'Pants', layers: [{ tex: 'pants', z: Z.legs }] },
  shoes_brown:   { slot: 'feet',  label: 'Shoes', layers: [{ tex: 'shoes', z: Z.shoes }] },

  // --- distinct CAST layers (real ElizaWy LPC parts, not hue-rotation) ---
  // Mara — a feminine villager: feminine body/head, blonde bob, forest shirt.
  body_fem:        { slot: 'body',  label: 'Body',  layers: [{ tex: 'body_fem', z: Z.body }] },
  head_fem:        { slot: 'head',  label: 'Head',  layers: [{ tex: 'head_fem', z: Z.head, expressive: true }] },
  hair_bob_blonde: { slot: 'hair',  label: 'Hair',  layers: [{ tex: 'hair_mara', z: Z.hair, oy: 3 }] },   // sat high at base — seat it down onto the head
  shirt_forest:    { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_forest', z: Z.torso }] },
  pants_brown:     { slot: 'legs',  label: 'Pants', layers: [{ tex: 'pants_fem', z: Z.legs }] },
  shoes_brown_fem: { slot: 'feet',  label: 'Shoes', layers: [{ tex: 'shoes_fem', z: Z.shoes }] },
  // Bram — an older bearded smith: gray parted hair + gray beard + leather shirt.
  hair_parted_gray:{ slot: 'hair',  label: 'Hair',  layers: [{ tex: 'hair_bram', z: Z.hair }] },
  beard_gray:      { slot: 'beard', label: 'Beard', layers: [{ tex: 'beard_bram', z: Z.beard }] },
  // CAST VARIETY (item 4) — hair COLOURS + SKIN TONES, hue/value-shifted from the OGA-BY base (recolor_chars.py).
  hair_black:  { slot: 'hair', label: 'Hair', layers: [{ tex: 'hair_black',  z: Z.hair }] },
  hair_auburn: { slot: 'hair', label: 'Hair', layers: [{ tex: 'hair_auburn', z: Z.hair }] },
  hair_blond:  { slot: 'hair', label: 'Hair', layers: [{ tex: 'hair_blond',  z: Z.hair }] },
  hair_ginger: { slot: 'hair', label: 'Hair', layers: [{ tex: 'hair_ginger', z: Z.hair }] },
  // CHILD bodies (item 2) — real ElizaWy Children sheets (proper kid proportions, not a scaled-down adult).
  // idle/walk fetched; idle tiled to 3 frames + a static 7-frame attack (kids never fight). Non-expressive head.
  child_body:       { slot: 'body', label: 'Body', layers: [{ tex: 'child_body',       z: Z.body }] },
  child_body_tan:   { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_tan',   z: Z.body }] },
  child_body_brown: { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_brown', z: Z.body }] },
  child_head:       { slot: 'head', label: 'Head', layers: [{ tex: 'child_head',       z: Z.head }] },
  // CLOTHED child bodies (L1) — a child-FITTED romper composited onto the bare child body (clothe_child.py),
  // so a child renders a COMPLETE matched set with no adult parts. Skin tone + romper colour baked together.
  child_body_blue:  { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_blue',  z: Z.body }], childClothed: true },
  child_body_green: { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_green', z: Z.body }], childClothed: true },
  child_body_rust:  { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_rust',  z: Z.body }], childClothed: true },
  child_body_tan_green:   { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_tan_green',   z: Z.body }], childClothed: true },
  child_body_brown_rust:  { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_brown_rust',  z: Z.body }], childClothed: true },
  // CHILD HAIR (L1 seating, BOUNCE-FIXED) — a constant oy couldn't fix the kids' hair bounce because the child
  // head sits lower than the adult by a DIFFERENT amount per facing (up ~4px, others ~6px), so one offset
  // mis-seats a direction and the hair jumps on turning. FIXED by BAKING the per-direction shift into child-
  // fitted hair sheets (scripts/child_hair.py) → the hair caps the child skull identically in every frame of
  // every direction. The parts use the BAKED textures with no runtime offset. childSeat marks them for the
  // per-frame seat gate (which pixel-checks the baked seating holds across all frames/directions).
  child_hair_natural: { slot: 'hair', label: 'Hair', layers: [{ tex: 'child_hair_natural', z: Z.hair }], childSeat: true },
  child_hair_black:   { slot: 'hair', label: 'Hair', layers: [{ tex: 'child_hair_black',   z: Z.hair }], childSeat: true },
  child_hair_ginger:  { slot: 'hair', label: 'Hair', layers: [{ tex: 'child_hair_ginger',  z: Z.hair }], childSeat: true },
  child_hair_blond:   { slot: 'hair', label: 'Hair', layers: [{ tex: 'child_hair_blond',   z: Z.hair }], childSeat: true },
  child_hair_auburn:  { slot: 'hair', label: 'Hair', layers: [{ tex: 'child_hair_auburn',  z: Z.hair }], childSeat: true },
  child_hair_bob:     { slot: 'hair', label: 'Hair', layers: [{ tex: 'child_hair_bob',      z: Z.hair }], childSeat: true },
  // MONSTER child (asset-first verdict: NO owned creature rig → a goblin-child COMPOSITED from owned parts —
  // green-tinted child body + a tattered outfit, green head + small composited horns). A true creature rig is
  // a commission (DEFERRED). Complete matched sets; childClothed so the L1 leg-coverage gate validates them.
  child_head_monster:        { slot: 'head', label: 'Head', layers: [{ tex: 'child_head_monster',        z: Z.head }] },
  child_body_monster_mossy:  { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_monster_mossy',  z: Z.body }], childClothed: true },
  child_body_monster_ash:    { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_monster_ash',    z: Z.body }], childClothed: true },
  child_body_monster_blood:  { slot: 'body', label: 'Body', layers: [{ tex: 'child_body_monster_blood',  z: Z.body }], childClothed: true },
  body_tan:  { slot: 'body', label: 'Body', layers: [{ tex: 'body_tan',  z: Z.body }] },
  head_tan:  { slot: 'head', label: 'Head', layers: [{ tex: 'head_tan',  z: Z.head, expressive: true }] },
  body_deep: { slot: 'body', label: 'Body', layers: [{ tex: 'body_deep', z: Z.body }] },
  head_deep: { slot: 'head', label: 'Head', layers: [{ tex: 'head_deep', z: Z.head, expressive: true }] },
  shirt_leather:   { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_leather', z: Z.torso }] },
  // WARDROBE VARIETY (town-feel 6) — hue-shifted recolours of the base shirt (OGA-BY derivative, licence-clean;
  // scripts/recolor_shirts.py). A wider palette than blue/green/brown so the cast reads as distinct people.
  shirt_red:    { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_red', z: Z.torso }] },
  shirt_plum:   { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_plum', z: Z.torso }] },
  shirt_teal:   { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_teal', z: Z.torso }] },
  shirt_amber:  { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_amber', z: Z.torso }] },
  shirt_maroon: { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_maroon', z: Z.torso }] },
  shirt_maroon_fat: { slot: 'torso', label: 'Shirt', layers: [{ tex: 'shirt_maroon_fat', z: Z.torso }] },

  // Equipment (Gate M). ElizaWy weapons are COMBAT props — the swing is a 128px
  // oversize sheet (the blade extends past the body); a layer with `states`
  // shows only in those states. The sword draws + swings from the arm on attack.
  sword: { slot: 'weapon', label: 'Sword', layers: [
    { tex: 'sword_behind', z: Z.weaponBehind, fw: 128, states: ['attack'] },
    { tex: 'sword_front',  z: Z.weaponFront,  fw: 128, states: ['attack'] },
  ] },
  shield: { slot: 'shield', label: 'Shield', layers: [
    { tex: 'shield_behind', z: Z.shieldBehind, states: ['attack'] },
    { tex: 'shield_front',  z: Z.shieldFront,  states: ['attack'] },
  ] },
  // a town-guard HELM (ElizaWy "Helm 05 - Kettle Helm", OGA-BY) — renders over the hair, all states aligned.
  helm_kettle: { slot: 'hat', label: 'Helm', layers: [{ tex: 'helm', z: Z.hair + 4 }] },
};
// MORE FACES (Van 2026-12-14 "too generic"): three more skin tones for the feminine body + head (ElizaWy Bronze, Brown,
// Tan; there was one), and the ElizaWy ELDERLY head (Ivory, Tan, Brown) for the village elders. Native ElizaWy, OGA-BY 3.0.
for (const t of ['bronze', 'brown', 'tan']) {
  PARTS[`body_fem_${t}`] = { slot: 'body', label: 'Body', layers: [{ tex: `body_fem_${t}`, z: Z.body }] };
  PARTS[`head_fem_${t}`] = { slot: 'head', label: 'Head', layers: [{ tex: `head_fem_${t}`, z: Z.head, expressive: true }] };
}
for (const t of ['ivory', 'tan', 'brown']) PARTS[`head_old_${t}`] = { slot: 'head', label: 'Head', layers: [{ tex: `head_old_${t}`, z: Z.head, expressive: true }] };
// THE VILLAGER WARDROBE (Van 2026-12-14: "people all look too generic and similar"; scripts/fetch_eliza_wardrobe.sh,
// native ElizaWy garments, OGA-BY 3.0). Role silhouettes for NPCs: idle + walk only (villagers never swing), so they are
// npcOnly. Each garment has a masculine key and a <key>_fem cut for the feminine body; the eyewear fits every head.
// Over-the-shirt pieces get their own slots (torso2 / neck / eyes) so they ADD to an outfit instead of replacing it.
const WARD = [
  // key, slot, label, z, hasFem
  ['ward_overalls_denim', 'legs', 'Overalls', Z.torso + 2, true], ['ward_overalls_brown', 'legs', 'Overalls', Z.torso + 2, true],
  ['ward_suspenders', 'torso2', 'Suspenders', Z.torso + 3, true],
  ['ward_cardigan_heather', 'torso2', 'Cardigan', Z.torso + 4, true], ['ward_cardigan_oak', 'torso2', 'Cardigan', Z.torso + 4, true],
  ['ward_btn_white', 'torso', 'Shirt', Z.torso, true], ['ward_btn_linen', 'torso', 'Shirt', Z.torso, true],
  ['ward_tee_ochre', 'torso', 'Tee', Z.torso, true], ['ward_tee_sky', 'torso', 'Tee', Z.torso, true],
  ['ward_polo_navy', 'torso', 'Polo', Z.torso, true], ['ward_vneck_wine', 'torso', 'Shirt', Z.torso, true],
  ['ward_boots_black', 'feet', 'Boots', Z.shoes, true], ['ward_boots_leather', 'feet', 'Boots', Z.shoes, true],
  ['ward_cuffed_tan', 'legs', 'Pants', Z.legs, true], ['ward_shorts_tan', 'legs', 'Shorts', Z.legs, true],
  ['ward_bowtie', 'neck', 'Bowtie', Z.torso + 6, true],
  ['ward_glasses', 'eyes', 'Glasses', Z.beard + 1, false], ['ward_halfmoon', 'eyes', 'Glasses', Z.beard + 1, false],
  ['ward_eyepatch', 'eyes', 'Eyepatch', Z.beard + 1, false],
];
for (const [key, slot, label, z, fem] of WARD) for (const k of fem ? [key, key + '_fem'] : [key]) {
  if (PARTS[k]) throw new Error(`[assets] wardrobe part ${k} collides with an existing part`);
  PARTS[k] = { slot, label, npcOnly: true, layers: [{ tex: k, z, states: ['idle', 'walk'] }] };
}
// THE BARBER'S CUTS (docs/WARDROBE-SPEC.md §6): 11 styles x 8 colours baked by scripts/bake_hair.py (Universal-LPC hair,
// seated per frame on the ElizaWy adult head). LAZY: not loaded at boot (264 sheets); AssetLoader.ensure fetches a cut
// the first time it is worn or previewed.
// A generated part must never REPLACE a hand-written one (hair_bob_blonde was overwritten once: 11 NPCs lost their hair).
for (const st of CUT_STYLES) for (const c of CUT_COLOURS) {
  const key = `cut_${st}_${c}`;
  if (PARTS[key]) throw new Error(`[assets] generated part ${key} collides with an existing part`);
  PARTS[key] = { slot: 'hair', label: 'Hair', lazy: true, layers: [{ tex: key, z: Z.hair }] };
}
// WORN ARMOUR (WARDROBE-SPEC slice 3): scripts/bake_armour.py (Universal-LPC armour + capes on the ElizaWy rig). An item's `worn`
// names one of these; drawn over the shirt (armour) or as a cape in two layers (lining behind the body, hem + back in front).
for (const [key, layers] of [['armour_leather', [['armour_leather', Z.torso + 1]]], ['armour_mail', [['armour_mail', Z.torso + 1]]],
  ['cloak_frost', [['cloak_frost_back', Z.body - 5], ['cloak_frost', Z.torso + 5]]], ['cloak_cinder', [['cloak_cinder_back', Z.body - 5], ['cloak_cinder', Z.torso + 5]]]]) {
  if (PARTS[key]) throw new Error(`[assets] generated part ${key} collides with an existing part`);
  PARTS[key] = { slot: 'armour', label: 'Armour', lazy: true, layers: layers.map(([tex, z]) => ({ tex, z })) };
}
// A SWING PER WEAPON (WARDROBE-SPEC slice 3b): scripts/bake_weapons.py recolours the sword's blade + trail per weapon.
for (const wid of ['wooden_sword', 'crag_maul', 'tideglass_blade', 'corrupt_blade', 'hodge_masterwork', 'quiet_knife']) {
  const key = `swing_${wid}`; if (PARTS[key]) throw new Error(`[assets] generated part ${key} collides with an existing part`);
  PARTS[key] = { slot: 'weapon', label: 'Weapon', lazy: true, layers: [
    { tex: `${key}_behind`, z: Z.weaponBehind, fw: 128, states: ['attack'] }, { tex: `${key}_front`, z: Z.weaponFront, fw: 128, states: ['attack'] }] };
}
// THE TAILOR'S CLOTHES (WARDROBE-SPEC slice 2): scripts/bake_cloth.py; the hero's own blue/black stay the original parts.
for (const [list, partOf, slot, label, z] of [[SHIRT_COLOURS, shirtPart, 'torso', 'Shirt', Z.torso], [TROUSER_COLOURS, trouserPart, 'legs', 'Pants', Z.legs]]) {
  for (const c of list) {
    const key = partOf(c); if (!key.startsWith('cloth_')) continue;
    if (PARTS[key]) throw new Error(`[assets] generated part ${key} collides with an existing part`);
    PARTS[key] = { slot, label, lazy: true, layers: [{ tex: key, z }] };
  }
}

// Character footprint (feet box) in 64px frame space — collider + y-sort anchor.
export const CHAR_FOOTPRINT = { w: 16, h: 8, offX: 0, offY: 26 };

// =============================================================================
// TILES + PROPS + DECALS (LPC terrain, ElizaWy, OGA-BY 3.0).
// =============================================================================
export const TILES = {
  tile_grass:  { src: 'art/terrain/grass.png' },
  tile_dirt:   { src: 'art/terrain/dirt.png' },
  tile_path:   { src: 'art/terrain/path.png' },
  tile_water:  { src: 'art/terrain/water.png' },
  tile_garden: { src: 'art/terrain/garden.png' },
  // pond 9-slice (grass-banked water; blends to grass — replaces the flat blue box)
  pond_nw: { src: 'art/terrain/pond_nw.png' }, pond_n: { src: 'art/terrain/pond_n.png' }, pond_ne: { src: 'art/terrain/pond_ne.png' },
  pond_w:  { src: 'art/terrain/pond_w.png' },  pond_c: { src: 'art/terrain/pond_c.png' },  pond_e:  { src: 'art/terrain/pond_e.png' },
  pond_sw: { src: 'art/terrain/pond_sw.png' }, pond_s: { src: 'art/terrain/pond_s.png' }, pond_se: { src: 'art/terrain/pond_se.png' },
  // CLIFF autotile tiles (ElizaWy cliff_summer crops, OGA-BY) — a continuous rock FACE
  // (tiles seamlessly) + the rock-lip TOP edge; rendered as a cliff RenderTexture so cliff
  // masses read as ONE continuous face (QUALITY-SPEC C1), not scattered props.
  cliff_wall: { src: 'art/terrain/cliff_wall.png' },
  cliff_top:  { src: 'art/terrain/cliff_top.png' },
};

export const PROPS = {
  prop_tree_oak:  { src: 'art/terrain/tree_oak.png',  width: 94, height: 125,
                    footprint: { w: 16, h: 8, offX: 0, offY: 58 } },
  prop_tree_pine: { src: 'art/terrain/tree_pine.png', width: 85, height: 136,
                    footprint: { w: 12, h: 8, offX: 0, offY: 64 } },
  prop_bush:      { src: 'art/terrain/bush.png', width: 32, height: 32,
                    footprint: { w: 22, h: 12, offX: 0, offY: 8 } },   // enables SOLID bushes (channel movement); non-solid placements stay passable
  prop_sign:      { src: 'art/terrain/sign.png', width: 24, height: 24,
                    footprint: { w: 14, h: 6, offX: 0, offY: 8 } },
  // The forge — a brick building (LPC house-exterior kit, Sharm). FULLY SOLID (no interior):
  // the footprint covers the building's whole MASS (walls+door+base), bottom-aligned so the
  // y-sort anchor is unchanged — you can't walk into ANY face. (The thin base-only strip let
  // the player walk into the front/door = the reported walk-through-houses bug.)
  // ASSET-OWNED DOORWAY (Van's governing principle): each building asset DECLARES its own portal —
  // `doorway.px` = the painted door's horizontal offset from the sprite centre (native pixels). The ONE
  // door system reads this, so the visible door + walkable threshold + trigger land on the SAME tile,
  // automatically, wherever the building is placed. A fix to the door code fixes EVERY building; a new
  // building only needs its `doorway` here. (Doors verified against the actual sprite art.)
  // `doorway` = the painted door RECT MEASURED FROM THE SPRITE ART, in local pixels relative to the sprite
  // centre: {cx,cy} = the opening's centre offset, {w,h} = its size. The door system places + SIZES the
  // door sprite to exactly this rect and puts the trigger at the door's ground — so the door sits IN the
  // painted opening, fits it, and the avatar (at the feet line) sorts IN FRONT of it. (Per-asset, correct
  // by construction for every placement; verified with an overlay shot per building type.)
  prop_forge:     { src: 'art/terrain/forge.png', width: 96, height: 128,
                    footprint: { w: 88, h: 96, offX: 0, offY: 16 }, doorway: { cx: 0, cy: 30, w: 28, h: 48 }, doorArt: 'prop_door_panel', signAnchor: { cx: 0, cy: -14 } },        // wooden door, dead-centre
  // REAL LPC buildings (ElizaWy LPC structure, OGA-BY). FULLY SOLID — footprint = full mass.
  prop_house_a:   { src: 'art/structures/house_brick_a.png', width: 256, height: 224,   // a notable house / manor
                    footprint: { w: 224, h: 160, offX: 0, offY: 32 }, doorway: { cx: -47, cy: 39, w: 32, h: 56 }, doorArt: 'prop_door_arched' },    // arched door, bottom-LEFT
  prop_house_b:   { src: 'art/structures/house_brick_b.png', width: 192, height: 192,   // a brick cottage
                    footprint: { w: 172, h: 140, offX: 0, offY: 26 }, doorway: { cx: 16, cy: 66, w: 44, h: 58 }, doorArt: 'prop_door_arched', signAnchor: { cx: 16, cy: 24 } },     // arched door, bottom-RIGHT
  prop_house_paneled: { src: 'art/structures/house_paneled.png', width: 160, height: 160, // paneled house (tavern/shop)
                    footprint: { w: 144, h: 116, offX: 0, offY: 22 }, doorway: { cx: 42, cy: 24, w: 26, h: 48 }, doorArt: 'prop_door_panel', signAnchor: { cx: -8, cy: -18 } },     // porch doorway, RIGHT
  prop_fountain:  { src: 'art/structures/fountain.png', width: 64, height: 96,          // the village well/fountain
                    footprint: { w: 46, h: 16, offX: 0, offY: 34 } },
  prop_barrel:    { src: 'art/structures/barrel.png', width: 28, height: 37,            // scenery
                    footprint: { w: 22, h: 10, offX: 0, offY: 10 } },
  prop_fence:     { src: 'art/structures/fence_h.png', width: 32, height: 32,           // a tileable fence segment
                    footprint: { w: 32, h: 8, offX: 0, offY: 10 } },
  prop_chest:     { src: 'art/structures/chest.png', width: 32, height: 32, footprint: null }, // a findable chest (interactable)
  // COAST PROPS (Tidewreck Coast / Saltbreak) — top-down LPC harbour art. dock = walkable boardwalk (non-solid
  // floor dressing); boat = a beached dinghy; wreck = the namesake half-sunk hull (solid). Ledgered in ASSET-LEDGER.
  prop_dock:      { src: 'art/coast/dock_planks.png', width: 96, height: 96, footprint: null },   // walkable harbour boardwalk (lay over the shore as floor decking)
  prop_boat:      { src: 'art/coast/boat.png', width: 80, height: 29, footprint: { w: 60, h: 12, offX: 0, offY: 6 } },   // a small rowboat at the dock
  prop_wreck:     { src: 'art/coast/shipwreck.png', width: 96, height: 192, footprint: { w: 64, h: 36, offX: 0, offY: 74 } }, // the beached shipwreck (solid hull base)
  // in-house (scripts/build_coast_art.py, 2026-12-14): the lighthouse wrapped in ElizaWy LPC brick; driftwood (our pixels)
  prop_lighthouse: { src: 'art/coast/lighthouse.png', width: 80, height: 208, footprint: { w: 60, h: 18, offX: 0, offY: 92 } },   // Holden's light on the point (solid plinth)
  prop_lighthouse_glow: { src: 'art/coast/lighthouse_glow.png', width: 96, height: 96, footprint: null },   // its lamp's halo at night (nightGlow key)
  prop_driftwood: { src: 'art/coast/driftwood.png', width: 56, height: 22, footprint: null },
  prop_hook_ring: { src: 'art/coast/hook_ring.png', width: 24, height: 36, footprint: null },   // a tarred post with a bronze hookshot ring (tide caves; scripts/build_coast_art.py)   // a bleached log on the sand (step over it)
  prop_lava:      { src: 'art/terrain/lava.png', width: 32, height: 32, footprint: null },    // molten river tile (drawn in-house 2026-12-12, CC0) — Ember Hollow
  prop_seawater:  { src: 'art/terrain/water.png', width: 32, height: 32, footprint: null },   // a single ocean tile (reuses the ledgered water tile) — lay as a sea strip in coast settlements

  // REAL INTERIOR FURNITURE (ElizaWy LPC Objects, OGA-BY 3.0; altar = LPC Statues, CC-BY/CC-BY-SA) —
  // cropped single sprites for the furnished interiors. footprint:null — interiorRegion carves the nav
  // tile + adds the collider when placed solid (so they're collider-backed, not walk-through mass).
  prop_altar:     { src: 'art/furniture/altar.png',     width: 64, height: 64,  footprint: null }, // chapel shrine statue (replaces the fountain-altar)
  prop_anvil:     { src: 'art/furniture/anvil.png',     width: 32, height: 24,  footprint: null }, // smithing anvil (the forge)
  prop_bed:       { src: 'art/furniture/bed.png',       width: 46, height: 69, footprint: null }, // a single bed (homes / tavern upstairs)
  prop_table:     { src: 'art/furniture/table.png',     width: 96, height: 64,  footprint: null }, // a wooden table/bench (homes / shop counter / forge bench)
  prop_dresser:   { src: 'art/furniture/dresser.png',   width: 62, height: 40,  footprint: null }, // a dresser (homes)
  prop_fireplace: { src: 'art/furniture/fireplace.png', width: 72, height: 70,  footprint: null }, // a hearth (homes / tavern)
  prop_cabinet:   { src: 'art/furniture/cabinet.png',   width: 32, height: 67,  footprint: null }, // a wardrobe/cabinet (home variety)
  prop_crate:     { src: 'art/furniture/crate.png',     width: 24, height: 32,  footprint: null }, // a storage crate (shop/storeroom)
  // BROKEN states (SPEC-OWNERSHIP §3) — in-house edits of the barrel/crate (split staves), same canvas = swap in place
  prop_barrel_broken: { src: 'art/structures/barrel_broken.png', width: 28, height: 37, footprint: null },
  prop_crate_broken:  { src: 'art/furniture/crate_broken.png',   width: 24, height: 32, footprint: null },
  prop_stool:     { src: 'art/furniture/stool.png',     width: 24, height: 32,  footprint: null }, // a bar stool (tavern)
  prop_bench:     { src: 'art/furniture/bench.png',     width: 57, height: 22,  footprint: null }, // a padded bench (chapel pews)
  prop_shelf:     { src: 'art/furniture/shelf.png',     width: 32, height: 96,  footprint: null }, // a stocked shelf (shop)
  // HOMELY DECOR (ElizaWy LPC Objects, OGA-BY 3.0; scripts/build_decor_kit.py) — rugs/paintings place flat:true.
  prop_rug_rose: { src: 'art/furniture/decor_rug_rose.png', width: 160, height: 64, footprint: null }, // rose vine rug (floor, flat)
  prop_rug_teal: { src: 'art/furniture/decor_rug_teal.png', width: 160, height: 64, footprint: null }, // teal vine rug (floor, flat)
  prop_chair_wood: { src: 'art/furniture/decor_chair_wood.png', width: 26, height: 32, footprint: null }, // brown dining chair, facing down
  prop_chair_side: { src: 'art/furniture/decor_chair_side.png', width: 22, height: 32, footprint: null }, // brown dining chair, side-on
  prop_plant_fern: { src: 'art/furniture/decor_plant_fern.png', width: 32, height: 52, footprint: null }, // fern in a wooden planter
  prop_plant_tree: { src: 'art/furniture/decor_plant_tree.png', width: 32, height: 77, footprint: null }, // small tree in a glazed pot
  prop_plant_pot: { src: 'art/furniture/decor_plant_pot.png', width: 32, height: 52, footprint: null }, // leafy plant in a glazed pot
  prop_clock_tall: { src: 'art/furniture/decor_clock_tall.png', width: 18, height: 71, footprint: null }, // grandfather clock
  prop_basket_round: { src: 'art/furniture/decor_basket_round.png', width: 32, height: 32, footprint: null }, // round wicker basket
  prop_basket_low: { src: 'art/furniture/decor_basket_low.png', width: 30, height: 23, footprint: null }, // low wicker basket
  prop_end_table: { src: 'art/furniture/decor_end_table.png', width: 20, height: 24, footprint: null }, // small brown end table
  prop_painting_falls: { src: 'art/furniture/decor_painting_falls.png', width: 37, height: 28, footprint: null }, // waterfall landscape painting (wall, flat)
  prop_painting_hills: { src: 'art/furniture/decor_painting_hills.png', width: 81, height: 25, footprint: null }, // long landscape painting (wall, flat)
  prop_vase_flowers: { src: 'art/furniture/decor_vase_flowers.png', width: 22, height: 25, footprint: null }, // potted leafy plant (floor)
  prop_candle: { src: 'art/furniture/decor_candle.png', width: 10, height: 20, footprint: null }, // candlestick
  prop_pot_rack: { src: 'art/furniture/decor_pot_rack.png', width: 32, height: 27, footprint: null }, // hanging pots and pans (wall, flat)
  prop_bread_board: { src: 'art/furniture/decor_bread_board.png', width: 28, height: 12, footprint: null }, // bread board
  // VILLAGE LIFE ([LPC] Medieval Village Decorations; scripts/build_village_kit.py; ledger public/art/village/)
  prop_v_well: { src: 'art/village/well.png', width: 64, height: 95, footprint: null }, // roofed stone well with bucket
  prop_v_scarecrow: { src: 'art/village/scarecrow.png', width: 32, height: 62, footprint: null }, // scarecrow in a red hat
  prop_v_hay_round: { src: 'art/village/hay_round.png', width: 51, height: 55, footprint: null }, // round hay bale
  prop_v_hay_pile: { src: 'art/village/hay_pile.png', width: 51, height: 45, footprint: null }, // loose hay pile
  prop_v_woodpile: { src: 'art/village/woodpile.png', width: 52, height: 55, footprint: null }, // stacked firewood
  prop_v_wheelbarrow: { src: 'art/village/wheelbarrow.png', width: 82, height: 62, footprint: null }, // wooden wheelbarrow
  prop_v_chop_block: { src: 'art/village/chop_block.png', width: 22, height: 32, footprint: null }, // chopping stump with axe
  prop_v_trough_hay: { src: 'art/village/trough_hay.png', width: 74, height: 40, footprint: null }, // feed trough full of hay
  prop_shelf_dishes: { src: 'art/furniture/decor_shelf_dishes.png', width: 32, height: 69, footprint: null }, // tall shelf stocked with crockery
  prop_shelf_goods: { src: 'art/furniture/decor_shelf_goods.png', width: 32, height: 69, footprint: null }, // tall shelf stocked with goods + books
  prop_basket_cloth: { src: 'art/furniture/decor_basket_cloth.png', width: 32, height: 38, footprint: null }, // basket of rolled cloth
  prop_bread_loaf: { src: 'art/furniture/decor_bread_loaf.png', width: 22, height: 20, footprint: null }, // loaf of bread
  prop_box_open: { src: 'art/furniture/decor_box_open.png', width: 28, height: 22, footprint: null }, // open goods box
  prop_forge_lit: { src: 'art/furniture/decor_forge_lit.png', width: 128, height: 201, footprint: null }, // lit round smithing hearth (Bram's forge)
  prop_smith_bench: { src: 'art/furniture/decor_smith_bench.png', width: 61, height: 64, footprint: null }, // smith workbench with hammers + tongs
  prop_grindstone: { src: 'art/furniture/decor_grindstone.png', width: 32, height: 30, footprint: null }, // grindstone
  prop_bellows: { src: 'art/furniture/decor_bellows.png', width: 43, height: 20, footprint: null }, // bellows

  // CEMETERY markers (LPC Grave Markers Rework, bluecarrot16 — CC-BY-SA 3.0 / GPL 3.0) — the Lost Cemetery.
  prop_grave_headstone: { src: 'art/furniture/grave_headstone.png', width: 31, height: 32, footprint: null }, // a rounded headstone
  prop_grave_cross:     { src: 'art/furniture/grave_cross.png',     width: 24, height: 32, footprint: null }, // a stone cross
  prop_grave_woodcross: { src: 'art/furniture/grave_woodcross.png', width: 32, height: 50, footprint: null }, // a wooden cross on a mound
  prop_grave_open:      { src: 'art/furniture/grave_open.png',      width: 64, height: 96, footprint: null }, // a freshly-dug open grave
  prop_grave_large:     { src: 'art/furniture/grave_large.png',     width: 96, height: 96, footprint: null }, // a large ornate headstone (the founder's grave)

  // DOORWAY marker (original pixel art, CC0/ours) — the walk-through entrance/exit sprite (replaces the
  // prop_sign door-markers so a door reads as a DOOR, not a sign). Non-solid: you walk ONTO it to enter.
  prop_door:      { src: 'art/furniture/door.png',      width: 32, height: 44,  footprint: null },
  prop_door_arched: { src: 'art/structures/door_arched.png', width: 64, height: 64, footprint: null },   // eliza arched door — matches the brick-house openings (closed/locked/broken)
  prop_door_panel:  { src: 'art/structures/door_panel.png',  width: 32, height: 48, footprint: null },   // eliza 12-panel door — matches the PANELED house (tavern/chapel) + forge
  // HANGING PURPOSE SIGNS (eliza Sign board + icon; chapel = composed cross) — mounted per BUILDING (the
  // building asset names WHERE via `signAnchor`; the placement names WHICH via `sign`). 32x32.
  prop_sign_forge:  { src: 'art/structures/sign_forge.png',  width: 32, height: 32, footprint: null },   // sword = smithy
  prop_sign_store:  { src: 'art/structures/sign_store.png',  width: 32, height: 32, footprint: null },   // coin-purse = store
  prop_sign_tavern: { src: 'art/structures/sign_tavern.png', width: 32, height: 32, footprint: null },   // INN = tavern
  prop_sign_chapel: { src: 'art/structures/sign_chapel.png', width: 32, height: 32, footprint: null },   // cross = chapel

  // ROCK / CLIFF props (ElizaWy eliza-terrain crops, OGA-BY 3.0) — the Sundered Peaks
  // mountain mass: a tall cliff face frames routes + the riven cleft; boulders/scree
  // give rocky density. Solid at the base; y-sort like tall props. (FLAG: snow-cap +
  // proper terraced-stone-town autotile remain to source — see ASSET-LIBRARY.)
  prop_cliff_face: { src: 'art/terrain/cliff_face.png', width: 64, height: 128,
                     footprint: { w: 56, h: 16, offX: 0, offY: 54 } },
  // CAVE MOUTH (scripts/build_cave_mouth.py — eliza cliff arch + rock columns; boarded = three planks, one loose).
  // anchorBottom: as an entrance MARKER its bottom edge sits on the entrance tile's bottom (it's a cliff face).
  prop_firepit_cold: { src: 'art/fx/firepit_cold.png', width: 32, height: 32, footprint: { w: 22, h: 10, offX: 0, offY: 6 } },   // GH1's dead grate (eliza campfire, unlit)
  prop_cave_open:    { src: 'art/terrain/cave_mouth_open.png', width: 128, height: 96, anchorBottom: true,
                       footprint: { w: 120, h: 14, offX: 0, offY: 40 } },
  prop_cave_boarded: { src: 'art/terrain/cave_mouth_boarded.png', width: 128, height: 96, anchorBottom: true,
                       footprint: { w: 120, h: 14, offX: 0, offY: 40 } },
  prop_rock_crag:  { src: 'art/terrain/rock_crag.png', width: 64, height: 91,
                     footprint: { w: 52, h: 14, offX: 0, offY: 36 } },
  prop_rock_boulder:{ src: 'art/terrain/rock_boulder.png', width: 59, height: 54,
                     footprint: { w: 48, h: 12, offX: 0, offY: 18 } },
  prop_rock_small: { src: 'art/terrain/rock_small.png', width: 32, height: 30,
                     footprint: { w: 24, h: 10, offX: 0, offY: 8 } },
};

// =============================================================================
// THE ONE COLLISION RULE — PIXEL-TRUTH + PERSPECTIVE-AWARE: derive a solid's collider from its
// OPAQUE PIXELS (OPAQUE_BOUNDS, precomputed by scripts/build_opaque_bounds.mjs), NOT the PNG frame.
// HORIZONTAL extent is always the opaque silhouette WIDTH (matches the visible left/right edges).
// VERTICAL extent is the object's GROUND FOOTPRINT — anchored to the opaque BASE — by class:
//   • CANOPY (trees)     → trunk/ground band only; walk behind the canopy (y-sorted).
//   • BUILDING (tall ¾)  → a BASE GROUND BAND (the wall-foot where it meets the ground), full
//                          opaque width: you stop at the front base AND walk BEHIND the upper
//                          roof (y-sorted) — not blocked at the roofline. Band depth ≈ the ¾
//                          ground projection (opaque width × 0.5), so it scales with the footprint.
//   • COMPACT (rocks/etc)→ the FULL opaque silhouette (solid top-to-bottom; you walk around it).
// Returns { w, h, offX, offY } relative to the sprite CENTRE, UNSCALED frame px (origin 0.5/0.5).
// =============================================================================
const _CANOPY = /tree/;
const _BUILDING = /forge|house|paneled|structure|hall|keep|cottage|tower|manor/;
export function solidBox(key, d) {
  const W = d.width, H = d.height;
  const ob = OPAQUE_BOUNDS[key];
  if (ob) {
    const oH = ob.y1 - ob.y0 + 1, oW = ob.x1 - ob.x0 + 1;
    const cx = (ob.x0 + ob.x1 + 1) / 2 - W / 2;            // opaque centre x, relative to frame centre
    const baseAnchoredBand = (h) => ({ w: oW, h, offX: Math.round(cx), offY: Math.round((ob.y1 + 1) - h / 2 - H / 2) });
    if (_CANOPY.test(key)) {                                // trunk = opaque ground band (narrow)
      const bandH = Math.min(16, Math.max(2, Math.round(oH * 0.14)));
      const bcx = (ob.baseX0 + ob.baseX1 + 1) / 2 - W / 2;
      return { w: ob.baseX1 - ob.baseX0 + 1, h: bandH, offX: Math.round(bcx), offY: Math.round((ob.y1 + 1) - bandH / 2 - H / 2) };
    }
    if (_BUILDING.test(key)) {                              // BASE GROUND BAND (walk behind the roof)
      const bandH = Math.max(24, Math.min(oH, Math.round(oW * 0.5)));
      return baseAnchoredBand(bandH);
    }
    if (oH > oW * 1.2 && oH > 40) {                         // TALL prop (well, scarecrow, clock, cabinet): in the 3/4
      return baseAnchoredBand(Math.max(16, Math.round(oW * 0.6)));   // view its GROUND footprint is a base band — you can't
    }                                                       // stand on its base, but can pass behind its roof/top
    return { w: oW, h: oH,                                  // COMPACT: FULL opaque silhouette
             offX: Math.round(cx), offY: Math.round((ob.y0 + ob.y1 + 1) / 2 - H / 2) };
  }
  // fallback (no opaque bounds, e.g. palette PNG): manifest footprint, else a base box
  const fp = d.footprint || { w: Math.round(W * 0.7), h: Math.max(8, Math.round(H * 0.3)), offX: 0, offY: Math.round(H * 0.2) };
  return { w: fp.w, h: fp.h, offX: fp.offX || 0, offY: fp.offY || 0 };
}

export const DECALS = {
  decal_tuft:         { src: 'art/terrain/decal_tuft.png' },
  decal_flower_pink:  { src: 'art/terrain/decal_flower_pink.png' },
  decal_flower_white: { src: 'art/terrain/decal_flower_white.png' },
  // ground-detail variety (lived-in field) — LPC plants_summer, OGA-BY
  decal_grass_lush:   { src: 'art/terrain/decal_grass_lush.png' },
  decal_grass_tall:   { src: 'art/terrain/decal_grass_tall.png' },
  decal_clover:       { src: 'art/terrain/decal_clover.png' },
  decal_fern:         { src: 'art/terrain/decal_fern.png' },
  decal_flower_blue:  { src: 'art/terrain/decal_flower_blue.png' },
  decal_dirt_patch:   { src: 'art/terrain/decal_dirt_patch.png' }, // soft worn ground
};

// Animation key for a layer texture + state + facing (write-once naming).
export function animFor(textureKey, state, facing) {
  return `${textureKey}-${state}-${facing}`;
}
