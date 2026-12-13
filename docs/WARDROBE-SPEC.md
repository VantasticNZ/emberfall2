# THE WARDROBE — the barber, then the tailor, then gear you can see (HARD RULE 12)

Status: slice 1 BUILT 2026-12-13 (grow-up continuity + the barber; runtime T32 7/7). Slices 2-4 spec only. Van: "really customisable haircuts,
accessories, items, armour, weapons." Decisions in §9 taken under the loop rule; Van may overturn.

## 1. Where we are
- The character system knows a tiny wardrobe: 7 adult hairstyles (one per NPC look), ~10 shirts, 1 hat, 1 beard.
- The child is picked at character select (4 kinds x colours x hair), but the time skip grows EVERYONE into one fixed
  adult (`src/data/hero.js` HERO: ivory skin, chestnut cowlick). A brown-skinned child becomes an ivory man. Logged in
  DEFERRED as "The adult should grow from the child you picked"; this spec closes it.
- No barber, tailor or mirror exists.

## 2. Asset audit (RULE 4: HAVE vs GAP)
- **HAVE: 86 adult hairstyles** in `asset-library/2d/sprites/characters/hair/hair/` (Universal LPC, OGA-BY / CC-BY-SA /
  GPL / CC0: none anti-AI; credits in its CREDITS.md + `C:\GameAssets\lpc-full\CREDITS.csv`), idle/walk/slash each.
- **HAVE: 26 hair colours**: every base sheet is drawn in the exact 6-colour "orange" ramp of
  `palette_definitions/hair/hair_ulpc.json`, so a recolour is a lossless 6-to-6 swap (verified: 6 of 6 colours match).
- **Compatibility spike PASSED (2026-12-13):** the Universal hair does NOT share the ElizaWy rig's frame counts (idle 2
  vs 3, walk 9 vs 8, slash 6 vs 7), but the child-hair method solves it: take the seated idle shape per direction and
  re-seat it on the ElizaWy head's crown EVERY frame (cap inset measured from the real ElizaWy hair: up 1px, others 3px).
  Bob, long, curly, buzzcut and afro sat cleanly on the adult head in all four directions and through the walk; six
  colours each recoloured cleanly. (Spike images: the bake script's output; eyes-on.)
- **Two-layer styles** (ponytails etc. ship `bg/` + `fg/`): slice 1 skips them; later, bg bakes behind the head layer.
- **GAP: none** for slice 1. Shirts/trousers colours for the tailor: HAVE (`palette_definitions/cloth`), slice 2.

## 3. Reference (RULE 3)
Fable's barber and tattoo parlour: pay, sit, see it on your own character, villagers comment. Stardew's wardrobe:
a live preview before you commit. The haircut must show on the real character in the world, not a menu portrait.

## 4. Slice 1a: grow up as yourself
The adult takes the child's **skin** (child body tan/brown/default -> adult body + head tan/deep/ivory) and **hair
colour** (child_hair_* -> the nearest adult colour), on the default adult cut. Monster/goblin children grow into the
matching skin with the default cut (their own monster head stays a childhood joke; the adult is human, as the story
says). Stored as `save.state.systems.look = { skin, hair, colour }`; HERO becomes the fallback only.

## 5. Slice 1b: the barber
- **Who/where:** Snips, Greenhollow's barber (a chair outside, east of Pem's store; adult era) with one running joke of their own.
- **Choose:** a curated 12 styles (cowlick, parted, buzzcut, short curls, long, bob, afro, mohawk, pixie, bedhead, messy, bald; braid dropped as two-layer art)
  x 8 colours (black, dark brown, chestnut, ginger, blonde, platinum, gray, white). Arrows pick, the player's own
  character PREVIEWS the cut live in the world; E pays (15g; a free trim keeps your style), B leaves unchanged.
- **After:** saved in `look`; the world sprite and the paper-doll show it. The title's cold open stays the canonical
  hero (a flash-forward shown before you have chosen anything). Villagers comment once ("New haircut? It suits you." / Ada: "Oh, it's very...
  brave.").
- **Bald** costs nothing and the barber says so.

## 6. Pipeline
`scripts/bake_hair.py` (from the spike): for each curated style x colour -> `public/art/eliza/cut_<style>_<colour>/`
{idle,walk,attack}.png seated per frame on the adult ElizaWy head; registers parts `cut_<style>_<colour>` (never `hair_`: NPC parts own that prefix) in
`assets.js`; ledger rows in ASSET-LEDGER (source, licence, AI-safe). 88 cuts x 3 states = 264 sheets, 1.5 MB, loaded lazily (only the cut you wear or preview).

## 7. Edge cases
The cut must survive save/reload, region changes, the interior camera, the grow-up (a child cannot visit the barber:
the barber turns a child away with a joke). A helmet hides hair (later slice).

## 8. Tests
- Bake gate: every registered `cut_*` part's every frame has its crown within 1px of the head crown (the existing
  child-hair-tracks-head method, extended to adult cuts).
- Runtime: a tan child grows into a tan adult (pixel-sampled skin); at the barber, real arrow + E changes the worn hair
  part and gold; reload keeps it; a child is turned away.

## 8b. Slice 2: the tailor (BUILT 2026-12-13)
- **Who/where:** Bobbin the Tailor, beside Snips' chair (the stylists' corner by Pem's store), with a basket of cloth.
  A child is turned away with a joke ("you'd grow out of it by Tuesday").
- **Choose:** shirt colour (up/down, 12: the hero's own blue + 11 LPC cloth colours) and trouser colour (left/right, 8:
  the hero's own black + 7). Previewed live on the player, exactly like the barber. E pays 10g per garment changed;
  nothing changed is free; B leaves as you were.
- **Art (HAVE):** the hero's own ElizaWy shirt (6 shades) and trousers (4 shades + outline) shade-mapped to the
  Universal-LPC cloth ramps by `scripts/bake_cloth.py`; parts `cloth_shirt_<c>` / `cloth_pants_<c>` (own prefix, H9),
  lazy-loaded. Leftover outline and edge pixels are colour-neutral (checked: no blue specks on a red shirt).
- **One system:** the barber and tailor are the same chair UI driven by data (`STYLISTS` in look.js): two rows, a price
  rule, the lines. A third stylist (a hatter, a tattooist) is data only.
- **Noticed once:** the next person comments on new clothes (or a new cut).
- **Reference:** Fable's clothing shops (try before you buy), Stardew's dye pots (colour as the choice).

## 8c. Slice 3: armour you can see (BUILT 2026-12-13, runtime T34)
- **Rule:** a stat on the screen is a promise (I37); armour that changes DEF must also change how you LOOK. The four body
  armours are drawn while worn: Leather Jerkin (a leather vest over the shirt), Peak Mail (chainmail), Frost Cloak (a
  white cape), Cinderhide Cloak (a maroon cape). Items name their look (`worn:` in items/index.js).
- **Art (HAVE):** Universal-LPC torso armour + capes, `scripts/bake_armour.py`: the walk cycle maps straight across; idle
  and the swing re-seat one shape per direction on the head every frame (the hair method). Capes are two layers: the
  lining behind the body and the hem/back in front; the lining is left out facing you mid-swing (it showed through the
  gaps). Eyes-on contact sheet: all four in every direction, idle/walk/attack.
- **A child's armour counts but is not drawn** (the art is cut for the grown body). Equip/unequip/swap update at once; the
  Gear & Stats doll shows it.
- **Loader fix found here:** lazy parts now wait on their OWN files, not the loader's batch 'complete' (H11).
- **A swing per weapon (BUILT 2026-12-13, runtime T35):** the sword's blade + swing trail recoloured per weapon by
  `scripts/bake_weapons.py` (wood, dull iron, sea glass, blood, gilded steel, blackened; the steel sword keeps the original);
  hilt and outline untouched. Same SHAPE for all: a maul or a knife still swings a blade's arc (a shape per weapon type
  needs weapon art seated to the ElizaWy hand per frame: DEFERRED).
- **Not yet (DEFERRED):** hats/helmets (no hat items exist yet; the art does), a weapon SHAPE per type, shield looks.

## 9. Decisions taken (loop rule; Van may overturn)
1. Universal LPC hair seated on ElizaWy heads (no new downloads), proven by the spike.
2. 12 styles x 8 colours to start (96 cuts): enough to feel customisable without a 2,000-entry list.
3. Slice 2 = the tailor (shirt/trouser colours; BUILT); cuts of clothing later; slice 3 = armour and hats you can see; slice 4 = pets.
