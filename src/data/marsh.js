// =============================================================================
// ASHEN MARSH — arrival area, DATA ONLY (the bog approach + Mirefen + Hagga's
// vicinity). Same write-once systems + the proven Greenhollow render pattern,
// with a MURKY bog mood applied via tints (no bog-specific tiles are licence-
// confirmed yet — FLAGGED; we build with the real LPC water/grass/trees, mood-
// tinted, not placeholders). Wired to the EXISTING M8 quest (talk to Elder Yssa).
// =============================================================================

const HERO = ['body_ivory', 'head_ivory', 'brows_chestnut', 'hair_chestnut', 'shirt_blue', 'pants_black', 'shoes_brown'];
// Marsh cast (distinct via hair/shirt — limited LPC palette; FLAG: more colour/hair
// variants + an "old crone" body would distinguish Yssa/Hagga better).
const YSSA = ['body_fem_tan', 'head_old_tan', 'brows_chestnut', 'cut_long_gray', 'shirt_forest', 'ward_cardigan_oak_fem', 'pants_brown', 'shoes_brown_fem', 'ward_halfmoon'];
const HAGGA = ['body_fem', 'head_fem', 'brows_chestnut', 'hair_bob_blonde', 'shirt_leather', 'pants_brown', 'shoes_brown_fem'];

export const MARSH = {
  widthTiles: 40,
  heightTiles: 34,

  // bog mood — the scene multiplies these onto the LPC tiles/props (tinting, not
  // new art). FLAG: proper bog tiles (mud, black water, dead trees, stilt
  // boardwalk, Hagga's hut) would replace the tints.
  // EERIE BOG palette — desaturated murky grey-teal (the Marsh art-direction), colder + darker
  // than the green woodland so it reads as a sickly mire, not a forest. (was olive 0x8d9a6e.)
  tint: { ground: 0x5a6357, water: 0x2e433e, tree: 0x666b60, decal: 0x6e7560 },

  // reeds + mud, denser than the green (a waterlogged, lived-in mire).
  decals: {
    count: 150, seed: 99001,
    pool: ['decal_grass_tall', 'decal_grass_tall', 'decal_flower_blue', 'decal_flower_blue',
      'decal_tuft', 'decal_clover', 'decal_fern'],
  },
  mud: { count: 26, seed: 4242, pool: ['decal_dirt_patch'] },

  ground: { base: 'tile_grass' },

  // the BLACK WATER — several pools (9-sliced ponds, tinted dark).
  pools: [
    { tx: 6, ty: 19, w: 9, h: 5 },
    { tx: 25, ty: 22, w: 7, h: 4 },
    { tx: 17, ty: 7, w: 5, h: 3 },
    { tx: 30, ty: 11, w: 4, h: 3 },
  ],

  // dead trees (pines, gray-brown tinted) + the marsh sign. All in the ty10-27 band.
  props: [
    // dead/gnarled pines, grey-tinted — denser stands so the mire reads as a drowned, dying wood.
    { key: 'prop_tree_pine', tx: 11, ty: 12, solid: true },
    { key: 'prop_tree_pine', tx: 29, ty: 13, solid: true },
    { key: 'prop_tree_pine', tx: 34, ty: 22, solid: true },
    { key: 'prop_tree_pine', tx: 14, ty: 26, solid: true },
    { key: 'prop_tree_pine', tx: 22, ty: 16, solid: true },
    { key: 'prop_tree_oak',  tx: 36, ty: 16, solid: true },
    { key: 'prop_tree_pine', tx: 9,  ty: 16, solid: true, tint: 0x5b6358 },   // ── thicker dead stands ──
    { key: 'prop_tree_pine', tx: 13, ty: 9,  solid: true, tint: 0x5b6358 },
    { key: 'prop_tree_pine', tx: 27, ty: 19, solid: true, tint: 0x5b6358 },
    { key: 'prop_tree_pine', tx: 31, ty: 25, solid: true, tint: 0x5b6358 },
    { key: 'prop_tree_pine', tx: 16, ty: 22, solid: true, tint: 0x5b6358 },
    { key: 'prop_tree_pine', tx: 24, ty: 9,  solid: true, tint: 0x5b6358 },
    { key: 'prop_tree_pine', tx: 33, ty: 17, solid: true, tint: 0x5b6358 },
    { key: 'prop_tree_pine', tx: 7,  ty: 24, solid: true, tint: 0x5b6358 },
    { key: 'prop_bush', tx: 12, ty: 19, solid: false, scale: 0.7, tint: 0x6b7560 },   // reed clumps (grey-green)
    { key: 'prop_bush', tx: 28, ty: 24, solid: false, scale: 0.7, tint: 0x6b7560 },
    { key: 'prop_bush', tx: 20, ty: 13, solid: false, scale: 0.7, tint: 0x6b7560 },
    { key: 'prop_bush', tx: 32, ty: 21, solid: false, scale: 0.7, tint: 0x6b7560 },
    { key: 'prop_sign', tx: 19, ty: 20, solid: true, text: 'ASHEN MARSH — Turn back. The water is black and the ground lies. Those who must go on: keep to the reeds, and do not trust a light that beckons.' },
  ],

  // Elder Yssa guards the boardwalk into Mirefen (talk -> the real M8 quest).
  // Hagga waits across the black water with a short line (M8 reaches her in dialogue).
  npcs: [
    { tx: 20, ty: 17, facing: 'down', name: 'Elder Yssa', speed: 60, expression: 'sad', parts: YSSA, quest: 'M8', quests: ['SA1'],
      done: ['Mind the black water, outsider. Hagga waits — and her truth waits with her.'] },
    // M10 GIVER (2026-12-12: nothing started Hagga's Truth — you brought the shard back to a woman with one stock line)
    { tx: 33, ty: 5, facing: 'up', name: 'Old Karl', speed: 0, expression: 'happy', adultOnly: true, quest: 'CAM4',   // CAM4 Stardust: flat on a dry hummock, counting
      parts: ['body_ivory', 'head_old_ivory', 'brows_chestnut', 'cut_buzzcut_white', 'beard_gray', 'shirt_blue', 'ward_suspenders', 'pants_brown', 'ward_boots_leather'],
      greeting: ['*on his back, counting the sky* Four hundred and twelve. Sit. You\'re blocking a nebula.'] },
    // MOTHER VELL (PH5 The Experience Stone) — waist-deep at the south pool's edge, offering the stone
    { tx: 24, ty: 21, facing: 'down', name: 'Mother Vell', speed: 0, expression: 'neutral', quest: 'PH5',
      parts: ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_curly_short_gray', 'shirt_plum', 'pants_black', 'shoes_brown_fem'],
      greeting: ['*the black water laps at her waist; she does not seem to feel the cold* Sit a while, child. The stone can wait. It always does.'] },
    { tx: 30, ty: 26, facing: 'up', name: 'Hagga', speed: 60, expression: 'neutral', parts: HAGGA, quest: 'M10', quests: ['SA2'],
      done: ["You've heard it now. You can't un-hear it. ...Mind how you carry that shard."], greeting: [
      "Across the black water, they said, and across you came. Good. The Sunken Shrine first — then the truth.",
    ],
      // SOCIAL DEMO: DECEPTION — Hagga withholds something. Without INSIGHT you take
      // her word; WITH it, an [Insight] option appears revealing what she hides.
      social: { start: 'talk', nodes: {
        talk: { speaker: 'Hagga', text: "There's nothing more for you here, child. The shrine took the last of what I had to give. Go on.",
          options: [
            { label: '(Take her at her word.)', end: true },
            { label: 'Hold her gaze', check: { type: 'insight' }, to: 'reveal' },   // only shown WITH Insight
          ] },
        reveal: { speaker: 'Hagga', text: "*the flicker behind her eyes betrays her* — she's lying. She knows far more of the Hearthflame than she's said, and it frightens her badly. She is protecting you from it.",
          options: [{ label: '(Note what she hides.)', deed: 'hagga_hidden_truth', end: true }] },
      } } },
  ],

  // REAL combat encounters — the first ADULT combat region (placement rule). Each
  // a different archetype = a different fight (Gate E). Placed as discrete aggro
  // encounters across the bog approach + the deep marsh.
  enemies: [
    { id: 'charger', tx: 16, ty: 26 },           // bog approach: the rush -> dodge
    { id: 'ranged', tx: 11, ty: 14 },            // slinger across the water -> close/block
    { id: 'swarm', tx: 26, ty: 15 },             // fen gnats -> AoE swing
    { id: 'shielded', tx: 33, ty: 27 },          // revenant -> flank it
    { id: 'brute', tx: 9, ty: 9 },               // mire brute -> dodge the slam, punish
    { id: 'caster', tx: 35, ty: 9 },             // bog caster -> interrupt the channel
    { id: 'charger_electric', tx: 25, ty: 31 },  // storm crawler -> wait for the window
  ],

  // the SUNKEN SHRINE (M9): enter here -> the lantern + the Drowned Guardian boss.
  // (shrine: the old sign trigger is gone — the crag mouth at (36,23), across the black water from Hagga, is the one way into the real dungeon)
  bossSpawn: { tx: 8, ty: 9 },
  combatSpawn: { tx: 19, ty: 29 },   // where the player (re)spawns

  player: { tx: 19, ty: 29, facing: 'up', speed: 95, expression: 'neutral', parts: HERO },

  base: HERO,
  yssaParts: YSSA,
  haggaParts: HAGGA,
};
