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
   Beachcomber by the harbour pool (hints the brook wreck); driftwood. Still to do: the tide caves, the lighthouse
   interior. 3. Grow the Coast to 68 x 104.
4. The Foothill Pass and the Peaks/Spire move north. 5. The South Downs and the Emberwood move south.
