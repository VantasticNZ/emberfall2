# WORLD-SCALE SPEC — a bigger world with real routes between the towns

Status: APPROVED in direction by Van 2026-12-13 ("yes to bigger map"); the three open choices decided on the recommended options (section 13). Phase 1 in progress.
Van, 2026-12-13: "yes to bigger map ... paths between should look like ... a couple routes, some puzzles a bit like
Zelda or Pokemon games, some secrets and puzzles and blocks, false trails, tempting things you can see but can't
always access just yet." The full map (every area + walkway) is `WORLD-LAYOUT-MASTER.md`. Builds on `RPG-FEEL-STANDARD.md` (the 6 pillars) and `src/data/gating.js` (the tool spine).

## 1. The problem today (measured)
- Player run speed is 255 px/s, about 8 tiles a second (adult; walk 150 px/s).
- Greenhollow to the Marsh is the West Belt: 10 tiles wide, about **1 second** of running.
- The Coast and Emberwood **touch** Greenhollow directly: **0 seconds**. The Foothill to the Peaks is 10 tiles.
- So the world has towns but no journeys. Nothing sits between places, and nothing makes coming back pay off.

## 2. Reference check (what the genre does, and what we take)
| Reference | What it does | What we take |
|---|---|---|
| Zelda: Link's Awakening / A Link to the Past | Screen-sized rooms each with one idea; push-blocks, switches, cracked walls; items reopen old areas; secret caves under bushes and rocks | One idea per stretch; tool-keyed reopenings; secrets under things |
| Pokemon routes | A route is a corridor with branches; one-way ledges you hop down (a shortcut back, never a way in); cut-trees; items visible behind obstacles; trainers as set encounters | One-way ledges as shortcuts; visible-but-blocked items; set encounters, not random battles |
| Stardew Valley | Calm travel; shortcuts unlock over time; the walk becomes a pleasure | Each route gets faster on every visit (shortcuts), so backtracking is never a chore |

## 3. Scale targets
| Measure | Target |
|---|---|
| Path length of a town-to-town route | 90 to 140 tiles of walkable path (winding, not a straight line) |
| First trip, with puzzles + secrets + fights | 3 to 6 minutes |
| Running it again once it is known | 35 to 50 seconds |
| With its shortcut opened | 20 to 30 seconds |
| Fast travel | Between rest spots you have found (towns + one per route), from any rest spot or town waystone |
| Empty stretch | Never more than 24 tiles without something (Pillar 5: a POI, tease, secret, NPC/creature or landmark) |

Room exists: the world is 640 x 640 tiles and the overworld uses about 140 x 180 of it. It grows west, north and south
freely. East is boxed in by the interior rooms at x 14080 (about 64 tiles of room); those interiors can move (data only).

## 4. Anatomy: what EVERY route has (the checklist a verify gate enforces)
1. **Two lanes.** A main road (safe, longer) and an alternate lane (shorter, needs a tool or is riskier). They rejoin.
2. **One or two puzzles** from the puzzle kit (section 5), each using what the player has at that point in the story.
3. **Two or more secrets.** Something hidden that rewards looking: a cache under a bush, a cave behind a waterfall,
   a gap in a hedge, a bench with a note.
4. **One false trail.** A promising side path that dead-ends. It must pay a little (a coin, a joke, a view, a lore
   note), so exploring never feels punished.
5. **Two or more teases** (Pillar 2). Seen but not reachable yet: a chest across a gorge, a lit window up a cliff, an
   island in a pond. Each says what opens it on inspect ("a grapple anchor on the far rim") and pays off later.
6. **A midpoint rest spot.** A campfire or wayshrine: save, heal, and a fast-travel point once found.
7. **A landmark seen from both ends** (Pillar 4), so the player always knows which way the next town lies.
8. **A one-way shortcut.** Opened from the far side on the first trip (a ledge you hop down, a gate you unbar), so
   every return trip is shorter.
9. **Set encounters (adult only).** Visible monsters in sensible spots, never random battles. Two to four per route.
10. **A reason to come back** (Pillar 3). At least one spot that a LATER tool opens.

## 5. The puzzle kit (write-once systems; each puzzle is DATA)
| Piece | How it plays | Uses | Art |
|---|---|---|---|
| Push-block | Walk into a boulder for half a second, it slides one tile; blocked by solids | Block a current, fill a hole, hold a plate | HAVE `rock_boulder.png` |
| Pressure plate | Stand on it or park a block on it; it opens a linked gate while held (or for good) | Gates, bridges | GAP: draw (2 frames: up/down) |
| Lever / bar | Press E; toggles a linked gate; some only from one side (the shortcut) | Shortcuts, gates | GAP: draw (2 frames) |
| One-way ledge | Hop down, cannot climb up (Pokemon) | Shortcuts home | GAP: draw a ledge lip on the cliff set |
| Brambles | Cut with the sword (already the cut verb) | Hidden paths, secrets | GAP: draw a darker bramble tile |
| Dark mouth | Needs the lantern | Caves, secrets | HAVE (boarded cave look) |
| Gorge + anchor | Needs the grapple / hookshot | Teases, lanes | HAVE bridges; anchor post GAP (small) |
| Frozen path / ice | Needs firefrost | Late reopenings | HAVE frost tint (Thornwell) |
| Statue facing | Rotate statues to face a point; a door opens | One per region, a "thinking" puzzle | HAVE statues pack (vet the intake copy) |
| Torches | Light all torches in order with the lantern | Dark areas | GAP: torch/brazier (draw or vet LPC ruins intake) |

**Puzzle rules:** never soft-lock (leaving and re-entering an area resets an unsolved puzzle, as Zelda does); every
puzzle shows its parts in view at once; the first use of each piece is taught in a safe spot; solved stays solved.
**Engine:** this is one NEW write-once system, `Puzzle` (pieces + links + solved state), reading puzzle DATA per
region. Flagged here as the engine change, minimal and shared by every route.

## 6. The routes (sketch; exact layouts drawn with the level-layout skill at build time)
| Route | From to | Lanes | Puzzle | Secrets | Tease (pays off with) | False trail | Shortcut |
|---|---|---|---|---|---|---|---|
| West Belt (rebuilt) | Greenhollow to Marsh | Dry ridge / bog boardwalk | Push-block over a sinkhole | Cache in a hollow log; hedge gap to a fishing spot | Pond island chest (hookshot, existing tease) | Old mill track to a collapsed bridge (a view + note) | Ledge down from the ridge |
| Foothill Pass (longer) | Greenhollow to Peaks | Switchback road / cliff climb | Plate + block opens the toll gate | Shrine behind a waterfall; miner's stash | Ledge cave above the road (grapple) | Goat track to a lookout | Unbar the toll gate from the top |
| East Road (new) | Greenhollow to Coast | Farmland lanes / cliff path | Lever pair (open one, close the other) | Scarecrow with a key; buried bottle | Lighthouse balcony (hookshot) | Orchard maze dead end (a pie) | Ledge down to the beach |
| South Downs (new) | Greenhollow to Emberwood | Old forest road / stream bed | Statue facing at a ring of stones | Hollow tree den; lantern-only grotto | Glinting tree-top nest (grapple) | Woodcutter's path to an empty camp (a story clue) | Fallen log bridge kicked down |
| Spire Road (exists, extend) | Peaks to Spire | Story-gated | Torch order (lantern) | Frozen alcove (firefrost) | Spire window (endgame) | — | — |
| Ring link (optional, later) | Marsh to Emberwood | Bog edge / cave | Dark navigation | Witch's cache | — | — | Makes the world a ring, not a star |

## 7. States + persistence
- Saved per id: puzzle solved, gate open, lever state, shortcut opened, secret found, rest spot found, tease collected.
- Unsolved puzzles reset on leaving the area; solved never reset.
- Old saves: anyone standing where a region moved is placed at the nearest town spawn; quest progress is untouched.

## 8. Feel, visuals, audio
- Each route has a mood (ridge wind, farmland birds, forest hush, mountain gusts) using our existing ambient audio.
- Gate colour language from RPG-FEEL Pillar 1, so a blocked lane says which tool opens it at a glance.
- A soft chime when a secret is found and a short "door grind" when a puzzle opens something out of view, with the
  camera pan to it (Zelda's solve-and-show).
- The childhood leash (I32) is unchanged: the child never sees these routes.

## 9. Edge cases
- Dash or dodge across a puzzle (the swept dodge already stops at solids; blocks are solids).
- A block pushed into a corner: leave and return to reset it.
- Fast travel only to found rest spots; never into a gated area out of story order.
- Quest sites that move with their regions keep their region-local tiles (they move automatically).
- Streaming: a bigger world means more regions. The deferred "incremental region streaming" (DEFERRED: full rebuild
  freezes 140 to 450 ms) becomes necessary; it is part of phase 1.

## 10. What changes in code and checks
- `worldmap.js`: region origins spread apart; route regions added and lengthened. Quest data unchanged.
- New `Puzzle` system + puzzle data per route. `gating.js` gains the new teases.
- New verify gate ROUTE-ANATOMY: every route has 2 lanes, at least 1 puzzle, 2 secrets, 1 false trail, 2 teases,
  a rest spot, a shortcut, and no 24-tile empty stretch.
- Runtime tests per route: walk it end to end with real keys; solve its puzzle; open its shortcut; confirm the
  tease cannot be reached without its tool.
- designed-vs-built and the world map doc updated to the new layout.

## 11. Assets (HAVE vs GAP)
HAVE: boulder, wood/rope/draw bridges (eliza structure), statues pack (intake copy to vet), chests, fences, logs,
cliffs, water, frost tint, ambient audio. GAP (we draw them, no paid art): pressure plate, lever, one-way ledge lip,
bramble wall, grapple anchor post, torch/brazier (or vet the LPC cavern-ruins intake first).

## 12. Build order
1. **Phase 1 (the template):** the Puzzle system + incremental streaming + the West Belt rebuilt to this anatomy.
   Van plays it and judges the feel before anything else is built.
2. **Phase 2:** Foothill Pass, East Road, South Downs, built to the approved template; regions spread apart.
3. **Phase 3:** the Spire Road extension, fast travel polish, the optional ring link.

## 13. Decisions (decided 2026-12-13 by Claude on the recommended options; Van can override any of them)
1. **Fights on routes:** visible monsters you can see and avoid, 2 to 4 per route. No random encounters.
2. **Shape:** Greenhollow stays the hub with four routes; the Marsh-Emberwood ring link comes in phase 3.
3. **Bomb tool:** not now. No cracked-wall puzzles depend on it; if a bomb is added later, cracked walls become a
   Pillar 3 reopening across the routes already built.
