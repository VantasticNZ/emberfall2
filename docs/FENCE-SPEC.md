# THE FENCE — Honest Rolo, upstairs at the Tankard (HARD RULE 12)

Status: BUILT (2026-12-13); runtime T26 (5 checks, real keys). From CHOICE-WEIGHT-SPEC §8.4 and Van: "if people decide to be bad and get bad prices
and stuff there are some rewards." Choice weight gave the dark road coin NOW; it still had no economy of its own. The
fence makes being bad a way to play, with its own price. Decisions in §8 taken under the loop rule; Van may overturn.

## 1. Who and where
**Honest Rolo** (the name is the joke: nobody has ever called him honest except himself). He rents the front room
upstairs at the Copper Tankard in Greenhollow, adult era only (`adultOnly`). Sits on the end bed counting something.

## 2. Who he deals with (he plays dumb with everyone else)
He opens his satchel if ANY of these is true:
- your morality is -15 or lower (the village's rogue), or
- you have taken from someone (the theft ledger, SPEC-OWNERSHIP §2, has an entry), or
- the free-traders vouch for you (smugglers standing 2 or more: Tidewreck), or
- someone who knows him sends you (deed `rolo_vouched`, reserved for a later quest).
Otherwise: "Never heard of you, friend. Lovely weather for it." plus topics that hint how to change his mind
("I only talk business with people who've... got some business").

## 3. What he offers (data: the `rolo_fence` shop)
- **He buys better than anyone:** sells to Rolo pay 75% of value (honest Greenhollow shops pay 50%). The dark road's
  income: loot, bounty trophies, anything. No questions asked.
- **"Fell off a cart" stock at 70% of the honest price:** potions, a steel sword, a leather jerkin, lantern oil, rope.
- **Dark stock early:** the Bloodbound Blade (Corrupt only, today only in Saltbreak at act 3) is in his satchel in
  act 2, for those dark enough to want it.

## 4. The price of dealing with him
- **Someone always sees.** The first deal on any day costs 1 Greenhollow standing ("Someone saw you come down the
  Tankard stairs behind Rolo"). Capped: Rolo can cost you at most 5 standing in total. Standing raises Pem's and the
  forges' prices (CHOICE-WEIGHT §5), so the fence's cheap coin slowly makes the honest village dearer.
- The header reads "Honest Rolo (no questions asked)" so the player always knows what kind of counter this is.

## 5. Reference behaviour (RULE 3)
Skyrim's fences (a guild-gated buyer of stolen goods; a better outlet the deeper you go), Fable's shady traders,
Oblivion's Thieves Guild fences. The pattern: access is earned by being the kind of person who needs one; the rates
are better; the respectable world notices.

## 6. Edge cases
- A child never meets him (adultOnly). He's in an interior: no combat, no theft from him (his satchel is a shop).
- Standing cost fires once per in-game day on the first BUY or SELL, not on opening the satchel.
- The theft ledger counts any entry, returned or not (you are known to have done it).
- Selling an equipped item follows the existing sell rules (the shop UI already guards it).

## 7. Tests
- Runtime: a clean adult cannot open his shop (he plays dumb); at morality -20 he opens; his sell price is 1.5x the
  honest one for the same item; his buy price is 0.7x; the first sale costs 1 Greenhollow standing, a second sale
  that day costs nothing.
- Verify: the shop's items resolve (existing item-SSOT gate); the NPC's parts exist (existing gates).

## 8. Decisions taken (loop rule; Van may overturn)
1. Greenhollow, upstairs at the Tankard, adult era: the dark road needs its outlet from the start of adulthood.
2. Rates: sell 75%, buy 70%: clearly better than honest (50% / 100%), not so good it breaks the economy.
3. The standing cost is per day and capped at 5, so a dark player is not locked out of Pem's for good.
