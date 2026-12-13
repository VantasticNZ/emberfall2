# OPENING HOOK — full-expectation spec (HARD RULE 12)

Status: SPEC, decisions taken under the loop rule (Van said "do those" to the gripping list 2026-12-13; per
`loop-no-blocking-questions`, the recommended option is taken and logged in section 9; Van can overturn any of
them on review). Milestone 2 of THE PLAN TO 1.0 (`ROADMAP.md`).

## 1. Why
Today a new game opens with three myth cards ("Long ago the land was cold and dark...") and then a warm, slow
childhood morning. Both are good, but nothing in the first ten minutes tells the player that something terrible
is coming or that their choices matter. A cold open (a short flash-forward) and a thread of small wrong things
through the childhood fix that without changing the story.

## 2. Reference behaviour (RULE 3)
- **The cold open:** the film/TV cold open, and in games: a brief playable glimpse of the end before "earlier"
  (the pattern used by many story RPGs and action games). It is short (20-40 s), playable or semi-playable, ends on
  a question, and is never explained until it pays off.
- **The mystery thread:** small, deniable wrong notes in a happy place (the slow-boil village before the fall):
  each is noticeable, none is explained, and each one is called back later so the player feels it was planned.

## 3. The cold open (what the player sees and does)
Placement: Title -> New Game -> character select -> **COLD OPEN** -> the three myth cards -> the childhood.
(After character select so the grown-up in the cold open wears the look the player just chose.)

Beat by beat (about 30 s, every beat skippable as a whole after the first viewing):
1. **Black, then sound:** wind, a low hum. Letterbox bars (top and bottom, 10% each).
2. **Fade in on a stone stair in the dark**: the Hollow Spire's upper steps (existing Spire tiles), lit only by a
   pulsing ember-light far above. The grown-up hero (the chosen look, adult body) stands at the foot.
3. **Control is given (up only):** a small prompt "W" fades in. Walking up the stair moves the camera with you.
   Other keys do nothing; no HUD, no menu. If the player waits 6 s, the prompt pulses once more.
4. **Halfway up, the voice** (no portrait, centred text, slow type): *"You came back."* Then, two steps later:
   *"After everything. Will you free me... or bind me again?"*
5. **At the top: the flame** (the chapel-flame sprite, scaled up, with ember particles) flares white. Screen
   whites out with a rising tone.
6. **Card:** *"Ten winters before that, and a few more..."* then the existing myth cards, then the childhood.

What it must NOT do: no combat, no name of the god, no answer to the question, no save written, no deeds or karma
touched. It is a promise, not a scene the systems know about.

## 4. The mystery threads (one per childhood quest, each with a later payoff) — BUILT 2026-12-13
The table in `src/data/mysteryThreads.js` is the source of truth; verify MYSTERY-THREADS checks every seed and payoff.
| Quest | The wrong note (as built) | Payoff (as built) |
|---|---|---|
| M1 morning | A grey-haired woman in plum (Sela's own look) watches from the pine edge east of the cottages, in view from the first step outdoors; within 4.5 tiles she steps back into the trees and fades, gone for good (a chunk flag). No villager line (the sight alone carries it). | M7 `sela`: "I watched you once, on a summer morning, from the edge of the green; you did not see me." |
| M2 chores | Mara: "And they'll not go near the Flame this week. Won't lay when it hums like that. It never used to hum." | M10 `truth` (Hagga): "The beasts always knew: a hen won't lay beside a living thing in pain." |
| M3 the coin | The purse's old brass clasp is "stamped with a flame inside a ring of chain". | SP1 `piece` (the Peaks records): every order sealed with the same mark, "the mark on a merchant's purse in Greenhollow". |
| M4 the boarded cave | Tam's line: the boards are warm to the touch on a cold morning, "as if something under the hill were breathing" (every path; the weeping-flame carving stays on the explore path). | M16 `enter` (Ember Hollow): the stone underfoot is warm, "like the boards of a cave mouth far to the north". |
| M5 the festival | A new `cloak` page: a cloaked woman calls to the Oracle and two acolytes walk her away into the dark. | M8 `hagga`: "I saw you once, at the festival, the year it burned. I tried to warn them. They walked me out of my own village." |
| M6 the burning | (the eruption pays off M1-M5) | — |

Rules: each thread is ONE short beat (a line or a sight), optional to notice (the quest never waits on it), and
uses existing NPCs and props. Every payoff line is added in the same commit as its thread, so no thread is left
hanging (the STORY CONTINUITY gate: every set-up has a pay-off).

## 5. Visuals and audio
- **Have:** Spire stair tiles (Spire region), the chapel flame sprite + ember particles, the player Character with
  the chosen parts in the adult body, CardSequence for the text, the generated letterbox. No new art.
- **Audio:** reuse `amb_wind`; the hum = the existing ember/sacral music bed at low volume; the white-out tone =
  an existing sting (`sfx_confirm` pitched down) until the music item (queue 13) supplies a proper sting.
- Readable at 768 x 432; the voice text uses the dialogue font, centred, never over the hero.

## 6. States and sequencing
`coldopen` mode in TitleScene (like `cards`): `fade-in -> walk (input: up only) -> voice-1 -> voice-2 -> top ->
whiteout -> card -> myth cards`. Esc: on first viewing, does nothing (the same rule as the myth cards); after the
first viewing (`ember:coldOpenSeen`), skips the whole cold open. Continue (a loaded save) never shows it.

## 7. Edge cases
- The player holds a direction other than up: nothing moves; the prompt stays.
- The player never presses anything: after 25 s the walk completes itself slowly (no soft-lock).
- Window resize / focus loss mid-walk: the walk pauses with the game loop and resumes.
- A very fast skip spam: one skip only; the myth cards still show their own first-view rule.
- Accessibility: no colour-only signals; the voice holds long enough to read (letters x 45 ms + 1.2 s).

## 8. Persistence
`ember:coldOpenSeen` (local, like `ember:introSeen`). Nothing in the save file. Mystery threads are dialogue and
props only; each fires once per save through the existing quest step / deed memory (no new flags unless a thread
needs to remember it was seen, then a canonical id in `src/constants/flags.js`).

## 9. Decisions taken (loop rule; Van may overturn)
1. **Playable** (walk up the stair), not cards only — it is the stronger hook and costs no new art.
2. **The god speaks second person, asks free-or-bind** — it teases the endings without naming the Liberator /
   Warden / Tyrant paths.
3. **Hagga's childhood glimpse** is a cloaked woman walked out of the festival, paid off in M8 (she is first met in
   M8 by design, so this is a foreshadow, not a meeting).

## 10. Tests (the exhaustive table, built with the feature)
- Runtime: a fresh New Game shows the cold open between char select and the myth cards; real W walks the hero up;
  the voice lines appear in order; the white-out leads to the myth cards; the childhood starts as before (the
  existing T1-T3 still pass); no save key written during it; Esc does nothing first time, skips second time.
- Content gate: every mystery thread in section 4 has its payoff line present (a verify check over the thread table).
- Eyes-on for Van: the pace (30 s), the voice wording, the stair framing.
