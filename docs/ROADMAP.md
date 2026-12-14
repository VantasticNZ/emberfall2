# ROADMAP — the sequenced full-steam plan to a complete game

> The single ordered backlog Claude Code marches, **charter-in-hand** (`DECISION-CHARTER.md`): build to spec,
> self-authorise every MAY-decision, surface only MUST-decisions, gate every item (both verifies green +
> pixel/runtime-truth + no-fake), commit + push per item. Sequenced so each phase **unblocks the most** next.
> Living doc — re-order as items land; spec each system just-in-time before building it.
> *(Supersedes the June-3 scaffold roadmap; the robustness discipline now lives in `BUILD-METHOD.md` + the charter §4.)*
>
> **Legend:** **MAY** = Claude Code decides + builds alone (charter §3). **VAN** = a MUST-surface decision (batch
> them — see the end). **ART** = needs art that doesn't exist → flag, don't fake. **Size:** S (≤1 session) ·
> M (a few) · L (a system, multi-session). **Gate** = the harness/quality proof for "done".

---

## ★★ THE PLAN TO 1.0 (current, 2026-12-13; Van: "make sure you have a high level plan")
Where we are: the story (M1 to M20, three endings) plays end to end in the live world and the runtime suite
proves it (24 tests, 106 checks). What is missing is size, grip and finish. Seven milestones, in build order.
Each ends with Van playing it; the loop (`BUILD-LOOP.md`) works the queue items listed under each.

| # | Milestone | Done when | Queue / doc | State |
|---|---|---|---|---|
| 1 | **Routes that feel like a journey** (world phase 1) | the West Belt is a real route (DONE), area changes do not freeze (DONE, steps 1-2), edges slide not snag (DONE), the Belt has adult monsters and a safe rest spot (DONE) | BUILD-LOOP 11, WORLD-SCALE-SPEC | built; Van to play |
| 2 | **A first hour that grips** | a flash-forward opening, mystery threads in the first 10 min, region music + monster tension layer, the first-hour audit through the first fight with no confusing step | 12, 13, 10 | built: cold open (now in your picked look), mystery threads, music + danger layer, the burning night and the return as cutscenes, first-hour audits; Van to play |
| 3 | **The spokes** (world phase 2) | Foothill Pass, East Road, South Downs built to the route anatomy; the Peaks/Spire/Coast/Emberwood moved out per the layout; a WORLD-FOOTPRINT gate | 11, WORLD-LAYOUT-MASTER section 6 | planned |
| 4 | **Fights worth having, rewards worth chasing** | 2-3 enemy behaviours per region, bosses with phases and a fair difficulty pass, ember shards (heart upgrades), charms, a progress page | 14, 15, 9 | mostly built: boss phases, enemy drops, heart pieces, charms, the Journal; the difficulty pass waits on Van playing the bosses |
| 5 | **The pockets + a bigger Marsh** (world phase 3) | Greenhollow Wood, Eastmeadow, Brookside, Old Barrows (cemetery) built; the Marsh grown to 80 x 96 | WORLD-LAYOUT-MASTER | planned |
| 6 | **A world that remembers and lives** | deed echoes (villager lines, prices, notices), NPC daily routines, weather, then the ring links (world phase 4) | 16, 17, 11 | mostly built: echoes (coin, hearth, orchard, theft, rent), weather, daily routines, reputation per place; ring links wait on 3 and 5 |
| 7 | **Professional finish + release candidate** | animated title, settings (volume, rebinding, text speed), accessibility pass, save robustness, performance budget held, credits; a full clean playthrough by Van | 18, QUALITY-BIBLE index | started: settings saved, three save slots, cutscene runner; accessibility, performance budget, RC playthrough to do |
| after | **Wealth and Legacy** (the deep optional layer, Phase 3 below) | spec reviewed by Van, then built | Phase 3 below | parked until 1.0 |

### Time to 1.0 (estimate, 2026-12-14; re-estimate at each milestone)
Pace last 7 days: ~170 commits, about one queue item (spec, build, test, eyes-on) per 1-3 hours of loop time.
Remaining: M2 finish (~1 wk: reputation DONE 2026-12-14 (slices 1-2), day/night, distinct villagers, Greenhollow spacing), M3 spokes (~1.5-2 wk),
M4 fights/rewards (~1 wk), M5 pockets + bigger Marsh (~1.5-2 wk), M6 living world (~1 wk, part done), M7 finish + RC
(~1-1.5 wk). Total **about 7-9 weeks of steady loop work**, if Van plays each milestone within a few days. Biggest
risks: art gaps we must draw ourselves (no paid art), Van's decisions (Greenhollow size, heart containers, voices),
and anything Van's play-tests send back. Content scale ("bigger, more people and quests") is inside M3/M5/M6.

### Van's wishlist, 2026-12-13 (mapped onto the milestones; nothing here is dropped)
| Wish (Van's words, short) | Where it lands | State / first step |
|---|---|---|
| "a mix of costs and benefits to all paths, all moralities" | 2 (Greenhollow), then every region in 3-6 | BUILT for the whole game: `CHOICE-WEIGHT-SPEC.md`; 132/132 choices pay and cost; standing moves prices at Pem, the forges, Pell, Hesk and Saltbreak's market (which favours smugglers); the CHOICE-WEIGHT gate covers every quest file. The fence is BUILT (`FENCE-SPEC.md`: Honest Rolo, T26). Dialogue reads standing: BUILT (`STANDING-TALK-SPEC.md`, T28: 10 people + 5 places, warm/cold) |
| "the jokes and tricks and funny stuff still in" | standing rule | BUILT: `src/data/jokes.js` + the JOKES-PRESENT gate (25 gags); cameos CAM1-7, GAG1, EDG1-2 still in the quest data |
| "Fable-esque chores to earn money" | 4 | BUILT 2026-12-13 (`CHORES-SPEC.md`): a timing-bar work game (`WorkGame.js`) at Hodge's anvil, the chopping block and the brook; streak pay 0.5x-2.0x, an hour per shift, the employer's verdict; T27. Next: the delivery round (Pem), a work spot per region (Marsh peat, Peaks ore, Saltbreak nets) |
| "epic items actually worth (or needing) to get" | 4 | BUILT 2026-12-13 (`GEAR-SPEC.md`): gear stats now reach combat (they were display-only), and three legendaries, one per road, given by a person once earned: Hodge's Masterwork (honest work: staggers), Henrietta's Feather (kindness: half dodge cooldown), the Quiet Knife (crime: double first cut); T29-T31. Next: one legendary per later region, a boss counter, the progress page |
| "custom NPCs, items, clothing; haircuts, accessories, armour, weapons" | 4 (gear you can see) and 7 (the wardrobe) | ART: HAVE a large ElizaWy LPC part library (hair, clothes, hats, armour layers) already in the char pipeline. BUILT 2026-12-13: Snips the barber (11 cuts + bald x 8 colours, live preview, WARDROBE-SPEC), Bobbin the tailor (12 shirt x 8 trouser colours, same chair UI), the four body armours drawn while worn, and you grow up as the child you picked. Next: hats/helmets, a look per weapon and per shield; more hand-built NPC looks |
| "pets / companions" | 6 | Spec first (follow, fetch, a small combat help, a reaction to your deeds). ART: audit the LPC animal sets before any gap list |
| "voices (ElevenLabs or similar), in stages" | 7 (DECISION for Van) | Stage 1: a few key lines (the oracle's voice, the cold open). Needs: the tool's licence for commercial game use read first, and the cost decision (Van said no paid for now) |
| "a few cutscenes, done well" | 2/7 | We have the pieces (the cold open's camera + letterbox, the solve camera-pan). Next: a small reusable cutscene runner (camera moves, actor walks, lines, fades) as data, then the burning night (M6) and the return (M7) as the first two |

Rules for the order: never start a milestone's world-building while the one before it has a known freeze or
soft-lock; filler items (16, 17, 18) run between big items when a big item is blocked on Van. Van decisions
stay batched (BUILD-LOOP "Questions for Van") and never block the loop. Each milestone updates this table.

---

## THE CRITICAL PATH (June plan, kept for history; superseded by THE PLAN TO 1.0 above)
1. **Slice sign-off** — combat-feel → audio/polish → the 30-min playthrough (Phase 0). *Makes the GH slice a
   complete, shippable demo — the "the game is real" milestone.*
2. **Cohesion quick-wins** — Wisp · purity-independent choices · the mid-game branch · Ashbearer condition
   (Phase 1). *Small, mostly MAY, locks the design coherence the charter just committed to.*
3. **World build-out** — Emberwood/Thornwell town · Saltbreak polish · Spire endgame wiring (Phase 2).
   *Makes M1–M20 playable end-to-end in the live world.*
4. **Wealth-and-Legacy system** (Phase 3) — the deep optional layer, spec-first.

Art gaps (Phase 4) + Van decisions are **batched** and run in parallel — none block the critical path except
the two flagged inside it (combat dodge-roll visual; Spire boss art).

---

## PROGRESS LOG — Act 2 "played, not narrated" pass (2026-12-12)
The main quests from M8 on had been NARRATED (one conversation that told you what happened, sometimes from a sign
or a greybox square that simply granted the tool + shard). Each is now PLAYED in the live world:
- **M8–M10 (Ashen Marsh)** — Yssa -> Hagga; the **Sunken Shrine** is a real two-room dungeon (bones -> lantern,
  sconces -> water-stair, the Drowned Guardian fight, Shard I); Hagga gives Hagga's Truth (the permanent choice).
- **M11–M12 (Sundered Peaks)** — the Stonewright gives M11, the Miner puts the dispute in person; **Cinder Keep**
  is a real two-room dungeon (grapple off a fallen guardian, grapple the wall, the Keep Sentinel fight, the
  records vault reads your M10 choice, Shard II). The gate sign that handed out the grapple + shard is gone.
- **Engine (write-once, data-driven):** a quest's `boss: {node, enemy, tool, claim}` runs the real fight for any
  dungeon; `startOnEnter`; quest-gated doors (`gate: {quest, step | done}`); tracker 'Next' follows what you just
  finished; out-of-combat regen; save-position guards.
- **M13–M14 (Tidewreck Coast)** — the Harbourmaster speaks first; the **Drowned Vault** is a real two-room dungeon
  (reliquary -> hookshot, cross the flooded nave, the Tideward fight, Shard III) — the greybox grant square is gone.
- **M15–M16 (Emberwood)** — quests loaded; Thornwell dressed as the caught settlement (the Settler gives M15);
  **Ember Hollow** is a real two-room dungeon (split altar -> fire/frost, the half-lava river, the Feverheart fight,
  Shard IV + the PERMANENT mercy/seize/take choice) — the greybox grant square is gone.
- **Next:** the Spire (M17–M20, item 2.3) — load the quest set, the same dungeon pattern, the ending UI.
- **Boss art (no paid art, edited from the library):** the Keep Sentinel is an LPC-plate great-helm composite;
  the Tideward a sea-recoloured big_worm. The Drowned Guardian is still the man-eater-flower stand-in.

---

## PHASE 0 — SLICE COMPLETION (THE-SLICE steps 5–7; the sign-off gate)
*The GH vertical slice (M1–M7 childhood → adult GH1–GH4) is built + cohesion-wired; these three close it.*

- ~~**0.1 Combat-feel — the first fight**~~ **DONE** (2026-06-18). The GH3 orchard-den is now a LIVE arena
  (`gh_orchard_den` interior + combat): cutting in during GH3 spawns the orchard-teeth (3 chargers); the feel
  loop — **telegraph → hit → dodge → block → kill** — runs on the already-built/tuned EnemyController +
  PlayerCombat. Clearing the den re-opens the GH3 mercy/cull fork (the cleared→fork handshake). Gated by
  **verify:runtime T16** (10 assertions on real input: arena+spawn, telegraph, J→damage+hitstop, SPACE dodge
  i-frames + window, C block-reduce, lethal-J KILL at the harder freeze tier, full clear, fork re-open).
  **Still open: the dodge-ROLL visual is ART** (logic works; currently a procedural duck-squash — flagged GAP),
  and **Van play-judges the FEEL** (HARD RULE 9 — telegraph readability, hitstop/knockback weight, dodge/block
  responsiveness, the death beat). The feel-constants are [TUNE]-tagged in `src/constants/standards.js`.
- **0.2 Audio / polish** (THE-SLICE step 6). Region music beds + ambient + sfx actually play; interior audio
  beds (hooks pending). **The current `mus_*` beds are licence-UNVERIFIED placeholders** (shipping at LOCAL
  scope; HARD-FAIL at SHIP) → **fetch licence-clean (CC0/OGA) beds + ledger** before sign-off. Day/night clock
  wiring is a smaller polish item here. *Depends:* none. *MAY* (wiring, sfx) · the bed FETCH is MAY (free,
  licence-vet) — **VAN only if a bed must be commissioned**. *Size M.* *Gate:* verify (asset-licence + the
  no-unverified-at-ship gate goes green) + eyes/ears-on.
- **0.3 The 30-minute playthrough → VAN SIGN-OFF → slice FROZEN** (THE-SLICE step 7). The skeptical-player pass
  on Van's exact load path; fix every snag found; hand to Van. *Depends:* 0.1 + 0.2. *VAN* (the sign-off is his).
  *Size S–M.* *Gate:* the `DONE-DEFINITION.md` runtime checklist, eyes-on, zero known snags.

---

## PHASE 1 — COHESION BUILD-OUT (charter §2.7–§2.10 — the locked intents)
*Small, high cohesion-per-effort; mostly MAY; the charter already decided the design.*

- **1.1 WISP returns** (§2.7). Place a grown Wisp in the GH adult hub; `greetByDeed` reads a shared childhood
  deed (`cave_lore`/`dared_friend`/hen) — the Tam/Ada pattern just shipped. *Depends:* none — **build-ready.**
  *MAY.* *Size S.* *Gate:* `cohesion-wire.test.js` asserts Wisp placed + reads the deed.
- **1.2 PURITY-independent choices** (§2.8). Author purity-only forks across existing + new content so
  **pure-but-cruel / corrupt-but-kind** are genuinely reachable (kill the ~91% morality co-move). Each new fork:
  *does it move purity on its own axis?* *Depends:* none (the `greetByPurity` engine + purity gates exist).
  *MAY* (authoring forks in-voice on the established axis). *Size M* (spread across content). *Gate:* a data
  test — N choices move purity without morality; a runtime check that a pure-low-morality state is reachable +
  read differently.
- **1.3 The MID-GAME BRANCH gates real content** (§2.9). Earmark one mid-game choice (a region fork) that
  **unlocks/locks an actual quest or area**, not just karma — so branching isn't only the 3 endgame decisions.
  Candidate: a Peaks/Coast faction fork opening a quest the other side locks. *Depends:* the host region built.
  *MAY* to pick + wire **from the existing factions** (it's build-craft on locked quests); *VAN* only if it
  needs a NEW area/quest not on the roadmap. *Size M.* *Gate:* data test — the fork unlocks X + locks Y;
  runtime that the gated content is reachable on one branch, not the other.
- **1.4 ASHBEARER 2nd condition** (§2.10). Gate the secret ending on `cave_lore` **+ a rarer condition**.
  *Proposed:* `stone_refused` (PH5 — keep the hard true world; thematically exact). *Depends:* none.
  *VAN confirms the condition* (MUST), then *MAY* wire. *Size S.* *Gate:* spire.test — Ashbearer offered only
  with both deeds, not `cave_lore` alone.

---

## PHASE 2 — WORLD BUILD-OUT (the remaining regions live end-to-end)
*Make the full M1–M20 playable in the built world. Same proven dress-the-greybox pattern as Saltbreak.*

- **2.1 EMBERWOOD / Thornwell town** (greybox → built). Dress `vil_thornwell` from the locked spec (the
  fire/frost-split caught settlement) via the frozen griddedSettlement/door pattern: terrain, buildings, cast
  per the role palette, shop, M15/M16 + SE-quest givers live (load the Emberwood quest-set into the runtime
  engine, like the Coast). *Depends:* the Emberwood spec (M15/M16 data complete). *MAY* (placement/cast/dialogue
  from spec) · *VAN* only for layout decisions the spec genuinely leaves open (per the Saltbreak audit pattern —
  audit it first). *Size L.* *Gate:* a Saltbreak-style runtime test (loads non-greybox, building enter/exit,
  shop, M15 reachable) + eyes-on feel for Van.
- **2.2 SALTBREAK polish** (first-pass built; close the flagged items). (a) **lighthouse building = ART gap**
  (flag); (b) the **open-ocean water band** (`prop_seawater` exists — lay it with collision/nav care); (c)
  **density + storm-coast mood** (more dressing/weather — eyes-on for Van); (d) **M14 + ST quest givers** placed
  (only M13 wired). *Depends:* 1-pass Saltbreak (done). *MAY* (b/d + density) · *ART* (a lighthouse) · *VAN*
  (feel sign-off). *Size M.* *Gate:* extend the Saltbreak runtime test (water nav-blocks; M14/ST givers fire).
- **2.3 SPIRE endgame wiring** (M17–M20). The quest/ending logic is complete + tested; make it **live-reachable**:
  load the Spire quest-set into the runtime engine, place M17's beat, wire the **ending-UI** (the 5-ending
  choice screen + epilogue cards). *Depends:* all regions' tools/shards reachable. *MAY* (engine load, M20
  ending-UI from the existing data) · **the M19 final-boss (Warden) is ART** (flag) · *VAN* (the finale feel).
  *Size M–L.* *Gate:* runtime — M17 reachable with 4 shards; M20 offers only the reachable endings; epilogue
  cards fire per deeds.
- **2.4 Remaining greybox towns + landmark entrances.** Stonereach/Cribbins/Cragfoot inline conversion (gate
  #19 seamless-overworld) + overworld entrances for the landmark/dungeon nodes (High Pass, Lighthouse, Drowned
  Vault, Caught, Weeping, Ember Hollow). **Cribbins Cove is UNSPECIFIED** (audit) → *VAN* to spec or drop.
  *Depends:* the regions built. *MAY* (inline conversion of spec'd towns) · *VAN* (Cribbins design). *Size L.*
  *Gate:* designed-vs-built + seamless-overworld gates go green; navGate + perf.

---

## PHASE 3 — THE WEALTH-AND-LEGACY SYSTEM (charter §2.11 — a major system, its own track)
*Spec-FIRST (full-expectation spec → Van ~2-min review → build). Gold becomes "care for the world", Fable-style.*

- **3.1 Spec the system** (`SPEC-WEALTH-LEGACY.md`). Decompose: property ownership + income loop; the
  world-betterment purchases (settle debts · rebuild a settlement · fund the god's recovery) tied to
  morality/purity/Flame; the grind curve (earnable-but-hard, a deliberate focus-shift, **flowing not hopeless**);
  the reward shape (legacy/world-state changes); the non-wealth path still completes. *Depends:* the economy
  audit (done). *VAN reviews the spec* (MUST, per BUILD-METHOD RULE 1). *Size S (the spec).*
- **3.2 Property ownership + income** (the deed schema ships in-slice; build the loop). Purchase UI · rent/income
  accrual · furnish/rename. *Depends:* 3.1. *MAY* (build to the approved spec). *Size M.* *Gate:* runtime — buy a
  property, income accrues, the world-state flag sets.
- **3.3 World-betterment purchases.** The themed sinks — pay off a settlement's debt, fund a rebuild, fund the
  recovery — each setting a visible world-state change + a karma/purity/Flame tie. *Depends:* 3.2 + the regions
  built (a thing to rebuild). *MAY* (content on the approved system) · *VAN* (which world-changes are canonical).
  *Size M–L.* *Gate:* runtime — a purchase changes a visible world-state + the right karma/Flame read.
- **3.4 Economy REBALANCE for the focus-shift.** Re-curve so the epic purchases are a real grind reachable by
  the income-compound path, the early/mid curve still flows, and the **5–12g→200g** seam smooths into the new
  income loop (supersedes the old Act-3 dead-excess flag). *Depends:* 3.2–3.3. *MAY* (values on the approved
  curve) · *VAN* (the target grind length / "how hard is hard"). *Size M.* *Gate:* a data test — the curve has
  no cliff + the epic tier is reachable-but-hard (a modelled affordability check); economy gates green.

---

## PHASE 4 — ART GAPS (flag, DON'T fake — batch as commission / hand-edit decisions for Van)
*All currently held at a graceful stopgap or omitted; none faked. Each = a VAN call: commission, free-fetch, or accept the stopgap.*

| Art gap | Where it bites | Current state (no-fake) | Decision for Van |
|---|---|---|---|
| **Lighthouse building** | Saltbreak (ST3, the point) | omitted; Holden in-town stand-in | commission/fetch a top-down lighthouse, or accept omitted |
| **Boss sprites** (Drowned Guardian · Keep Sentinel · Tideward · Feverheart · **Warden**) | the named region/finale bosses | grant-at-entrance / generic monster stand-in | commission LPC humanoid bosses (the Warden gates the M19 finale feel) |
| ~~**Dodge-ROLL animation**~~ | combat-feel (0.1) | **DONE 2026-12-11**: a live-composite tumble (works for every outfit/weapon) | Van eye-judges the feel |
| **Carry-pose style-match** | M2 hen carry | frames acquired (`asset-library/2d/lpc-carry`), not integrated | match/recolour to the ElizaWy rig + child variant (needs Van's eye) |
| ~~**Fat body**~~ (Bazy) | the Bazy NPC | **DONE 2026-12-11**: `scripts/build_fat_body.py` derives a heavy build per frame | — |
| **Proper child art** (kids) | the GH kids | scaled-down adults | fetch/commission ElizaWy child layers + a `child` variant |
| **Music beds** | every region (0.2) | licence-UNVERIFIED placeholders | free-fetch licence-clean beds + ledger (mostly MAY), commission only if needed |

---

## PHASE 5 — INFRA / POLISH RESIDUALS (parallelisable; mostly MAY)
- **Verb dispatcher — COLLECT/CARRY registry** (HIT already generalised). *Trigger:* the first new pick-up/carry
  target outside M2 → build the target→verb registry. *MAY.* *Size M.*
- **Guard-confront ladder** (chase → knock-out → lock-up, past "flee"). *Depends:* combat (0.1). *MAY.* *Size M.*
- **Day/night cycle** — advance the TimeOfDay clock live + NPC schedules. *MAY* (system) — small. *Size S–M.*
- **Pem cross-region clue trail** (SG2) — place the four `pem_clue_*` graffiti + Pem's hidden reveal. *Depends:*
  the regions built. *MAY.* *Size M.*
- **Cast variety** (clothing/hat/apron STYLES) — recolours done; new shapes need a forge fetch (ART). *Size S* (fetch).
- The **runtime-assertion harness is BUILT** (the gate-truth layer); residual flakes are hardened as they bite.

---

## BATCHED VAN-DECISIONS (resolve these together to unblock the most)
1. **Slice sign-off** (0.3) — the 30-min playthrough is his to bless.
2. **Ashbearer 2nd condition** (1.4) — confirm `stone_refused` (or pick from the alternatives).
3. **Cribbins Cove** (2.4) — spec it (cast/layout/role) or drop it (it's currently unspecified).
4. **Wealth-and-Legacy spec** (3.1) — the ~2-min spec review; + the "how hard is hard" grind target (3.4) +
   which world-changes are canonical (3.3).
5. **The mid-game branch** (1.3) — confirm the chosen faction fork is fine, or name a different content gate.

## BATCHED ART-GAP DECISIONS (commission vs free-fetch vs accept-stopgap)
Lighthouse · the 5 boss sprites (esp. the **Warden** for the finale) · dodge-roll · carry-pose style-match ·
fat body · child art · music beds. (Music + carry-pose are mostly free-fetch/integration = MAY; the rest are
true commission/hand-edit calls.) See Phase 4 for each gap's current no-fake stopgap.
**DECIDED (Van, 2026-12-12): no commissions for now.** Every gap above is built from our own library (edited /
composited by script) or drawn in code; a gap that genuinely can't be made that way stays at its stopgap and is flagged.

---

### Bottom line
The **critical path is Phase 0 → 1 → 2 → 3**: finish the slice to sign-off, lock the cohesion intents, build the
remaining regions live (Emberwood town, Saltbreak polish, Spire wiring), then the Wealth-and-Legacy system —
with art gaps and Van-decisions **batched** so they never stall the build. Everything inside a phase is
**MAY-build to spec** except the explicitly-marked VAN/ART items; Claude Code can march this full-steam,
gating each item and surfacing only the batched decisions in its session reports.
