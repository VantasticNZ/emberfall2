# REPUTATION (Van 2026-12-14: "prices soften too soon, after one easy quest; good deeds in one area affect that area;
# one place can like you and another hate you; plus a global overall morality")
> **STATUS 2026-12-14: slice 1 BUILT** (tiers, tier prices, keeper rule, Hated refuses, shift/crime standing, the HUD word on a plate; runtime T47, unit standing.test.js). **Slice 2 BUILT 2026-12-14:** the Journal's REPUTATION section (each place you have been, its tier word and a line, your nature as a word on the header, never a bar); the slow fade on arrival (one point per 10 days away, never past Known/Wary); the first-impression nudge (Saintly/Cruel = Known/Wary where you are a stranger, places only); runtime T55, unit standing.test.js. The morality-meter question is answered in the build as a word, not a meter: Van can still ask for a bar.

## What exists (src/data/standing.js)
- **Standing** is already kept per PERSON (bram, hodge, phil, ...) and per PLACE (greenhollow, mirefen, peaks,
  saltbreak, ...). Quest choices move it. People SAY what they remember (STANDING-TALK-SPEC).
- **The problem:** a shop's price = 1 - 5% x (place points + keeper points), from the FIRST point. M3 (an easy errand)
  gives Greenhollow +1 and Phil +1, so Pem's prices drop 10% within the first hour. A one-errand friend is not a friend.

## The new rule
- **Four tiers per place, earned slowly** (Stardew friendship / Fable towns): Stranger (0-2), Known (3-5),
  Liked (6-9), Beloved (10+); and the dark side: Wary (-1 to -3), Disliked (-4 to -7), Hated (-8 or less).
  Standing changes nothing until the first tier: **one or two errands never move a price.**
- **Prices by tier, not per point:** Stranger 0% · Known -5% · Liked -10% · Beloved -15% · Wary +5% · Disliked
  +15% · Hated: the keeper will not serve you (a line, not a price) until you mend it. The keeper's own standing
  adds at most one tier either way. Never better than -20% in total.
- **Places are separate:** what you do in Greenhollow moves Greenhollow; Mirefen does not hear of it. A choice that is
  felt across the world (the endings' big beats) moves several places, written in its data.
- **Global morality** = the existing Karma purity/morality axis. It does NOT set prices. It colours first impressions
  everywhere: a stranger's greeting (already built: greetByPurity) and, at the extremes, a +/-1 tier nudge in a place
  where you are still a Stranger ("they've heard of you").
- **Standing fades toward neutral very slowly** if you never return (one point per 10 days away), never past Known
  or Wary: places remember, but a grudge from years ago softens.

## Calibration (balance-check, 2026-12-14: best reachable standing from ALL quest choices)
Greenhollow 9 · Mirefen 5 · Saltbreak 4 · Emberwood 3 · Peaks 2 (worst: Greenhollow -11, Mirefen -6). Quests alone
cannot carry a place past Known outside Greenhollow, so standing ALSO grows from everyday deeds in that place:
- **a work shift** done well there: +0.25 (four good shifts = one point); **a gift or a favour** (later) +0.5;
- **theft seen / vandalism** there: -1 (already a fine; now also standing); **trading fairly** nothing (no grind).
- Tiers (points): Known 3 · Liked 6 · Beloved 9 · Wary -1 · Disliked -4 · Hated -8.
- **The keeper's own standing** adds one tier only once the PLACE is at least Known (Phil's +3 for the returned purse
  no longer drops Pem's prices on its own: Van's "after one easy quest" case).

## Showing it
- **HUD (grown-ups only):** a small reputation mark beside the clock: the tier word of the place you are in
  ("Greenhollow: Known"), shown for 4 s when you arrive or when it changes, then it tucks away. No numbers.
- **Journal:** a Reputation page: each place you have visited with its tier word and one line ("They wave you in.")
  plus your overall nature (from Karma: Kind / Fair / Hard / Cruel, the same words the game uses elsewhere).
- **A morality meter** was never planned in any doc. This spec adds it as the Journal's "your nature" line, not a
  permanent bar: a bar invites playing to a number (the Fable/inFamous problem). Van to confirm.

## Tests
- Unit: tiers from points; prices by tier; a single errand changes nothing; Hated refuses service; places separate;
  the slow fade stops at Known/Wary.
- Runtime: after M3 Pem's prices are unchanged; after enough Greenhollow deeds to reach Known they are 5% lower;
  the HUD shows the tier word on arriving in a place.
