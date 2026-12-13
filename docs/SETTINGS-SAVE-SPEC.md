# SETTINGS THAT STAY SET (QUEUE 18 "professional finish")

**Found 2026-12-14:** nothing in Settings survives a reload. Volumes, key rebinds, aim invert, threat indicators, the
objective arrow and the weather toggle all reset to defaults every time the game starts (controls.js: "persists later").
A player who turns the music down or rebinds a key has to do it again every session.

**Reference:** every PC game (Stardew, Hollow Knight, Celeste): settings belong to the PLAYER on this machine, not to a
save file. They load before the title, apply everywhere, and "Reset to defaults" really resets them.

## What it does
- **One record per machine:** `emberfall:settings` through the storage adapter (`src/systems/storage.js`), holding
  `{ v: 1, keyboard, gamepad, options }`. Not per save slot: a New Game keeps your volumes and keys.
- **Saved on every change** (each adjust, toggle, rebind, reset) and on closing Settings. No "Apply" button.
- **Loaded once at boot**, before the title builds its sounds or the input layer reads keys, MERGED over the defaults:
  a setting added later (like `weatherFx`) gets its default; an unknown or broken value is ignored; a damaged record
  (bad JSON) falls back to defaults and never blocks the game from starting.
- **Volumes apply at once** on load (the master volume sets the sound manager), so the title theme starts at your level.
- **Reset to defaults** writes the defaults back, so the reset survives a reload too.
- **Modifiers** (Blood & Gore, Big-Head, Loot-Rich): they did not save; the plain ones now join the same record. The
  age-gated modifier and the 18+ confirmation are NEVER saved: they are asked for each run, and a hand-edited record
  cannot switch them on.
- **Found while building:** the master slider also set the global volume while every sound already scaled by master,
  so master was applied twice (50% played at 25%). Now one path; moving a slider re-levels the music and ambient at once.
- **Tests:** a unit test for load/merge/save/damage (pure, memory storage); a runtime test that changes the music
  volume and a toggle with real keys, reloads the page, and finds them still set.
