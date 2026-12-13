# STANDING IN WORDS — people say what they remember (HARD RULE 12)

Status: BUILT (2026-12-13). From CHOICE-WEIGHT-SPEC §5 (standing) and Van's ask that choices be *felt*. Standing moved
prices only; nobody mentioned it. Now they do. Decisions in §5 taken under the loop rule; Van may overturn.

## 1. Reference (RULE 3)
Fable: villagers react to your renown and alignment as you pass ("It's the hero!" / "Run!"). Stardew: friendship
hearts change what a villager says to you. Both make an invisible number audible.

## 2. Behaviour
- A named NPC with a personal standing key (Phil, Hodge, Bram, Pell, Sela, Maren, Tam, Hagga, Mara, Ada) speaks a
  **warm** line at standing >= 2 and a **cold** line at <= -2.
- Any other villager speaks for their **place** (Greenhollow, Mirefen, the Peaks, Saltbreak, Emberwood) at >= 3 / <= -3.
  Interiors count as their village (`placeOf`).
- Neutral standing changes nothing: the NPC's own greeting, karma and purity lines run as before.
- A **deed echo** (greetByDeed: a specific memory) still wins over the general mood.
- Shopkeepers open their counter directly (unchanged); their mood shows in the title ("friend's price" / "marked up").

## 3. Data
`src/data/standing.js`: `NPC_STANDING` (name -> key), `placeOf(regionKey)`, `STANDING_GREET` (warm/cold lines per key),
`standingLines(name, region, get)`. The scene's `_greetSet` asks it after the deed echo.

## 4. Tests
Runtime T28: a Greenhollow villager's line is neutral at 0, warm at +3, cold at -3 (real E); Phil's personal line at +2.

## 5. Decisions taken (loop rule)
1. Thresholds 2 (person) / 3 (place): one big choice moves a person, a village needs a pattern.
2. One or two lines per mood for now; more variety comes with the voice pass.
