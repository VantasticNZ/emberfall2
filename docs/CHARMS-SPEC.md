# CHARMS — slice 1 (QUEUE 15 "charms that change play")

**Reference:** Hollow Knight charms (one worn thing changes how you play), Zelda's rings (Oracle games), Stardew's
rings (luck, magnetism). We keep it simple: ONE trinket slot (already in the Gear tab); you choose which charm to wear.

## What slice 1 does
The three charms already in the world carry effects that nothing read (GEAR-SPEC §4, BUILD-RULES I37). They get real
consumers, and their text says exactly what they do:

| Charm | Where | Effect (now real) | How the player feels it |
|---|---|---|---|
| Pearl Circlet (`cha: 2`) | ST2 reward | +2 Charisma while worn | cheaper prices / better sell prices (Economy), and the greyed CHA options in dialogue open up (Social) |
| Sky-Iron Charm (`luck: 1`) | SP4 reward, Peaks shop | Luck 1 | a pot or grass tuft that rolls "nothing" rolls again (once per luck point): fewer empty cuts |
| Hearth-Blessed Charm (`purityAura`) | Marsh shop, pure only | The hearth's warmth | out of a fight you mend all the way to full, and start mending sooner (the usual mend stops at half: RECOVERY.FLOOR) |
| Henrietta's Feather (`quickDodge`) | legendary (already real) | dodge recovers twice as fast | (unchanged; its text now shows in the Items tab too) |

- **Text:** the Items tab line for a trinket lists its effect in words ("CHA +2", "luck +1: fewer empty pots",
  "mend to full out of a fight", "dodge recovers 2x"). The trinket shows under WORN / HELD as before.
- **Rules:** effects apply only while EQUIPPED (owning a charm does nothing). Gear stats stay pure (`src/systems/Gear.js`,
  `Inventory.attr`, `rollLoot`), unit-tested; the runtime test equips each with real keys.
- **Persistence:** nothing new: the equipped slot already saves.

## Not in slice 1 (DEFERRED)
- More charms that change play (a magnet charm for coins, a lantern charm, a thief's charm with a karma cost), placed as
  route secrets: with WORLD-SCALE phase 2 (new ground to hide them on).
- More than one charm slot (Hollow Knight's notches): only once there are enough charms for the choice to matter.
