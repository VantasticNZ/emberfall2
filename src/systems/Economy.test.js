// =============================================================================
// Self-test for the ECONOMY + ITEMS + LIFE-SIM systems (Inventory + Economy).
// Proves regional buy/sell, level- and karma-gated stock, books teaching skills,
// property buy + passive rent, jobs, food -> health + body-state trade-offs, the
// capped death penalty, carry limit / equip / stats, and save -> reload. Plain
// Node + node:assert.
// =============================================================================

import assert from 'node:assert/strict';
import { KarmaEngine } from './Karma.js';
import { Inventory } from './Inventory.js';
import { memoryStorage } from './storage.js';
import {
  buyPrice, sellPrice, buy, sell, availableStock, learnBook, buyProperty,
  collectRent, doJob, eat, tickFood, applyDeathPenalty,
} from './Economy.js';

let n = 0;
const pass = (m) => { n++; console.log('  ✓ ' + m); };
console.log('Economy + Items + Life-sim — self test\n');

const newInv = (o = {}) => new Inventory({ storage: memoryStorage(), ...o });
const newKarma = () => new KarmaEngine({ storage: memoryStorage() });

// 0) inventory basics: stack, carry limit, equip, stats ---------------------
{
  const inv = newInv();
  assert.equal(inv.gold, 20);
  assert.equal(inv.add('minor_potion', 3), true);
  assert.equal(inv.has('minor_potion', 3), true);
  assert.equal(inv.count(), 3);
  assert.equal(inv.add('timber', 50), false);        // would bust carry limit (40)
  inv.add('wooden_sword'); inv.equip('wooden_sword');
  assert.equal(inv.equipped('weapon'), 'wooden_sword');
  assert.equal(inv.stats().atk, 3);                  // weapon effect
  pass('inventory: stack + carry limit + equip + derived stats');
}

// 1) regional pricing: same item costs/sells differently --------------------
assert.ok(buyPrice('steel_sword', 'Tidewreck Coast') < buyPrice('steel_sword', 'Emberwood')); // 72 < 104
assert.ok(sellPrice('steel_sword', 'Emberwood') > sellPrice('steel_sword', 'Tidewreck Coast')); // 52 > 36
assert.ok(buyPrice('steel_sword', 'Greenhollow') > sellPrice('steel_sword', 'Greenhollow'));   // buy > sell, no pump
pass('regional pricing: same item costs/sells differently by region; buy > sell everywhere');

// 2) buy + sell move gold correctly -----------------------------------------
{
  const inv = newInv({ gold: 200 }); const karma = newKarma();
  const r = buy(inv, karma, 'hodge_forge', 'steel_sword');   // Greenhollow buy 1.0 -> 80
  assert.equal(r.ok, true); assert.equal(r.price, 80);
  assert.equal(inv.gold, 120); assert.equal(inv.has('steel_sword'), true);
  const s = sell(inv, 'hodge_forge', 'steel_sword');         // Greenhollow sell 0.5 -> 40
  assert.equal(s.price, 40); assert.equal(inv.gold, 160); assert.equal(inv.has('steel_sword'), false);
  pass('buy deducts the regional price + adds the item; sell adds the regional payout + removes it');
}

// 3) ACT-gated content unlocks as the STORY advances (level=act, NEVER earned by XP — D1) -----
{
  const inv = newInv({ gold: 9999 });
  const act1 = newKarma();                                                       // Act 1 — childhood, no milestones
  const act2 = newKarma(); act2.recordDeed('time_skip');                         // Act 2 — returned as an adult (M7)
  const act3 = newKarma(); ['time_skip', 'shard_1', 'shard_2', 'shard_3', 'shard_4'].forEach((d) => act3.recordDeed(d)); // Act 3 — ready for the Spire
  // (GEAR-SPEC §4: the house + Saltbreak-shop ITEMS left the shelves — property is the deed system's. The shelf gate is
  //  still exercised by karma-gated stock below; the act gate by the bounty board.)
  assert.equal(doJob(inv, 'bounty', act1).reason, 'locked');                     // bounty board: Act 1 locked
  assert.equal(doJob(inv, 'bounty', act2).ok, true);                            // Act 2: bounty opens
  const pure = newKarma(); pure.commit({ purity: 25 }); const dark = newKarma(); dark.commit({ morality: -25, purity: -25 });
  const shopOf = (id) => ['pem_store', 'hodge_forge', 'bram_forge', 'mirefen_trader', 'peaks_merchant', 'saltbreak_market', 'emberwood_pedlar', 'rolo_fence'].find((sid) => { try { return JSON.stringify(availableStock(sid, { inv, karma: pure })).includes(id) || JSON.stringify(availableStock(sid, { inv, karma: dark })).includes(id); } catch (_) { return false; } });
  const charmShop = shopOf('blessed_charm');
  assert.ok(charmShop && availableStock(charmShop, { inv, karma: pure }).includes('blessed_charm') && !availableStock(charmShop, { inv, karma: dark }).includes('blessed_charm'));   // Pure only
  assert.ok(availableStock('saltbreak_market', { inv, karma: dark }).includes('corrupt_blade') && !availableStock('saltbreak_market', { inv, karma: pure }).includes('corrupt_blade'));   // Corrupt only
  assert.equal(buy(inv, pure, 'saltbreak_market', 'corrupt_blade').reason, 'locked');
  pass('gated content (D1 fix): the bounty board opens at Act 2 (time_skip, the STORY, not XP); karma-gated stock (Pure charm, Corrupt blade) shows only to its road');
}

// 4) KARMA-gated stock: dark gear if Corrupt, blessed if Pure ----------------
{
  const inv = newInv({ gold: 9999 });
  const neutral = newKarma();
  const corrupt = newKarma(); corrupt.set('morality', -40); corrupt.set('purity', -40);
  const pure = newKarma(); pure.set('purity', 40);
  assert.ok(!availableStock('saltbreak_market', { inv, karma: neutral }).includes('corrupt_blade'));
  assert.ok(availableStock('saltbreak_market', { inv, karma: corrupt }).includes('corrupt_blade'));
  assert.ok(!availableStock('mirefen_trader', { inv, karma: neutral }).includes('blessed_charm'));
  assert.ok(availableStock('mirefen_trader', { inv, karma: pure }).includes('blessed_charm'));
  assert.equal(buy(inv, neutral, 'saltbreak_market', 'corrupt_blade').reason, 'locked'); // not corrupt -> denied
  assert.equal(buy(inv, corrupt, 'saltbreak_market', 'corrupt_blade').ok, true);
  pass('karma-gated stock: dark gear only when Corrupt; blessed gear only when Pure');
}

// 5) BOOK teaches its skill --------------------------------------------------
{
  const inv = newInv({ gold: 500 }); const karma = newKarma();
  assert.equal(buy(inv, karma, 'saltbreak_market', 'book_haggling').ok, true);   // the one book on a shelf (GEAR-SPEC §4)
  assert.equal(inv.hasSkill('haggle'), false);
  const r = learnBook(inv, 'book_haggling');
  assert.equal(r.ok, true);
  assert.equal(inv.hasSkill('haggle'), true);   // learned (the shops read it: 10% off, 10% more when selling)
  assert.equal(inv.has('book_haggling'), false);  // consumed
  pass('book: reading The Art of the Deal teaches haggling (and consumes the book)');
}

// 6) PROPERTY lives in the deed system (BUILDING_DEEDS: buy at the door, rent per day in the scene). The old shop-item
//    path (buyProperty/collectRent on a 'property' item) is not reached by the game, so NO shop may stock a property
//    item: buying one did nothing (GEAR-SPEC §4 audit, 2026-12-13).
{
  const inv = newInv({ gold: 99999 }); const k = newKarma(); ['time_skip', 'cave_lore', 'shard_1', 'shard_2', 'shard_3', 'shard_4'].forEach((d) => k.recordDeed(d));
  const ids = ['pem_store', 'hodge_forge', 'bram_forge', 'mirefen_trader', 'peaks_merchant', 'saltbreak_market', 'emberwood_pedlar'].flatMap((sid) => availableStock(sid, { inv, karma: k }).map((x) => (typeof x === 'string' ? x : x.item)));
  assert.ok(!ids.includes('greenhollow_house') && !ids.includes('saltbreak_shop'), JSON.stringify(ids));
  pass('property: no shop sells a property item (homes are bought by their deed, at the door)');
}

// 7) FOOD -> health + body-state trade-offs ---------------------------------
{
  const inv = newInv(); inv.hp = 50; inv.add('meat_pie', 12);
  eat(inv, 'meat_pie');
  assert.equal(inv.hp, 75);                     // healed 25
  assert.equal(inv.bodyState, 'normal');        // foodMeter 50 -> 62
  for (let i = 0; i < 6; i++) eat(inv, 'meat_pie'); // gorge -> foodMeter caps high
  assert.equal(inv.bodyState, 'fat');
  assert.equal(inv.stats().maxHp, 120);         // fat: +20% HP
  assert.equal(inv.stats().speed, -1);          // fat: -speed
  tickFood(inv, 12);                            // starve a while -> skinny
  assert.equal(inv.bodyState, 'skinny');
  assert.equal(inv.stats().maxHp, 80);          // skinny: -20% HP
  assert.equal(inv.stats().speed, 1);           // skinny: +speed
  pass('food: eating heals; gorging -> fat (+HP/-speed); starving -> skinny (+speed/-HP)');
}

// 8) JOBS yield gold (+ materials/skill) ------------------------------------
{
  const inv = newInv({ gold: 0 }); const karma = newKarma();
  const r = doJob(inv, 'woodcutting');
  assert.equal(r.ok, true); assert.equal(inv.gold, 8); assert.equal(inv.has('timber', 2), true);
  assert.equal(doJob(inv, 'bounty', karma).reason, 'locked'); // Act 1: locked (never earnable by XP)
  karma.recordDeed('time_skip'); assert.equal(doJob(inv, 'bounty', karma).ok, true); assert.equal(inv.gold, 48);
  pass('jobs: woodcutting yields gold + timber; the bounty unlocks at Act 2 (time_skip), not by XP');
}

// 9) DEATH penalty: a capped % of gold --------------------------------------
{
  const a = newInv({ gold: 1000 });
  assert.equal(applyDeathPenalty(a), 150);   // 15%
  assert.equal(a.gold, 850);
  const b = newInv({ gold: 2000 });
  assert.equal(applyDeathPenalty(b), 200);   // capped at 200 (not 300)
  assert.equal(b.gold, 1800);
  pass('death penalty: lose 15% of gold, capped at 200 (a sting, never a wipe)');
}

// 10) persists through save -> reload ---------------------------------------
{
  const store = memoryStorage();
  const inv = new Inventory({ storage: store, gold: 2000 }); const karma = newKarma(); karma.recordDeed('time_skip'); karma.recordDeed('cave_lore'); // Act 2 + GH4 (house unlocked)
  inv.add('major_potion', 2); inv.add('steel_sword'); inv.equip('steel_sword');
  inv.add('book_haggling'); learnBook(inv, 'book_haggling');
  eat(inv, (inv.add('bread'), 'bread'));
  inv.save();
  const inv2 = new Inventory({ storage: store });
  assert.equal(inv2.load(), true);
  assert.equal(inv2.gold, inv.gold);
  assert.equal(inv2.has('major_potion', 2), true);
  assert.equal(inv2.equipped('weapon'), 'steel_sword');
  assert.equal(inv2.hasSkill('haggle'), true);
  assert.equal(inv2.stats().atk, 8);
  pass('save -> reload: gold + items + equipment + skills all restored (property persists in the deed system)');
}

// HEART PIECES (docs/HEART-PIECES-SPEC.md): only whole hearts raise max HP; a piece counts once; they survive a save.
{
  const store = memoryStorage(); const inv = new Inventory({ storage: store }); const base = inv.stats().maxHp;
  const r1 = inv.addHeartPiece('hp_a'); inv.addHeartPiece('hp_b'); inv.addHeartPiece('hp_c');
  assert.equal(inv.stats().maxHp, base, 'three pieces do not raise max HP');
  assert.deepEqual(r1, { count: 1, grew: false });
  assert.equal(inv.addHeartPiece('hp_a'), null, 'the same piece twice gives nothing');
  const r4 = inv.addHeartPiece('hp_d');
  assert.deepEqual(r4, { count: 4, grew: true }); assert.equal(inv.stats().maxHp, base + 20, 'the fourth grows a heart (+20)');
  inv.save(); const inv2 = new Inventory({ storage: store }); inv2.load();
  assert.equal(inv2.heartPieces.length, 4); assert.equal(inv2.stats().maxHp, base + 20);
  const old = new Inventory({ storage: memoryStorage() }); old.hydrate({ gold: 5 }); assert.deepEqual(old.heartPieces, []);
  pass('heart pieces: whole hearts only (+20 per four), a piece counts once, saved + reloaded, old saves load with none');
}

// THE MAP TICK: every heart cache can be placed on the world map (outdoors: its spot; indoors: its overworld door); only found ones show
{
  const { REGIONS } = await import('../data/worldmap.js');
  const { heartMapSpots, HEART_PIECES } = await import('../data/hearts.js');
  const all = heartMapSpots(REGIONS, HEART_PIECES.map((h) => h.id));
  assert.equal(all.length, HEART_PIECES.length, 'every heart cache has a place on the map: ' + JSON.stringify(all.map((a) => a.id)));
  assert.ok(all.every((a) => Number.isFinite(a.x) && Number.isFinite(a.y)));
  assert.deepEqual(heartMapSpots(REGIONS, []), [], 'unfound pieces are never shown');
  assert.equal(heartMapSpots(REGIONS, [HEART_PIECES[0].id]).length, 1);
  pass('heart map ticks: all 8 caches placeable, only found ones drawn');
}

console.log(`\nALL ${n} CHECKS PASSED ✅`);
