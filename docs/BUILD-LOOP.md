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
7. **LOG + COMMIT + PUSH** — FEEDBACK-LEDGER row, DEFERRED rows (with triggers), ROADMAP progress; one commit per item.
8. **REPORT** in 5 lines max: built / proven / for Van's eyes (feel items) / asset HAVE vs GAP / next. Then go to 1.

## Never
- Never commit with a red verify, never skip the live play for anything visible, never "it should work".
- Never wait idle on the runtime suite — do the next doc/spec/art task, then read its result before the next src edit.
- Never build a MUST-decision; never re-ask a decision Van already made (it lives in the charter/spec).

## QUEUE (top = next; edit as items land)
1. **Ownership step 1** — owner on every container/breakable + the red owner-named prompt + confirm EVERY time
   + the earned Conscience toggle (`SPEC-OWNERSHIP-AND-PROPERTY.md` §2.1).
2. **Ownership step 2** — the introduction: Mara's lesson + the first-purity card (§2.2).
3. **Ownership step 3** — witnesses, stolen items, returning them (§2.3).
4. **Breakables on the sword arc** + owned vandalism + repair + debris art (§3).
5. **Property v1** — deed board, buy, bed/stash, rent level, evict, sell (§4).
6. **The Spire, M17–M20** — load the quest set; played dungeons; the five-ending choice screen (ROADMAP 2.3).
7. **Emberwood side quests + Thornwell to spec size** (DEFERRED row).
8. **Look pass** — water/ice surface overlays, Thornwell frost overlay, Drowned Guardian art (DEFERRED rows).
9. **Boss difficulty pass** — after Van plays (all four fell to ~20 scripted swings).
