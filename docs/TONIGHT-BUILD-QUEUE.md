# TONIGHT BUILD QUEUE — first 30–60 min release-ready (2026-12-11)

Van: "queue up a huge build for the whole game and let's try get the first 30–60 mins of playthrough ready for
tonight at least." This is the working queue, in order. The DONE-DEFINITION runtime checklist still applies to
every item; each batch gets verified live, gated, then committed and pushed.

## A. Assets I can make myself (derived from licence-clean art, or drawn in code; no licence risk)
Method for each: one transform applied identically to every layer or frame, so outfits and animation stay in
sync (BUILD-RULES A6). Ranked by how much the opening needs it.

| # | Asset | How | Status |
|---|---|---|---|
| 1 | **Dodge roll** | live-composite tumble: snapshot the dressed player, tuck to a ball, 90° steps | **DONE** (this session) |
| 2 | **Heavy build** | `build_fat_body.py`: torso widened per frame across body + clothes | **DONE** (Bazy) |
| 3 | **Emote bubbles** (... ♪ ! ? heart z) | drawn from ASCII masks at boot | **DONE**, on chats and strolls |
| 4 | **Tool-work poses** (hammer, hoe, axe, broom) | attack-sheet frames + a tool prop layer cut from Eliza objects, pinned to the hand | next |
| 5 | **Carry pose** (the M2 hen) | the `lpc-carry` frames recoloured to the Eliza palette with the same per-frame rule | next |
| 6 | **Sit and sleep** (tavern benches, beds) | lower-body crop + seat offset; sleep = lying frame from the down-idle rotated 90° | queued |
| 7 | **Heavy-build variants for more shirts** | add the shirt to `build_fat_body.py` LAYERS | 1 line each |
| 8 | **Footstep dust, splash, leaf rustle** | particle puffs (the fx_speck system) | queued |
| 9 | **Quest markers** (a bobbing ! / ? over givers) | gold '!' = a quest to offer, '?' = the person a paused quest waits on; drawn from masks | **DONE** (2026-12-12) |
| 10 | **Item icons** for the ~29 items with no picture | crops from the Eliza objects sheets | queued |
| — | Boss sprites, the lighthouse, hero landmarks | built from our own art (edit/composite/draw) | Van 2026-12-12: no paid art for now |

## B. The opening, played as a skeptical player (THE-SLICE step 7 / ROADMAP 0.3)
Order of play: title → character → intro → Mara's cottage (M1) → Henrietta (M2) → the village → M3 → the
boarded cave (M4) → the festival (M5) → the time skip (M6) → the adult return (M7) → GH1–GH4 and the orchard den.
For each beat: play it with real input, note what looks or feels off, fix it, re-play.

Snags found and fixed so far:
- Dialogue box sat mid-screen over the speakers on big windows → bottom-centre.
- M1 note said Mara is "calling from downstairs" in a one-floor cottage → fixed.
- Villagers stood frozen (1 of 22 walked) → strolls, break errands, work motions, chat nods (10 of 14 walk).

## C. Then (the whole-game queue, after the opening is solid)
1. World expansion W0: incremental region streaming (kills the crossing freeze), POI kit, discovery map.
2. W1: Greenhollow Wilds with the first puzzles and moral-fork road events (WORLD-EXPANSION-PLAN.md).
3. ROADMAP Phase 1 cohesion quick-wins, then Phase 2 region build-out.
Van's 6 world-expansion decisions unblock C.1–C.2.
