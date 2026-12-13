// ENEMY DROPS (docs/ENEMY-DROPS-SPEC.md): region monster tables roll only real items, tough foes roll twice, and the
// whole placed bestiary stays a small coin faucet (placed monsters never respawn, so this is the lifetime total).
import assert from 'node:assert';
import { LOOT, MONSTER_LOOT, TOUGH_ROLLS, monsterLootFor } from './loot.js';
import { rollLoot } from '../systems/Interactables.js';
import { item } from './items/index.js';
import { REGIONS } from './worldmap.js';
let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };

for (const t of new Set(Object.values(MONSTER_LOOT))) {
  assert.ok(LOOT[t], t); for (const d of LOOT[t].drops) if (d.item) assert.ok(item(d.item), `${t}: ${d.item} is a real item`);
}
assert.equal(monsterLootFor('Marsh'), 'loot_mon_marsh'); assert.equal(monsterLootFor('nowhere'), 'loot_mon_meadow');
pass('every region monster table names only real items; unknown regions fall back to the meadow table');

let seed = 7; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (const t of ['loot_mon_meadow', 'loot_mon_marsh', 'loot_mon_peaks']) {
  let coins = 0; const N = 10000; for (let i = 0; i < N; i++) for (const g of rollLoot(t, rng)) if (g.gold) coins += g.gold;
  const mean = coins / N; assert.ok(mean > 1.5 && mean < 4.5, `${t} mean coins/kill ${mean.toFixed(2)} inside 1.5-4.5`);
}
pass('mean coins per kill stays inside 1.5-4.5 for every region (10,000 simulated kills each)');

let life = 0; const TRIALS = 2000;
for (let k = 0; k < TRIALS; k++) for (const R of REGIONS) for (const e of (R.combat && R.combat.enemies) || []) {
  const rolls = TOUGH_ROLLS[e.id] || 1; for (let i = 0; i < rolls; i++) for (const g of rollLoot(monsterLootFor(R.key), rng)) if (g.gold) life += g.gold;
}
const avg = life / TRIALS; assert.ok(avg < 150, `whole bestiary yields ${avg.toFixed(0)} coins on average (< 150)`);
pass(`killing every placed monster yields ~${avg.toFixed(0)} coins over the whole game (under 150; no respawn, so no farm)`);
console.log(`\nALL ${n} CHECKS PASSED ✅`);
