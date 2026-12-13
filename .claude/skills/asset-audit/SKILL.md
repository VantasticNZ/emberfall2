---
name: asset-audit
description: Audit Emberfall's art/audio for licence, credit, placement and use - every shipped file traced to a ledger row and credit, no anti-AI licences, no orphans, no missing files, and every new upstream asset logged with its version. Use before adding or shipping any asset and at milestones.
---
# Asset audit (adapted from Claude-Code-Game-Studios `asset-audit`, MIT, Donchitos 2026)

1. **Licence first** (CLAUDE.md rule 3): every file under `public/` traces to a row in docs/ASSET-LEDGER.md; LPC
   character parts to `asset-library/2d/sprites/characters/ASSET-LOG.csv` + `VERSIONS.md`. Any anti-AI clause = banned.
   Unclear = quarantine (`asset-library/_UNLICENSED-PENDING/`).
2. **Credit**: a part marked NEEDS-CREDIT never ships. A new upstream part gets its ASSET-LOG rows (credit_from =
   its snapshot) and a VERSIONS.md line in the same commit that first uses it.
3. **Orphans / missing**: files in `public/` with no reference in src (`grep -r <key> src`), and keys in
   src/data/assets.js whose file is absent.
4. **Placement** (BUILD-RULES I43): wall decor clear of furniture (runtime T46); props not inside walls; nothing
   placed off its room floor.
5. **Report**: Verdict COMPLIANT / WARNINGS / NON-COMPLIANT with a row per finding; fix or quarantine, never ignore.
