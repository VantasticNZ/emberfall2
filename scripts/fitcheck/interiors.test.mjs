// =============================================================================
// INTERIORS runtime gate (Phase 0) — the body-walk reachability + no-prop navGates run on each
// INTERIOR region (the Tankard floors + the test dungeon floors), exactly as for an overworld region.
// Proves a real 16×8 body can walk each interior spawn → its doors/stairs + chest, against the real
// wall colliders, and the walls hold. (Interiors validate the SAME way as regions — v2 §3.1.)
// =============================================================================

import assert from 'node:assert/strict';
import { CAVE_TIDE, LIGHTHOUSE_F1, LIGHTHOUSE_F2, TANKARD_F1, TANKARD_F2, TEST_CAVE_F1, TEST_CAVE_F2, GH_FORGE, GH_STORE, GH_CHAPEL, GH_HOME1, GH_HOME2, LOST_CEMETERY, MIREFEN_HUT, FENWICK_HOME, DUNGEON_SHRINE, DUNGEON_SHRINE_INNER, DUNGEON_KEEP, DUNGEON_KEEP_INNER, DUNGEON_VAULT, DUNGEON_VAULT_INNER, DUNGEON_HOLLOW, DUNGEON_HOLLOW_INNER, WORLD_LAYOUT, INTERIORS, TILE } from '../../src/data/worldmap.js';
import { bodyWalkReachability, noSolidPropOnWalkable } from '../../src/systems/navGates.js';

let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };

const CASES = [
  // the tide caves: on foot (the flats count as floor at the ebb) the entry shelf, flat A and the coin shelf; the deep
  // channel holds, and nothing past it is reachable without the rings (the hookshot)
  { R: CAVE_TIDE, name: 'The tide caves', expect: { startTile: [3, 11], reachOpen: [[3, 12] /*exit*/, [10, 10] /*flat A*/, [19, 10] /*coins*/, [18, 9] /*ring 1*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [10, 7] /*deep*/, [18, 6] /*shelf D: rings only*/, [1, 2] /*the hoard: rings only*/] } },
  { R: LIGHTHOUSE_F1, name: 'The Point Light — the oil store', expect: { startTile: [4, 5], reachOpen: [[4, 6] /*exit*/, [7, 2] /*up*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [1, 1] /*casks*/] } },
  { R: LIGHTHOUSE_F2, name: 'The Point Light — the lamp room', expect: { startTile: [2, 2], reachOpen: [[1, 2] /*down*/, [6, 3] /*Holden*/, [3, 5]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [4, 3] /*the lamp table*/] } },
  { R: TANKARD_F1, name: 'Copper Tankard — floor 1', expect: { startTile: [3, 8], reachOpen: [[2, 8] /*exit*/, [11, 2] /*upstairs*/, [7, 5] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [13, 9]] } },
  { R: TANKARD_F2, name: 'Copper Tankard — floor 2', expect: { startTile: [11, 2], reachOpen: [[10, 2] /*downstairs*/, [6, 5] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [13, 9]] } },
  { R: TEST_CAVE_F1, name: 'Test dungeon — floor 1', expect: { startTile: [3, 8], reachOpen: [[2, 8] /*exit*/, [11, 2] /*descend*/, [7, 5] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [13, 9]] } },
  { R: TEST_CAVE_F2, name: 'Test dungeon — floor 2', expect: { startTile: [11, 2], reachOpen: [[10, 2] /*ascend*/, [6, 5] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [13, 9]] } },
  // PHASE-2 GREENHOLLOW town interiors — the body walks spawn → the front door + chest around the furniture
  { R: GH_FORGE, name: 'Greenhollow — the forge', expect: { startTile: [6, 7], reachOpen: [[6, 7] /*door*/, [9, 5] /*chest*/, [10, 7]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [4, 3] /*anvil*/] } },
  { R: GH_STORE, name: 'Greenhollow — the store', expect: { startTile: [6, 7], reachOpen: [[6, 7], [9, 5], [10, 7]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [2, 1] /*goods shelf*/, [5, 4] /*counter*/] } },
  { R: GH_CHAPEL, name: 'Greenhollow — the chapel', expect: { startTile: [5, 10], reachOpen: [[5, 10], [9, 9], [5, 5] /*the aisle*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [5, 2] /*altar*/] } },
  { R: GH_HOME1, name: 'Greenhollow — cottage 1', expect: { startTile: [5, 6], reachOpen: [[5, 6], [8, 5], [1, 6]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [2, 2] /*bed*/] } },
  { R: GH_HOME2, name: 'Greenhollow — cottage 2', expect: { startTile: [5, 6], reachOpen: [[5, 6], [8, 5], [1, 6]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [2, 2] /*bed*/] } },
  { R: LOST_CEMETERY, name: 'The Lost Cemetery', expect: { startTile: [11, 14], reachOpen: [[11, 14] /*gate*/, [19, 4] /*offering chest*/, [11, 12], [15, 12] /*the mourner aisle*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [10, 2] /*founder's grave*/] } },
  { R: MIREFEN_HUT, name: "Mirefen — Yssa's hut", expect: { startTile: [5, 7], reachOpen: [[5, 7] /*door*/, [9, 5] /*chest*/, [3, 4]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [2, 2] /*bed*/] } },
  { R: FENWICK_HOME, name: 'Fenwick — the cottage', expect: { startTile: [5, 6], reachOpen: [[5, 6] /*door*/, [8, 5] /*chest*/, [4, 4]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [2, 2] /*bed*/] } },
  // M9 — the Sunken Shrine: wade in → the bones (lantern) + the sconces at the water's edge + the water-stair + chest;
  // the black water (rows 3-4) and the altar hold. Below: the stair → the still pool, around the four pillars.
  { R: DUNGEON_SHRINE, name: 'The Sunken Shrine — the nave', expect: { startTile: [9, 11], reachOpen: [[9, 12] /*exit*/, [16, 8] /*water-stair*/, [3, 10] /*bones*/, [9, 5] /*sconces*/, [14, 9] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [9, 3] /*water*/, [4, 4] /*water*/] } },
  // M12 — Cinder Keep: the armoury hall → the fallen guardian (grapple) + the sheer wall + the sanctum stair + chest;
  // above, the Sentinel's sanctum round the four pillars to the records vault.
  { R: DUNGEON_KEEP, name: 'Cinder Keep — the armoury hall', expect: { startTile: [9, 11], reachOpen: [[9, 12] /*exit*/, [16, 8] /*stair*/, [3, 11] /*guardian*/, [9, 3] /*the wall*/, [14, 10] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0]] } },
  { R: DUNGEON_KEEP_INNER, name: 'Cinder Keep — the sanctum', expect: { startTile: [8, 3], reachOpen: [[8, 2] /*stair down*/, [8, 7] /*the Sentinel*/, [12, 4] /*records vault*/, [8, 12], [2, 8], [13, 8]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [5, 6] /*pillar*/] } },
  // M14 — the Drowned Vault: nave → the reliquary (hookshot) + the flooded nave's bank + the sluice-stair + chest; below,
  // the Tideward's heart round the four spikes to the betrayer's reliquary.
  { R: DUNGEON_VAULT, name: 'The Drowned Vault — the flooded nave', expect: { startTile: [9, 11], reachOpen: [[9, 12] /*exit*/, [16, 8] /*stair*/, [3, 10] /*reliquary*/, [9, 6] /*the bank*/, [14, 11] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [9, 4] /*the flood*/] } },
  { R: DUNGEON_VAULT_INNER, name: 'The Drowned Vault — the heart', expect: { startTile: [8, 3], reachOpen: [[8, 2] /*stair up*/, [8, 7] /*the Tideward*/, [12, 4] /*reliquary*/, [8, 12], [2, 8], [13, 8]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [5, 6] /*spike*/] } },
  // M16 — Ember Hollow: the wound → the split altar (fire/frost) + the river's bank + the root-stair + chest; below,
  // the Feverheart's heart round the four pillars to the shard altar.
  { R: DUNGEON_HOLLOW, name: 'Ember Hollow — the wound', expect: { startTile: [9, 11], reachOpen: [[9, 12] /*exit*/, [16, 8] /*stair*/, [3, 10] /*altar*/, [9, 5] /*the bank*/, [14, 11] /*chest*/], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [9, 3] /*the river*/] } },
  { R: DUNGEON_HOLLOW_INNER, name: 'Ember Hollow — the heart', expect: { startTile: [8, 3], reachOpen: [[8, 2] /*stair up*/, [8, 7] /*the Feverheart*/, [12, 2] /*shard altar*/, [8, 12], [2, 8], [13, 8]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [4, 6] /*pillar*/] } },
  { R: DUNGEON_SHRINE_INNER, name: 'The Sunken Shrine — the still pool', expect: { startTile: [8, 3], reachOpen: [[8, 2] /*stair up*/, [8, 7] /*the pool*/, [8, 12], [2, 8], [13, 8]], reachGatedOnlyWithTool: [], blockedMustHold: [[0, 0], [5, 6] /*pillar*/] } },
];

for (const { R, name, expect } of CASES) {
  const bw = bodyWalkReachability(R, expect);
  assert.ok(bw.ok, `${name}: body-walk FAILED — ${bw.failures.join(' | ')}`);
  const np = noSolidPropOnWalkable(R);
  assert.ok(np.ok, `${name}: solid prop on a walkable tile — ${np.offenders.join(' | ')}`);
  pass(`${name}: a body walks spawn → doors/stairs + chest; the walls hold; no prop on the floor`);
}

// WORLD-LAYOUT (the content-sized greybox city/towns/villages/dungeons) — the STREET GRID connects
// the spawn → every district chest + the exit; the building blocks hold; no prop on a street.
for (const R of WORLD_LAYOUT) {
  const ox = R.origin.x, oy = R.origin.y;
  const chestTiles = R.chests.map((c) => [Math.round((c.x - ox - TILE / 2) / TILE), Math.round((c.y - oy - TILE / 2) / TILE)]);
  const expect = { startTile: [1, 1], reachOpen: [[1, 1], ...chestTiles], reachGatedOnlyWithTool: [], blockedMustHold: [[3, 3] /*a building block*/] };
  const bw = bodyWalkReachability(R, expect);
  assert.ok(bw.ok, `${R.key}: body-walk FAILED — ${bw.failures.join(' | ')}`);
  assert.ok(noSolidPropOnWalkable(R).ok, `${R.key}: solid prop on a walkable street`);
  pass(`${R.label}: the street grid connects spawn → all ${R.chests.length} district chest(s); the blocks hold`);
}

// CONTAINMENT (bug-fix guard) — every interior/settlement must be FULLY ENCLOSED: no walkable tile on
// the perimeter ring (else the player walks off the floor into the void). Asserts the boundary holds.
{
  let checked = 0;
  for (const R of INTERIORS) {
    const nav = R.nav; if (!nav) continue;
    const { walkable, W, H } = nav; const escapes = [];
    for (let x = 0; x < W; x++) { if (walkable[0][x]) escapes.push([x, 0]); if (walkable[H - 1][x]) escapes.push([x, H - 1]); }
    for (let y = 0; y < H; y++) { if (walkable[y][0]) escapes.push([0, y]); if (walkable[y][W - 1]) escapes.push([W - 1, y]); }
    assert.equal(escapes.length, 0, `${R.key}: ${escapes.length} walkable PERIMETER tile(s) — the player can walk into the void (${escapes.slice(0, 3).map((t) => t.join(',')).join(' ')})`);
    // DASH-CONTAINMENT: the wall ring blocks WALK (above) + the swept-dodge checks the same colliders, and
    // the runtime hard-clamps the player to interior bounds — so a dash cannot breach into the void. Assert
    // the clamp's inputs exist: interior flag + valid bounds matching the nav grid.
    assert.ok(R.interior === true, `${R.key}: not flagged interior — the dash containment clamp won't apply`);
    assert.ok(R.bounds && R.bounds.w === W * TILE && R.bounds.h === H * TILE, `${R.key}: bounds don't match the nav grid — clamp would be wrong`);
    checked++;
  }
  pass(`containment: all ${checked} interiors/settlements fully enclosed — no walkable perimeter (walk) + sealed walls & bounds-clamp (dash) → no void-breach`);
}

console.log(`interiors.test: ${n} interiors + settlements reachability-proven`);
