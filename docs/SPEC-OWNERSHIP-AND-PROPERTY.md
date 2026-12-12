# SPEC — Ownership, Theft, Vandalism and Property (the Fable layer)

> Full-expectation spec (HARD RULE 12) from Van's ask, 2026-12-12: *"the game needs to introduce the morality
> purity thing and give you a chance before you take something that isn't yours ... develop that a bit and include
> if you break people's things (would need to be able to do that) ... and later things like buy houses like Fable."*
> Extends `ALIGNMENT-SYSTEM.md` (the two axes + the deltas table) and `SPEC-NPCS-LIVING-WORLD.md` §6 (deeds).
> Status: **REVIEWED 2026-12-12** — Van set the confirm rule (every time + an earned Conscience toggle). The other
> open calls took the spec defaults: witnesses matter (seen vs unseen), ownership work BEFORE the Spire, houses v1 as written.

## 0. What exists today (audit, 2026-12-12)
| Piece | State | Problem |
|---|---|---|
| Morality + purity axes, tiers, ending gates (`Karma.js`) | built | Never INTRODUCED. The player first meets purity as a number in the menu, if at all. |
| Private chests in homes (`c.private`) — 5 placed | built | Prompt says **"Open the chest"**, same as a free chest. Karma is charged AFTER: *"You took what was not yours."* No chance to choose. **Van's complaint.** |
| Trespass: knock / let yourself in / force a door; occupied homes worse; fines (`_addFine`) + guard confront | built | Good. The model for everything below. |
| Breakable crates/barrels (`cutObject`, `permanent`) | built | No owner: smashing a villager's barrel = smashing a dungeon crate. Most town barrels are plain props (not breakable at all). |
| Building deeds `{owner, price, rentRate, buyable}` on every building | schema only | Nothing reads them: no buying, renting, living in. |

## 1. Genre references (what we're matching)
- **Fable** — the red-hand ownership tell; stealing while seen = guards + fine; unseen = still a soul cost; buy any
  house, live in it or rent it out; rent level is itself a moral choice; the town's opinion of you shows.
- **Skyrim** — the prompt itself says **"Steal"** in red BEFORE you act; owned beds/items marked; witnesses matter.
- **Zelda / Stardew** — wild pots and dungeon crates are free to smash: ownership must be legible so the free
  stuff stays guilt-free (the "monster = guilt-free" principle of ALIGNMENT-SYSTEM §1 applied to objects).

## 2. OWNERSHIP — the one rule
Every container, breakable and building carries an **owner**: `null` (wild / yours / abandoned — free) or a
name (`'Pem'`, `'the household'`). One data field, read by ONE helper (`Ownership.of(obj)`), so prompts,
karma, witnesses and repair all agree. Defaults: anything inside a dungeon/cave/wild region = `null`; anything
inside a home/shop or placed on a town lot = the building's deed owner. **No silent cases:** a verify gate fails
if a town container/breakable has no resolvable owner.

### 2.1 The tell (before you act — "give you a chance")
- **Prompt text changes:** free = *"Open the chest"* / *"Search the barrel"*; owned = *"Take from Pem's chest"* in
  **red**, with a small red-hand glyph (Fable/Skyrim tell). You always know before pressing E.
- **CONSCIENCE (Van, 2026-12-12): confirm EVERY time.** Each owned take/break asks first: *"This is Pem's.
  Take it anyway?"* — **[Leave it] / [Take it]** (Leave is the default selection).
- **Earned off-switch:** after you've chosen **[Take it]** a few times (3), your conscience speaks once more —
  *"You know what you're doing now."* — and a **Conscience: On / Off** setting unlocks in the menu (Settings). Off =
  the red owner-named prompt is the only warning; On = the confirm returns. Toggle freely from then. The setting
  never changes the karma cost — it only removes the nag. (Persisted per save; the unlock is a deed,
  `conscience_unlocked`, so a thief's save remembers it.)
- **Never a trap:** quest-given items, gifts, your own house, Mara's cottage (your home as a child) = free.

### 2.2 Teaching it (the introduction Van asked for)
In the **childhood, M1/M2**, before any owned container is reachable:
- **Mara's lesson (dialogue, 3 lines):** in her cottage — *"The chest by the bed is ours; take what you need.
  What's on Hodge's bench is Hodge's, and what's in Pem's crates is Pem's — however small it is. A thing that
  isn't yours weighs on you even when nobody sees."* (The red prompt appears on Pem's crates from then on.) BUILT as M1 node `mine`, reworded: *"What's under our roof is ours"* (the cottage has no chest).
- **The soul meter's first appearance:** the first time purity moves (the coin return or the chicken in M1),
  a one-time card: **"Your choices shape who you become."** + the two meters on the menu, with one line each
  (*Morality — how you treat people. Purity — the state of your soul.*). Show, then get out of the way.
- **The chapel flame** already tints by purity (LORE-CANON §5) — Mara/the chaplain points it out once.

### 2.3 Consequences (reuses ALIGNMENT-SYSTEM deltas — not new numbers)
| Act | Unseen | Seen (a witness) |
|---|---|---|
| Take from an owned container | purity −5..−8 (soul) · deed `stole` (the owner rides in the deed's meta — no per-owner ids; `home_looted` for a home's chest) | + morality −8, owner's opinion ↓, guard **fine** (value × 2), the item flagged *stolen* |
| Break an owned object | purity −3 · morality −3 · deed `vandalised` | + morality −6, owner confronts you: **pay for it** (repair cost) or refuse (fine + opinion ↓) |
| Return a stolen item to its owner | purity +5, morality +3, opinion restored (`coin_returned` pattern) | — |
- **Witness** = an NPC in the same area within ~6 tiles with line of sight (reuses the guard/occupied logic).
  Unseen theft is never free: the soul (purity) always knows — that's the point of purity vs morality.
- **Stolen items** sell for less, and the owner recognises them if you try to sell back to them.

## 3. BREAKING THINGS — making it possible
- **Swing hits objects:** the sword arc (PlayerCombat's facing cone) also tests the breakable list (the
  INTERACTABLES-DESIGN §2 plan). Barrels, crates, pots, fences, window-boxes, market stalls' crates.
- **States:** intact → *cracked* (1st hit, wobble + sfx) → *broken* (debris sprite, loot roll, collider off).
  Owned breakables stay broken until **repaired**: the owner (or you, paying) fixes it overnight. Wild crates
  respawn per region rules (bushes already respawn).
- **Feel:** hit-pop + 2-frame shake + a crack sfx; debris persists for the session (Zelda pots).
- **Art (asset-first):** barrel/crate exist; broken-debris frames = GAP → edit from the LPC barrel/crate (draw
  the split staves) — no paid art.

## 4. PROPERTY — buying houses (Fable)
Reads the existing deeds. **v1 (the core):**
- **Deed board** in each town (a signpost by the square): lists houses for sale with price + rent. A town's
  houses become **buyable when its main arc completes** (the deed `buyable` flag — already the spec default).
- **Buy** → the house is yours: the door is always open to you, its containers become free (owner `you`), a
  **bed you can sleep in** (skip to morning, full heal, save) and a **stash chest** shared across all your homes.
- **Rent out** (instead of living in it): passive gold each morning = `rentRate`. **Rent level is a choice**:
  Low (−30%, purity +) · Fair · Gouge (+50%, purity −, tenants grumble when you visit).
- **Evict** the current residents to move in = morality −10 (a family on the road), they remember.
- **Sell** back at 70%.
- **v2 (later, logged):** furnishing/decorating, buying shops (a cut of their trade), housing a family (the
  Fable spouse arc — needs its own spec), house upgrades.

## 5. Edge cases
- Taking an owned item during a quest that asks you to (e.g. "steal the ledger") — the quest option carries its
  own karma; the container is flagged `questTake` and shows the quest prompt, not the theft prompt.
- Children (the childhood arc): theft costs the same purity, but adults scold instead of fining.
- Owner is dead / town abandoned (post-burning Greenhollow ruins) → owner `null` (salvage, free).
- Breaking your own stuff = free. Breaking things during combat (a swing that misses the wolf and hits a barrel)
  = still counts if owned — the red tell is on the barrel, so you can see it.
- Save/load: stolen flags, broken objects, repairs, ownership of bought houses persist (SaveManager delta).

## 6. Proof (the exhaustive table this build must pass)
- Gate: every town container/breakable resolves an owner (no silent free loot in homes).
- Runtime: owned chest prompt is red + names the owner; first take shows the confirm; Leave = nothing changes;
  Take = purity drops, deed recorded; with a witness = fine + morality drop; return = restored.
- Runtime: swing breaks a wild crate (loot, no karma) and an owned barrel (karma, repair prompt).
- Runtime: buy a house after the arc → door yours, bed saves + heals, rent pays next morning, rent level moves purity.
- Eyes-on for Van: is the red tell clear? does the lesson feel natural, not a tutorial pop-up?

## 7. Build order (each its own commit + verify + player-pass)
1. **Ownership + the tell + the confirm** (fixes Van's complaint directly; reuses `c.private`). S–M.
2. **The introduction** (Mara's lesson + the first-purity card). S.
3. **Witnesses + stolen items + return** (generalises the occupied/guard logic). M.
4. **Breakables on the sword arc + owned vandalism + repair.** M (+ debris art edit).
5. **Property v1** (deed board, buy, bed/stash, rent level, sell). M–L.
