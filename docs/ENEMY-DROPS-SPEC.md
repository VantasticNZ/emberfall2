# ENEMY DROPS (QUEUE 14 rest, 2026-12-14) — a kill gives you something, never a farm

> **STATUS 2026-12-14: BUILT** (loot.js region tables + MONSTER_LOOT/TOUGH_ROLLS, OverworldScene._monsterDrop on every non-boss kill, the banner names items and merges like drops). Tests: src/data/loot.test.js (3), runtime T50 (real J kills), T16 unchanged 10/10.

**Why:** monsters drop nothing; a fight's only reward is the path it clears. (PLAN TO 1.0 milestone 4, "fights worth
having".) **Reference:** Zelda: most kills drop a little (rupees, a heart), tougher foes drop more, and you see it land.
Stardew: a monster drops its region's material, which feeds things you already do (selling, the smith).

## Rules
- **Every non-boss kill rolls its region's monster table** (data, `src/data/loot.js`, the same weighted tables and
  `rollLoot` as bushes/crates, luck included):
  - Meadow (the Belt, the orchard den): coins 2-5 mostly, now and then bread or a Minor Healing Draught.
  - Ashen Marsh: coins 3-6, Bog Iron (sells well in the Marsh), Lantern Oil, a draught.
  - Sundered Peaks: coins 4-8, Iron Ore (Hodge's helper job takes it), a draught.
- **Tougher foes roll twice** (brute, shielded, caster). A swarm rolls once when the last of it falls.
- **Bosses drop nothing here**: their reward is the quest's (unchanged).
- **Seen:** the item-get sparkle at the body and a banner with item NAMES ("Found: 4 coins, Bog Iron"), never ids.
  An empty roll shows nothing (no "Nothing of use." after a kill).
- **No farming:** placed monsters stay dead for good (SaveManager.killed); drops come only from those. Killing every
  placed outdoor monster yields about 55 coins over the whole game (unit test: under 150), small next to quest rewards.
- A full pack: the existing "Your pack is full!" banner; nothing is duplicated.

## Fix carried with it
- `_grantLootFeedback` names items by their item name, for bushes, crates and drawers too.

## Tests
- Unit (loot drops): each region table rolls only real items; tough foes roll twice; a 10,000-kill simulation keeps the
  mean coins per kill inside its band; the whole placed bestiary yields under 150 coins on average.
- Runtime T50: kill a Marsh monster with real swings; gold or a Marsh item arrives and the banner uses names.

## Deferred (logged)
- Rare charms from monsters, and crafting from drops: need new trinket designs and a crafting bench (DEFERRED).
