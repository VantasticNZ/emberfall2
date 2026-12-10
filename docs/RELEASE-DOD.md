# RELEASE DoD: the first 45 minutes (release/first-impression)

`DONE-DEFINITION.md` says whether a thing **works**. This file says whether it is **good enough to ship**.
Both must hold. The scope is the opening in `RELEASE-PLAN-45.md` (M1 to M6 plus SG2/SG5/SG7, ending on
"Ten Winters Gone").

## 1. Gates: run all four before calling any release step done

| Gate | Command | Proves | Cannot prove |
|---|---|---|---|
| Logic + data | `npm run verify` (pre-commit hook) | tests, ids, licences, nav/containment, furniture fit, HUD layout | anything about pixels |
| Real input | `npm run verify:runtime` | doors, combat, menus and shops driven by real keys in headless WebGL | how it looks |
| **Screenshot tour** | `npm run tour` | every opening stop is reachable on a fresh save, with no page errors; writes `scripts/runtime/_tour/index.html` | whether it is beautiful |
| Eyes-on | read the tour PNGs against section 2, then play it | the presentation bar | feel (handed to Van) |

The full `verify:runtime` suite takes over 10 minutes; run it in the background (it prints a progress line per
test). Do not run `verify:runtime` or `tour` while editing `src/`. Vite reloads the page mid-test and every
in-flight test fails with "Execution context was destroyed". That failure means the run was invalid, not
that the game is broken.

## 2. The presentation bar, judged on the tour screenshots

A stop passes only if every line holds at normal zoom.

- **No void:** no black or empty area inside the playable frame. A room is centred when it is smaller than
  the view. Black is allowed only outside the room's walls.
- **Built, not painted:** interiors have a floor material, a back wall with a face, windows or light
  sources, and wall caps. Outdoors, edges read as terrain (a wood line, a ridge) and never as a ruler-straight
  row.
- **Says who lives here:** each room has at least 3 props that only make sense for its owner (forge: lit
  hearth, bellows, anvil; store: stocked shelves, goods on the counter). Generic barrels and crates do not
  count toward the 3.
- **Density:** no 4x4-tile stretch of a room, or 8x8 stretch outdoors, is empty floor or grass with nothing
  on it (a rug, decal, plant or prop).
- **One art language:** everything is LPC 32px. No placeholder boxes, no mismatched pixel scale, no
  visible tile seams.
- **Readable HUD:** hearts, gold and time sit on one wooden plate; the quest note shows only while a quest
  is active; the help line fades on its own; nothing overlaps the room.
- **Alive:** at least one moving element is on screen at all times (NPC life, motes, hearth flicker, water).
- **Lit:** interiors carry window light and a warm source; the vignette is subtle; no flat
  full-bright frame.
- **Text:** a place-name banner on every entry; no debug strings, no raw ids, no "(Price)" tokens.

## 3. Feel, which only Van can sign off

Movement speed and acceleration, camera follow, combat hit-feel, door transition timing, and music and
SFX levels. Claude lists what it noticed; Van plays and rules.

## 4. Status (update on every release-step commit)

| Area | State | Evidence |
|---|---|---|
| Loading screen | done | title + ember bar + file line (BootScene) |
| HUD | done | wooden plate, hearts, parchment quest note, fading help |
| Interiors (cottage, forge, store, chapel, 2 homes, tavern) | done, first pass | tour 02, 05-09 |
| Village edge | done, first pass | tour 03-04; organic wood line |
| Atmosphere | done, first pass | vignette, motes, hearth glow; motion needs Van's eye |
| Title screen | done, first pass | night-village silhouette backdrop, lit window, embers, stars (tour 01) |
| Boot time | done | 7 s to title on the dev server headless (was 50-60 s); music streams in after the wake (audioManifest.js) |
| Village props | done, first pass | well, scarecrow, hay, woodpile, wheelbarrow, chopping block, trough; farm cleared of trees |
| Village interior density/paths | open | to follow the level-layout skill |
| M1 to M6 flow polish, audio, credits screen | open | RELEASE-PLAN-45 steps 6-9 |
| Music licences (8 beds) | done | replaced with CC0 loops (RandomMind, Abstraction), levelled + seam-crossfaded by scripts/build_music.py; `SHIP=true npm run verify` passes. Mood fit needs Van's ears |
