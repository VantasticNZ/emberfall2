# CUTSCENES (Van's wishlist "a few cutscenes, done well"; ROADMAP M2/M7) — 2026-12-14

> **STATUS 2026-12-14: slice 1 BUILT.** src/systems/Cutscene.js (runner; unit 4/4), src/data/cutscenes.js (M6's four
> scenes), OverworldScene `_cutHost` + hooks (before a node; Esc skips; E/arrows locked; cleanup on close). Player-pass
> changes from eyes-on: the eruption now turns the clock to night (a wash over 8 am read as day); Bram throws you
> clear so the fire wall falls BETWEEN you (it covered you both); the dawn is the next morning's 05:38 grey light with
> an ash wash and smoke from every roof that burned (the first try looked like a sunny day). Runtime T54 3/3.
> **Slice 2 BUILT 2026-12-14: the return.** After "Ten winters gone" you walk up the south road into the square, grown,
> and the villagers you pass turn to look; their bubbles say what they remember (kind childhood: hearts; cruel: a wary
> '?'; in between: '...'). Then the banner and M7 as before. The player-pass found an older bug here: a time skip
> from indoors left the black indoor backdrop over the town (fixed, I55). Runtime T54 4/4.
> Known gap (art): the buildings stand whole at dawn while the text says "grey ash where the village stood"; burnt
> building art is a GAP (DEFERRED), the smoke + ash light carry it for now.

**Why:** the biggest moment of Act 1, the night Greenhollow burns, is told in four text boxes. It should be SEEN:
the flame erupts, the town catches, Bram runs to you, the beam falls between you, dawn comes grey, Sela walks out of
the ash. **Reference:** Stardew Valley's event scripts (a plain list of commands: move an actor, speak, emote, pause,
move the view, fade), Zelda: A Link to the Past's opening (rain, the uncle, a short walk, no long text), Undertale's
small staged beats between lines. Short, skippable, built from the game's own actors, never a movie.

## The runner (write-once system; content is data)
- `src/systems/Cutscene.js`: plays a list of steps in order, each awaited. Steps (data):
  - `{ bars: true|false }` letterbox bars slide in/out (0.4 s), the HUD hides while they are in.
  - `{ view: 'player'|'<actor>'|{x,y}, ms }` the camera eases there (Sine.inOut); `{ view: null }` follows the player again.
  - `{ walk: '<actor>', to: 'player'|{dx,dy}|{x,y}, speed }` an actor walks with its real walk animation and stops facing the way it went.
  - `{ face: '<actor>', dir }`, `{ emote: '<actor>', icon }` (the existing emote bubbles).
  - `{ actor: '<name>', at: {dx,dy}|{x,y}, from: '<npc name>' }` spawns a temporary actor (an existing cast member's
    look) for the scene only; removed when the scene ends.
  - `{ shake: ms, i }`, `{ flash: 0xRRGGBB, ms }`, `{ fade: 'out'|'in', ms, colour }`, `{ tint: 0xRRGGBB, ms }` (screen wash).
  - `{ sfx: key, vol }`, `{ wait: ms }`, `{ call: '<scene method>' }` for the few effects that already exist (the burn FX).
- **Hooked to dialogue nodes:** `CUTSCENES['M6:flee'] = [...]` plays BEFORE that node is shown; the dialogue box is
  hidden while it plays and returns with the node. A scene plays once per dialogue run.
- **Player control:** movement, attack and menus are locked while a scene runs. **Esc skips** the rest: every
  remaining step jumps to its end state (actors placed, view set, bars out), so skipping never leaves the world wrong.
- **Never stuck:** each step has a time limit (its ms + 3 s; a walk gives up after 6 s and the actor is placed);
  a scene ends even if an actor is missing (the step is skipped and logged).
- **Save:** no save during a scene; the autosave runs after it ends.

## Slice 1: "The Night It Burned" (M6), about 25 s if watched, all skippable
1. `M6:night` (before the first line): bars in; the view eases to the festival bonfire by the fountain; a deep
   rumble; a white flash and a hard shake (the flame ERUPTS); the burn FX starts (the existing fire on the roofs,
   embers, the red pulse); villagers' '!' ripple; the view eases back to you. Then the line.
2. `M6:flee` (before Bram speaks): Bram runs from the forge to you (a real run, fast); he faces you; a crash and a
   shake; a burst of flame lands between you (the existing flame sprite, large, for the rest of the scene). Then his line.
3. `M6:grief` (before the dawn line): slow fade to black (1.2 s); the fire and red pulse cleared under the black;
   a grey-blue dawn wash; fade in on you alone, the bonfire spot scorched. Then the line.
4. `M6:sela` (before Sela speaks): Sela (a temporary actor in her own look) walks in from the south edge of the
   view and stops beside you. Then her line. The time-skip card follows as now.

## Edge cases
- The child in an interior when M6 starts: M6 is kicked only outdoors already (`_kickQuest` waits); unchanged.
- Bram not loaded (a different chunk): the walk step skips, he is placed beside you.
- Reload during the scene: the quest restarts at its saved step; no scene state is saved.
- Window resize mid-scene: bars are drawn on the UI camera at the current size.

## Tests
- Unit (`Cutscene.test.js`, a fake scene): steps run in order; skip lands every step's end state; a missing actor
  skips the step; a step that never finishes times out.
- Runtime T54: start M6 as the child, press real E through it; each scene plays (the bars appear, Bram ends beside
  the player, the view returns, the fire is cleared by the dawn); a second run with Esc skips each scene and the
  dialogue still reaches the time-skip; no page errors; the grown hero arrives as before.
- Eyes-on: screenshots of the eruption, Bram's run, the dawn and Sela.

## Later (DEFERRED)
- The return (M7 arrival): a walk into the rebuilt square with the view leading. Slice 2.
- Voiced lines: waits on Van's voice decision.
