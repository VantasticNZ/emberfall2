# DAY AND NIGHT (the clock runs during play) — Van decided YES, 2026-12-14

> **STATUS 2026-12-14: BUILT (slice 1)** — the clock runs for grown-ups at the weighted pace (`rateAt`, ~14 min light / ~4 night), stops in menus/talk/shops/work/cutscenes/ending/transitions, childhood frozen; the light (`lightAt`: rose dawn, amber dusk, blue night) on the screen camera under weather and HUD, interiors lit; every shop keeps dawn-to-dusk hours (Rolo the fence never closes). Tests: unit TimeOfDay (pace, light, hours), runtime T48 (real-key walk, dialogue stop, night tint, shop shut, villagers on open ground at all four phases, interiors lit). FADES 2026-12-14 (Van: "smooth transitioning, not a sudden switch"): the shown light always EASES toward the clock's (DAYLIGHT_EASE_S 0.6, ~2 s for a full night-to-day swing), so sleeping, working an hour, growing up or stepping out of a door fades, snapping only while the screen is black; the clock runs on real time (the 0.05 s physics cap slowed it under 20 fps); pace now ~20 min light / ~6 night. Runtime T48 checks the fade is part-way 0.15 s after a jump. SLICE 2 DONE 2026-12-14: a villager asleep at their night post shows a 'zz' every few seconds and answers E with their own sleepy line (time.js SLEEPY_LINES, cycling), while a quest beat, a paused conversation or a give-back they host still runs first; unit TimeOfDay (8), runtime T51 (real E). Still to do: window/lamp glow at night (DEFERRED with lamp art).

**Today:** the clock only moves when you work (+1 hour) or sleep (next morning). NPC schedules (dawn/day/dusk/night
posts), shop hours (`dayOnly`), night-only quests (NIGHT1) and repair timing are all built but almost never fire.

**Reference:** Stardew Valley (a day is ~13-20 real minutes, the clock stops in menus and talk, shops keep hours, people
keep routines, evenings darken), Zelda: Link's Awakening / Minish Cap (night as a mood, never a punishment).

## Pace
- A full day takes **about 26 real minutes** (Van 2026-12-14: "don't make days or nights too short"): daylight (dawn to dusk, 5:15am-7pm) about **20 minutes**, night about
  **6 minutes** (night runs faster, so you are never stuck in the dark waiting). Tunable in `src/data/time.js`.
- The clock **stops** in menus, Settings, dialogue, cutscenes/cards, the ending, and while the game is paused or the tab
  is hidden. It **runs** outdoors and indoors (Stardew: time passes inside too).
- **Childhood keeps story time.** The childhood is scripted ("A Greenhollow Morning", the festival night, the burning),
  so the clock does not run until you are grown (after the ten-winter skip). Logged, not silent.
- Work still costs an hour; sleeping still skips to 7am next day. There is **no forced bedtime**: the night just
  passes (no pass-out, no gold lost).

## What you see and hear
- **Light:** outdoors the world tints with the hour, on the WORLD camera only (HUD and text never darken):
  dawn a faint rose, full day clear, dusk a warm amber, night a deep blue wash (about 50% at its darkest), each easing
  into the next over game minutes, never a jump. Interiors stay lit. Rain and mist sit on top as now.
- **Windows and lamps glow** at dusk and night where a light source already exists (forge glow, hearths); more lamp
  art is a later look pass (DEFERRED).
- **HUD:** the clock word already follows the hour (Morning / Midday / Afternoon / Evening / Night) with sun/moon.
- **Sound:** birdsong by day; at night the bed is the wind bed (crickets are a later sound pass, DEFERRED).

## What changes in the world
- **People keep routines:** on each phase change NPCs walk to their schedule post (work by day, chat at dusk, home or
  sleep at night). A sleeping NPC still answers E with a short sleepy line, never silence.
- **Quest givers stay reachable:** a main-quest giver is never somewhere you cannot reach at any hour (checked by a
  test across all four phases). If a giver's night post is unreachable, they stay at their dusk post.
- **Shops close at night** (already in data: "Closed for the night."). The tavern stays open.
- **Night-only content opens:** NIGHT1 (the Marsh wader) and any `phase: 'night'` site.
- **Days pass:** rent, mending of broken things, weather (a new day can bring rain, fading in) all follow the day count.

## Persistence
- The clock is saved with the game (minute of the day and day count) and restored on load.

## Tests
- Unit: the weighted rate (14 min of daylight, 4 of night), childhood frozen, pauses.
- Runtime (real input): the clock advances while walking and not while a menu or dialogue is open; night tint is on
  outdoors and off indoors; a shop says "Closed for the night." at night; an NPC moves to its night post; every main
  quest giver is reachable at dawn, day, dusk and night.

## Deferred (logged)
- More lamp/window art; cricket/night ambience; a clock-speed setting; NPCs reacting to rain.
