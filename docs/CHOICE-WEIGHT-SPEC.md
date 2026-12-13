# CHOICE WEIGHT — every choice costs something and pays something (HARD RULE 12)

Status: BUILT for the whole game (2026-12-13): 132/132 choices cost and pay; shops in Greenhollow, Mirefen, the Peaks
and Saltbreak read standing (Saltbreak's market reads the SMUGGLERS: the dark road shops cheap there). Phase 1 was
Greenhollow; the Marsh, Peaks, Coast, Emberwood, Spire and cameos followed the same day. Van: "make sure there are mix of costs and benefits to all paths, all
moralities ... if people decide to be bad and get bad prices and stuff there are some rewards ... all choices and
actions should have decisions with costs and rewards ... really make people feel it and think." And: "make sure all
the jokes and tricks and funny stuff is still in too." Decisions in §8 taken under the loop rule; Van may overturn.

## 1. The audit (what was true before this)
- 132 choices in 69 quests (46 good, 63 neutral, 23 dark). Every one moves karma; nearly all record a deed. NONE carried
  gold, an item or a price change.
- **Dark choices were pure cost.** Keeping Phil's purse did not even give you the gold (`M3.reward = {}`); you got a
  cold merchant and nothing else. Of 23 dark choices, 8 had any tangible effect (all of them locking a path).
- **Good choices promised rewards nobody built.** "Better prices" from Phil (M3) is in the note; prices read only
  charisma. 15 notes promise something mechanical (prices, allies, items, help).
- Shops: one dark-only item (`corrupt_blade`), one pure-only item (`blessed_charm`). Region standing: none.
So the game asked "be good or feel bad". A good RPG asks "what will you pay, and for what?"

## 2. Reference behaviour (RULE 3)
Fallout's Megaton bomb (a fortune and a house now vs a town of friends); Witcher side-quests where the kind choice costs
coin and the hard one pays; Stardew's friendship (slow, warm, practical rewards); Undertale's mercy (harder, and the
game remembers). The shape: **the dark road pays NOW and in things; the kind road pays LATER and in people.** Both
have a price you can see at the moment you choose.

## 3. The rule (enforced by the CHOICE-WEIGHT gate, §7)
Every choice in a covered region carries:
- a **gain**: something the player gets (gold, an item, standing with someone, a skill, a shortcut, knowledge, an ally), and
- a **price**: something the player gives up (gold, an item, standing, health, a lost path, someone's trust).
A neutral choice still trades (time for safety, knowledge for comfort). No free lunches, no pure punishments.

## 4. The pattern by alignment
| | Gain (typical) | Price (typical) |
|---|---|---|
| **Dark** | coin or loot NOW; a shortcut; fear (some people do what you say) | standing with the wronged (their shop marks up, their door closes), the soul's lean, a lost ally or path |
| **Good** | standing (friend prices, gifts, help, a door that opens later), allies | coin or an item given up NOW, a risk taken, time |
| **Neutral** | safety, knowledge, efficiency | warmth: nobody's friend, nobody's enemy; a door that never opens |

## 5. The mechanism (write-once; content as data)
- **Choice data** gains two optional fields, alongside the existing karma/deed:
  `gain: { gold, item, standing: { <who>: n }, text }` and `price: { gold, item, hp, standing: { <who>: n }, text }`.
  `text` is the short line the player SEES ("+30g, Phil will remember your face").
- **Engine (minimal, flagged):** `QuestEngine.onChoice(cb)` fires after a choice commits (exactly once, as today).
  The engine still never touches inventory.
- **Scene:** pays the gain and the price (gold clamps at 0; items via the item SSOT; hp never below 1) and shows ONE
  toast: `gain.text · price.text` in the gold/red pair, with the coin or deny sound.
- **Standing:** a number per name, saved (`save.state.systems.standing`). Shops read it: the village store's prices
  move 5% per point (clamped 0.75x-1.3x) from the **owner's** standing and the region's (`greenhollow`).
  Dialogue may read it later (`greetByStanding`), as deeds are read today.
- **Price you can see:** the shop line shows "(friend's price)" or "(marked up: they remember)" when standing moves it.

## 6. Humour stays (Van 2026-12-13)
The jokes, pranks and silly names are the game's voice (Phil McCracken, Bazy Lastard, PEM WOZ ERE, Henrietta and the
chicken that cameos at the Spire, the mule). Weight is ADDED around them: a funny choice gets a funny gain or price
(kick the hen: it lays in fright, and you get an egg). `src/data/jokes.js` lists the load-bearing gags with the file
and line text each lives in; the JOKES-PRESENT verify gate fails if one disappears. New jokes are added to the list.

## 7. Gates + tests
- **CHOICE-WEIGHT** (verify): every choice in a covered quest file has a `gain` and a `price`, each with `text`;
  every item id resolves; reports `covered/total` for the whole game so the gap stays visible.
- **JOKES-PRESENT** (verify): every entry in `jokes.js` is still found in its file.
- Unit: `onChoice` fires once per committed choice and not on a re-choose.
- Runtime: M3 keep with real keys pays the purse's gold and marks up the village store; M3 return makes the store
  cheaper; the toast shows both halves.

## 8. Decisions taken (loop rule; Van may overturn)
1. Phase 1 covers all of Greenhollow (main M1-M7, GH1-GH4, the side quests): the childhood every player plays. Other
   regions follow, one region per pass, and the gate's coverage count tracks it (milestone 4/6 work).
2. Standing moves shop prices 5% a point, clamped to 0.75x-1.3x: felt, never ruinous.
3. M3 "keep" pays 30g (the purse's contents), which makes it tempting for a child with 20g; "return" pays a 3g
   finder's coin now and friend prices later. That is the point.
4. A dark-path vendor (a fence who buys stolen goods and sells "fell off a cart" stock) is the next step for the dark
   road's economy; logged in DEFERRED, not built in phase 1.
