# BUILD LOOP — build -> check -> improve, continuously (Van, 2026-12-12)

> Van: *"come up with a way to continuously build > check > improve etc in a loop without breaks."*
> This is the runnable form of DECISION-CHARTER §5. A session (or a `/loop` run) executes ONE ITERATION per pass,
> then starts the next. It stops only for a MUST-decision (charter §3) — and even then it parks that item, surfaces
> the question, and carries on with the next item instead of waiting.

## One iteration
1. **PICK** the top unblocked item from the QUEUE below (or a FEEDBACK-LEDGER row still IN-PROGRESS, or a DEFERRED row
   whose trigger is now met). Say which.
2. **SPEC CHECK** — a new system needs a reviewed spec (HARD RULE 12). Spec exists + reviewed -> build. No spec ->
   write it, surface it to Van, park the item, PICK the next one.
3. **ASSET CHECK** (RULE 4) — audit `asset-library/` first; edit/draw our own (no paid art); ledger it.
4. **BUILD** to spec — write-once systems, content as data; make every MAY-decision in voice.
5. **CHECK — every gate, in order** (a red at any step = fix, then restart CHECK):
   a. `node --check` the touched files; `npm run verify` (all gates + unit tests).
   b. **Play it live** on Van's load path (title -> Continue) with REAL input: walk it, talk it, fight it, reload
      mid-way. Screenshot each beat.
   c. **Player-pass** (RULE 2): approach wrong, try to break it, read every on-screen line as a player — dev text,
      wrong tracker step, wrong speaker, things that look like hazards but aren't, clones, continuity with what came before.
   d. `npm run verify:runtime` in the BACKGROUND (~25 min) — no src edits while it runs; work on docs/specs/art meanwhile.
6. **IMPROVE — fix the CLASS, not the instance:** every defect found in 5 becomes a fix + a rule in BUILD-RULES +
   (where checkable) a verify gate, proven to FAIL on the old code and PASS on the new.
7. **LEARN** (Van 2026-12-14: "always save rules and learnings, to be more efficient, and for fast building of future
   games"). EVERY iteration, before the commit, ask: what did this item teach (a bug class, a test trick, a faster way,
   a design number that worked)? (a) Emberfall-specific -> a rule in `docs/BUILD-RULES.md` with its enforcer. (b) True
   for any game -> ALSO a line in `docs/GAME-DEV-PLAYBOOK.md` in general words, then `node scripts/sync_playbook.mjs`
   (it refreshes the user-level skill every future project reads). Nothing learned is a valid answer; a skipped
   question is not. The report's last line names what was learned (or "nothing new").
8. **LOG + COMMIT + PUSH** — FEEDBACK-LEDGER row, DEFERRED rows (with triggers), ROADMAP progress; one commit per item.
9. **REPORT** in 5 lines max: built / proven / for Van's eyes (feel items) / asset HAVE vs GAP / learned / next. Then go to 1.

## Always productive — check-ins + wait-time lanes (Van, 2026-12-12)
> Van: *"keep running and do check-ins periodically to see if anything you are waiting on has happened ... take any
> other planning, checking, improving, building, researching, quality-checking actions in the meantime ... always keep
> productive, plus deep-think about how we can improve quality and experience in all areas."*
- **Self-paced `/loop`.** Every wake (a finished background job, or the fallback timer ~20-25 min) is a CHECK-IN:
  1. read every finished background result (runtime suite, long verify) and act on it FIRST (a red = top priority);
  2. re-read the QUEUE + FEEDBACK-LEDGER for anything new from Van (Van's word always jumps the queue);
  3. pick the next action from the lane that is legal RIGHT NOW (below) — never idle.
- **Lanes (what is legal while something runs):**
  | State | Legal work |
  |---|---|
  | Nothing running | BUILD the top QUEUE item (src edits, live play) |
  | Runtime suite running (no src edits) | write the next spec · prepare the next build as a script on a COPY (dry-run, `node --check`) · art edits in a scratch folder · docs/ledgers · a QUALITY AUDIT (below) · research the genre reference |
  | Waiting on Van (a MUST-decision) | park that item, take the next one; batch the questions into the next report |
- **Quality deep-think — one audit per few iterations**, rotating through the AREAS list; each audit = play the
  relevant slice as a player, write findings into the QUALITY BACKLOG (below) as concrete, fixable rows, then the
  rows feed the QUEUE by impact (first-hour experience first).

## Never
- Never commit with a red verify, never skip the live play for anything visible, never "it should work".
- Never wait idle on the runtime suite — do the next doc/spec/art task, then read its result before the next src edit.
- Never build a MUST-decision; never re-ask a decision Van already made (it lives in the charter/spec).

## QUEUE (top = next; edit as items land)
1. ~~Ownership steps 1+2~~ DONE `cd21dd30` (red tell, confirm, Conscience toggle, Mara's lesson, standing card).
2. ~~Quality quick-fix~~ the owned tell reads '(not yours)' as well as red.
3. ~~Ownership step 3~~ DONE: witnesses, the owner remembers, give it back; fines saved (I23).
4. ~~Breakables~~ DONE: crack/break, owned asks first, seen = fine, mended after a day; in-house debris art.
5. ~~Property v1~~ DONE: for-sale homes, the deed, bed (sleep/rent/sell), rent levels move purity. v2 in DEFERRED.
6. ~~The Spire, M17–M20~~ DONE: loaded; Sela at the foot, the climb, the Binding Chamber + the Warden, the reachable-ending choice, the ending cards. Leftovers in DEFERRED (SPIRE).
7. ~~Emberwood side quests~~ DONE 2026-12-13: SE1-SE5 + PH4 loaded (Thornwell's Settler + Elder Ash, the Peaks bounty board, four places in the wood); the new way-in gate also found 10 loaded side quests nothing started: all now have a giver or a place (T21). Still open: Thornwell to spec size (DEFERRED), the Ashen Marsh sides + cameos (item 7b).
7b. ~~Ashen Marsh side quests~~ DONE 2026-12-13: SA1-SA5 + PH5 loaded (Yssa/Hagga after their beats, Mother Vell new, reed sites, a shrine side-passage); the gate (now incl. twists) also caught PH1 (Miner), PH6 (Seymour Butz, new) and ST5 (springs on entering Cribbins Cove). T21: 24 quests + the trap.
7c. ~~The cameos~~ DONE 2026-12-13: loaded; Pellamy + Diogo (Stonereach), Sisyph + a Baker (Greenhollow), Petibon + Big Sal (Saltbreak), Old Karl (Marsh), Vinizar (Emberwood camp), the Shy Fisher's flowers, the crossroads sign, and NIGHT1 (only after dark: the quest engine had never been given the clock). CAM5 deferred (needs a roaming-encounter spec).
8. ~~Look pass~~ DONE 2026-12-13: the Drowned Guardian art (2eb23fe0), the interior water shimmer (73403676), Thornwell frost/ash (this commit). Still open: pool edges (DEFERRED).
9. **Boss difficulty pass** — after Van plays (all four fell to ~20 scripted swings).

10. **Audit log** — 2026-12-13 first-hour pass: a fresh game drew Greenhollow for a beat before the cut into the cottage (fixed: the world camera holds black until the cottage fade-in). Mid-boss-fight tracker named the fight spot, not the boss (fixed, cf13792a). Opening played in order with real keys (wake, Mara, out, Bram, greet two, M1 done, on to M2): Bram on the forge doorstep (fixed 2136e6ee, T22); the greet step never said it needs TWO villagers (tracker now counts 0/2, banner says two). Probe lessons: topic menus close with B/Q (Esc is the game menu); naive steering walks into doors, so start final approaches from an open spot. 2026-12-13 second pass (M3, real keys): the hint, the step and Phil all named 'market stalls' that are not built (now: the fountain; stall DEFERRED with the vetted LPC art); every M3 choice ended in silence (now: a reaction beat per choice: Phil's thanks, his long look, Tam's honey-twist); choices read '1. 2. 3.' but number keys did nothing (now 1-6 pick and confirm; the hint says so).

11. **World scale** (PHASE 2 STARTED 2026-12-14, docs/EAST-ROAD-SPEC.md: the East Road built from the shared route builder `src/data/routeBuilder.js` (the West Belt now uses it too, output identical), the Coast moved out to x 404 with the grapple gorge at the road's end, runtime T56; next: the Coast's cast and dressing, then grow it, then the Foothill Pass north and the South Downs south) (Van 2026-12-13): the WHOLE map is planned in `docs/WORLD-LAYOUT-MASTER.md` (19 areas tiling the footprint with no holes, 26 walkways, 4 build phases). **Phase 1**, `docs/WORLD-SCALE-SPEC.md`: Puzzle system (logic done, unit-tested) wired
    into the scene; incremental region streaming (no freeze crossing regions); the West Belt rebuilt as the route template
    (Marsh moves west). Van plays it before phase 2.
12. **Opening hook** (Van said do it, 2026-12-13; spec `docs/OPENING-HOOK-SPEC.md`; the COLD OPEN is BUILT, runtime T25; the 5 MYSTERY THREADS are BUILT with payoffs, verify MYSTERY-THREADS + T23 watcher; DONE): a 20-second flash-forward before "Ten winters earlier..."; one mystery
    thread per childhood quest (the stranger at the treeline, the Flame flickering wrong, Hagga's warning) building to M6.
13. **Music** (DONE 2026-12-13, `docs/MUSIC-SPEC.md`: region beds existed; added generated stings for secret/solve/quest, the danger layer, title theme + cold-open wind; runtime T24/T25): vet CC0 tracks; a town theme, a route theme, a tension layer near monsters, stings for a secret / a solve.
14. **Combat variety + boss phases** (BOSS PHASES DONE 2026-12-14, docs/BOSS-PHASES-SPEC.md: each boss 3-4 different phases with a visible beat + line; the tool widens the flank instead of skipping the shield; runtime T49. DROPS DONE 2026-12-14, docs/ENEMY-DROPS-SPEC.md: each kill rolls its region's table, tough foes twice, banner names items, ~55 coins lifetime, no farm; runtime T50. The regions already mix 3-7 behaviours each. Still: rare charms + crafting from drops, in DEFERRED): 2-3 enemy behaviours per region (charger, ranged, guarded weak point); each boss
    changes pattern at half health and asks for its region's tool; drops that matter (crafting bits, rare charms).
15. **Rewards to chase** (slice 1 DONE 2026-12-14: HEART PIECES, docs/HEART-PIECES-SPEC.md, 8 in caches, 4 = +1 heart, count in Gear & Stats, runtime T38; slice 2 DONE 2026-12-14: the JOURNAL tab (Esc menu: % complete, story/side/hearts/legendaries, RUMOURS for unearned legendaries; src/data/progress.js + unit test, runtime T39); slice 3 DONE 2026-12-14: CHARMS, docs/CHARMS-SPEC.md: the worn circlet's CHA reaches prices + dialogue checks, the Sky-Iron Charm's luck re-rolls an empty pot, the Hearth-Blessed Charm mends to full; effects named in the Items tab; unit test + runtime T40; MAP TICK DONE 2026-12-14: a red heart on the world map for each FOUND piece (indoor caches at their overworld door; unfound never shown), hearts.js heartMapSpots + unit test, runtime T41; next: boss containers with QUEUE 9, more charms on new ground): a hidden collectible set across the map (ember shards -> heart upgrades), placed as route
    secrets; charms that change play; a progress page (shards, secrets per region, completion %).
16. **Choices that echo** (slice 1 DONE 2026-12-14, docs/ECHOES-SPEC.md: Phil, Tam, Wren, Pip (quotes your coin choice once his fire is lit), Bracken remember the coin, hearth and orchard choices; memory lines wait for adulthood (verify ECHO-WAITS-FOR-ADULT, I39); runtime T42; slice 2 DONE 2026-12-14: theft and rent echoes (cold if they saw and you kept it, a puzzled once if they never knew, warm once after amends; the town gossips once about your rent), runtime T52; next: other regions as rebuilt) (filler between big items): more visible callbacks to deeds (villager lines, prices, the kid
    who quotes your coin choice ten years on).
17. **Living town** (WEATHER slice DONE 2026-12-14, docs/WEATHER-SPEC.md: rain days (1 in 4, never day 1, stable per day) with streaks, tint, a generated rain bed and 'Rain' on the HUD; the Marsh always misty; never indoors; Settings toggle; runtime T43. Animals wait on a pasture (DEFERRED); ROUTINES: the clock runs (Van), 25 villagers keep dawn/day/dusk/night posts, and since 2026-12-14 sleepers show zz + answer with a sleepy line, runtime T51) (filler): NPC daily routines (work, tavern at night, market mornings), weather (rain, Marsh fog),
    ambient animals.
18. **Professional finish** (SETTINGS SAVED 2026-12-14, docs/SETTINGS-SAVE-SPEC.md: volumes, keys, toggles and plain modifiers kept per machine, merged over defaults, damage-safe; the 18+ switch never saved; master volume no longer applied twice; runtime T44. CUTSCENES slices 1-2 DONE 2026-12-14, docs/CUTSCENE-SPEC.md: a data-driven runner + the burning night staged (eruption, Bram's rescue, the ash dawn, Sela) + the return (you walk in grown; the town's faces remember you), Esc skips, runtime T54. SAVE SLOTS DONE 2026-12-14, docs/SAVE-SLOTS-SPEC.md: three slots, Slot 1 = every older save, Continue = latest, Load Game list with day/place/age/play time, start-over confirm, runtime T53.) (filler; CREDITS ROLL DONE 2026-12-13: after the ending + Title > Credits, from src/data/credits.js, verify CREDITS-ROLL, runtime T36; SAVED CUE DONE: an ember + 'Saved' bottom-right on every save, throttled, runtime T37 (which also found the HUD drawn over the ending cards: fixed, H13); text speed n/a, dialogue shows whole lines): animated title with music, settings (volume, rebinding, text speed), save slots +
    visible autosave, credits roll, pause menu with map/quests/stats.

## QUALITY AREAS (rotate the audits through these)
1. **First hour** — title -> char select -> M1 -> first fight: is every step clear without a manual? any dead air?
2. **Clarity** — prompts, tracker, map, what-is-ok-to-do (the ownership tell), consequence feedback.
3. **Feel** — movement, hits (hit-stop, shake, sfx), pickups, door transitions, boss patterns.
4. **Look** — consistent scale/palette per region, no flat placeholder surfaces, readable UI at 768x432.
5. **Story continuity** — every NPC line agrees with what the player did (deeds), no claims that aren't true, the
   tracker never points backward.
6. **Systems depth** — morality/purity shows in the world (prices, greetings, endings), not just a number.
7. **Audio** — every region has an ambient bed; every action has a sound; no silence holes.
8. **Accessibility** — never colour-only signals, readable text sizes, rebindable everything.
9. **Robustness** — save/load anywhere, reload mid-beat, no soft-locks, no exploit farms.

## QUALITY BACKLOG (findings -> fixes; top = most impact)
- ~~[Clarity/Access] owned tell colour-only~~ DONE: the prompt also says '(not yours)'.
- ~~[Continuity] 'Next: Cold Hearth' after M16~~ CHECKED, not a bug: GH1 is an open adult main quest that save skipped; the
  tracker is honest. After the Spire load, 'Next' follows M16 -> M17.
- [Feel] All four bosses fell to ~20 plain swings — no phase change or pattern the player must learn. Needs a
  per-boss tell/phase pass (QUEUE 9), after Van plays.
- [Systems depth] Theft is felt only as a number + banner. Witnesses (QUEUE 3) + owners who remember (a line when
  you next talk to them) make it social.
- [Continuity] The forge has TWO smiths: Hodge (outside, SG3) and a 'Smith' behind the counter inside who sells
  "Hodge's Forge" stock. Either the counter is Hodge's apprentice (give him a name + a line saying so) or Hodge
  moves inside by day. — S, needs a one-line call (QUESTIONS FOR VAN).
- [Continuity] 'Pem' is a childhood playmate in WORLD-BIBLE, but the store's sign, shop data and deed say "Pem's
  General Store", and its keeper is an unnamed 'Shopkeeper'. Is the store Pem's family's? (QUESTIONS FOR VAN.)
- [Look] Dungeon water bands flat; Thornwell frost weak (DEFERRED rows) — QUEUE 8.

## QUESTIONS FOR VAN (batched — the loop keeps building around them)
**ANSWERED 2026-12-14 (Van):** (a) the day/night clock RUNS during play -> build it (spec first: pace, sleep, shop hours,
night-only quests, NPC routines); (b) Q1 YES: the store is Pem's family's, the keeper named as Pem's parent; (c) Q2 YES:
the forge counter is Hodge's apprentice, named, and says so; (d) the hold-W opening is fine as it is.
1. **Pem's store** — WORLD-BIBLE says Pem is a child friend and the shopkeeper is someone else; the sign/shop/deed
   all say "Pem's General Store". Proposed: the store is Pem's family's (the keeper is Pem's mum or dad, named on
   the counter). OK?
2. **The forge's two smiths** — Hodge stands outside; an unnamed 'Smith' runs the counter inside. Proposed: the
   counter is Hodge's apprentice (named, says so). OK?
