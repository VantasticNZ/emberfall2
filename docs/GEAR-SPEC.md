# GEAR THAT COUNTS — then legendaries worth chasing (HARD RULE 12)

Status: BUILT (2026-12-13): gear counts in combat (§1-§4) and the first three legendaries (§5). Van: "make sure some epic items actually worth (or needing) to get."

## 1. The audit (what was wrong)
Every weapon, armour and shield is sold with stats (the menu shows ATK / DEF), but **none reached combat**:
- the player's swing always dealt `COMBAT.ATTACK_DAMAGE` (12), whatever was in hand (wooden sword = steel sword = maul);
- armour DEF never reduced a hit;
- a shield's `block` never set the block (every block negated a flat 35%; `setShieldBlock` was never called);
- `lifesteal`, `frostResist`, `fireResist`, `luck`, `cha`, `purityAura` are read nowhere.
So buying gear did nothing, and an "epic item" would have done nothing too. That is a no-false-green failure (the menu
promised what the game did not do).

## 2. Reference (RULE 3)
Zelda: a better sword visibly kills in fewer hits; better tunics take less damage. Fable: weapon damage and armour are
felt within one fight. The player must FEEL the upgrade: a steel sword should kill a wolf in fewer swings than wood.

## 3. The rules (write-once: `src/systems/Gear.js`, pure, unit-tested)
- **Attack:** damage = 12 x (1 + (ATK - 3) x 0.1), never below 0.7x. The wooden sword (ATK 3) keeps today's 12, so the
  tuned first fights are unchanged; steel (8) 18; tideglass (13) 24; crag maul (14) 25; corrupt blade (15) 26.
  Bare fists (ATK 0) 8.
- **Armour:** damage taken = hit x 100 / (100 + DEF x 8), at least 1. Leather (2) takes 86%; peak mail + iron shield
  (9) takes 58%; peak mail + tower shield (11) 53%.
- **Block:** a raised shield negates its `block` fraction of a frontal hit (wooden 60%, iron 80%, tower 90% cap);
  no shield 35% (unchanged). Parry is unchanged.
- **Lifesteal** (the Bloodbound Blade): each landed hit heals 20% of the damage dealt (the dark road's sustain).
- Recomputed whenever equipment changes (equip/unequip/sell) and on load.

## 4. Not yet (logged in DEFERRED.md)
`frostResist` / `fireResist` need the cold and fire hazards (Peaks / Emberwood, milestone 4); `luck`, `cha`,
`purityAura` need their consumers (loot rolls, haggling, karma-aura) — BUILT 2026-12-14, docs/CHARMS-SPEC.md. Until then the item text must not over-promise.

## 5. Legendaries (BUILT 2026-12-13: the first three)
Data: `src/data/legendaries.js` (giver, how it is earned, the giver's words). Never sold (value 0: no shop buys them).
Given once, when you next talk to the giver after earning it (save `systems.legends`); a gold LEGENDARY ledger line + the
secret sting. One per road, each changing HOW you fight:

| Item | Road | Earned | Effect |
|---|---|---|---|
| Hodge's Masterwork (sword, ATK 11) | honest work | five "great" shifts at Hodge's anvil (CHORES) | 30% of landed hits stagger the foe |
| Henrietta's Feather (trinket) | kindness | caught Henrietta gently as a child (M2) and Ada's standing >= 2, then come back grown | dodge cooldown halved |
| The Quiet Knife (blade, ATK 9) | crime | dealt with Honest Rolo on five different days (the FENCE) | the first cut on an unhurt foe deals double |

Engine change (minimal, flagged): `EnemyController.playerAttack` takes an optional `dmgFor(e, dmg)` for per-foe damage.
Tests: Gear unit (6); runtime T30 (gifts with real E, once only, nothing when unearned), T31 (each effect in a real fight).
Next legendaries (logged): one per later region, tied to its biggest choice (the Marsh, the Peaks, the Coast, Emberwood).
