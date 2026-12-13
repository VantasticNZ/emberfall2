# LPC CHARACTER PARTS — VERSION HISTORY

Every snapshot of the Universal LPC Spritesheet Character Generator we have taken, and what changed. The per-asset
record (what, who made it, licence, source link, which snapshot credited it) is `ASSET-LOG.csv` beside this file:
one row per part folder (a part with its colour variants). Licences across the whole set: CC0, CC-BY 3.0/4.0,
CC-BY-SA 3.0/4.0, OGA-BY 3.0/4.0, OGA-SA 3.0, GPL 2.0/3.0. None has an anti-AI clause.

| Snapshot | Where | Date | What changed |
|---|---|---|---|
| lpc-full | C:\GameAssets\lpc-full | before 2026-12-14 (no git history kept; date unknown) | the working set copied here (34,569 PNGs, 2,430 part folders); 13,788 credit rows |
| upstream 5062450 | C:\GameAssets\lpc-upstream-2026-12-14 | 2026-12-07 (cloned 2026-12-14, Van approved the download) | 13,916 credit rows: **+407 new parts** (role TOOLS: axe, hammer, pickaxe, hoe, shovel, fishing rod, watering can, whip; neck: cravat, scarf, jabot, cape ties; capes; armour pieces; ears; prosthesis; shadows), 279 renamed/removed. Upstream now generates many recolours from palettes (88k PNGs vs 145k). Not yet copied into the project: parts are pulled in as they are used, each logged here. |
| ElizaWy main f07f7f5 | public/art/eliza/ward_* (35 folders) | 2026-12-14 | the villager wardrobe: native ElizaWy garments + eyewear for NPC role looks (scripts/fetch_eliza_wardrobe.sh). OGA-BY 3.0, no anti-AI clause. NOTE: Universal-LPC parts (incl. the upstream role tools) use a different frame layout; they reach our rig only through a bake script (bake_hair.py / bake_armour.py pattern). |
| ElizaWy main f07f7f5 (faces) | public/art/eliza/body_fem_*, head_fem_*, head_old_* (9 folders) | 2026-12-14 | three more feminine skin tones (there was one) + the Elderly head for village elders. Our men's body_deep/body_tan are hand recolours, so the elderly head matches only ivory and the new tan; logged as a gap. |

## Open items
- 296 part folders in the project are not in either credits list (`status = NEEDS-CREDIT` in ASSET-LOG.csv). Before any
  of them ships in a build, find its credit upstream (renamed path) or stop using it.
- Taking upstream parts: copy the part folder, add its rows to ASSET-LOG.csv with `credit_from = upstream 5062450`,
  and a line in the table above.
