# CHOICES THAT ECHO — slice 1 (QUEUE 16)

**Reference:** Fable (the village remembers the child), Mass Effect / The Witcher (a small choice comes back as a line
years later), Stardew (villagers talk about what you did). The engine is already built: an NPC's `greetByDeed` list
(first matching deed wins, before standing and karma lines). This slice is DATA plus two small, general fixes.

## The audit (2026-12-14)
- Big choices whose deed NOTHING outside their own quest ever mentions: the coin (`coin_returned`, `coin_kept`), the
  orchard thief (`orchard_covered` / `orchard_punished` / `orchard_recruited`), the cold hearth (`hearth_shared`,
  `hearth_hoarded`).
- BUG: a line written as a years-later memory ("you caught my Henrietta, years back, a child then") played to the
  CHILD right after the deed, because nothing kept it for adulthood.
- BUG: after GH1, Wren and Pip still greeted you shivering ("the fire'll come back"), whatever you did.

## What slice 1 does
1. **Memory lines wait for the grown-up.** A `greetByDeed` entry may say `adult: true`; it never plays to a child.
   Every line written as a memory is marked so, and verify ECHO-WAITS-FOR-ADULT fails a memory line that isn't.
2. **A memory may need two things.** An entry may say `and: '<deed>'` (both must be true) — Pip quoting the coin story
   only once his family's fire is lit.
3. **New echoes (all adult):**
   - **Phil:** returned the purse -> he tells the story at every market; kept it -> he never proved it, never forgot.
   - **Tam:** you spent the found coin on his honey-twist -> he still remembers the taste.
   - **Wren:** shared the fuel -> warm, grateful; kept or took it -> "we got through, no thanks to you".
   - **Pip** ("the kid who quotes your coin choice"): once his fire is lit, he repeats the village's story of your coin,
     whichever way you chose; if you left them cold, he hides behind his mum.
   - **Bracken:** covered for the orchard kid -> he found four coins on the gate post and knows it was you; hauled the kid
     in -> the kid's been at his hens since; recruited them -> apples keep walking off, "only since you've been back".
4. Lines are short, in each speaker's voice, and only say what really happened (each deed's own quest text was read).

## Not in slice 1 (DEFERRED)
- Prices that move with a deed beyond standing (standing already does it), and echoes for the theft and rent deeds
  (owners who remember a theft come with QUEUE 3, witnesses). Other regions' choices: as each region is rebuilt.

# CHOICES THAT ECHO — slice 2: theft and rent (2026-12-14)

> **STATUS 2026-12-14: BUILT** (src/data/echoes.js: theftEcho/landlordMood/landlordEcho; OverworldScene._greetSet calls
> them first; a return records `systems.amends`). Tests: src/data/echoes.test.js (4), runtime T52 (real E: cold after
> keeping, warm once after returning, the rent gossip once), T18 unchanged 8/8.

**Reference:** Fable (a town that knows you as the landlord who bled it dry), Skyrim (a shopkeeper who caught you
stealing stays cold), Stardew (gossip spreads what you did). The theft ledger (`systems.stolen[owner]`) and the rent
settings (`systems.homes[k].rent`) already hold the facts; this slice makes people SAY them, later, in their own turn.

## Theft (per owner, from the saved ledger; works for every named owner, no per-NPC data needed)
- **Seen and kept** (they asked for it back and you kept it): their greeting opens with a cold line on the next talk,
  then on every third talk after. Never forgiven by itself; a later return clears it.
- **Unseen and kept** (your conscience asked and you said nothing): the owner mentions ONCE that someone has been at
  their chest and how much went missing, not knowing it was you. (Dramatic irony; your choice stays yours.)
- **Returned**: the immediate thank-you already plays; ONE later meeting adds a short warm line ("still can't believe
  you brought it back"), and the thief record is gone.
- A data override is allowed per NPC (`theftLines: { cold, unseen, amends }`), else the shared pools.
- Priority: a theft echo comes before deed echoes and standing lines (it is personal), after quests, resumes, the
  give-back offer and the sleepy line.

## Rent (from what you charge NOW)
- If you lease a home and the rent is LOW, villagers in that home's town each say ONCE, in passing, that your tenant
  speaks well of you; if it is GOUGE, each says once that your tenant was counting coppers in the tavern. FAIR says
  nothing. Changing the rent lets the new truth be said (one line per villager per setting).
- Grown-ups only; never a quest giver mid-quest (quests come first anyway); never a keeper behind a counter.

## Tests
- Unit (`src/data/echoes.js`): the theft echo for each state (seen-kept cycle 1,4,7; unseen once; returned once), the
  landlord line per setting, nothing for fair, override lines used when present.
- Runtime T52: a real chest theft with a witness, keep it, and the owner's next greeting opens cold; a return, and
  the owner's later greeting is warm once.

