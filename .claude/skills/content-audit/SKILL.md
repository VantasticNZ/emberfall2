---
name: content-audit
description: Count what Emberfall has (NPCs, quests, side activities, items, secrets, rooms) per region against the design docs and against genre references; report planned-vs-built gaps and where the game feels thin. Use when asked if the game is big enough, before a world build-out pass, or at a milestone.
---
# Content audit (adapted from Claude-Code-Game-Studios `content-audit`, MIT, Donchitos 2026)

1. **Planned**: read the counts the design promises (docs/WORLD-MAP, QUEST-WEB-FULL, QUEST-DATA.json, ROADMAP).
2. **Built**: count from data, never by reading prose: `src/data/worldmap.js` REGIONS (npcs, props, interactables,
   interiors), `src/data/quests/*` (main/side per region), legendaries, heart pieces, shops, chores, puzzles.
3. **Reference bar** (state the source and that numbers are approximate): e.g. Stardew town ~28 named folk, each with
   a schedule, gifts and heart events; a Zelda region holds a dungeon, 3-6 side tasks, several secrets.
4. **Density**: people and buildings per 1,000 tiles (docs/TOWN-DENSITY-STUDY.md: towns <= 4 people, <= 2 buildings).
5. **Report** a table per region: planned / built / reference / gap, then the HIGH gaps (thin regions, NPCs with no
   reason to talk to them, regions with no secrets), and a ranked build list for ROADMAP. Never claim a count you did
   not compute.
