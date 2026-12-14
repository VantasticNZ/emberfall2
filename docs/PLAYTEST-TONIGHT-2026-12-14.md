# Play-test, tonight (2026-12-14)

## Start
1. In a terminal in `C:\Games\Emberfall2`: `npm run playtest`, then open http://localhost:4273/
   This is a FROZEN build of today's game (rebuilt 2026-12-14 evening with the East Road, the Coast's people and the lighthouse, `dist-playtest/`): I keep building in the
   source while you play, and nothing I change reaches this copy, so your game never reloads under you.
2. Title: **New Game**. Saves here are separate from the usual dev address (5273), so your normal save is untouched.
3. Pick a look you will recognise (a coloured outfit and a hair you like). You should see that same person,
   grown, climbing the stair in the opening, and again when you return after the time skip.

## What to look at (in play order)
1. **The opening climb:** is the grown hero clearly the child you picked? (Changed today.)
2. **The first hour in Greenhollow:** waking in Mara's cottage, the purse (M3), the first errands. Anything
   confusing, any moment you did not know what to do next, anything that felt cramped.
3. **The burning night (M6):** night falls, the fire, Bram throws you clear, the grey dawn, Sela. Too long?
   Too short? Does Esc skip cleanly?
4. **The return:** you walk up the south road grown, and the villagers turn to look (hearts if you were kind,
   a wary "?" if you were cruel). Does it land?
5. **As a grown-up:** Esc then the Journal tab: the Reputation section and "your nature". Prices at Pem's.
6. **Bosses, if you get that far:** how hard each felt and how many tries it took.
7. **Day/night and rain:** any sudden jumps in light, days or nights that feel too short.
8. **New: the East Road** (grown-up only; walk out of Greenhollow's east edge). Two ways along it: the cliff path
   (north, a fallen-rock gate: push the boulder onto the weight-plate) and the farm lane (south, the halfway fire).
   Look for two hidden chests, a joke at the end of the barley track, and two things you can't reach yet. The far
   end is the river-gorge: it needs the grapple from the Peaks, then the Coast: sand, sea, a wreck, and four
   people (Wenna by the wreck, Tam by the harbour pool, the warden at the road's mouth, Holden up his lighthouse).
   Does it feel like a journey or a corridor? Too long, too short?
9. **New: the lighthouse** (on the Coast's point, up the headland path). Made in-house today, in the LPC style.
   By day it stands dark; at dusk its lamp lights and burns through the night. Walk into its door: an oil store,
   then the stair to the lamp room where Holden sits (his quest, ST3, starts there now). Does it look like it
   belongs? The driftwood on the beach and at the brook mouth is new too.

## Faster routes (optional, a separate slot)
Add `?debug` to the address (http://localhost:4273/?debug). Then **G** opens every gate and **1-7** warp to
the regions (1 Greenhollow, 2 West Belt, 3 Marsh, 4 Peaks, 5 Coast, 6 Emberwood, 7 Spire). The East Road has no
warp: press 1 and walk east, or 5 and walk west. Use another slot
for this; it writes to that save.

## Telling me
Just write it in chat, any order, as rough as you like ("purse scene too wordy", "boss 2 too easy").
Every report goes into `docs/FEEDBACK-LEDGER.md` with its fix or its reason.

## Decisions still open (answer any, none blocks the build)
- Greenhollow bigger, about 104 x 80, so it feels less tight? (Recommended: yes.)
- Bosses: harder, and/or one more heart for the player?
- Voices: worth a licensed tool later?
- Your "nature" shows as a word in the Journal, not a bar. Keep it that way?
