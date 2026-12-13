// =============================================================================
// SYSTEM: Gear (written once; docs/GEAR-SPEC.md §3). Turns equipped items' effects into the numbers combat uses.
// Pure: no Phaser. The scene asks it for the swing damage, the damage taken, the shield's block, lifesteal.
// =============================================================================
import { item } from '../data/items/index.js';

export const GEAR = Object.freeze({
  BASE_ATK: 3,          // the wooden sword: today's tuned damage
  ATK_STEP: 0.1,        // +10% damage per point of ATK above it
  MIN_MULT: 0.7,        // bare fists never drop below this
  DEF_K: 8,             // armour curve: taken = hit x 100 / (100 + DEF x K)
  NO_SHIELD_BLOCK: 0.35,
  BLOCK_CAP: 0.9,
  LIFESTEAL: 0.2,       // fraction of damage dealt healed per landed hit
});

// sum the equipped items' effects (slot -> item id map)
export function gearStats(equipment = {}) {
  const s = { atk: 0, def: 0, block: null, lifesteal: false, frostResist: false, fireResist: false, stagger: 0, quickDodge: 1, firstStrike: 1, purityAura: false };
  for (const [slot, id] of Object.entries(equipment)) {
    if (!id) continue; let it; try { it = item(id); } catch (_) { continue; } if (!it) continue;
    for (const e of it.effects || []) {
      if (e.atk) s.atk += e.atk; if (e.def) s.def += e.def;
      if (slot === 'shield' && e.block != null) s.block = e.block;
      if (e.stagger) s.stagger = Math.max(s.stagger, e.stagger); if (e.quickDodge) s.quickDodge = Math.min(s.quickDodge, e.quickDodge); if (e.firstStrike) s.firstStrike = Math.max(s.firstStrike, e.firstStrike);
      if (e.lifesteal) s.lifesteal = true; if (e.frostResist) s.frostResist = true; if (e.fireResist) s.fireResist = true; if (e.purityAura) s.purityAura = true;
    }
  }
  return s;
}
export function attackDamage(base, atk) {
  return Math.max(1, Math.round(base * Math.max(GEAR.MIN_MULT, 1 + (atk - GEAR.BASE_ATK) * GEAR.ATK_STEP)));
}
export function damageTaken(hit, def) {
  if (hit <= 0) return 0;
  return Math.max(1, Math.round(hit * 100 / (100 + Math.max(0, def) * GEAR.DEF_K)));
}
export function shieldBlock(block) { return block == null ? GEAR.NO_SHIELD_BLOCK : Math.min(GEAR.BLOCK_CAP, Math.max(0, block)); }
// the mend out of a fight: the floor it climbs to and how long the calm must last (the Hearth-Blessed Charm warms both)
export function recoveryRule(R, warm) { return warm ? { floor: R.WARM_FLOOR, delay: R.WARM_DELAY_MS } : { floor: R.FLOOR, delay: R.DELAY_MS }; }
export function lifestealHeal(dealt, has) { return has ? Math.max(1, Math.round(dealt * GEAR.LIFESTEAL)) : 0; }
