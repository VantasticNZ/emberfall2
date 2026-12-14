# EMBERFALL 2 — BUILD RULES (the learned-rules ledger)

**Why this file exists (Van, 2026-12-11):** "make sure rules and learnings are persistent across the game, so we
learn from what we have done and future building is better quality." Every time a report from Van exposes a CLASS
of bug, the lesson becomes a RULE here, and each rule names **what enforces it**: a code path every instance
goes through, a verify gate, or (when neither is possible yet) an eyes-on check. A rule with no enforcer is a wish.

**How to use it:**
- **Before building** anything visual, a room, a region, an NPC or a door, read the section for it.
- **When Van reports a problem**, find the rule it broke. If none covers it, ADD one (with its enforcer) in the
  same commit as the fix. Log the report in `FEEDBACK-LEDGER.md` as usual.
- Rules are **append-mostly**. Change a rule only with a dated note saying why.

Status: **ENFORCED** (code or gate makes violation impossible or a build failure) ·
**CHECKED** (a tool reports it; a person must look) · **MANUAL** (eyes-on only; needs an enforcer).

---

## A. Sprites and art crops

| # | Rule | Enforcer | Status | Learned from |
|---|---|---|---|---|
| A1 | A prop sprite is ONE whole object: cut from its source by **connected opaque component** (or a hand-checked box), never a blind tile-grid crop. No sliced edges, no neighbour fragments. | `scripts/build_furniture_fix.py` pattern; `scripts/audit_prop_crops.py` (edge-carry-on + fragment scan, contact sheet `_tmp/prop_contact.png`) | CHECKED | 2026-12-11 half fireplaces, crate-with-a-bit-of-crate, half pines, half barrels |
| A2 | After ANY new or changed prop PNG: run `node scripts/build_opaque_bounds.mjs` (colliders and depth come from the opaque pixels) and look at the crop audit's red frames. | `collision-matches-visual-mass` gate (needs the bounds) | ENFORCED (bounds) / CHECKED (crop) | 2026-12-11 opaqueBounds covered 15 of 76 props |
| A3 | One art family per scene. LPC/Eliza 32 px only. A Kenney tile upscaled to fit is not LPC. | `docs/STYLE-GUIDE.md`, ASSET-LEDGER | MANUAL | 2026-12-11 Kenney barrel |
| A4 | A multi-part object (forge = hearth + hood + chimney) is composed WHOLE. The sheet's parts are found before shipping half of it. | build script per object | MANUAL | 2026-12-11 "forge missing a top" |

**A6 (characters).** A layered character is checked as a COMPOSITE in all 4 facings before shipping: no layer
pokes out from under another (cross-rig heads especially), and no accessory reads as something else (a grey
beard under brown hair = a mask). Body variants (e.g. `*_fat`) are DERIVED per frame with one shared transform
across every below-the-neck layer, never hand-shifted per layer. Enforcer: eyes-on composite sheet
(`scripts/build_fat_body.py` pattern). Learned: Bazy 2026-12-11.

## B. Collision

| # | Rule | Enforcer | Status | Learned from |
|---|---|---|---|---|
| B1 | Every solid's collider comes from its opaque pixels: compact props full silhouette; TALL props (h > 1.2 w) and buildings a base band (walk behind the top, never stand on the base); trees a trunk band. | `solidBox()` + `collision-matches-visual-mass` gate | ENFORCED | 2026-12-11 standing on the well |
| B2 | NPCs collide with solids AND separate from each other (soft separation; both bodies are non-pushable, so Arcade alone never separates them). | `OverworldScene` npcSolids colliders | ENFORCED | 2026-12-11 NPCs stacked |
| B3 | No NPC spawn or schedule post inside a solid: snapped to the nearest free cell at build and at every phase retarget. | `_unembedNpcs()` + NpcLife.setPhase | ENFORCED | 2026-12-11 villagers inside walls/barrels |
| B4 | Interior furniture collides on its SPRITE footprint (opaque width × a ≤22px base band), not a fixed one tile; a wall-backed piece keeps its whole back-row tile solid. | interiorRegion furniture colliders + interiors body-walk test | ENFORCED | 2026-12-11 "collision that doesn't make sense" |

## C. Doors and transitions

| # | Rule | Enforcer | Status | Learned from |
|---|---|---|---|---|
| C1 | Walk-in fires on the player's FEET against the PAINTED doorway (±2 px), facing in. Never a grid zone. | `doorTriggerAt` + unit tests | ENFORCED | 2026-12-11 doors early/late/off |
| C2 | Coming out, you land with your feet just past the walk-in zone, centred on the door: ONE `landY` used by every return path. | `builtDoor.landY` | ENFORCED | 2026-12-11 "far from doors" |
| C3 | Every building door has a walkable APPROACH from the street: a lane under it, nothing solid on the lane. | `navGates` reachability + eyes-on | CHECKED | 2026-12-11 homestead sealed by hay |
| C4 | Heavy rebuilds happen under black (fade-out, build, fade-in), never mid-walk. Fades are FORCED (a plain fadeOut is ignored while another fade runs). | `_finishAreaSwap` + `door-transition` gate | ENFORCED | 2026-12-11 door lag; mid-fade exit hang |
| C5 | A built room's front exit is an OPENING (wall cut, outside visible), not a door slab. Back-wall doors (stairs) sit IN the wall with their bottom on the wall foot, and count as wall space for hung items. | `_buildExitOpening`, back-wall door placement, roomRules busy spans | ENFORCED | 2026-12-11 "doors in walls don't look right" |

## D. Room layout (interiors)

All enforced by `src/data/roomRules.js` (every room is built through `normalizeRoom`) and the verify `room-rules` gate.

| # | Rule | Status |
|---|---|---|
| D1 | Wall-backed pieces (fireplace, shelf, clock, dresser, cabinet, bookcase, wardrobe, stove) stand on the back-wall row, pulled against the wall in built rooms. | ENFORCED |
| D2 | Hung items (painting, mirror, banner) never overlap a window or a tall wall-backed piece; they slide to the nearest clear span. | ENFORCED |
| D3 | Nothing tall stands in front of a window. | ENFORCED |
| D4 | Every door/stairs touches a wall; no door tile or its approach is blocked. | ENFORCED |
| D5 | (Older gate) furniture never clips side/front walls or another piece; door zones stay clear. | ENFORCED (`furniture-non-collision`) |

## E. World and regions

| # | Rule | Enforcer | Status | Learned from |
|---|---|---|---|---|
| E1 | No visible blank ground: an unbuilt (greybox) region gets the woodland fill on its wall tiles until its art pass. | `_dressGreybox` | ENFORCED | 2026-12-11 "very blank area off to the right" |
| E2 | Region crossings must not freeze. (Open world still rebuilds all regions at once: see DEFERRED "incremental region streaming".) | — | MANUAL (deferred engine item) | 2026-12-11 |
| E7 | A ground tint is a MULTIPLIER over the grass art (avg 70,130,50), never the target colour: check the RESULT is legible ground at midday. | worldmap `BOG_GROUND_MUL` comment + eyes-on | EYES-ON | 2026-12-12 the whole Marsh rendered near-black at noon |

## F. NPC life

| # | Rule | Enforcer | Status | Learned from |
|---|---|---|---|---|
| F1 | Never play a combat animation as a chore. Work = bursts of work beats + breathers, seeded per NPC. | NpcLife `_workBeat` | ENFORCED | 2026-12-11 punching the air |
| F2 | Every timed NPC behaviour is per-NPC seeded + re-rolled per occurrence (nothing in unison). | NpcLife rng | ENFORCED | 2026-06 + 2026-12-11 |
| F3 | Free villagers run pathed errands between real places; posted NPCs (keepers, quest-givers) stay findable. | NpcLife `_startErrand` + `posted` | ENFORCED | 2026-12-11 "need walking paths" |
| F4 | A speed-0 / posted NPC never walks in place: a seek that makes no progress gives up and settles. | NpcLife stuck give-up | ENFORCED (batch 3) | 2026-12-11 tavern keeper stuck |
| F7 | Every named person has their OWN look: no two named NPCs share an identical part-set, and none wears the hero's outfit (same name across areas = the same person, allowed). A 'child' uses clothed child_* parts. | verify `npc-distinct-looks` + KIDS-PROTECTED + L1 | ENFORCED | 2026-12-12 Old Sedge rendered as the player; Hagga/Bett/Pell one sprite (18 clone groups) |

## I. Player guidance and interaction (from the 2026-12-11 opening play-through)

| # | Rule | Enforcer | Learned from |
|---|---|---|---|
| I1 | What you FACE wins: E picks by distance × facing weight, with people slightly preferred over doors and signs. | `Interaction.update` score | E beside Bram entered the forge |
| I2 | No NPC post on a door approach (≥ 1.5 tiles off any doorstep). | data review; gate to add | Bram stood on the forge doorstep |
| I3 | Quest sites stay in the open: no canopy over a site (`QUEST_SITES` in world.js), flee bounds stay out of the tree line, and trees in front of the player go see-through. | `depthBand` filter + `_canopyFade` | coop + saplings hidden under trees |
| I4 | The tracker is never blank while the story has a next step: it shows the next quest and who/where (`hint`). | `_updateWorldHud` next-pointer | lost after M1 |
| I5 | A quest's first beat is PHYSICAL where the text says it is (a purse in the mud, eggs in a nest), not narration triggered by talking to someone else. | quest data + `_buildM2/_buildM3` | M3 purse was narration |
| I6 | Quest text matches the world (one-floor cottages have no "downstairs"; "at the forge" means where he actually stands). | `location-claims` gate + play-through | M1 notes |
| I7 | Starting kit fits the life stage (no iron shield on a fresh child). | play-through | child started with a shield |
| I8 | Dialogue, topics and shop panels anchor to the real screen (bottom-centre / centred), never to a fixed 768×432 corner. | `_anchorDlg`, `_clampPanel` | box over the speakers |
| I9 | A HUD plate sizes to its text (measure after setText); never a fixed width around variable text. | `_updateWorldHud` stats plate | "Midday · Day 1" bled out of the plate |
| I10 | Whoever speaks is THERE: a quest started at a site brings its named speakers beside the player (`_summonSpeakers`); sites and their approaches stay free of solid props (bushes included). | `_childStart`, `depthBand` filter | Tam spoke at the cave from the square; a bush sat in the cave doorway |
| I11 | Conversations happen where the people are. A quest dialogue whose next line belongs to a placed villager who is more than 4 tiles away (or whose node has a `site`) PAUSES: the quest stores the node (`QuestEngine.setResume`, saved), advances a step, and the tracker says "> Talk to <name>" with the objective arrow on them. That villager (or the site's interactable) picks it up. Cutscene lines where the speaker rushes to you are marked `here: true` (they are moved beside you instead). | `_handOff` in `_dlgConfirm` (replaced the M1 wake one-off); `_resumeFor` in `_npcInteract`; `_resumeHost` for tracker + arrow. Eyes-on: GH1 plays Mara > Hodge > Wren on the green > Mara; M7 Villager > Phil > Sela > Hodge > Sela. |
| I12 | A story beat that comes to you (M6 the burning, M7 the return) must ALWAYS come: the auto-start retries while a dialogue, menu, interior or the time-skip card is up, and re-arms on load. A one-shot "if nothing is open in 1.1s" check left the childhood stuck. | `_kickQuest` (retry 700ms); region rebuild re-kicks M6/M7 when available. verify CHILDHOOD-SPINE checks the retry exists. |
| I13 | A quest's places are REAL places. A door the dialogue talks about is a building door (`set: 'qdoor:<to>:key|break'` acts on it: unlock persists as `door_open_<to>`, a break reuses `door_broken_` + the joiner); a sick person is abed IN their home (`abed: true`); a `here` speaker who isn't in the area steps in beside you, on a free spot; a `site` is built by whichever area it lies in. Someone waiting at a door with a paused conversation speaks before the knock menu. | `_runQuestDoor`, `abed` in `_buildRegionNpc`, `_summonName` guests, `_buildResumeSites` bounds test, `_openDoorChoice` resume check. Eyes-on: GH2 Tam > Pip at Maren's door > key opens it > Maren in bed > Edda steps in > fenwort on the west path > Edda > Maren. |
| I14 | Progress is never lost to a closed tab, and a save made indoors loads with its way OUT. Autosave every 20s + on page-hide + the moment a quest completes (GH2's completion vanished on reload; only a few beats saved). The interior return-stack is saved with the game, and an interior with none derives it from the door that leads in (`_deriveAreaStack`) — a save made inside a building used to load with a dead exit (walking out did nothing; climbing a cave floor dropped the indoor camera). | `saveGame` stores `{stack}` in the save's `interior`; create() restores it; `_enterArea('back')` derives if empty. Eyes-on: GH4 save in cave_f2 → reload → climbed f2→f1→meadow. |
| I15 | No NPC is hidden behind a building. Hodge (the smith, a quest giver) stood at 9,23, inside the forge's PICTURE but outside its collider, all day; nothing caught it until his quest marker floated over the roof. Every NPC and every waking schedule post must be visible: no opaque building pixel drawn in front of its torso (going indoors to `sleep` is exempt). | runtime T17 (pixel-accurate scan, now + all waking posts). Hodge moved to the forge front, clear of the doorway. |
| I16 | The tracker's 'Next' follows the story you are in: what the quest you just finished unlocked comes first (saved as `lastDone`), dungeon quests included. | OverworldScene next-quest pointer | ENFORCED | 2026-12-12 finishing M8 in the Marsh pointed you home to GH1 |
| I17 | A boss fight PAUSES its quest; it never closes the dialogue (closing = complete + reward). The next beat (the claim) is a site that is live only once the boss is dead; no quest site is live mid-fight. | OverworldScene `_startBossFight` / `_onBossDefeated` + site `when` | ENFORCED | 2026-12-12 M9 paid the shard the moment the Guardian appeared |
| I18 | A quest that starts where you walk in (`startOnEnter`) re-opens if it is active there with nothing to resume, on entry AND on load (a reload mid-first-line stranded M9). A saved position must be finite and inside the world (a NaN save loaded into no region). | `_questsOnEnter` + SaveManager position guards + scene start guard + SaveManager.test | ENFORCED | 2026-12-12 M9 reload + a NaN autosave |
| I19 | A quest that OPENS mid-way (its giver stands in the town you've already reached) starts on the giver's node, never on a narrated 'travel there' node; and the tracker follows the node ON SCREEN: a node with `step` moves the tracker forward to that step when shown (`_stepToNode`, forward-only, never completes). (M11/M13/M15 opened with '(Climb into the town)' / '(Go down to the harbour)' / '(Follow the green thread in)' and the tracker read step 1 while you stood in town.) | `_stepToNode` in `_renderNode`; eyes-on (tracker vs place) |
| I20 | Removing a stub / loading a partial quest set can leave an `unlocks` pointing at a quest that isn't loaded. Such a target must stay UNRESOLVED — never prefix-match it to another id ('M17' -> 'M1' locked a new game's first quest). Only letter branch-suffixes resolve ('SG7ally' -> 'SG7'). | `QuestEngine._resolve` + unit test (proven to fail on the old code); runtime T2 |
| I21 | A region BUILDER must carry every authored field through (`{ ...c, x, y }`), never rebuild an object from a fixed field list — `griddedSettlement`/`interiorRegion` silently dropped `owner` + `line` from every town chest. | the `ownership-declared` gate reads the BUILT regions, so a dropped field fails it |
| I22 | Anything resolved per-region at BUILD time takes the region it is built FOR as a parameter — `this.region` still points at the region you came FROM while the next one builds (Pem's chest read 'a resident'). | `_buildRegionChest(c, R)` / `_ownerOf(o, R)`; runtime: the prompt names the owner |
| I23 | Every CONSEQUENCE the game hands out (a fine owed, a debt, a grudge) is SAVED the moment it is created — a scene-only field is wiped by a reload while the gain (stolen gold) is already saved = a free exploit. | `_saveLaw()` on every fine change; read back on load; checked live (steal seen -> reload -> 40g still owed) |
| I24 | A runtime test that moves between rooms must move like a PLAYER: interiors spawn you ON the door tile, so a step down walks you back out (the harness 'region flipped' — the game was right). Walk sideways first; wait for the transition lock before the next jump. | T18 walk helper; 3 consecutive green runs before it joins the suite |
| I25 | Content that is DATA is not content the PLAYER has until the running game LOADS it and the world REACHES it. The Spire (M17-M20) was complete + unit-tested data that OverworldScene never loaded, with a greybox marker handing out Shard V; every gate was green and the endgame did not exist. A quest set is done only when (a) the engine loads it, (b) a placed host or place starts it, (c) a runtime test plays it from its trigger. Saves that finished an unlocker before the set existed still open it (QuestEngine replays finished unlocks). | verify MAIN-SPINE-LOADED (every M-quest in the engine's list) + runtime T20 (the Spire from Sela to the ending) + QuestEngine late-load test |
| I26 | A style rule is applied by the BUILDER for every place of that kind, never by a flag on the ones you happened to look at. The exit-opening only fired for template rooms, so eighteen places kept the old door; chests and town dressing were drawn with no collider because only interior furniture went through the solid-footprint rule. Anything drawn that a person would bump into gets a collider from its own pixels, whichever builder draws it. | verify EXITS-ARE-OPENINGS + HOMES-HAVE-WALLS; chest + settlement-dressing colliders in the builders |
| I27 | A LOADED quest is still unreachable if nothing STARTS it. Ten loaded side quests (SG5 SG7 PH3 SP4 ST1 ST2 ST3 ST4 ST8 PH2) had no giver, no place and no trigger; their speakers (Wayne Kerr, Old Crannock) were placed nowhere. Every loaded side/job quest needs a way in: a placed giver (`quest`/`quests`), a `site` on its FIRST line (walk up to it and it begins), or `startOnEnter`. A site names its region by the map KEY (`area: 'Coast'`), since a quest's `region` is a display name ('Tidewreck Coast') that matches no map. | verify LOADED-QUESTS-HAVE-A-WAY-IN; runtime T21 (all 16 start with a real E) |
| I28 | No NPC stands on or beside a door tile. Hugh Jass leaned one tile above the Saltbreak tenement's door, so walking up to talk to him stepped you onto the door and into the house. | verify NPCS-CLEAR-OF-DOORS |
| I29 | An engine hook that takes an optional dependency must actually be GIVEN it. The QuestEngine's day/night gate (requires.phase) was built and unit-tested with a clock, but the game created the engine without one, so every night-only quest stayed locked forever. When a system takes `opts.x`, the scene that builds it passes `x` (or the gate is dead code). | runtime T21 (NIGHT1 opens after dark) |
| I30 | No NPC stands within ~2 tiles (72px) of a building DOORSTEP, and a smith/keeper who belongs AT a spot is a fixture there (speed 0), not an ambler that drifts. Beside a doorway, E picks the door, whatever the actor-preference weight says (the 2026-12-11 weighting patched one approach; Bram ambled back to the forge doorway and the first conversation of the game entered the forge). Hand-built regions' doors come from the art at runtime, so the data gate cannot see them. Also: never type a `//` comment into a one-line object (it cuts the rest of the line: Bram and Bazy lost their bodies; twice this session). | runtime T22 (Greenhollow doorsteps, proven red on the old Bazy spot); verify NPCS-HAVE-A-BODY |

## H. Code habits (bugs that hid in one character)

| # | Rule | Enforcer | Learned from |
|---|---|---|---|
| H1 | A numeric default uses `??`, never `\|\|`: `speed: n.speed ?? 70`. `0 \|\| 70` is 70, so every speed-0 fixture (keeper, Bazy) became a walker that walked in place. | review + NpcLife `_isFree` (speed 0 never wanders) | 2026-12-11 tavern keeper |
| H2 | Anything deferred to a callback (fade complete, timer) carries a TOKEN and drops itself if a later action superseded it. | `_areaTok` in `_enterArea` | 2026-12-11 async exit race |
| H3 | When behaviour becomes async, update the harness to WAIT for the outcome (`waitOut`), never count frames. | `scripts/runtime/tests.mjs` | 2026-12-11 stale door test |
| H4 | A scripted edit that adds a trailing comment must never land mid-line: a `//` placed before other code on the same line silently comments it out (twice on 2026-12-11: Bram's parts, the dialogue body). Put the comment on its own line. | review + live replay | Bram portrait crash; blank dialogue body |
| H5 | Every src/ JS file must parse. Scene files import Phaser, so `npm test` never loads them; a broken scene only showed as a blank browser. | verify SOURCE-PARSES runs `node --check` on every src/ file. |
| H6 | Dialogue text never runs under its choices. Options were drawn at a fixed y, so any line over three rows sat under them (the GH4 acolyte). Text too long for the box is split into PAGES (E = more); choices show only on the last page, laid out BELOW the text. | `_paginate` / `_showDlgPage` in OverworldScene; eyes-on (acolyte 2-page line). |
| H7 | Never append a `// comment` mid-line inside an array/object literal in a scripted edit: it swallows the `,` / `] },` after it (did it twice in one session; the whole game failed to boot). Put the comment AFTER the punctuation. | `source-parses` verify gate + node --check after every scripted edit | ENFORCED | 2026-12-12 ashenmarsh.js + worldmap.js |
| H8 | No dev text on screen. Player-facing strings (quest titles/steps/dialogue/options/prompts/banners, NPC greetings, door prompts, AND string literals in scene/UI/system code) never carry dev markers: TODO/TBD/FIXME/greybox/placeholder/'(To be authored)'. A stub's step reads as in-world text. (The tracker showed M15 '...(To be authored.)'; the map legend said 'greybox = nav skeleton'; the reward square said 'Investigate (greybox reward)'.) | verify gate 25d `no-dev-text` (data + code literals; proven both ways) |
| H9 | A GENERATED id (a loop building parts/items/keys from a pattern) must never reuse a hand-written id's namespace, and the generator must THROW on a collision instead of overwriting. The barber's `hair_<style>_<colour>` loop silently replaced NPC parts `hair_bob_blonde`/`hair_parted_gray`; 11 villagers drew as missing-texture boxes while every data gate stayed green. | the collision throw in `assets.js` (cut loop) + runtime T32 `no character renders a missing texture` | 2026-12-13 barber build |
| H10 | If the game stops booting right after a scripted edit (runtime harness: a 90s `boot` timeout; browser: "does not provide an export named X" for an export that IS in the file), Vite cached a HALF-WRITTEN file it read mid-write. `touch` the file to force a re-read before debugging anything else. | eyes-on (curl the module URL: an empty body confirms it) | 2026-12-13 tailor build (look.js served as 163 bytes) |
| H11 | Anything loaded on demand waits on ITS OWN files (`filecomplete-<type>-<key>`), never on the loader's batch `complete`: if any other file in the batch is still outstanding, `complete` never arrives and the thing silently never appears. | `AssetLoader.ensure` + runtime T34 (armour drawn after a real menu equip) | 2026-12-13 worn armour (mail loaded, loader stayed busy, nothing drawn) |
| H12 | A FULL-SCREEN overlay in OverworldScene goes on the screen camera WITHOUT `_registerUIPanel`: that helper clamps a panel 8px inside the viewport, which shifts a screen-sized cover down-right and leaves the world showing at the edges. Push it to `_uiList`, `cameras.main.ignore` it, `_reconcileCameras()`. | runtime T36 (the roll sits at 0,0 and fills the screen) | 2026-12-13 the credits roll: the world showed round the edges until the cover was unclamped |
| H13 | In OverworldScene, anything meant to cover the screen (cutscene cards, the credits) goes on the SCREEN camera via `_toScreen`, at a depth above the HUD. The HUD has its own camera that draws after the world camera, so a cover left on the world camera has the hearts, the quest tracker and the controls bar drawn on top of it whatever its depth. | runtime T37 ([cards]: nothing in the HUD list is visible above the ending's cover) | 2026-12-13: the ending cards (and the time-skip card) showed 'Next: Cold Hearth' and the hearts over the black, found while adding the Saved cue |
| H14 | A SHARED widget that several callers show and hide on a timer (the banner, a toast) takes a token per show, and the hide only fires for the show that set it. Otherwise an older call's timer hides a newer message early: the room's name banner wiped 'A piece of heart!' a moment after it appeared. | `_banner` token; runtime T38 (the heart banner is still up after entering a room) | 2026-12-14 heart pieces |
| H15 | A test that talks to an NPC to start something must allow for a FIRST-WORD dialogue (a legendary gift, a paused conversation, the offer to return stolen goods), which the game rightly plays before the quest. Read it, step away, talk again, as a player would, and force that case in the test so it runs every time rather than only when an earlier test leaves the state behind. | runtime t21 (Hodge's gift forced due before PH3) | 2026-12-14 rt45: an earlier test's five great anvil shifts made Hodge's gift due, and PH3 'failed' |

## G. Process

| # | Rule | Enforcer |
|---|---|---|
| G1 | Verify in Van's exact state (cleared save, full reload, the build he loads). A test-harness artefact is not a game bug, and the reverse. | PROCESS-RETRO #10 |
| G2 | Never run the runtime harness or tour while editing `src/` (Vite reloads; the run is invalid). | habit |
| G3 | A green gate that contradicts Van's eyes means the GATE is wrong: fix the gate, and add the rule here. | CLAUDE.md HARD RULE 11 |

### I31 — A chased or fleeing quest creature moves only where the player can walk, and wins the E-press while it is the target
Henrietta used to flee through fences and the pond (uncatchable = M2 unfinishable) and, when cornered beside Cob, E opened Cob's
line instead of the pickup. Rule: any moving quest target steps only onto non-solid ground (slide on one axis, else stop: cornered),
and registers `prefer: () => <is the current target>` with Interaction so it wins a near-tie with a bystander NPC.
Enforced by: `_henTick` solid check; `Interaction` `prefer` hook; eyes-on chase probe (3/3 caught, M2 completes).

### I32 — Childhood is leashed to Greenhollow: no leaving, no seeing out, no monsters
Van 2026-12-13. Until the time skip: `_childLeash` stops the child CHILD_LEASH_MARGIN inside GREENHOLLOW.bounds with a line
from CHILD_LEASH_LINES (Mara's rules, never a system message); the outdoor camera is bound to Greenhollow (re-bound whenever
`isChild` changes, by any path); `_buildRegionCombat` spawns nothing. Any NEW childhood content must live inside Greenhollow
or its interiors, or the leash cuts it off.
Enforced by: runtime T23 (real keys at three open edge gaps; adult not leashed).

### I33 — Routes: no tree canopy over a lane; wall colliders merged; gates read the whole collider
World-scale phase 1 (2026-12-13). A canopy rises about 2 tiles above its trunk, so a trunk within 2 tiles SOUTH of a walkable
tile hides the path and the player: those spots get undergrowth only. Route walls are merged horizontal collider runs (one
body per run). Any verify gate that rasterises colliders must mark the WHOLE rect (CHANNELLED-NOT-OPEN marked only the
top-left tile, so merged runs read as open field). A rebuilt route declares `anatomy`; ROUTE-ANATOMY checks every claim.
Enforced by: `_buildBeltProps` shadesLane rule; verify CHANNELLED-NOT-OPEN (fixed) + ROUTE-ANATOMY; runtime T24.

- **I34 — Stream only what the screen can reach; measure in a real browser.** Regions load when they overlap the screen box grown by `REGION_LOAD_MARGIN` (keep-alive `REGION_KEEP_EXTRA`), never a fixed radius far larger than the view; a walking crossing builds the region underfoot first and neighbours one per frame. A streaming change is judged by real-browser frame times on a real walk (worst frame, frames over 50 ms), not headless timings. Enforced: `_regionsInRange` / `_appendRegion` in OverworldScene + the measurement recipe in DEFERRED. (2026-12-13: a 1024 px radius built five regions and froze up to 10.8 s.)
- **I35 — Edges slide, they don't snag.** Pressing straight into the edge of a solid (a tree-line end, a door jamb, a fence post) must steer you round it when a sideways shift of up to `CORNER_SLIDE_PX` clears it, as in Zelda/Stardew; only a flat face stops you. One-way ledges never steer. Enforced: `Movement.cornerSlide` (unit-tested in `Movement.test.js`) wired into the player's drive; runtime T23's adult walk-out runs along the Belt trunk's tree-line edge. (2026-12-13: an adult leaving Greenhollow 1 tile south of the West Belt path stopped dead on the tree row's corner.)
- **I36 — Every set-up has a pay-off.** A mystery beat, a foreshadow or a promise in the story is registered in `src/data/mysteryThreads.js` with its seed and its later payoff, each pointing at a quest node and the exact text; a dialogue rewrite that drops either fails the build. Enforced: verify MYSTERY-THREADS (shown failing on the missing watcher before it was built). (2026-12-13: the childhood threads of the opening hook.)
- **I37 — A stat on the screen is a promise the game keeps.** Every effect an item carries (ATK, DEF, block, lifesteal, a
  resist, a book's skill) must be READ by the running game, or listed as deferred in `docs/DEFERRED.md` and kept off the
  shelves when buying it would do nothing. Found 2026-12-13: every weapon/armour/shield stat was display-only (the swing
  always hit 12), the house was sold as a do-nothing shop item, books could not be read. A consumer in a system the
  scene never calls does not count. Enforced by: verify ITEM-EFFECTS-CONSUMED; `src/systems/Gear.js` (+ unit test);
  runtime T29 (a real J: steel out-hits wood; armour and the shield's block cut a hit).
- **I38 — The HUD's words match the story's words, and every hint is readable.** The clock read "Midday" over the first
  quest, "A Greenhollow Morning", because the label came from the gameplay phase ('day' runs 7am-5pm), not the hour. The
  HUD now takes its words from the clock (`timeLabel` in `src/data/time.js`: Morning / Midday / Afternoon / Evening /
  Night). Key hints ("Enter select · Esc back") were #6a6050 on near-black, about 3:1, below the 4.5:1 small-text bar;
  every hint now uses `HINT_COLOUR` from `src/constants/standards.js` (about 6.5:1). Never hand-pick a dim hint colour.
  Found 2026-12-14 in a first-hour audit (fresh save, title to first quest, real keys). Enforced by:
  `TimeOfDay.test.js` (a new game reads Morning); the shared constant; eyes-on.
- **I39 — A memory waits for the one who remembers it.** A deed echo written as a years-later memory ("years back, a
  child then", "when we were knee-high") played to the CHILD the moment the deed was done, because an echo only checked
  the deed. Echoes now say `adult: true` (and may need a second deed with `and:`); verify ECHO-WAITS-FOR-ADULT fails any
  memory-worded echo on a non-adult NPC without it, and any echo naming a deed that doesn't exist. Same audit: Wren and
  Pip greeted you shivering after you lit their fire; a scene's people must change when its quest ends. Found
  2026-12-14 (QUEUE 16 audit). Enforced by: the verify gate; runtime T42 (real E, child and grown).
- **I40 — A screen-space layer is created only once the screen camera exists.** The weather layer was first built during
  the opening region load, before the UI camera's setup reset the screen list, so both cameras ignored it: the HUD said
  "Rain" and nothing fell. Anything put on the screen camera (`_toScreen`) waits for `this.uiCamera`. Also: a fading
  effect fades OUT too (the first build cut the rain off at a doorway instead of easing it away). Found 2026-12-14
  (weather slice, eyes-on). Enforced by: the `_applyWeather` guard; runtime T43 (streaks drawn on a rain day).
- **I41 — Kill a sound's tweens before destroying it; a test never hangs the suite.** The new ambient fade-in tweened the
  bed's volume; a region change destroyed the sound mid-fade and the tween threw "Cannot set properties of null" every
  frame. The full suite then sat on t21 for over an hour instead of failing. Fix: `_setAmbient` calls `killTweensOf`
  before `destroy` (as the music bed already did). The harness now gives every test a 15-minute limit (over it is a
  FAILURE) and fails any test that raised an uncaught page error. Found 2026-12-14 (rt52 hang). Enforced by: the
  runner's TEST_LIMIT_MS + "no uncaught page errors" check in scripts/runtime/tests.mjs.
- **I42 — One volume path, and tests read the game's OWN module state.** The master slider also set the global sound
  volume while every sound already multiplied by master, so 50% master played at 25%. A volume is applied in ONE place
  (each sound's own level); a slider re-levels the live beds (`_applyVolumes`). Also: a runtime test's
  `import('/src/...')` can load a SEPARATE copy of a module, so it read the defaults while the game had changed them;
  tests read live state through the game (`window.__EMBER.__bindings`). Found 2026-12-14 (settings-save build).
  Enforced by: runtime T44 (bed level after reload == 0.55 x master x music; global volume stays 1).
- **I43 — Wall decor hangs CLEAR of furniture; streaming grows, it does not rebuild.** (a) Paintings and other wall
  decor are pinned to the floor layer (they never cover a person), so any furniture standing at the wall draws over
  them: Mara's painting sat half behind her dresser (Van 2026-12-14). Wall decor's sprite must not overlap any
  furniture sprite in its room. Enforced by: runtime T46 (all 37 rooms, real sprite bounds). (b) Walking about used to
  tear down and rebuild every loaded region whenever a neighbour came into or left range, recreating every NPC at its
  spawn (Van: "NPCs flashing and going back to their first position"). Outdoors, a neighbour is now ADDED and one
  leaving range STAYS loaded (up to REGION_LIVE_MAX); a forced rebuild puts NPCs back where they stood. Enforced by:
  runtime T45 (proven to fail with the old behaviour).
- **I44 — A runtime check measures the real physics body, and never assumes a fresh respawn.** The Belt test called
  two monsters "not on open ground" because it boxed the SPRITE centre (offset from the body) and, since I43, monsters
  are no longer respawned at each teleport: they had chased the player to a ledge. Check the body itself (inset 2px)
  and assume entities keep their state across streaming. Enforced by: runtime T24 (rewritten).
- **I45 — A tracker or prompt never prints an empty name.** A quest paused on a narration node (no speaker: the
  Warden fight's opening) made the tracker say "Talk to ." Any "Talk to X" / name slot must skip a missing name.
  Enforced by: `_resumeHost` returns null for a speakerless node (eyes-on, 2026-12-14).
- **I46 — No two villagers look alike; a role reads at a glance.** Van: "people all look too generic and similar" — every
  grown-up wore the same shirt cut, six shared one grey haircut. In each town: no two grown-ups share hair + shirt + body,
  no hair (outside a helm) on more than two, every part exists; dress by role (overalls = farm, cardigan + glasses =
  elder, buttoned + bowtie = merchant). A lazy part (a barber's cut) worn by an NPC loads itself and never shows the
  missing-texture box. Enforced by: verify CAST-DISTINCT (fails on the old cast); Character.equip lazy-load guard.
- **I47 — One slow boot never kills the suite.** Under load a page missed the 90s Title wait once and the uncaught
  timeout ended all 48 tests (rt57). The harness retries a boot once; a second miss is that test's recorded FAILURE and
  the run goes on. Enforced by: harness.mjs boot() + the runner's boot catch.
- **I48 — A commit holds every file its change touched.** The cast restyle edited marsh.js + peaks.js, but the commit
  named only world.js + worldmap.js; verify passed because it reads the WORKING tree, so the pushed HEAD was missing
  half the change. Before committing a group, run `git status --short src scripts public` and account for every line.
  Enforced by: the loop's commit step (eyes-on), 2026-12-14.
- **I49 — An NPC's DATA is not its SPRITE.** `_npcInteract(n)` gets the data def; NpcLife, emotes and positions hold the
  sprite (`sprite.getData('def') === n`). The sleepy-line check compared the def to the movers' sprites, so it could
  never fire, while a test that handed it the sprite passed. Any per-NPC runtime check maps def to sprite first, and
  its runtime test goes through the REAL E key. Enforced by: runtime T51 (real E), 2026-12-14.
- **I50 — Game time runs on REAL time; anything shown eases.** The clock took the physics step, capped at 0.05 s, so
  under 20 fps days ran slow (T48 caught 1.9 game minutes in 3 s). Clocks use `delta` (capped only against tab
  switches); a value the player sees change (light, volume, colour) eases toward its target and snaps only while
  hidden. A cached navigation grid is rebuilt when the solids it was built from change. Enforced by: T48 (pace + fade).
- **I51 — Two names for one place must be compared through one normaliser.** The rent gossip compared a deed's town
  ('Greenhollow') with placeOf() ('greenhollow') and never fired; the unit test passed because it injected its own
  matcher. Ids that come from different tables (deed towns, region keys, place ids) are compared only after the same
  mapping, and the runtime test drives the game's REAL lookup. Enforced by: runtime T52 (rent gossip), 2026-12-14.
- **I52 — Parse before you boot.** A scripted edit put a `//` comment inside a one-line method, commenting out its
  tail; the runtime runner then spent 9 minutes timing out "boots to the Title" on three tests. Never append a
  line comment to replacement text that does not end the line; the runner now parses the whole import graph with
  esbuild (~0.5 s) and stops with the file and line before any browser starts. Enforced by: scripts/runtime/tests.mjs
  fail-fast parse, 2026-12-14.
- **I53 — A file can mix line endings; a scripted edit must match either.** TitleScene.js has CRLF and LF lines, so an
  LF-only match silently failed half a patch. Patch helpers try the text with LF and with CRLF and assert exactly one
  match. Enforced by: the patch-helper habit (playbook), 2026-12-14.
- **I54 — A staged scene owns its time, light and tweens.** The burning night first played at 8 am (a dark wash over
  daylight read as day), the dawn set the clock BACKWARDS on the same day, a float just under a phase boundary made
  the HUD say "Night" over a "Dawn" line, and a skipped camera pan would have finished later and undone the skip. A
  cutscene sets the clock itself (forward only, inside the named band), sells mood with light + motion (night via the
  clock, smoke) rather than a flat wash, and its host kills every tween/timer it started when the scene ends.
  Enforced by: Cutscene.test (skip end states), runtime T54 (watched + skipped), 2026-12-14.
- **I55 — Leave a mode through its ONE exit, even from a side door.** The time skip left an interior by resetting the
  camera only, so the black indoor backdrop and the hidden chunk grass stayed: the grown hero walked into a town full
  of black holes. Any code that ends a mode (interior, cutscene, menu) calls that mode's own exit function, which
  undoes everything its entry did. Enforced by: runtime T54 (the return from a child who was indoors: no backdrop,
  every chunk drawn), 2026-12-14.
- **I57 — A panel's text has a line budget; count it before adding a section.** The Journal grew a REPUTATION section
  and ran off the bottom of its fixed panel over the key hint. Any section added to a fixed-size panel states how
  many lines the panel holds and fits the worst case (every place visited) on screen. Enforced by: eyes-on with the
  full worst-case data (all five places), 2026-12-14.
- **I58 — One look, one derivation.** The opening flash-forward drew a fixed "HERO" parts list while the game drew the
  grown-up from the player's pick, so the first scene after character select showed a stranger (Van 2026-12-14). Once
  the player can customise, every place that draws the hero calls the same derivation (look.js lookFromChild); a fixed
  parts list is only a fallback. Match by what the player SAW (the option's label and colours), checked by eye against
  the sheets. Enforced by: unit look.test.js, runtime T25 (the drawn hair/shirt/trouser sheets on the stair), 2026-12-14.
- **I60 — Moving code out of a module: LOAD the module, a parse is not enough.** Extracting the route channel code into
  routeBuilder.js parsed and bundled cleanly, but the Foothill route further down the same file still called the moved
  `_distToSeg`: a ReferenceError the moment the module loads. After any extraction, `node -e "import(...)"` the module
  (and grep the old name) before booting the game. Enforced by: the worktree data check (check_er), verify, 2026-12-14.
- **I61 — A refactor that must not change output is checked by diffing the output.** The West Belt moved onto the shared
  builder; its props, colliders and trail were compared JSON-for-JSON against the live version before and after.
  Enforced by: the comparison run in the commit's checks, 2026-12-14.
- **I62 — A scratch worktree is for data and gate checks, not a second dev server.** Its node_modules is a link to the
  main one, so a second Vite server shares the main server's dependency cache (node_modules/.vite): its first load
  re-optimised the deps (504 "Outdated Optimize Dep") under the live suite. Look at scratch changes in the browser
  only after landing them, once the suite is done. Enforced by: this rule (the scratch launch entry was removed), 2026-12-14.
- **I63 — A moved region bumps the save's WORLD_VERSION.** A save standing where the Coast used to be would load
  inside the East Road's wall; the SaveManager already resets a stale position to Greenhollow (progress kept) when
  the version changes. Enforced by: SaveManager `WORLD_VERSION` (5 = the East Road), 2026-12-14.
- **I64 — A weight-plate is pressed by a boulder, not by you; and "where the player stands" means the feet.** The
  East Road's plate sat in an open yard and counted the player standing on it, so stepping on it latched the gate with
  no boulder (the Belt's had the same hole). Plates in a puzzle with a block are `heavy` (only a block presses them);
  the scene reads the player's tile from the body (the feet), not the sprite's centre, which is a row higher. Tests
  teleport by the feet too. Enforced by: Puzzle `heavy` + the Puzzle.test data check over every region; T56
  "standing on the plate does nothing", 2026-12-14.
- **I65 — After a scripted edit, check the dev server serves it.** A python write was missed by Vite's watcher: node
  saw the new data, the browser the old, and a test failed against stale code. `touch` the files, then check one
  changed value in the page before testing. Enforced by: this rule, 2026-12-14.
- **I66 — A light that must shine at night is drawn AFTER the night.** The night is a multiply layer on the screen
  camera, so anything on the world camera is darkened with the world, lamps included. A prop's `nightGlow` is drawn
  on the screen camera above the night layer at the lamp's world spot, fading in as the light falls. Its colour is
  warm (orange-tinted): pale yellow added over the blue night reads green. Enforced by: `_addNightGlow` + T56 "the
  lamp is dark by day and burns at night", 2026-12-14.
- **I67 — Missing art: build it from licence-clean parts in a script, in the house style.** No paid art (Van). The
  lighthouse is a script-made shape wrapped in Eliza's LPC brick (OGA-BY) with LPC-style outline and shading; the
  driftwood is our own pixels in the LPC wood palette. The script is in the repo (re-runnable), the ledger row
  names the sources. Enforced by: ASSET-LEDGER row + scripts/build_coast_art.py, 2026-12-14.
- **I68 — A standing NPC never stands in the line of a road or an entry.** The Coast's warden was placed on the
  entry spine and the hero walking in from the gorge stopped against him (T56 caught it). Posted NPCs go to the side
  of a path, facing it. Enforced by: T56's real-key crossing, 2026-12-14.
- **I69 — The current region follows the feet, not the chunk grid.** The region (music, arrival banner, quests on
  enter) was refreshed only on a chunk crossing or a change in the set in range; a seam off a chunk line (the Coast
  at x 404) left the old region current for up to a dozen tiles past it. The per-frame check now also compares
  regionAt(feet) with the current region. Enforced by: OverworldScene update + T56's gorge crossing, 2026-12-14.
- **I70 — Never register an animation from a texture that is not loaded.** A part with no sheet yet made anims with
  zero frames; play() then threw while building an NPC who wore it, and the whole region failed to build (black
  screen). Registration skips a missing sheet; the lazy loader registers it when the file lands. Enforced by:
  AssetLoader._registerState guard + the lighthouse eyes-on, 2026-12-14.
- **I71 — Reach and placement are measured from different points; test every approach side.** Interaction reach is
  measured from the sprite's centre, which sits 26 px above the feet, so a ring post's tile centre was in reach from
  below (6 px) and out of reach from beside it (41 px > 40). Register a point at the object's own height (the ring,
  14 px up the post) and walk up to it from each open side in the test. And place the FEET from the body's fixed
  geometry (offset.y + halfHeight): right after a teleport body.center is stale for a physics step (it read 4 px, not
  26), which landed the hookshot pull a tile short, in the water. Enforced by: _feetOff + T57 (ring from below and
  from the side, the carry-back tile, the landing tile), 2026-12-14.
- **I59 — A test waits out the game's own transitions; it never forces a debounce flag.** T25 reset `_areaT` every
  250 ms while the boot was still fading into the cottage, so the two transitions cancelled and the child stayed
  'inside' over the town; then the exit's landing moved the child after the test's teleport, and E opened a door
  instead of the purse. Wait for the boot/transition to finish, act once, and confirm the position before the key.
  Enforced by: T25 (11/11 on repeated runs), 2026-12-14.
- **I56 — A test's reset must beat the game's own save-on-unload.** Clearing storage and then reloading let the
  game write its save back during unload, so the title showed the slot list and the scripted keys went out of step.
  Reset at a screen that does not save (the title), then reload. Enforced by: T54's toTitle-clear-toTitle, 2026-12-14.
