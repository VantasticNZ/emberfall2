# SAVE SLOTS (QUEUE 18, professional finish, 2026-12-14)

> **STATUS 2026-12-14: BUILT.** src/systems/saveSlots.js (keys, slot line, latest), TitleScene (Continue = latest,
> Load Game, New Game slot pick + start-over confirm defaulting to No), OverworldScene (the slot from the Title or the
> last one; `systems.meta` summary + play time on every save; per-slot look). Unit 3/3, runtime T53 2/2 (real keys),
> T5 + T44 unchanged. Eyes-on: the Load list and the confirm. The summary lives under `systems` because
> SaveManager.hydrate keeps only known top-level fields.

**Why:** one save means a second playthrough (or a sibling) wipes the first, and a choice-driven game invites a second
run. **Reference:** Stardew (a Load list of farms with name, day and money), Zelda (three files, each a line: name,
hearts, time played), Undertale (one save, but the game is built around it; not us).

## Behaviour
- **Three slots.** Slot 1 keeps the existing storage key (`emberfall:world:overworld`), so every save made before this
  change is Slot 1, untouched. Slots 2 and 3 are `emberfall:world:slot2` / `slot3`.
- **Title menu:** New Game · Continue (only with a save) · Load Game (only with 2+ saves) · Settings · Credits.
  - **Continue** opens the most recently saved slot.
  - **Load Game** lists the three slots; Enter loads a full one; an empty one says "Empty". Esc goes back.
  - **New Game** with no saves at all goes straight to character select in Slot 1 (the first-run path is unchanged).
    With any save, it first lists the slots: choose an empty one, or a full one and confirm "Start over in Slot N?
    This erases it." (default: No). Then character select.
- **A slot line:** `Slot 2 · Day 4 · Saltbreak · grown · 1h 12m` (child saves say "child"; play time from the save).
  An old save without the summary shows `Slot 1 · Day N · saved game`.
- **Per-slot look:** the child look chosen at character select is kept per slot (`ember:childPreset:<slot>`, Slot 1 also
  the old key), so loading Slot 2 never wears Slot 1's face.
- **The slot in play:** the game saves only to the slot it was started in; autosave, F5 and the Saved cue unchanged.
- **Play time:** counted while the game runs (paused when the tab is hidden), saved with every save.

## Edge cases
- A damaged slot (bad JSON) lists as "Damaged save" and cannot be loaded, never crashes the title; the others work.
- Settings stay per machine (not per slot). The cold-open/intro "seen" flags stay per machine.
- Deleting a slot: only by starting over in it (a Delete option is deferred).

## Tests
- Unit (`src/systems/saveSlots.js`): slot keys, the summary line from a raw save (new, old, damaged), most-recent pick.
- Runtime T53: Slot 1 has a game; New Game into Slot 2 (real keys on the title) leaves Slot 1 byte-identical; the
  Load list shows both; Continue opens the most recent; the slot-2 game saves to slot 2 only.
