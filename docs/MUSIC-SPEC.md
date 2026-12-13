# MUSIC + STINGS — full-expectation spec (HARD RULE 12)

Status: SPEC, decisions taken under the loop rule (Van said "do those" to the gripping list 2026-12-13; per
`loop-no-blocking-questions` the recommended option is taken and listed in section 7). Milestone 2, BUILD-LOOP 13.

## 1. What exists (audit, RULE 4)
- **Region beds: BUILT.** 11 CC0 loops (`src/data/audioManifest.js`): green (GH/routes), marsh, peaks, coast, ember,
  sacral (chapel/Spire), town, home, tavern, cemetery, dungeon. `_musicForRegion` picks per region/interior;
  `_setMusic` crossfades (0.8 s out, 1 s in); ambient beds (birds, wind) underneath. Volumes from Options.
- **Missing:** (a) nothing marks DANGER: a monster waking changes nothing in the sound; (b) no musical STING for a
  secret found, a puzzle solved or a quest completed (all use the UI click `sfx_confirm`); (c) the TITLE is silent,
  and the cold open's wind cue silently does nothing (the title never loads `amb_wind`).
- **Library:** no CC0 stings exist (the Kenney packs are clicks/switches/foley). GAP -> we MAKE them (Van
  2026-12-12: "create some yourself"): synthesised in code, our own work, no licence question.

## 2. Reference behaviour (RULE 3)
Zelda/Pokemon-style games: a short rising phrase when a secret opens; a resolved cadence when a puzzle clicks; a
fuller flourish when a quest completes; and the world music ducks under a pulse when enemies engage, easing back
when the fight ends. Stings are short (0.6-1.6 s), never loop, and duck the bed briefly so they read.

## 3. The stings (generated, `scripts/gen_stings.mjs` -> `public/audio/sting/*.wav`)
| Id | When | Shape (original phrases; no borrowed melodies) |
|---|---|---|
| `sting_secret` | a SECRET chest (one a route lists in `anatomy.secrets` / `falseTrail`) is opened; a hidden path is found | 5 soft bell notes rising, a little shimmer, ~1.3 s |
| `sting_solve` | a puzzle gate latches open (Puzzle solve) | 3 plucked notes ending on the home note, ~0.9 s |
| `sting_quest` | "Quest complete" | a warm 4-note phrase over a low fifth, ~1.6 s |
| `tension` (loop) | the danger layer (section 4) | a low tom pulse (~84 bpm) over a dark drone, 2.86 s seamless loop |
All are synthesised (sines with harmonics, exponential decays, a light feedback-delay room), 22.05 kHz mono WAV,
normalised to -3 dBFS, small (<120 KB each). Played through the sfx volume (stings) / music volume (tension).

## 4. The danger layer
- ON when any live enemy is AWAKE (aggro) or a boss fight is active: the region bed ducks to 40% over 0.6 s and the
  `tension` loop fades in to 0.5 x music volume over 0.8 s.
- OFF 2.5 s after the last enemy sleeps/dies (no flutter in and out as an enemy roams at the edge): tension fades out
  over 1.5 s, the bed returns to full.
- Never in childhood (there are no monsters), never in a safe zone (enemies there don't aggro, so it follows).
- A region change while ON: the new bed starts ducked; the layer keeps running.

## 5. Title + cold open
- The title menu streams `mus_sacral` (Reverence) in after load and fades it in (no boot decode cost: loaded by the
  title's own loader after create, the menu works while it decodes). Char-select keeps it.
- The cold open fades the title music out and plays `amb_wind` (also streamed); the myth cards keep the wind; the
  Overworld then starts its own beds as today.

## 6. Edge cases
- Audio locked until the first input (browser autoplay rule): Phaser unlocks on the first key; the title fade-in
  waits for unlock. Volumes of 0 in Options: nothing plays (all multiply by master x channel).
- Rapid stings (two chests in a row): each plays; the bed duck is re-armed, not stacked.
- A sting during dialogue plays normally (they are rewards, often opened by dialogue).

## 7. Decisions taken (loop rule; Van may overturn)
1. Stings are generated in code, not fetched: no licence risk, and we can tune them.
2. The danger layer ducks the bed and adds a pulse, rather than swapping to a separate battle track (fights here
   are short, field encounters; a full track swap for a 10-second scrap is jarring).
3. The title uses the existing Reverence loop rather than a new theme until a main theme exists.

## 8. Tests
- Unit: `gen_stings` writes 4 valid WAVs with the expected durations (the script asserts its own output).
- Runtime: on the Belt, an adult approaching the adder turns the layer ON (bed ducked, tension playing); walking
  away turns it OFF after the grace; solving the toll gate plays `sting_solve`; opening `belt_cache` plays
  `sting_secret`; the title has music playing once unlocked.
- Eyes/ears for Van: do the stings sound good; is the pulse too much.
