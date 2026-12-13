# CHORES — honest work for honest coin, Fable-style (HARD RULE 12)

Status: BUILT (2026-12-13): the anvil, the chopping block, the brook in Greenhollow; unit `WorkGame.test.js` (6), runtime T27 (6,
real keys). Found and fixed on the way: the woodpile + chopping block sat hidden behind the farm barn's roof (moved into the
open beside the anvil); the region loader drops data keys it doesn't list (`workSpots` had to be passed through in worldmap.js). Van: "would be good to have a few Fable-esque chores to earn money for grinding."
Decisions in §9 taken under the loop rule; Van may overturn.

## 1. What exists
`Economy.doJob` pays fixed gold (+ items/skill) for five jobs in `src/data/economy.js` (woodcutting 8g + 2 timber,
fishing 6g + 3 fish, Hodge's helper 15g + ore + the smith skill, Pem's deliveries 12g, the bounty board 40g at act 2).
Nothing in the world starts a job: they are unplayable. The props for three spots are already placed in Greenhollow
(the anvil out front of the forge, the woodpile and chopping block, the pond).

## 2. Reference behaviour (RULE 3)
Fable's blacksmithing / woodcutting / bartending: a short timing game; a streak multiplier makes skill pay; the
employer comments on how you did; you can grind it as long as you like, and the day moves on while you work.
Stardew's fishing bar: one button, readable at a glance, satisfying when you nail it.

## 3. The work game (write-once system: `src/systems/WorkGame.js`, pure logic, unit-tested)
- A **shift** is 8 strokes. A marker sweeps a bar left-right; a **sweet zone** sits somewhere on the bar, with a
  thinner **perfect** core. Press the action key (E) to strike.
- Each stroke grades **perfect / good / miss**. Perfect and good build a **streak**; a miss breaks it.
- The marker speeds up a little with every stroke; the zone moves to a new place after each strike.
- **Pay** = the job's base gold x the shift's multiplier: 0.5x (all misses) up to 2.0x (a perfect run), from the
  hit quality plus a streak bonus (Fable's chain). Items are paid only on a passing shift (half or more hits).
- One shift advances the clock by an hour (the day moves on: work is time spent, not free money).

## 4. The spots (data: `workSpots` on a region; Greenhollow first)
| Spot | Job | Feel | Employer line (by grade) |
|---|---|---|---|
| The anvil, out front of the forge | `smithing_help` (Hodge) | a slow heavy sweep; a clang per strike | Hodge: "You hit it like it owed you money. Good." / "Steel's not dough, lad." |
| The chopping block (beside the anvil) | `woodcutting` | a quick sweep; a chop per strike | "Tidy splits." / "That log will need therapy." |
| The pond's edge | `fishing` | a narrow, jittery zone (the fish fights) | "A fine catch!" / "The fish are laughing at you. Collectively." |
Deliveries (a walking route) and the bounty board (combat) are their own things; logged for later.

## 5. Presentation
The bar is drawn on the UI camera (never the world camera: the interior-camera lesson), centred low on screen, with
the job's name, the strokes left, the streak and the coin so far; each strike flashes its grade (PERFECT / GOOD / MISS)
with the job's sound (anvil clang = `sfx_hit`, chop = `sfx_chop`, splash = `sfx_charge_impact` softened). At the end, the
pay and the employer's line show as the choice ledger does. Movement is locked during a shift; B quits (pays nothing).

## 6. Who can work
Adults (the child has M2's chores and the leash). Hodge's anvil only by day (his shop's hours). No daily cap: grinding
is allowed, and the clock moving is the cost.

## 7. Edge cases
A shift interrupted by a menu or a region change pays nothing. Pay rounds to whole gold, minimum 1. Re-entering the
spot starts a fresh shift. Volume follows the sfx setting.

## 8. Tests
- Unit (`WorkGame.test.js`): grading at the zone edge, the streak and its break, the multiplier bounds (0.5 / 2.0),
  speed-up, a full shift's pay for a scripted perfect run and an all-miss run.
- Runtime: an adult at the chopping block starts a shift with a real E; real E strikes count down to the end; gold
  goes up by the computed pay; the clock moved.

## 9. Decisions taken (loop rule; Van may overturn)
1. Three spots first (anvil, woodpile, pond), all in Greenhollow; other regions get their own (a Marsh peat-cut, a
   Peaks ore-sort, a Saltbreak net-mend) in later passes.
2. 8 strokes a shift, 0.5x-2.0x pay: a skilled shift at Hodge's pays 30g, enough to matter in act 2, not enough
   to break the economy.
3. No daily cap; the hour per shift is the brake.
