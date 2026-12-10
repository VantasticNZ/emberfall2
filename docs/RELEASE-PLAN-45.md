# RELEASE PLAN — "Emberfall: Greenhollow" (the first 45 minutes, at release quality)

> Written 2026-12-10 on revival. Read with [REVIVAL-ASSESSMENT-2026-12.md](REVIVAL-ASSESSMENT-2026-12.md).
> This plan **narrows THE-SLICE**: same Greenhollow scope, but the bar is now *"would a stranger
> believe this is a finished indie game?"*, not *"does every gate pass?"*.

## 0. The target, in one sentence
A 45-minute episode, **M1 A Greenhollow Morning → M6 The Night It Burned**, ending on the "Ten
Winters Gone" title card as a cliffhanger. Plus the 3 village side quests that fit a child (SG2 PEM WOZ
ERE, SG5 The Tankard Songs, SG7 The Orchard Thief). Everything after M6 stays as data for later.

Why this cut: it is already authored and tested as data, it ends on the story's biggest moment,
and it needs **one** town and its surroundings (village, orchard, cave mouth, festival) rather than 5 regions.

## 1. The quality bar (what "release quality" means here)
Benchmarks to diff against, one per facet:

| Facet | Reference | What it means for us |
|---|---|---|
| First 30 s | Eastward, Sea of Stars | Logo, loading bar, animated title over game art, music from frame one. Nothing looks like a dev tool. |
| Town layout | Stardew (Pelican Town), Link's Awakening (Mabe Village) | Paths that curve, a landmark visible from everywhere, distinct districts, no flat empty grass, edges that are cliffs/water/forest, not a wall of identical trees. |
| Interiors | Stardew houses, Eastward | Every room dense with clutter that says who lives there; window light; walls with depth. |
| HUD | Link's Awakening, Hyper Light Drifter | Hearts + coins + current item; everything else on demand. Morality never shown as a number during play. |
| Feel | Vlambeer "Art of Screenshake" | Hit-stop 2-6 frames, shake scaled by weight, knockback, sound on every action, camera lead. |
| Atmosphere | Eastward, CrossCode | Light/shadow, particles (dust, fireflies, smoke, embers), ambient motion, time-of-day grade. |
| Audio | Any of the above | Every footstep, door, NPC blip, UI move has a sound; music crossfades; volumes mixed. |

## 2. Art strategy (decided by what is actually achievable)
1. **Stay LPC.** We have a large licence-clean LPC library (in repo, `C:\GameAssets`, 13.7k-file
   ULPC). One consistent style beats a better style mixed. See [ASSET-REGISTER.md](ASSET-REGISTER.md).
2. **Use what's vetted but unused first:** Victorian, Colonial, Blacksmith, Medieval decorations,
   Statues & Fountains, Magic FX and Kenney UI are all licence-checked and sitting idle.
3. **Kitbash/recolour by script** (Claude, Python/PIL): combine LPC parts, recolour, crop. This is how
   the existing derivatives were made. Good for variants, not for new shapes.
4. **AI pixel generator for true gaps, last resort.** PixelLab (from ~$12/month; cancel after one month)
   can take LPC sheets as a style reference. Use it only for a short named list (Fazy's body,
   dodge-roll frames, the child's stick), and only if results match LPC by eye. Meshy is 3D only.
5. **Blender 3D→pixel: not for characters.** Rendered 3D does not match hand-drawn LPC. Possibly OK for
   one-off big set-pieces (the festival bonfire, the burning chapel) with heavy palette reduction.
6. **Commission, if budget allows:** 2-3 hero pieces only (title-screen key art, the catastrophe scene).
   Get quotes from LPC-style artists on OpenGameArt/itch before deciding (not researched yet).

## 3. Layout strategy
- **Tool: Tiled** (free, mapeditor.org). An importer already exists (`src/data/tiledImport.js`) and the
  setup is planned in [TILED-PIPELINE-PLAN.md](TILED-PIPELINE-PLAN.md). Phaser loads Tiled natively.
- **Who draws what:** Van sketches intent (paper photo, or coloured blocks in Tiled: "square here,
  orchard there, cave north, river west"). Claude turns that into a full map, dressed and wired, following
  the level-layout skill (`.claude/skills/level-layout/SKILL.md`), then Van walks it.
- Claude can also block out from scratch with the skill; Van then marks up a screenshot.

## 4. Process changes (lighter, so the effort goes into the game)
- Keep: one objective per session, play it live, screenshot it, Van judges feel, ✅/❌ checklist.
- Change: specs are **one page**, not exhaustive tables. Gates only for things that actually broke before.
- Clean-up: move the 465 root screenshots into `_proof/` (git-ignored); retire old HANDOFF files into
  `docs/archive/`. The doc library stays but only 5 docs are live: CLAUDE.md, this plan, DECISION-CHARTER,
  ASSET-REGISTER, PLAYTEST-LOG.

## 5. The order (each step: build, play, Van judges, next)
| # | Step | Size | Needs Van |
|---|---|---|---|
| 1 | **First impression**: loading screen, title over live village art + music, debug text removed, fades between screens | S | Taste check on title |
| 2 | **HUD rebuild**: hearts/coins/item, quest tracker on demand, keybinds in pause menu, styled panels (Kenney UI / LPC frames) | M | Yes |
| 3 | **Mara's cottage**: dense dressing, window light, ambient sound, the first conversation staged | S | Yes |
| 4 | **Greenhollow re-layout in Tiled**: landmark (chapel/fountain), curved roads, districts (square, farms, orchard edge, river), natural edges, clutter | L | Sketch + walk |
| 5 | **Atmosphere pass**: lighting, particles, time-of-day grade, ambient creatures | M | Yes |
| 6 | **Quest flow M1-M4 polished**: staging, camera moments, rewards that feel good | M | Play |
| 7 | **Combat feel** for the child-safe encounters + orchard | S | Play |
| 8 | **Festival (M5) + The Night It Burned (M6)**: the set-piece, fire, music, the card | L | Play |
| 9 | **Audio mix + credits screen** (generated from ASSET-REGISTER) | S | Listen |
| 10 | **45-minute playthrough**, fix list, freeze | M | Full play |

## 6. Honest limits
- New character art is the bottleneck. Design around it (staging, silhouettes, off-screen moments) before
  paying for it.
- Feel and taste are Van's calls; Claude proposes and builds, Van judges.
