# WORLD EXPANSION PLAN — open, explorable wilds between the towns

**Ask (Van, 2026-12-11):** "more open explorable space between villages and towns, more exploring, and a larger,
more intricate map." This plan slots into ROADMAP Phase 2 (world build-out) and is gated like everything else
(BUILD-RULES, DONE-DEFINITION). It is a PLAN for Van's review. Nothing here is built yet.

## 1. Where we are (measured 2026-12-11)
- The world canvas is **640 × 640 tiles** (20 × 20 chunks). Designed regions cover **~29,000 tiles ≈ 7%** of it:
  Greenhollow 52×40, Marsh 40×34, Peaks 60×60, plus two thin route strips (Belt, Foothill) and three empty
  greyboxes (Coast, Emberwood, Spire).
- Everything between them is the procedural **belt**: grass plus a seeded tree/bush scatter. It fills the gaps
  but there is nothing to find, so the world reads as towns joined by corridors.
- Engine limit to fix first: crossing a region edge rebuilds every nearby region in one frame (140–450 ms
  freeze; DEFERRED "incremental region streaming"). A bigger world means more crossings, so this goes first.

## 2. The target (genre reference: Zelda ALttP/Minish overworld density, Stardew's off-path secrets, Sea of Stars' landmarks)
1. **WILDS between every pair of neighbouring settlements**: a designed zone, not scatter. Road, off-road
   pockets, a landmark, secrets.
2. **A density standard**, the "never walk 30 s without something to notice" rule:
   - **Minor POI** (forage patch, lore stone, small chest, critter nest, viewpoint) every **~15–20 tiles** off the road.
   - **Mid POI** (camp, ruin, shrine, cave mouth, a traveller with a micro-quest, fishing spot) every **~40 tiles**.
   - **Major POI** (hamlet, dungeon, waystone, boss lair) **1–2 per wild zone**.
3. **Walk-time bands:** settlement to neighbouring settlement takes **2–4 min** on the road at walk speed (today
   it's about 30–60 s). Off-road detours add the exploring.
4. **Landmarks you can see from far off** (the Spire, a broken tower, a giant tree, a lighthouse), so players
   steer by sight, not the map.
5. **Metroidvania layering:** each wild zone has 1–3 pockets you can see early but only reach with a later tool
   (grapple, hookshot, firefrost), so backtracking pays off. This reuses the existing gate system.
6. **Things that make it feel alive:** wandering travellers and merchants on the roads, animals, weather,
   day/night ambience, small random events (a cart broken down, bandits, a lost child). All of it reuses
   NpcLife, combat and dialogue as DATA.

## 2b. Paths, puzzles and choices (Van, 2026-12-11: "paths and puzzles, think Pokemon or early Zelda, lots of options to get story-changing stats like helping or being naughty")
**Paths: the world is a web, not a corridor (Pokémon routes / ALttP overworld).**
- Every wild zone has **a main road plus 2–3 side paths**: a forest trail, a cliff ledge, a stream-side track.
  Side paths loop back to the road (no dead ends without a reward) and hide the secrets.
- **One-way shortcuts** (ledges you hop down, a gate you unbar from the far side) that open as you explore, so
  the map folds into itself and gets faster to cross (Dark Souls / Zelda shortcut logic).
- **Route signposts and trail markers** keep the web readable; the discovery map draws paths as you walk them.

**Puzzles: small, readable, tool-driven (Zelda Minish/ALttP, Pokémon HM obstacles).**
A PUZZLE KIT (data templates, like the POI kit), each type reused across the world:
| Type | Reference | Uses |
|---|---|---|
| Push-block / boulder | Zelda, Pokémon Strength | open a path, block a stream, reveal a cave |
| Cuttable / burnable / freezable obstacles | Pokémon Cut, Zelda | bush (sword), brambles (fire), water (firefrost bridge) |
| Switch + gate / pressure plates | Zelda dungeons | timed run, weighted with a block or a hen (the CARRY verb) |
| Stepping-stone / lily-pad order | Zelda, Stardew | river crossings, a lore riddle gives the order |
| Light beams / lantern brazier | Zelda | lantern tool (`tool_lantern`) lights braziers in order |
| Grapple / hookshot anchors | Zelda | the tool gates, turned into small traversal puzzles |
| Environmental riddles | early Zelda's "secret rock" | a lore stone hints where to dig or cut |
Rule: every puzzle teaches its idea once in a safe spot, then remixes it (Zelda's teach → test → twist).

**Choices: lots of chances to change the story-stats (helping or being naughty).**
The Karma + deed engine already drives NPC reactions, prices, purity and endings. The wilds give it far more
inputs. Every mid POI and road event offers at least one **moral fork** that records a deed:
- help the stranded carter / rob the cart · return the lost purse / keep it · free the trapped fox / sell its pelt
- tell the truth to the bandits / lie to protect the farmer · share your food at the camp / steal from the pack
- kick the chicken (`chicken_kicked`) is the template: small, funny, and REMEMBERED.
Rules (into BUILD-RULES when built):
- Each choice uses a canonical deed id (CLAUDE.md HARD RULE 5).
- Each choice has a VISIBLE consequence later: an NPC line, a price, a door that opens or shuts, an epilogue card.
- Naughty is never only punished. It opens its own content (a thieves' fence, a bandit camp that trusts you,
  a darker shrine), so both playstyles are fun.
- A density target: **≥ 3 moral forks per wild zone**, and the verify cohesion gate checks every new deed has at
  least one reader (no dead deeds; the 2026-06 cohesion audit rule).

## 3. How we build it (tools)
- **Authoring: Tiled** (free map editor; its output is our data, no licence strings) for the HAND layer: roads,
  cliffs, water, POI placements, tool-gated pockets. A converter (`scripts/tiled_to_region.mjs`) turns a Tiled
  JSON map into our region data, so content stays DATA and every existing gate runs on it.
- **Generation for the FILL layer:** a seeded biome painter for ground variety, tree and undergrowth density by
  noise, and decal scatter, run inside the hand-drawn shape. Human-designed structure, generated texture.
- **A POI kit** (data templates): `camp`, `ruin`, `shrine`, `forage`, `lorestone`, `cave_mouth`, `viewpoint`,
  `traveller`, `waystone`. Each has art, collision, an interaction, a save flag and a map icon. One kit for
  every wild zone (BUILD-RULES: write once, place as data).

## 4. Gates (so it stays good as it grows)
- **POI-density gate:** from every walkable wild tile, the nearest minor POI is ≤ 20 tiles and the nearest mid POI ≤ 45.
- **Walk-time gate:** shortest road path between neighbouring settlements falls in the 2–4 min band.
- **No-blank-ground gate:** BUILD-RULES E1, extended to all wild zones.
- **Reachability:** every POI reachable with the tools available at its intended point (navGates).
- **Perf gate:** a scripted walk across every zone has no frame over 50 ms (needs the streaming fix).
- **Eyes-on:** a skeptical-player pass per zone (CLAUDE.md RULE 2) plus Van's 5-minute walk.

## 5. Phases (each ends in something Van can walk)
| Phase | What | Size | Depends |
|---|---|---|---|
| **W0 Foundations** | Incremental region streaming (no crossing freeze) · POI kit (5 types first) · Tiled converter · discovery map (fog of war, POI icons, % explored) · the new gates | L | — |
| **W1 Greenhollow Wilds: the proof** | The ring around the village: the North road to Foothill and the West wood to the Marsh edge. ~2× today's walking area. 1 landmark, 2 mid POIs per side, forage plus lore, one tool-gated pocket, travellers on the road. This is the "45 min opening" neighbourhood, so it lifts the first impression directly. | L | W0 |
| **W2 Roll-out per road** | The same template for GH → Coast, GH → Emberwood and Peaks → Spire as each region is built (ROADMAP 2.1–2.4). Each wild zone shares its region's mood and art. | L per road | W1 sign-off |
| **W3 Secrets and collectibles** | A lore-page set, shrine blessings, rare forage feeding crafting, hidden chests behind tool gates (completion %). | M | W1 |
| **W1 also includes** | The PUZZLE KIT's first 3 types (push-block, cut/burn obstacle, switch-gate) and the first 3–5 moral-fork road events in Greenhollow Wilds, each wired to a deed with a later payoff. | (in W1) | W0 |
| **W4 World events** | Road encounters, weather states, a travelling merchant loop, night-only spawns. | M | W1 |

## 6. Decisions for Van (batched)
1. **Scale:** 2–4 min between neighbouring towns on the road, or bigger (5–8 min, Breath-of-the-Wild-lite)?
2. **Danger off-road:** are the wilds combat zones (enemies off the road, safe on it), or mostly peaceful exploring?
3. **Fast travel timing:** waystones from the first visit, or earned later (the world bible says "earned/bought later")?
4. **Tiled as the authoring tool:** OK to add it to the pipeline? (Free; only its JSON output enters the repo.)
5. **Tone of the naughty path:** mischief-level (pranks, petty theft) in the wilds, or allow real villainy (bandit alliance, betrayal) with its own content line?
6. **Art budget for landmarks:** free LPC-only (some landmarks become compositions of existing pieces), or
   commission 3–5 hero landmarks (tower, giant tree, lighthouse) as the one paid art spend?

### 6a. Decided (Claude, under Van's 2026-12-11 delegation: "use your best judgement for now and keep building")
Each is reversible; Van can overrule any of them and the plan adjusts.
1. **Scale: 2–4 min between neighbouring towns.** Density beats distance (the ALttP/Minish reference); a small,
   packed world is finishable and testable. Distances can grow later by inserting wild chunks between towns.
2. **Danger: graded by distance from the road.** The road and town outskirts are safe; the wilds hold enemies
   that grow tougher the further you stray; landmark POIs may hold a set fight. The child arc stays enemy-free.
3. **Fast travel: earned.** Waystones attune on first visit (so the network fills in as you explore) but only
   become usable once the player earns the waystone charm early in Act 2 — matches the world bible.
4. **Tiled: yes in principle**, JSON output only in the repo. Installing it is a download on Van's machine, so
   until Van installs it the wild chunks stay authored as data in `src/data/` (same output shape, so nothing is
   lost when Tiled arrives).
5. **Naughty path: graduated.** Mischief (pranks, petty theft, freeing animals) through childhood and the early
   wilds; real villainy (bandit alliance, betrayal) only as an adult, as its own content line that feeds the
   existing dark-ending deeds (e.g. `T-lean`). No new karma axes.
6. **Landmark art: free LPC/CC0 plus pieces drawn in code**, composed from the library. A paid commission is a
   spending decision. **Van, 2026-12-12: no paid art for now** — use the assets we have, edited, or create new
   ones ourselves (scripted edits of the licence-clean library + pieces drawn in code).

## 7. Recommended first step
**W0 + W1 together, scoped to the north and west of Greenhollow.** It removes the streaming freeze (a bug today),
proves the POI kit, the converter and the gates, and makes the opening 45 minutes feel like a world rather
than a village in a box. Everything after it is the same template repeated.
