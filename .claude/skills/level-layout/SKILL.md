---
name: level-layout
description: Principles and a checklist for laying out top-down RPG towns, interiors and outdoor areas in Emberfall (Stardew / Link's Awakening bar). Use before designing, re-laying-out or reviewing any map, room or region.
---

# Level layout for a top-down RPG

Use this before placing anything. Sketch first (blocks + arrows + one-line notes per area), then build.

## 1. The five things a player's mental map is made of (Kevin Lynch, applied to games)
- **Paths** — roads the player follows. Unmistakable (worn dirt/cobble, fences, lamp posts), curved, varying
  width. Main road wide, lanes narrow, secret paths hidden on purpose only.
- **Edges** — what stops the player. Must be *diegetic*: cliffs, river, dense forest, walls, hedges. Never a
  straight line of identical trees. Vary the edge: tree species, depth (2-4 rows, offset), rocks, a gap you
  can see through but not reach (shows the world continues).
- **Districts** — areas that feel different at a glance: ground texture, building style, props, sound.
  Greenhollow: square (cobble, fountain, shops), homes (gardens, washing lines), farm (tilled soil, coop,
  fences), orchard (rows of fruit trees), wood edge (darker, mushrooms), riverside (reeds, dock).
- **Nodes** — places where paths meet and people gather: the square, a well, a crossroads with a signpost.
  Put NPCs, benches, notice boards here.
- **Landmarks** — one tall, unique thing visible from most of the map (chapel spire, big old tree, windmill).
  The player orients by it. Every area should have a smaller local landmark too.

## 2. Composition rules
- **No empty floor.** Any 5x5-tile patch of plain ground gets variation: grass tufts, flowers, stones, a path
  wear mark, a shadow. Clutter clusters (3-7 items) beat even sprinkling.
- **Asymmetry.** Mirror layouts and grids read as artificial. Offset buildings, rotate fences, vary gaps.
- **Frame, then reveal.** Approach important places through a narrower space that opens up (gate, tree
  tunnel, bridge). Put the reveal in the camera view, not off-screen.
- **Lead with light and contrast.** Brighter/warmer path and objects pull the eye toward the goal.
- **Sightlines.** From each entrance the player should see the next point of interest (a door, NPC, chest
  glint, smoke).
- **Loops, not dead ends.** Paths should reconnect. A dead end must hold a reward (chest, view, secret).
- **Scale.** Small towns feel bigger with layered depth (fences in front of houses in front of trees), height
  changes (steps, a low cliff, a bridge), and partial views of things beyond reach.
- **Density gradient.** Busy at the centre (square), sparser toward the edges, wild at the boundary.
- **Life.** Animated things in every screen: smoke, chickens, birds, water, swaying grass, NPCs on routines.

## 3. Interiors
- Each room says who lives there (a smith's home has tools and soot; a widow's has a portrait and two chairs).
- Walls have depth (top wall face visible, window light patches on the floor).
- Furniture against walls, rugs in the middle, clutter on surfaces, one focal object (fireplace, altar, bar).
- Room size fits the content: a cottage is small and cosy, not a big empty box.
- Doors and exits obvious (mat, light from outside).

## 4. Process
1. Write the area's purpose in one line (what happens here, what the player feels).
2. Block out at tile level: districts as coloured blocks, paths as lines, landmark marked, entrances marked.
3. Check against §1 and §2 before dressing.
4. Dress: ground variation → big props → medium → clutter → life.
5. Screenshot at play zoom AND zoomed out. Zoomed out should read as a place, not a grid.
6. Walk it with real keys from each entrance.

## 5. Review checklist (report pass/fail per line)
- [ ] One landmark visible from most of the map
- [ ] At least 3 districts that differ in ground, props and sound
- [ ] Main path curves; no long straight corridors without a reason
- [ ] All edges are diegetic and varied (no identical tree row)
- [ ] No 5x5 patch of plain ground
- [ ] Layout is asymmetric when zoomed out
- [ ] Every dead end rewards
- [ ] Each entrance shows the next point of interest
- [ ] Something animated on every screen
- [ ] Interiors: focal object, clutter, wall depth, owner identity

## 6. Density numbers (docs/TOWN-DENSITY-STUDY.md, Van 2026-12-14 "first town looks tight")
- A town: **at most 4 people and 2 buildings per 1,000 tiles** (Greenhollow measured 11.5 and 4.3; Stardew's town ~2
  and ~1.2). **At most 6 people on one screen** at any phase (check their schedule posts).
- **3 clear tiles** between building footprints (5 at the square); every home gets a yard (garden, fence, washing
  line, path to its door) of 4-6 tiles.
- About a third of a town screen is open walkable ground, dressed (tufts, paths), never bare.
- Wall decor hangs clear of furniture (BUILD-RULES I43, runtime T46).
