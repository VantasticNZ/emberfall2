# Emberfall 2 — Revival Assessment (2026-12-10)

Fresh eyes after six months away. Played the build live (commit f5fb3cf0, 2026-06-18),
ran `npm test` (all green) and `npm run verify` (passed). This is an honest read of why it
does not feel like a professional game, and what it would take.

## 1. What I saw, playing it

| Moment | What a player sees | Why it reads "amateur" |
|---|---|---|
| Boot | ~5-10 s of a blank dark screen | No loading bar, logo or splash. A player assumes it is broken. |
| Title | Gold serif "EMBERFALL" on flat black, two menu items | No art, no music sting, no motion. Pro titles sell the mood in 3 seconds. |
| Char select | One small sprite on black, text rows | Works, but has no backdrop, framing or animation. |
| Intro cards | White text on black | Fine as a device; needs art, pacing and sound. |
| First room (Mara's cottage) | A brown cobble rectangle, 5 furniture pieces, big empty floor | Reads as a test room. Real interiors are dense: rugs, shelves, clutter, light from windows, walls with depth. |
| HUD | Four debug-style boxes: "MP reserved (no mana system yet)", raw Morality/Purity numbers, a keybind strip, a green build stamp | This is the biggest single "prototype" tell. It covers about 25% of the screen. |
| Exit to village | ~1 s of flat green before the region streams in | Visible pop-in. |
| Village (zoomed out) | 9 houses inside a square fenced by one straight row of identical trees; large flat grass areas | Reads as a diorama, not a place. The edges are a wall, not a world. |
| Combat den | A brown rectangle, rocks + 1 tree + 5 bushes in a line, 3 tiny enemies; toast "Entered gh_orchard_den" (raw id) | No arena identity, tiny threat, debug text. |

**Verdict:** the *systems* are genuinely strong (karma, quests, social, combat FSMs, saves:
~18.7k lines, 28 test suites). The *presentation layer* is still a dev harness. A player
judges the presentation in the first 30 seconds and never sees the systems.

## 2. Root causes (not just symptoms)

1. **Scope outran the polish budget.** The design is a ~30-hour, 5-region, 5-ending RPG.
   The narrative for all of it is authored as data, but no single 10 minutes is at ship
   quality. Professional teams do the opposite: one tiny slice at final quality first.
2. **Process overhead ate the effort.** 110 docs, 12 root HANDOFF files, 465 screenshots in
   the repo root, many gates about gates. That machinery fixed real bugs (false greens) but
   it became the work. Rules about rules are not the game.
3. **Maps are laid out in code, on a grid.** Straight tree walls, square plazas and
   rectangle rooms come from placing things programmatically. Organic places come from a
   visual level editor (Tiled / LDtk) with autotiling and hand-placed clutter.
4. **No presentation pass ever happened.** Lighting, colour grading, particles, ambient
   motion (grass sway, smoke, birds), screen transitions, UI art, fonts, a loading screen
   and audio mixing were all deferred while systems were built.
5. **Art gaps were treated as blockers.** The Fazy fat body, dodge-roll frames and the child's stick
   stalled things. A pro team would design around missing art, not wait for it.

## 3. Can Claude make it polished? Honest split

**Can do well (code, systems, tooling, layout, feel):**
- Real UI/HUD: diegetic, minimal, art-framed panels (Kenney UI / LPC UI are free); a proper
  title screen, loading screen, transitions, fonts.
- Lighting and atmosphere: Phaser's Light2D pipeline and post FX (vignette, bloom, colour
  tint by time of day), particles (dust, fireflies, embers, smoke), ambient animation.
- Game feel / "juice": hit-stop, screen shake scaled by hit weight, knockback, squash,
  sound layering, camera lead, input buffering.
- Level building with Tiled or LDtk: I can write the import pipeline and author maps
  as data, but **a person dragging tiles in LDtk will lay out a better village than code
  does**. Best split: Van sketches/places, I wire, populate and dress.
- Audio mixing, music crossfades, ambient beds, footstep surfaces.
- Repo clean-up and a lighter process.

**Cannot do well:**
- Original character art at artist quality (new body types, bespoke animations). I can
  recolour, composite and edit LPC sheets programmatically, but not draw new sprites at the
  level of the existing art. Plan: design around the libraries, or pay an artist for a
  small, specific list.
- Judging feel. Van still has to play it.

## 4. Strategic options

| Option | What | Cost | Verdict |
|---|---|---|---|
| **A. Polish a short episode in Phaser (recommended)** | Cut the target to the **Greenhollow childhood act (~30-45 min)** at ship quality: title, loading, HUD, lighting, organic map, dense interiors, juiced combat, mixed audio. Everything else stays as data for later. | Weeks, not months | Fixes the actual problem. Keeps 18k lines of working systems. |
| B. Re-skin to one complete CC0 pack (e.g. Ninja Adventure) | Swap LPC for a single fully-consistent pack that includes music + SFX | High rework; loses LPC paper-doll + expressions | Big cohesion win, but loses Emberfall's look. Consider only for monsters/FX/UI pieces. |
| C. Move to Godot / Unity | Port engine | Months | The engine is not the problem. CrossCode (a commercial hit) ran on HTML5/JS. Not recommended. |

## 5. Free resources worth using (licence-check each; any anti-AI clause = banned)

**Art**
- LPC / ElizaWy LPC Revised (in use) — OpenGameArt; the LPC "full" stash is already in `C:\GameAssets`.
- Kenney (CC0) — UI pack, particles, fonts, input prompts: kenney.nl.
- Ninja Adventure (pixel-boy, CC0) — art, animations, fonts, SFX and music; useful for FX/monster/UI pieces:
  https://pixel-boy.itch.io/ninja-adventure-asset-pack
- ansimuz Legacy Collection — commercial use, states no generative AI was used:
  https://ansimuz.itch.io/gothicvania-patreon-collection
- itch.io CC0 RPG filter: https://itch.io/game-assets/free/genre-rpg/tag-cc0

**Audio**
- Sonniss GDC bundles — royalty-free, no attribution (verify the licence page per year).
- Kenney audio (CC0); Ninja Adventure music (CC0); Freesound with the CC0 filter.

**Tools (free)**
- **LDtk** (level designer from the Dead Cells dev, auto-layers/autotiling) or **Tiled**
  (already planned in `TILED-PIPELINE-PLAN.md`).
- LibreSprite / Pixelorama for pixel edits (Aseprite is cheap if wanted).

**Open-source references to study**
- Legend of the Wispguard — a Phaser 3 Zelda-like with source: https://galemius.itch.io/legend-of-the-wispguard
- TetraForce — open-source Godot Zelda-like (demo overworld + dungeon).
- Clear Code "Zelda" (Python) — uses the Ninja Adventure art; good example of feel on a small scope.

**What quality looks like (benchmarks to diff against)**
- Feel: Vlambeer "The Art of Screenshake" (2013), "Juice it or lose it" (Jonasson & Purho).
  Rules of thumb: 2-6 frames of hit-stop scaled by hit weight; shake intensity squared.
- Look: Eastward, Stardew Valley, CrossCode, Link's Awakening (2019), Sea of Stars,
  Chained Echoes. Study one screenshot each for density, light, colour and UI framing.

## 6. Proposed first three steps (for Van to approve)

1. **Presentation pass on the first 5 minutes** — loading screen, title with art and
   music, remove the debug HUD (replace with a minimal hearts/coin HUD, keys on demand),
   kill raw-id toasts, fade transitions, hide the build stamp outside dev.
2. **Re-dress Mara's cottage + the village square** — dense interior dressing from the LPC
   interior sets, window light, an organic treeline (varied species, offset, depth), grass
   variation, ambient life (particles, birds, smoke).
3. **Repo hygiene** — move the 465 root screenshots into `_proof/` (git-ignored), retire
   stale HANDOFF files, and collapse the doc library into ~5 living docs.

Each step: play it, Van judges, then the next.
