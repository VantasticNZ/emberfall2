# ASSET LEDGER (machine-read by scripts/verify.mjs)

Every shipped asset directory under `public/art/` is accounted for here: source +
licence + AI-safe flag + category. The verify gate FAILS if any art file lives
outside a covered prefix, or under a prefix flagged `ai_safe=no`. Full per-asset
attribution + licence reasoning lives in [ART-LICENSE-NOTE.md](ART-LICENSE-NOTE.md);
the wider licence-vetted library (3D/audio) is in [ASSET-LIBRARY.md](ASSET-LIBRARY.md).

**AI-safe** = licence has NO anti-AI / no-genAI clause (CC0 / OGA-BY / CC-BY[-SA] /
GPL all qualify; Mana Seed does NOT — see ART-LICENSE-NOTE).

## ATTRIBUTION + SUPPORT POLICY (mandatory for every USED asset)
**No asset is "used" (committed under `public/` or baked into the game) until ALL of these are
recorded — for a credits screen AND a koha/payment to the creators:**
1. **Artist/creator name(s)** — the human(s) who made it (hard requirement; even CC0).
2. **Source URL** — the canonical OGA content page / GitHub repo it came from.
3. **Licence** — and the exact attribution string that licence requires (CC-BY/CC-BY-SA/GPL
   require credit; CC0 does not, but we credit anyway).
4. **Support / contact link** — where one exists: a Patreon / Ko-fi / donate page, else the
   creator's **OpenGameArt profile** (`opengameart.org/users/<handle>` — the canonical contact),
   so a future **koha (gift/payment) to the creator is possible**. If genuinely none can be
   found, record that honestly ("CC0, no attribution required; no support link found").

The machine-read `ledger` code-block below stays the **5-column gate map** (`prefix | source |
licence | ai_safe | category`); the **AUTHORITATIVE per-creator attribution + support links**
live in **[CREDITS.md](CREDITS.md)** — the human-readable "thanks + how to support these
creators" doc, ready for an in-game credits screen. Every prefix here MUST have a CREDITS.md entry.

The block below is the source of truth for the verify gate. Format, one row per line:
`prefix | source | licence | ai_safe | category`

```ledger
public/art/eliza/head_plump/ | **[LPC] Universal-LPC `male_plump` head — Stephen Challener (Redshrike) + LPC contributors (OpenGameArt)**. The base-ULPC plump/jowly head, reconciled to the eliza frame layout (idle 2→3, walk 9→8, slash 6→attack 7) via scripts/fazy_head.py; identical ivory skin (249,213,186) + ~2px reseat → drops onto the eliza body. Used by Fazy Lastard (heavier-reading). | CC-BY-SA-3.0 / GPL-3.0 | yes | character head (must precede the eliza umbrella entry — correct attribution)
public/art/eliza/swing_*/ | **Derived from the ElizaWy LPC sword swing** (public/art/eliza/sword_front, sword_behind): blade + trail shades recoloured per weapon by scripts/bake_weapons.py (our colour work; hilt/outline untouched). A swing per weapon (WARDROBE-SPEC slice 3b). | OGA-BY 3.0 | yes | characters (lazy-loaded) |
public/art/eliza/armour_*/ + cloak_*/ | **[LPC] Universal-LPC torso armour (leather, chainmail; male) + capes (solid / solid_behind; white, maroon)** from asset-library/2d/sprites/characters (authors per item in its CREDITS.md and C:/GameAssets/lpc-full/CREDITS.csv). Our transform: scripts/bake_armour.py maps the walk cycle onto the ElizaWy rig and re-seats one shape per direction on the head for idle/attack. Worn body armour (WARDROBE-SPEC slice 3). | OGA-BY 3.0 / CC-BY-SA 3.0 / GPL 3.0 (all four; none anti-AI) | yes | characters (lazy-loaded) |
public/art/eliza/cloth_*/ | **Derived from the ElizaWy LPC base shirt + trousers** (public/art/eliza/shirt, pants): recoloured by exact shade mapping to the Universal-LPC cloth ramps (asset-library/2d/sprites/characters/cloth_palettes.json, from the generator's palette_definitions/cloth) by scripts/bake_cloth.py. The tailor's 11 shirt + 7 trouser colours (WARDROBE-SPEC slice 2). | OGA-BY 3.0 (base art); palette JSON from the generator repo (GPL-3.0, no anti-AI clause), read at bake time only, not shipped | yes | characters (lazy-loaded) |
public/art/eliza/cut_*/ | **[LPC] Universal-LPC adult hairstyles** (cowlick, parted, buzzcut, curly_short, long, bob, afro, longhawk, pixie, bedhead, messy1) from asset-library/2d/sprites/characters/hair/hair (Universal-LPC-Spritesheet-Character-Generator; per-style authors in that folder's CREDITS.md and C:/GameAssets/lpc-full/CREDITS.csv). Our transform: scripts/bake_hair.py seats each style's idle shape on the ElizaWy adult head per frame (idle/walk/attack) and recolours its base 'orange' ramp to 8 colours from the generator's hair palette (hair_palettes.json). The barber's 88 cuts (WARDROBE-SPEC). | per style: CC0 (cowlick, bob, afro) · OGA-BY 3.0 (buzzcut, curly_short) · CC-BY-SA 3.0 / GPL 3.0 (parted, long, longhawk, pixie, bedhead, messy1); none anti-AI | yes | characters (lazy-loaded) |
public/art/eliza/*_fat/ | **Derived from the ElizaWy LPC base layers** (body, shirt_maroon, pants, shoes): torso widened per frame by scripts/build_fat_body.py (our transform, same source/licence). Used by Bazy Lastard (heavy build). | OGA-BY-3.0 | yes | character (derivative)
public/art/eliza/ward_*/ | **[LPC] ElizaWy "LPC Revised" villager wardrobe** (github.com/ElizaWy/LPC, branch main @ f07f7f5, fetched 2026-12-14 by scripts/fetch_eliza_wardrobe.sh, Van approved LPC downloads): overalls, suspenders, cardigan, buttoned/tee/polo/v-neck shirts, boots, cuffed pants, shorts, bowtie (masculine + feminine cuts) and eyewear (glasses, half-moon, eyepatch). Unmodified; idle + walk sheets. Authors per ElizaWy Characters/Credits.txt (ElizaWy et al.). | OGA-BY-3.0 | yes | character (derivative)
public/art/eliza/body_fem_{bronze,brown,tan}/ + head_fem_{bronze,brown,tan}/ + head_old_{ivory,tan,brown}/ | **[LPC] ElizaWy "LPC Revised" feminine body + head in three more skin tones, and the Elderly head (Head 03) in three tones** (github.com/ElizaWy/LPC main @ f07f7f5, fetched 2026-12-14, staged in C:\GameAssets\eliza-stage then copied). Unmodified; idle/walk/attack + expressions. Authors per ElizaWy Characters/Credits.txt. | OGA-BY-3.0 | yes | character (derivative)
public/art/eliza/   | ElizaWy LPC (github.com/ElizaWy/LPC) — base layers + Head Accessories Helm 05 Kettle Helm (helm/) + ElizaWy CHILDREN sheets (child_body/_tan/_brown + child_head, from Characters/Children; idle tiled to 3 + static 7-frame attack) + child_body_*_{blue,green,rust} = a child-FITTED romper COMPOSITED onto the bare child body (clothe_child.py — L1 complete-set fix) + HUE/VALUE-SHIFT recolours of the OGA-BY base (derivatives, same source): shirt_red/plum/teal/amber/maroon (recolor_shirts.py), hair_black/auburn/blond/ginger + body_tan/deep + head_tan/deep (recolor_chars.py) | OGA-BY-3.0                        | yes | character
public/art/terrain/ | ElizaWy LPC terrain (incl. cliff/rock crops from eliza-terrain: cliff_face, cliff_wall, cliff_top, rock_crag/boulder/small — Sundered Peaks) + Sharm LPC house + [LPC] Terrains autotile atlas (bluecarrot16, Sharm, Daneeklu, Jetrel, Zabin, Hyptosis, C.Nilsson, Buko, et al.) | OGA-BY-3.0 / CC-BY-3.0 / CC-BY-SA-3.0 / GPL-3.0 | yes | terrain+building+transition-tiles+cliff/rock **In-house (2026-12-12):** `lava.png` — drawn by us (procedural pixel tile, no source art) = CC0.
public/art/fx/water_glint.png | **ElizaWy/LPC FX 'Water Reflections'** — Eliza Wyatt (asset-library/2d/effects/eliza-water, a straight copy): the interior-pool water shimmer, glints + droplet rings (2026-12-13) | OGA-BY 3.0 | yes | fx
public/art/fx/ | **Derived from ElizaWy LPC Objects 'Fire, Camp'** (eliza-objects Small Items): campfire.png = the 4 lit frames; flame.png = the same frames with logs/ember bed cut away (scripts/build_fire_fx.py). Festival bonfire + M6 burning roofs. Also terrain/cave_mouth_*.png = the eliza cliff arch + rock columns, boarded variant with drawn planks (scripts/build_cave_mouth.py). | OGA-BY-3.0 | yes | fx (derivative)
public/art/kenney/  | Kenney (kenney.nl)                                            | CC0-1.0                           | yes | tiles (legacy, unreferenced)
public/art/lpc/     | sanderfrenken Universal-LPC-Spritesheet                       | CC-BY-SA-3.0 / OGA-BY-3.0 / GPL-3.0 | yes | character (legacy, superseded by eliza)
public/audio/ambient/ | OpenGameArt CC0 ambient — "wind woosh loop" (SketchMan3) + "Birds and Wind — Ambient" (Spring Spring; birds by isaiah658/syncopika/pauliuw) | CC0-1.0 | yes | ambient loops (Peaks wind · Greenhollow birdsong)
public/audio/ambient/rain.wav | OUR OWN: synthesised in code by scripts/gen_weather.mjs (2026-12-14; filtered noise + drop ticks, no samples) | own work (CC0 by us) | yes | the rain bed on a rain day (docs/WEATHER-SPEC.md); the Marsh mist + rain streaks are drawn in code (src/systems/WeatherLayer.js), no image file
public/audio/sfx/tide_surge.wav + hook.wav | OUR OWN: synthesised in code by scripts/gen_tide.mjs (2026-12-14; filtered noise swell; chain ticks + metal partials, no samples) | own work (CC0 by us) | yes | the tide caves: the warning before a flood, the hookshot pull (docs/EAST-ROAD-SPEC.md slice 2c)
public/audio/       | Kenney RPG Audio + Kenney Interface Sounds (kenney.nl)        | CC0-1.0                           | yes | sfx (combat swing/hit/charge + UI confirm/select/deny/pickup + ambient public/audio/sfx/ door_open·door_close·coin·chop·knock·footstep)
public/audio/music/ | region music beds — "Peasant Theme" (nihilocrat, Greenhollow) + "Cave Theme" (Brandon Morris "Brandon75689", Peaks) [OGA, CC0] · **marsh.mp3 = "Spirits Forest" by HydroGene** ([hydrogene.itch.io/high-quality-16-bit-music](https://hydrogene.itch.io/high-quality-16-bit-music); readme grants *"feel free to use it in any way you want, credits are not mandatory"* — unrestricted, no NC/ND/no-redistribute/anti-AI) → the **Ashen Marsh** dread bed. · **8 interior/region beds (2026-12 swap, all CC0, built by scripts/build_music.py):** mus_home "The Bard's Tale", mus_tavern "The Old Tower Inn", mus_town "Minstrel Dance" — **RandomMind** (opengameart.org/users/randommind, CC0, loop versions); mus_sacral "Reverence", mus_cemetery "Patreon Challenge 01", mus_dungeon "Ludum Dare 32 05", mus_ember "Ludum Dare 38 07", mus_coast "Seaside (Coral Reef)" — **Abstraction / Tallbeard Studios** Music Loop Bundle (tallbeard.itch.io/music-loop-bundle, CC0; _LICENSE.txt in intake). The previous 8 licence-unverified beds were removed from public/ and kept in asset-library/_UNLICENSED-PENDING/music-replaced-2026-12/. | CC0-1.0 · HydroGene royalty-free | yes | music (per-region + interior loop beds) |
public/audio/sting/ | OUR OWN: synthesised in code by scripts/gen_stings.mjs (2026-12-13; no samples, no borrowed melodies) — secret / solve / quest stings + the danger-layer tension loop | own work (CC0 by us) | yes | the musical stings + danger layer (docs/MUSIC-SPEC.md)
public/art/monsters/| [LPC] Monsters — CharlesGabriel, bagzie, bluecarrot16 (OpenGameArt) | CC-BY-SA-3.0 / GPL-3.0       | yes| enemy creatures (snake/bat/worm/eyeball/ghost/slime/pumpking/man-eater). **Derived (2026-12-12, no paid art):** `keep_sentinel.png` = composite of the LPC Revised male body + plate legs/feet(iron)/torso/arms + pauldrons + greathelm (walk cols 1–6, desaturated; licences per `asset-library/2d/sprites/characters/CREDITS.md`: OGA-BY 3.0 / CC-BY-SA 3.0 / GPL 3.0, greathelm also CC-BY 3.0/4.0); `tideward.png` = `big_worm.png` channel-recoloured sea-teal. `warden.png` (2026-12-12, in-house) = `keep_sentinel.png` gradient-mapped to bone-gold over deep violet, an ember visor-glow and a 3-point crown drawn per frame (the final boss, M19; same licences as keep_sentinel); `feverheart.png` = `ghost.png` split-recoloured (left half ember, right half frost). Same attribution as their sources; ShareAlike → the derived sheets stay CC-BY-SA 3.0 `drowned_guardian.png` (2026-12-13) = in-house gradient-map recolour of the LPC `ghost.png` into black water (dark teal shroud, the red maw re-lit as a drowned-lantern glow, a dripping hem); same licence as its source.
public/art/fauna/    | **[LPC] Chicken Rework — daneeklu / bluecarrot16 (Daniel Eddeland), OpenGameArt** (Van-confirmed: opengameart.org "LPC Chicken Rework"; attribution "Daniel Eddeland (daneeklu)" + link). chicken.png (idle) / chicken_walk.png / chicken_eat.png / chicken_shadow.png | CC-BY-3.0 / GPL-2.0 | yes | the GH hen — WIRED: chicken_walk.png is Henrietta in M2 "Chores + Mischief" (loaded in BootScene as `hen`, brown-tinted, spawned by _buildM2 — the physical chase/catch). idle/eat/shadow still unused.
public/art/structures/| ElizaWy LPC (github.com/ElizaWy/LPC) structure + objects (+ barrel_broken.png: an in-house edit of barrel.png, staves split — same licence/credit) | OGA-BY-3.0                        | yes | buildings + village props (houses/fountain/chest/barrel/fence) · door_arched.png = CLOSED arched door cropped from eliza-structure/Doors/64x64px Arched Doors (matches the brick-house arched openings) · door_panel.png = CLOSED 12-panel door cropped from eliza-structure/Doors/32x48px Doors (matches the paneled house + forge) · sign_forge/store/tavern.png = eliza Signs (Sign Backgrounds A board + Sign Icons A sword/coin/INN); sign_chapel.png = the same board + a composed cross (ours) — hanging purpose signs
public/art/furniture/| single-sprite CROPS from ElizaWy LPC Objects (+ crate_broken.png: in-house edit of crate.png) (anvil/bed/table/dresser/fireplace/cabinet/crate/stool/bench/shelf + decor_* rugs/chairs/planters/clock/baskets/end table/paintings/candle/pot rack/bread board via scripts/build_decor_kit.py) + [LPC] Statues (altar) + **[LPC] Grave Markers Rework (bluecarrot16) → grave_headstone/cross/woodcross/open/large** — same ledgered sources as asset-library/2d/items · **door.png = ORIGINAL pixel art (ours, CC0)** | OGA-BY-3.0 / CC-BY-3.0 / CC-BY-SA-3.0 / GPL-3.0 / CC0 | yes | interior furniture + cemetery markers + doorway
public/art/icons/   | single 32px CROPS from ElizaWy LPC Objects "Small Items" (Food/Bread A, Cheese A, Fruit B, Meals, Seafood A; Ores & Ingots/Ore, Iron; Lumber; Food/Eggs) via scripts/build_item_icons.py → bread/cheese/apple/stew/meat_pie/fish/iron_ore/bog_iron/timber + egg | OGA-BY-3.0 | yes | inventory + buy/sell item icons (the rest of the catalogue falls back to its name); egg.png = the physical M2 coop egg (COLLECT verb)
public/art/coast/   | **TIDEWRECK COAST / Saltbreak harbour props** — top-down CROPS (PIL): `dock_planks.png` (walkable boardwalk) + `boat.png` (rowboat dinghy) from **"Dock tileset" by Reid** (opengameart.org/content/dock-tileset); `shipwreck.png` (the beached hull/bow) from **"[LPC] Wooden ship tiles" by Tuomo Untinen (Reemax)** (opengameart.org/content/lpc-wooden-ship-tiles; water tiles in that preview by Lanea Zimmerman/Sharm). | CC-BY-SA-3.0 / GPL-3.0 | yes | coast town props (dock/boat/shipwreck) — Saltbreak build
public/art/coast/lighthouse.png + lighthouse_glow.png + driftwood.png + hook_ring.png | **IN-HOUSE, scripts/build_coast_art.py (2026-12-14)**: the lighthouse is OUR shape wrapped in **ElizaWy LPC "Brick Wall A"** (Lanea Zimmerman (Sharm), Eliza Wyatt; liberated-pixel-cup base assets via eliza-structure/Walls) with cylinder shading, rail, lantern and cap drawn by the script; the glow and the driftwood are our own pixels (palette from the LPC wood props) | OGA-BY-3.0 (lighthouse, credit Sharm + Eliza Wyatt) / own work CC0 (glow, driftwood) | yes | coast landmark + beach debris The hookshot ring post (hook_ring.png, tide caves) is our own pixels (CC0 by us), drawn in the same script.
public/art/ui/      | Kenney "UI Pack - Pixel Adventure" (kenney.nl) — panel_wood / panel_parchment / ring_wood cropped from Tilesheets/Large tiles/Thick outline (RELEASE-PLAN-45 HUD) | CC0-1.0 | yes | HUD + dialogue panel frames (9-slice)
public/art/interior/| ElizaWy LPC Structure (Sharm + Eliza Wyatt) — Wood Floor A, Grainy Plain Wall, Half-Wall Paneling A, Stone Windows A; baked by scripts/build_interior_kit.py (RELEASE-PLAN-45 rooms) | OGA-BY-3.0 | yes | built-room floors, wall faces, wainscot, windows
public/art/village/ | "[LPC] Medieval Village Decorations" (bluecarrot16, Sharm, Eliza Wyatt, et al.; per-tile credits in asset-library/_import-vet/intake/decoration_medieval/decoration_medieval/CREDITS-decorations-medieval.txt) — well/scarecrow/hay/woodpile/wheelbarrow/chop block/trough via scripts/build_village_kit.py | CC-BY-3.0 / CC-BY-SA-3.0 / GPL-3.0 / OGA-BY-3.0 / CC0 | yes | village-life props (Greenhollow)
```

## LICENCE-UNVERIFIED assets (DEBT — local/friends only; resolve before any wider release)
These ship in the LOCAL/friends build (Van's call) but carry licence debt. The `no-unverified-assets-at-ship`
gate counts them (INFORMATIONAL now); when a release flag is set (`SHIP=true npm run verify`) it HARD-FAILS
until each row is **source-verified** (move it into the `ledger` block) **or swapped** to a CC0 candidate
(see DEFERRED's music list). Machine-read block: `file | mood-slot | best-guess source`.

```unverified
```

> Share-alike note: CC-BY-SA / GPL assets are copyleft — a commercial ship keeps
> the art under the same licence + an in-game credits screen. OGA-BY / CC0 are
> attribution-only / public-domain. Re-confirm before commercial release.

## TWO-TIER ASSET LIBRARY (LPC character parts — 2026-06-07)

A cross-project pattern: a **master library** lives on the host PC OUTSIDE git, and
only a **lean, rig-compatible working set** is committed to this repo.

### MASTER LIBRARY — `C:\GameAssets\lpc-full` (local, NOT in git)
The full Universal-LPC generator art:
- `spritesheets/` — every style/colour/bodytype, **all 17 animations** —
  145,452 PNG (210 MB actual / ~492 MB on disk).
- `sheet_definitions/`, `palette_definitions/`, `CREDITS.csv`, `LICENSE`, `README.md`.
- Catalogue: `C:\GameAssets\_INDEX\lpc-full.md` (counts + per-licence + 72-artist roll).
- Source: **Universal-LPC-Spritesheet-Character-Generator**
  (github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator),
  which aggregates the OpenGameArt LPC collection with per-asset credits.
- It is deliberately kept out of git (same policy as the parked 3D kits) so history
  isn't bloated by 210 MB of art the game can't use yet.

### REPO WORKING SET — `asset-library/2d/sprites/characters/` (committed)
Every style/colour/bodytype, but **only the 3 animations the 64px paper-doll rig
uses (idle / walk / slash)** — 625 parts, 34,569 PNG, ~49 MB actual content.
Organised into `bodies/ hair/ clothing/ accessories/ weapons/ shields/`.
- **PARTS data:** `asset-library/2d/sprites/characters/manifest.json` (id, name,
  category, type, zPos, bodytypes, colours, anims, palettes, path, files,
  authors, licences, source urls per part). Catalogue only — **NOT wired into the
  game** (no `src/` change; the live rig still uses `public/art/eliza`).
- **Full attribution:** `asset-library/2d/sprites/characters/CREDITS.md`
  (per-part authors + licences + source URLs; deduped 71-artist + 14-licence roll).
- **Build script:** `scripts/build_lpc_charparts.py` (copies the working set from
  the master library); `scripts/build_lpc_manifest.py` (regenerates manifest +
  CREDITS.md from `sheet_definitions` + `CREDITS.csv`).

### ON-DEMAND WORKFLOW
When a future feature needs more animations (thrust/shoot/cast/jump/…), widen
`ANIMS` in `scripts/build_lpc_charparts.py` and re-run — the frames are copied
from `C:\GameAssets\lpc-full`, **never re-downloaded**.

### LICENCE
Every working-set part is open-source — **none anti-AI** (so all are usable in this
AI-assisted project). Breakdown by # of parts: GPL 3.0 (377), OGA-BY 3.0 (368),
CC-BY-SA 3.0 (303), OGA-BY 3.0+ (58), GPL 2.0 (56), CC-BY 3.0+ (53), CC0 (48),
CC-BY 3.0 (42), CC-BY 4.0 (28), CC-BY-SA 4.0 (13), OGA-BY 4.0 (4), CC-BY (3),
GPL 3.0+ (2), OGA-SA 3.0 (2). Nothing was rejected — the entire LPC generator is
open-licence; no anti-AI or no-licence assets were present. CC-BY-SA / GPL are
copyleft (keep same licence + credits screen on a commercial ship).

> verify scope note: `scripts/verify.mjs` licence-gate scans `public/art` +
> `public/audio` only (shipped art). The `asset-library/` working set is a staged
> catalogue, not shipped, so it is outside the gate — attribution is recorded here
> + in `manifest.json`/`CREDITS.md` instead. Re-confirm before wiring any of it
> into `public/`.

## LPC ENVIRONMENT / MONSTER / PROP / EFFECT HUNT (2026-06-07)

Gap-driven asset hunt — LPC-style only, two-tier. Master hauls at
`C:\GameAssets\lpc-env` (local, NOT in git); the LPC-style, Emberfall-usable subset
is committed to `asset-library/2d/`. Manifest: `asset-library/2d/ENV-MANIFEST.json`;
full attribution: `asset-library/2d/ENV-CREDITS.md`. Build:
`scripts/build_lpc_env.py` (copy subset from master) + `scripts/build_lpc_env_manifest.py`.
**Not wired into the game** — staged catalogue only. 364 files / ~5 MB.

| repo path | source | licence (AI-safe) | fills gap |
|---|---|---|---|
| `2d/tiles/lpc-terrains/` | **[LPC] Terrains** — bluecarrot16, Sharm, Daneeklu, Jetrel, Zabin, Hyptosis, C.Nilsson, Buko, Nushio, ZaPaper, billknye, W.Thompson, caeles, Redshrike, Bertram, RayaneFLX | CC-BY-SA 4.0/3.0 · CC-BY 3.0 · GPL 3.0 | **bog/marsh** (Ashen Marsh) + caves + water + biomes (32px) |
| `2d/tiles/eliza-terrain/` | **ElizaWy/LPC — Terrain** — Eliza Wyatt, Sharm, Hyptosis, bluecarrot16 | OGA-BY 3.0 | cliffs (mountain/coast), waterfall, ice-shallows, plants, mushrooms, rocks, seasons |
| `2d/tiles/lpc-dungeon/` | **[LPC] Dungeon Elements** — Sharm (Lanea Zimmerman); contributor William.Thompsonj. [src](https://opengameart.org/content/lpc-dungeon-elements) | OGA-BY 3.0 (page also CC-BY 4.0/3.0 · GPL 3.0/2.0) | crypt/dungeon interior (brick walls, prison cell + barred gate, skeletons/bones, cobwebs, cauldron, filth, animated fire) — Sunken Shrine / Cinder Keep / crypts (32px). *Autonomously fetched 2026-06-09, licence-vetted + viewed.* |
| `2d/buildings/lpc-victorian/` | **[LPC] Victorian Buildings** — bluecarrot16, Sharm, Casper Nilsson, Lyndsay Takacs (cyanowl), Redshrike. [src](https://opengameart.org/content/lpc-victorian-buildings) | CC-BY-SA 3.0 / GPL 3.0 | CITY buildings — mansions/tenements/shopfronts/windows/doors (Saltbreak·Stonereach). *Intake 2026-06-09, licence-vetted + viewed.* |
| `2d/buildings/lpc-colonial/` | **[LPC] Colonial Buildings** — bluecarrot16, Sharm, Wolthera (TheraHedwig), Guido Bos. [src](https://opengameart.org/content/lpc-colonial-buildings) | CC-BY-SA 3.0 / CC-BY 3.0 / GPL 3.0 | colonial/civic buildings + a CHURCH (the chapel exterior). *Intake 2026-06-09.* |
| `2d/buildings/lpc-adobe/` | **[LPC] Adobe Building Set** — Sharm; contrib. William.Thompsonj. [src](https://opengameart.org/content/lpc-adobe-building-set) | OGA-BY 3.0 (page also CC-BY 4.0/3.0 · GPL 3.0/2.0) | DESERT adobe houses (Dustreach·Oasis). *Intake 2026-06-09.* |
| `2d/buildings/lpc-desert-ruins/` | **[LPC] Desert Ruins** — bluecarrot16; comm. Pierre Vigier. [src](https://opengameart.org/content/lpc-desert-ruins) | OGA-BY 3.0 / CC-BY 3.0 / GPL 2.0 | desert temple/ruins + modular statues (Sunken Temple). *Intake 2026-06-09.* |
| `2d/buildings/lpc-blacksmith/` | **[LPC] Blacksmith Workshop** — bluecarrot16. [src](https://opengameart.org/content/lpc-blacksmith) | OGA-BY 3.0 / CC-BY 3.0 / GPL 2.0 | forge/smelter interior (Hodge's forge · Stonereach mine). *Intake 2026-06-09.* |
| `2d/tiles/lpc-cavern-ruins/` | **[LPC] Cavern and ruin tiles** — Reemax, Sharm, Hyptosis, Johann C, Tuomo Untinen. [src](https://opengameart.org/content/lpc-cavern-and-ruin-tiles) | CC-BY-SA 3.0 / GPL 3.0/2.0 | cavern/crypt tiles + **obelisk · monk statue · shrine arch · coffin** (dungeons + the ALTAR fix). *Intake 2026-06-09, viewed.* |
| `2d/items/lpc-statues-fountains/` | **[LPC] Statues & Fountains** — (CC-BY/CC-BY-SA authors per bundled credits) | CC-BY 3.0 / CC-BY-SA 3.0 | statues + fountains (chapel altar · civic dressing · 32×32 set). *Intake 2026-06-09.* |
| `2d/items/lpc-medieval-decorations/` | **[LPC] Medieval Village Decorations** — Reemax, Sharm + LPC contributors. [src](https://opengameart.org/content/lpc-medieval-village-decorations) | CC-BY-SA 3.0 / GPL 3.0 | village decorations (signs/statues/banners/lighting). *Intake 2026-06-09.* |
| `2d/buildings/eliza-structure/` | **ElizaWy/LPC — Structure** — Eliza Wyatt + LPC contributors | OGA-BY 3.0 | buildings + interiors (walls/floors/doors/windows/roofing/bridges/fences/stairs) |
| `2d/items/eliza-objects/` | **ElizaWy/LPC — Objects** — Eliza Wyatt + LPC contributors | OGA-BY 3.0 | props (chests/barrels/crates/cauldron/furniture/smithing/dungeon/wall items) |
| `2d/sprites/enemies/lpc-monsters/` | **[LPC] Monsters** + **[LPC] Bat extended** — CharlesGabriel, bagzie, bluecarrot16, Evert | CC-BY-SA 3.0 · GPL 3.0 · OGA-BY 3.0 | 64px creatures: slime/bat/eyeball/bee/worms/man-eater/pumpkin-king/ghost/snake |
| `2d/effects/lpc-magic/` | **Extended LPC Magic pack** — Daniel Eddeland (Daneeklu) | CC-BY-SA 3.0 · GPL 3.0 | combat FX: fire/ice/lightning/tornado/spikes (128px) |
| `2d/effects/eliza-water/` | **ElizaWy/LPC — FX** — Eliza Wyatt | OGA-BY 3.0 | water splash/ripple/reflections |

> Per-folder source `Credits.txt` / `CREDITS-terrain.txt` are bundled alongside the
> art. Skeleton/zombie/bandit enemies are covered by the LPC character base (Task A,
> `characters/manifest.json`). REJECTED for the repo: 16×16 "Monsters Slime/Skeleton/
> Goblin" and "Swamp 2D Tileset" — off-style (not LPC), so not committed. Clearly-
> modern ElizaWy Objects (copy machine, fridge, TV, laptop, vending machine, …) were
> excluded for medieval style fit (kept in master only). CC-BY-SA / GPL are copyleft.
