---
name: balance-check
description: Find balance outliers, too-early rewards, degenerate strategies and economy holes in Emberfall's data (prices, standing, loot, gear, combat, chores). Use before and after tuning any number, and when Van says something feels too easy, too soon or too generous.
---
# Balance check (adapted from Claude-Code-Game-Studios `balance-check`, MIT, Donchitos 2026)

1. **Name the domain**: economy (src/systems/Economy.js, src/data/items*.js, shops), standing/reputation
   (src/data/standing.js, docs/REPUTATION-SPEC.md), loot (Interactables rollLoot), gear/charms (Gear, Inventory.attr),
   combat (src/data/monsters*, standards COMBAT), chores/work pay, time (src/data/time.js).
2. **Read the data AND the target**: every number is judged against a stated range in a spec/standards.js. A number
   with no stated range is listed as `no stated range - not judged`, never silently passed.
3. **Walk the first hours as a player**: what can a player earn/buy/become in hour 1, 2, 5? Flag anything that pays
   off before the player has made a real effort (Van 2026-12-14: prices softened after one easy errand).
4. **Hunt degenerate loops**: buy-low/sell-high between regions, farmable respawns, a charm/skill that removes a
   system (e.g. mending to full makes food pointless), a choice that is strictly best.
5. **Report**: Outliers (value, expected range, actual, issue) - Too early - Degenerate strategies - Not judged.
   Each fix lands with a unit test that pins the new curve; log the judgement call in BUILD-LOOP.
