# HEART PIECES — rewards for the thorough player (QUEUE 15, slice 1)

Locked design this implements: MASTER-DESIGN ("heart containers (max HP) from bosses + heart pieces hidden in the
world"; "growth comes from FINDING"), WORLD-BIBLE per-region SECRETS (a heart piece in the drowned ruin, behind a
boulder, on a sea-stack, in the frozen heart), DEPTH-AND-EXCITEMENT ("heart pieces ... hidden to reward the thorough
player"). Reference: Zelda's Pieces of Heart — four make a heart, a flourish and a count on every find, a total you can
check. Stardew's equivalent is the stardrop (permanent energy).

## Behaviour
- **Where:** 8 pieces in v1, one in each free exploration cache outside Greenhollow that the world already places and the
  gates already prove reachable. A cache gives its gold AND its piece. List: `src/data/hearts.js`.
  The Marsh drowned islet, the Peaks quarry, the Belt fish cache, the Foothill cache, Saltbreak's underside, the
  Stonereach mine, the Vault cache, the Hollow cache.
- **Value:** four pieces = one heart = +20 max HP (a heart is 20 HP on the HUD). Only WHOLE hearts count, as in Zelda:
  pieces 1-3 show progress, the 4th grows the heart. 8 pieces = 2 hearts (100 -> 140 max HP).
- **Find:** the secret sting, the item-get flourish, and a banner: "A piece of heart! (2 of 4)". The 4th: "Your heart
  grows stronger!" with a full heal and the new heart on the HUD at once.
- **Count:** the Gear & Stats tab (on the HP line) and the Journal tab show "Heart pieces: 3 of 8", so the player knows there's more to find.
- **Map:** a small red heart on the world map where each FOUND piece was (a cache inside a town or dungeon shows at
  the door you walk in by). Unfound pieces never show (Zelda's map shows what you've done, not what's left).
- **Persistence:** the found piece ids live in the inventory save (`heartPieces`). A cache can only be opened once
  (object permanence), so a piece can't be found twice. Old saves load with none found.
- **Children:** caches outside Greenhollow are out of a child's reach (I32), so no child rule is needed.

## Not in slice 1 (DEFERRED, with triggers)
- **Boss heart containers** (+1 heart per boss) wait for the boss difficulty pass (QUEUE 9), so HP and boss damage get
  balanced together.
- **The pieces WORLD-BIBLE places on new ground** (the sea-stack via grapple, behind the Peaks boulder via strength)
  arrive with the region rebuilds (WORLD-SCALE phase 2); they bring the total to 12 or more.
- **A world-map tick** for each found cache arrives with the progress page (QUEUE 15, slice 2).

## Tests
Unit: Inventory maxHp counts whole hearts only; the found pieces round-trip through save. Runtime T38: a real E on a
cache adds the piece and shows the banner; the 4th piece raises max HP and the HUD heart count; a reload keeps it; the
same cache gives nothing twice.
