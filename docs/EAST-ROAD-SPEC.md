# EAST ROAD + THE COAST MOVED OUT (world phase 2, spoke 1)

> STATUS 2026-12-14: **SLICE 1 BUILT** (the road, the Coast moved, the gate at the road's end; runtime T56), and item 4 the Coast's look (sand, a bay and the sea strip, the beached wreck with flotsam, a harbour pool with the boat, shore scrub instead of oaks; WORLD_VERSION 5 so old saves standing in the old Coast spot load in Greenhollow). SPEC (loop decision, logged: the recommended order is the East Road first, because the current
> "Coast" is the worst placeholder in the game, a dirt clearing in a pine wood right beside Greenhollow).
> Van reviews this at his next check-in; the build goes ahead meanwhile (BUILD-LOOP: never block on a question).

## Why
WORLD-LAYOUT-MASTER section 3: the East Road is a NEW route at tile (340, 296), 64 x 32, between Greenhollow and the
Coast; the Coast belongs at x 404 and grows later. Today the Coast region sits where the road should be, is flagged
greybox, has no props, no sea, no sand and no people (content audit 2026-12-14). Saltbreak (the coastal town) is a
separate enter-scene reached from it and is already dressed.

## Reference (RULE 3)
Pokemon routes 1-3 and Link to the Past's east road out of Kakariko: a short trip with two ways through, a ledge you
hop down on the way home, a thing you can see but not reach yet, a rest point, and the destination announced before
you arrive (the sea and the lighthouse glimpsed at the far end).

## Slice 1 (this build)
1. **Move the Coast** to tile x 404 (rows unchanged for now: y 288, 36 x 28). Everything in it is region-local and
   moves with it: Enter Saltbreak, Enter Cribbins Cove, the Drowned Vault, its quest sites. The grow to 68 x 104 is
   slice 3.
2. **Build the East Road** (key `EastRoad`) at (340, 296), 64 x 32, `route: true`, from the West Belt template:
   - **Two lanes:** the farm lane (main, safe, longer: hedges, a field gate, a haywain) and the river-cliff path
     (shorter, along the gorge rim, one encounter on it). They rejoin by the far bridge.
   - **One puzzle** (kit: push-block, art HAVE): a boulder fallen across the cliff path; push it into the ditch to
     cross. Leaving and returning resets it if unsolved; solved is saved.
   - **Two secrets:** a cache under the milestone (search it), and a fisher's tin behind the reeds below the bridge.
   - **One false trail:** a cart track into the barley that ends at a scarecrow, with a few coins and a joke.
   - **Two teases:** a chest on a ledge across the gorge ("a grapple anchor on the far rim"), and the lighthouse lamp
     seen over the cliffs at the far end (the Coast's landmark; the building itself is an art GAP, the light is not).
   - **Rest spot:** a cold fire pit and a bench at the midpoint; no aggro inside its ring.
   - **Landmark seen from both ends:** a lone windbent pine on the cliff (HAVE tree art, set apart and tinted).
   - **One-way shortcut:** a ledge from the cliff path down to the farm lane, Greenhollow side.
   - **Encounters (adult only):** two or three visible monsters (an adder in the barley, bats under the bridge, a
     watcher on the cliff path). None for the child.
   - **A reason to come back:** the gorge chest (grapple).
3. **Gates:** Greenhollow to the East Road is OPEN for grown-ups (the child is held by the leash). The grapple gate
   moves to the road's far end: it is the Coast's own west-edge gorge, which now meets the road instead of Greenhollow.
4. **Coast dressing, minimum for slice 1:** sand ground, a sea band along its east edge (solid, `prop_seawater`),
   driftwood and the owned wreck/boat props, so it reads as a coast. Full dressing and the cast are slice 2.

## Edge cases
- Old saves standing in the old Coast rectangle now stand on the East Road: if that spot is solid, the load snaps to
  the road's west trailhead (never inside a wall).
- Dash across both seams (Greenhollow/road, road/coast): no void, no snag (DONE-DEFINITION containment walk + dash).
- The time-skip return walks up the SOUTH road: unaffected. NPC routines stay in Greenhollow.
- The world map and the debug warp 5 point at the moved Coast.
- Childhood: the child never reaches the road: the childhood leash already holds every Greenhollow edge (runtime T23).

## Persistence
Chests by id, the puzzle's solved flag, the ledge (one-way, nothing to save), the visited flag for the map.

## Audio
The route bed the West Belt uses; the sea bed (`mus_coast`) once on the Coast.

## Tests
- verify: ROUTE-ANATOMY covers the East Road (every claim above exists in data); ENTRANCES two-sided for
  Greenhollow/EastRoad and EastRoad/Coast; designed-vs-built updated.
- Runtime T56: walk from Greenhollow onto the East Road with real keys; the far gorge refuses without the grapple and
  opens with it; Enter Saltbreak is reachable at the Coast's new place; no void either side of both seams.
- Eyes-on: screenshots of both lanes, the rest spot, the teases, the coast edge.

## Slices after this
2. The Coast's cast and dressing (keeper, fisherfolk, a guard; the tide caves). **Partly BUILT 2026-12-14:** the
   lighthouse (in-house art, lit at night) with Holden McGroin moved out of Saltbreak to keep it (ST3 now starts there),
   Wenna the Netmender on the beach, Tidewarden Ossery at the road's mouth (beside it, never in it), Tam the
   Beachcomber by the harbour pool (hints the brook wreck); driftwood. The lighthouse interior and the tide caves
   are BUILT too (slices 2b, 2c). 3. Grow the Coast to 68 x 104.
4. The Foothill Pass and the Peaks/Spire move north. 5. The South Downs and the Emberwood move south.

## Slice 2b: the lighthouse interior (spec 2026-12-14; loop decision, logged: build it, Van reviews after)
**BUILT 2026-12-14:** both floors (lighthouse_f1 oil store, lighthouse_f2 lamp room with a glowing candle table),
the walk-in door at the tower's foot, Holden moved up to the lamp room (ST3 starts there; T21), T56 walks in and
climbs with real keys, fitcheck walks both rooms. Gap: the rooms are square (no round-room art in the library).
Reference: a Zelda/Stardew tower interior: a small ground room you pass through, a stair, the payoff room at the top.
- **Door:** the lighthouse prop becomes a building (`door: 'lighthouse_f1'`), the painted door widened to the door
  standard (>= 24 px opening; the art script draws it 20 x 30), the doorway measured from the art. Walk into it from
  the headland path, as every house.
- **Ground floor `lighthouse_f1`** (9 x 8, stone): the oil store. Oil barrels, crates, a shelf of wicks and glass, a
  coil of rope; the stair up (top-right); the way out (bottom). Nobody here. One small find: a tin of lamp-matches
  on the shelf is NOT a chest (a keeper's stores are not loot: no-farm, no theft bait).
- **Lamp room `lighthouse_f2`** (9 x 7, stone): the lamp in the middle with its warm glow (a furniture `glow`,
  the same flicker as hearths), Holden's chair and table by the window, a narrow bed, the oracle's papers as a
  readable page on the table. **Holden sits here** (moved up from the foot of the tower): ST3 "climb to the
  lighthouse; sit with the keeper" now means exactly that. The stair down (top-left).
- **Edge cases:** the child never reaches the Coast (no child state). Leaving by the stair and the door returns to
  the doorstep. Night: the lamp glows outside regardless of whether you are inside.
- **Tests:** runtime T21 finds Holden on `lighthouse_f2` (ST3 startable); T56 walks up into the door and climbs the
  stair with real keys. verify: interiors pass the room rules (doors on the wall, reachable, no blocked stair).
- **Assets:** HAVE: room kit (floor/walls/windows), barrels, crates, shelves, table, chair, bed, candle, sign. GAP:
  none (the lamp is the glow + the candle).

## Slice 2c: the tide caves (ST2), spec 2026-12-14 (loop decision, logged: build it, Van reviews after)
**BUILT 2026-12-14:** cave_tide with both flats on the tide clock, the four ring posts, the coin chest and the hoard
(ST2 now ends inside); the cave mouth on the cliff path is a real door; T57 plays it with real keys (9 checks); T21
finds ST2 in the cave. Gaps: no hookshot pose or held sprite (the line flies from the hero's hand height); the
Drowned Vault's own crossing is still told in its quest line (it could use rings: DEFERRED).
**Why:** ST2 "Tide-Cave Treasures" is a paragraph of narration at a cave mouth on the Coast's cliff path. Its design
(QUESTS-SIDE-FLESH T2, MASTER-MAP) is tide-timed hookshot puzzles. The Coast's people already set it up (Wenna: "a
black throat in the reef ... only breathes at the lowest ebb").
**Reference (RULE 3):** Zelda's hookshot targets (a visible target you fire at; you are pulled to it; only targets
work); Link's Awakening / Minish Cap timed hazards (a readable rhythm, a warning before the danger, a fair reset).
**Two small engine additions, both data-driven (flagged, minimal):**
1. **Tide water** (`R.tide = { rects:[{x,y,w,h, back:{tx,ty}}], ebbMs, floodMs, warnMs }`): the tiles are dry
   (dark wet rock, faint water) at EBB and flooded (full water, solid) at FLOOD. The cycle runs off the clock, so it
   is the same every visit. Before a flood, WARN: the water swells in and a surge sounds. If the flood comes while
   you stand in it, the sea carries you back to that flat's dry bank (no damage; a line says so). Never indoors
   elsewhere; never in an overworld region (for now).
2. **Hookshot rings** (`R.rings = [{ tx, ty, to:{tx,ty} }]`): a bronze ring on a post at each bank. E at a ring with
   the hookshot: the line flies, clinks, and pulls you across to the paired ring (about 0.4 s, input locked). Without
   it: "A bronze ring is bolted across the channel" + the hint (the hookshot comes from the Drowned Vault). Rings work
   only at the posts (no free aiming); the pull never ends in water or a wall.
**The place:** `tide_caves`, 22 x 14, rock, entered from the cave mouth at the east end of the Coast's cliff path (the
old ST2 site, now a real door; open at any time). Entry shelf -> tide flat A (east, 9 tiles) -> a dry shelf with a
small coin chest (reachable without the hookshot: the tide is taught first) -> ring 1 over the deep channel ->
shelf D -> tide flat B (west, 6 tiles) -> an islet -> ring 2 -> the hoard shelf, where E takes the hoard (ST2's site
moves here; reward unchanged: the pearl circlet + 220 g).
**Timing:** ebb 5 s (warn in its last 1.2 s), flood 3.5 s. Flat A (9 tiles) walks in about 3 s, so a walker who waits
for the water to fall makes it; one who wades in late is carried back.
**Art:** HAVE: rock floor, prop_seawater, prop_cave_open, prop_chest. GAP made in-house: the ring post
(scripts/build_coast_art.py, our pixels in the LPC wood/bronze palette). **Audio:** generated in code
(scripts/gen_tide.mjs): the tide surge and the hookshot clink. Music: the dungeon bed.
**Edge cases:** reload mid-cave (the room rebuilds, the tide resumes from the clock); dash into a flooding flat (the
flood check uses the feet, so you are carried back); the ring pressed mid-flood (allowed: rings stand on dry ground);
the hoard taken (the site goes; the chest stays open). **Persistence:** ST2 done + the coin chest via the existing
quest and chest saves. **Tests:** fitcheck walks the room (the flats count as floor); runtime T57 walks in with real
keys, waits for the ebb, crosses flat A, is carried back by a flood, is refused at a ring without the hookshot, is
pulled across with it, and takes the hoard.
