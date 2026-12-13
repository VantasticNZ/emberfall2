// Gear self-test (docs/GEAR-SPEC.md §3). Plain Node + node:assert.
import assert from 'node:assert/strict';
import { gearStats, attackDamage, damageTaken, shieldBlock, lifestealHeal, recoveryRule } from './Gear.js';

let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };
console.log('Gear — self test\n');

assert.equal(attackDamage(12, 3), 12); assert.equal(attackDamage(12, 8), 18); assert.equal(attackDamage(12, 15), 26); assert.equal(attackDamage(12, 0), 8);
pass('attack: wooden 12 (unchanged), steel 18, Bloodbound 26, fists 8');

assert.equal(damageTaken(10, 0), 10); assert.equal(damageTaken(14, 2), 12); assert.equal(damageTaken(16, 11), 9); assert.equal(damageTaken(1, 50), 1); assert.equal(damageTaken(0, 5), 0);
pass('armour: no armour full, leather 86%, mail+tower ~half, never below 1 (0 stays 0)');

assert.equal(shieldBlock(null), 0.35); assert.equal(shieldBlock(0.6), 0.6); assert.equal(shieldBlock(1), 0.9);
pass('block: no shield 35%, wooden 60%, tower capped 90%');

const s = gearStats({ weapon: 'steel_sword', body: 'peak_mail', shield: 'iron_shield' });
assert.equal(s.atk, 8); assert.equal(s.def, 9); assert.equal(s.block, 0.8); assert.equal(s.lifesteal, false);
const d = gearStats({ weapon: 'corrupt_blade', body: 'frost_cloak' });
assert.ok(d.lifesteal && d.frostResist); assert.equal(d.block, null);
assert.deepEqual(gearStats({ weapon: 'no_such_item' }).atk, 0);
pass('gearStats sums ATK/DEF, takes the shield block, flags lifesteal/resists, ignores unknown ids');

assert.equal(lifestealHeal(26, true), 5); assert.equal(lifestealHeal(26, false), 0); assert.equal(lifestealHeal(2, true), 1);
pass('lifesteal heals 20% of damage dealt (at least 1), only with the flag');

{
  const m = gearStats({ weapon: 'hodge_masterwork', trinket: 'hen_feather' }), q = gearStats({ weapon: 'quiet_knife' }), none = gearStats({});
  assert.equal(m.stagger, 0.3); assert.equal(m.quickDodge, 0.5); assert.equal(m.atk, 11); assert.equal(q.firstStrike, 2); assert.equal(q.atk, 9);
  assert.equal(none.stagger, 0); assert.equal(none.quickDodge, 1); assert.equal(none.firstStrike, 1);
  pass('legendaries: the Masterwork staggers (30%), the Feather halves the dodge cooldown, the Quiet Knife doubles the first cut; nothing equipped = no effect');
}
// CHARMS-SPEC: a worn charm works; one in the bag does nothing
{
  const { Inventory } = await import('./Inventory.js');
  const { rollLoot } = await import('./Interactables.js');
  const { RECOVERY } = await import('../constants/standards.js');
  const mem = { _d: {}, read(k) { return this._d[k] ?? null; }, write(k, v) { this._d[k] = v; } };
  const inv = new Inventory({ storage: mem, slot: 'charm-test' }); const base = inv.attr('cha');
  inv.add('pearl_circlet'); assert.equal(inv.attr('cha'), base, 'owning the circlet adds nothing');
  inv.equip('pearl_circlet'); assert.equal(inv.attr('cha'), base + 2, 'wearing it adds +2 CHA'); assert.equal(inv.baseAttr('cha'), base);
  inv.add('skyiron_charm'); inv.equip('skyiron_charm'); assert.equal(inv.attr('luck'), 1); assert.equal(inv.attr('cha'), base, 'one trinket slot: the charm replaced the circlet');
  const table = { drops: [{ nothing: true, weight: 1 }, { gold: [1, 1], weight: 1 }] };
  const seq = (xs) => { let i = 0; return () => xs[i++ % xs.length]; };
  assert.deepEqual(rollLoot(table, seq([0.1, 0.9])), [], 'no luck: nothing is nothing');
  assert.deepEqual(rollLoot(table, seq([0.1, 0.9]), 1), [{ gold: 1 }], 'luck 1: a nothing rolls again');
  assert.deepEqual(recoveryRule(RECOVERY, false), { floor: RECOVERY.FLOOR, delay: RECOVERY.DELAY_MS });
  assert.deepEqual(recoveryRule(RECOVERY, true), { floor: 1, delay: RECOVERY.WARM_DELAY_MS }, 'the Hearth-Blessed Charm mends to full, sooner');
  assert.equal(gearStats({ trinket: 'blessed_charm' }).purityAura, true); assert.equal(gearStats({}).purityAura, false);
  pass('charms: the circlet adds CHA only when worn, luck re-rolls a nothing, the blessed charm mends to full');
}

console.log(`\nALL ${n} CHECKS PASSED ✅`);
