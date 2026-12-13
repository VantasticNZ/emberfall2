---
name: test-flakiness
description: Decide whether a failing Emberfall runtime test is a real bug or a flake, using the suite logs (scratchpad rt*.log) and solo reruns; classify it and fix the class. Use whenever the full runtime suite fails a test that passed before.
---
# Test flakiness (adapted from Claude-Code-Game-Studios `test-flakiness`, MIT, Donchitos 2026; flake classes from
# chongdashu/phaserjs-oakwoods playwright-testing, MIT)

1. **Never wave a failure away.** Rerun ONLY the failing tests alone (`node scripts/runtime/tests.mjs --only=<name>`).
   Fails alone = a real bug: fix it. Passes alone = suspected flake: keep going.
2. **Classify**: Readiness (acted before the scene/region/dialogue was ready), Timing (fixed waits, fades, tweens -
   wait on the game's own state, never a fixed delay), Load (the long suite or other work on the machine slows the
   headless browser: note what else ran), Data (state leaking between tests; each test boots a cleared save).
3. **Compare logs** across runs: the same test failing in 2+ full runs is NOT a flake. Record pass/fail per test per
   run in docs/FEEDBACK-LEDGER or BUILD-LOOP when it recurs.
4. **Fix the class**, not the instance: replace fixed waits with `waitForFunction` on game state; hold an NPC in place
   before talking; never run heavy downloads or browser probes during a full suite.
5. A test that cannot be made reliable is rewritten, never quarantined silently.
