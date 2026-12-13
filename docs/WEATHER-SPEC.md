# WEATHER — slice 1 (QUEUE 17 "living town")

**Reference:** Stardew Valley (a rainy day is a whole day: rain over the town, quiet sound, NPCs indoors-ish; the
first day is always fine), Zelda: Minish Cap / Link's Awakening (a region's mood: the swamp is always misty).

## What slice 1 does
- **Rain days.** Each in-game day rolls its weather once, seeded by the day number (stable across saves and reloads).
  About one day in four rains in the open lands (Greenhollow, the Belt, the Foothill, the Coast, Emberwood).
  **Day 1 is always fine**, so the first impression is the sunny village.
- **What rain looks like:** slanting streaks over the whole screen (drawn on the screen camera, under the HUD and
  dialogue), a soft cool grey tint over the world, and small splash ticks. No coloured boxes; all drawn in code.
- **What rain sounds like:** a looping rain bed we generate ourselves (`scripts/gen_weather.mjs`, filtered noise with
  drops; no licence risk), played on the ambient/music volume. It fades in/out over ~1.5 s, never cuts.
- **Indoors** (any interior) and in regions with their own weather: no rain, no rain sound.
- **The Marsh is always misty:** slow drifting mist banks over the screen in the Marsh, whatever the day. (The Peaks keep
  their wind; snow is a later slice.)
- **The HUD** says it: the time line reads "Morning · Rain · Day 3" on a rainy day.
- **Settings:** "Weather effects ON/OFF" (accessibility: moving streaks can bother some players). OFF hides the streaks
  and mist (the tint, sound and HUD word stay, so the day still reads as rainy).
- **Persistence:** none needed: the weather comes from the day number, which already saves.

## Edge cases
- Changing region mid-rain: the rain stays (same day) unless the new region is indoors or has its own weather.
- The ending, the cards, the credits, the title: no weather (they cover the screen anyway; the layer sits below them).
- A sleep (new day) re-rolls; the weather word on the HUD updates at once.

## Not in slice 1 (DEFERRED)
- Grazing animals (sheep, cows, pigs: the LPC farm animals are licence-clean and vetted) need a PASTURE: Greenhollow is
  full and the Belt is forest. When: a pasture area in WORLD-SCALE phase 2 (or a Greenhollow layout pass Van approves).
- NPC daily routines across the day: wait on Van's day/night decision (DEFERRED "DAY/NIGHT CYCLE").
- NPCs reacting to rain (umbrellas, lines, going indoors), snow in the Peaks, thunderstorms.
