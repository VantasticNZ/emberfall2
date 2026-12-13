# WORLD LAYOUT MASTER — the whole map, every walkway, the space used

Status: PLAN (Van 2026-12-13: "make sure you have a whole plan for total map and all walkways and use up the space").
Governs where every region, route and wild pocket sits, and how each connects. Builds on `WORLD-MAP.md` (the locked
geography: hub + spokes, Spire on the north horizon) and `WORLD-SCALE-SPEC.md` (what a route contains).
All coordinates are WORLD TILES (32 px). The world is 640 x 640 tiles. The interior rooms live at x 440+ / y 520+
(the far south-east corner); everything else is free.

## 1. The rule: no unused ground inside the footprint
The playable overworld is a rectangle of about **330 x 340 tiles** (x 144-474, y 104-444). Every part of it belongs
to something: a region (a town and its surroundings), a route (a journey between two places), or a wild pocket (a
small explorable area between routes, with secrets). Outside it is an impassable rim that still LOOKS like world:
high mountains north, the deep bog west, the sea east, the ash wastes south. You can see the rim; you never walk it.

## 2. The map (each cell = 16 x 16 tiles; a sketch, the table in section 3 is authoritative)
```
          x: 144   176   208   240   272   304   336   368   400   432   464
 y 104  ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^[  SPIRE  ]^^^^^^^^^^^^^^^^^^^^^^^^^^^   ^ = mountain rim
 y 136  ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^[  SPIRE  ]^^^^^^^^^^^^^^^^^^^^^^^^^^^
 y 152  ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^[ SPIRE RD]^^^^^^^^^^^^^^^^^^^^^^^^^^^
 y 168  ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^[ SPIRE RD]^^^^^^^^^^^^^^^^^^^^^^^^^^^
 y 184  ~~~~~~~~~^^^^^^^^^^^^^^^^^^[      PEAKS      ]^^^^^^^^^^^^^^^^^^^^^^^≈≈≈
 y 200  ~~~~~~~~~[  QUARRY ROAD (NW) ][    PEAKS    ][ GULLCLIFF WAY (NE) ]≈≈≈≈  ≈ = sea rim
 y 216  ~~~~~~~~~[  QUARRY ROAD (NW) ][    PEAKS    ][ GULLCLIFF WAY (NE) ]≈≈≈≈
 y 232  ~~~~~~~~~[  QUARRY ROAD (NW) ][    PEAKS    ][ GULLCLIFF WAY (NE) ]≈≈≈≈
 y 248  ~~~~~~~~~[ QUARRY  ][GH WOOD ][FOOTHILL PASS][EASTMEADOW][GULLCLIFF]≈≈≈≈
 y 264  ~~[     ASHEN      ][GH WOOD ][FOOTHILL PASS][EASTMEADOW][         ]≈≈≈
 y 280  ~~[     MARSH      ][GH WOOD ][FOOTHILL PASS][EASTMEADOW][  TIDE-  ]≈≈≈
 y 296  ~~[     MARSH      ][ WEST BELT  ][GREENHOLLOW ][ EAST ROAD ][ WRECK  ]≈≈≈
 y 312  ~~[     MARSH      ][ WEST BELT  ][GREENHOLLOW ][ EAST ROAD ][ COAST  ]≈≈≈
 y 328  ~~[     MARSH      ][ OLD BARROWS ][SOUTH DOWNS][ BROOKSIDE ][         ]≈≈≈
 y 344  ~~[ BOGWOOD (SW)   ][ OLD BARROWS ][SOUTH DOWNS][ SALTFEN (SE)         ]≈≈≈
 y 360  ~~[ BOGWOOD (SW)   ][ BOGWOOD     ][SOUTH DOWNS][ SALTFEN (SE)        ]≈≈≈
 y 376  ~~[ BOGWOOD (SW)   ][ BOGWOOD     ][SOUTH DOWNS][ SALTFEN (SE)       ]≈≈≈≈
 y 392  ~~~~~~~~~~~~~~~~~~~[ BOGWOOD ][     EMBERWOOD     ][ SALTFEN ]≈≈≈≈≈≈≈≈≈≈
 y 408  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[     EMBERWOOD     ]::::::::::::≈≈≈≈≈≈≈≈≈   ~ = bog rim
 y 424  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[     EMBERWOOD     ]:::::::::::::::::::::   : = ash rim
 y 440  ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
```

## 3. Every area: where it is, what it is
| Area | Kind | Tiles (x, y, w x h) | What it holds (from the locked design + new) | Status |
|---|---|---|---|---|
| Greenhollow | region (hub) | 288, 288, 52 x 40 | the village, the green, the Crossroads waystone | BUILT |
| West Belt | route W | 224, 293, 64 x 34 | ridge + low road, toll-gate puzzle, ledge, 3 secrets, 2 teases | BUILT (phase 1) |
| Ashen Marsh | region W | 144, 264, 80 x 96 | Mirefen on stilts, the black water, Hagga's hut, Sunken Shrine; grows from 40 x 34 to 80 x 96 | BUILT small, GROW |
| Foothill Pass | route N | 288, 248, 52 x 40 | switchbacks / cliff climb; plate+block toll gate; waterfall shrine; ledge cave (grapple) | REBUILD (is 30 x 10) |
| Sundered Peaks | region N | 288, 184, 60 x 64 | the terraced town, high passes, Cinder Keep; moves north | BUILT, MOVE |
| Spire Road | route far N | 300, 148, 32 x 36 | the story-gated climb road, torch puzzle, frozen alcove | NEW (is a seam) |
| Hollow Spire | region far N | 296, 104, 40 x 44 | the ascent, sanctum, Binding Chamber | BUILT, MOVE |
| East Road | route E | 340, 296, 64 x 32 | farm lanes / cliff path, lever pair, lighthouse balcony tease | NEW |
| Tidewreck Coast | region E | 404, 248, 68 x 104 | Saltbreak harbour, tide caves (tide-timed), the wreck dungeon | BUILT small, MOVE + GROW |
| South Downs | route S | 288, 328, 64 x 64 | forest road / stream bed, statue-facing puzzle, hollow-tree den, lantern grotto | NEW |
| Emberwood | region S | 288, 392, 64 x 52 | Thornwell (burn/freeze), the deep wood, Ember Hollow | BUILT, MOVE |
| Greenhollow Wood | wild pocket NW | 248, 248, 40 x 45 | the light forest fringe; charcoal burners' glade; a hedge maze to a shrine; links Belt <-> Foothill | NEW |
| Eastmeadow | wild pocket NE | 340, 248, 64 x 48 | homesteads, the windmill, the orchard maze; links Foothill <-> East Road | NEW |
| Brookside | wild pocket SE | 352, 328, 52 x 24 | the brook, the mill race, a fishing pier, otters; links East Road <-> South Downs | NEW |
| Old Barrows | wild pocket SW | 224, 327, 64 x 33 | burial mounds, the cemetery (the deferred cemetery lands here), a barrow puzzle; links Belt <-> South Downs | NEW |
| Quarry Road | ring link NW | 192, 200, 96 x 48 | the old quarry and mine (the Peaks' mine), the order's watchtower; Marsh <-> Peaks | NEW (phase 4) |
| Gullcliff Way | ring link NE | 348, 200, 96 x 48 | sea cliffs, eyries, the lighthouse approach; Peaks <-> Coast | NEW (phase 4) |
| Saltfen | ring link SE | 352, 352, 104 x 64 | salt marsh, smugglers' huts, the drowned chapel; Coast <-> Emberwood | NEW (phase 4) |
| Bogwood | ring link SW | 160, 360, 128 x 48 | the dark wood (lantern navigation), the witch's cache; Marsh <-> Emberwood | NEW (phase 4) |

## 4. Every walkway (the connection table)
Each line is one crossing between two areas. "Edge" is where they meet; "Gate" is what opens it (none = open).
| # | From | To | Edge | Gate | Notes |
|---|---|---|---|---|---|
| 1 | Greenhollow | West Belt | GH west, y ~306 | none (adult) | childhood leash holds it shut |
| 2 | West Belt | Marsh | Belt west: north lane y 304, south lane y 311 | none | both lanes enter Mirefen's side |
| 3 | Greenhollow | Foothill Pass | GH north, x ~313 | none (adult) | |
| 4 | Foothill Pass | Peaks | Pass north, x ~316 | shard_1 (the rockfall) | existing gate, moved north |
| 5 | Peaks | Spire Road | Peaks north, x ~316 | four shards + firefrost | existing gate |
| 6 | Spire Road | Spire | Road north | none | |
| 7 | Greenhollow | East Road | GH east, y ~305 | grapple (the river-road gorge) | existing gate moves to the road's far end so the road itself is walkable early |
| 8 | East Road | Coast | Road east | none | |
| 9 | Greenhollow | South Downs | GH south, x ~314 | hookshot (the ashen chasm) | existing gate moves to the Downs' far end, same reason |
| 10 | South Downs | Emberwood | Downs south | none | |
| 11 | West Belt | Greenhollow Wood | Belt north edge, x ~262 (the hedge gap) | none | a second way in from the ridge |
| 12 | Greenhollow Wood | Foothill Pass | Wood east, y ~268 | cut (brambles) | the sword opens a shortcut |
| 13 | Foothill Pass | Eastmeadow | Pass east, y ~270 | none | |
| 14 | Eastmeadow | East Road | Meadow south, x ~370 | none | |
| 15 | East Road | Brookside | Road south, x ~372 | none | |
| 16 | Brookside | South Downs | Brook west, y ~340 | bridge (a lever lowers it from the Downs side) | a one-way shortcut |
| 17 | South Downs | Old Barrows | Downs west, y ~345 | none | |
| 18 | Old Barrows | West Belt | Barrows north, x ~250 | ledge (hop down into the Barrows only) | one-way |
| 19 | Marsh | Quarry Road | Marsh north, x ~200 | lantern (the dark adit) | phase 4 |
| 20 | Quarry Road | Peaks | Quarry east, y ~220 | grapple | phase 4: the back way into the Peaks |
| 21 | Peaks | Gullcliff Way | Peaks east, y ~215 | none | phase 4 |
| 22 | Gullcliff Way | Coast | Cliffs south, x ~420 | hookshot | phase 4 |
| 23 | Coast | Saltfen | Coast south, x ~420 | none | phase 4 |
| 24 | Saltfen | Emberwood | Fen west, y ~400 | firefrost (frozen channel) | phase 4 |
| 25 | Emberwood | Bogwood | Wood west, y ~405 | none | phase 4 |
| 26 | Bogwood | Marsh | Bogwood north, x ~180 | lantern | phase 4: closes the ring |

With every walkway open, the world is a hub with four spokes plus an outer ring and four inner pockets: many ways
around, many shortcuts, and every tool reopening something you already passed (WORLD-SCALE-SPEC Pillar 3).

## 5. How far things are (at the adult run, ~8 tiles a second)
| Trip | Path tiles (winding) | First time | Known | With shortcuts / fast travel |
|---|---|---|---|---|
| Greenhollow to the Marsh | ~100 | 3-5 min | ~40 s | ~25 s; waystone at the halfway fire |
| Greenhollow to the Peaks town | ~90 | 3-5 min | ~35 s | waystone at the pass |
| Greenhollow to Saltbreak | ~110 | 4-6 min | ~45 s | waystone on the East Road |
| Greenhollow to Thornwell | ~110 | 4-6 min | ~45 s | waystone in the Downs |
| A full ring lap | ~600 | 25+ min | ~4 min | it is a place to explore, not a commute |

## 6. Build phases (each ends with Van playing it)
1. **Phase 1 (now):** the West Belt template (done), region streaming fixed (in progress), Belt encounters.
2. **Phase 2 (the spokes):** move the Peaks + Spire north, the Coast east, Emberwood south; build the Foothill Pass,
   East Road and South Downs to the route anatomy; move the grapple/hookshot gates to the routes' far ends.
3. **Phase 3 (the pockets + the Marsh):** Greenhollow Wood, Eastmeadow, Brookside, Old Barrows; grow the Marsh to 80 x 96.
4. **Phase 4 (the ring):** Quarry Road, Gullcliff Way, Saltfen, Bogwood; the rim art all round.
Each move is DATA: region origins in `worldmap.js`, edges in `entrances.js`; quest sites are region-local and move
with their region. Every phase updates designed-vs-built and the runtime walk tests.

## 7. Checks that keep this honest
- **WORLD-FOOTPRINT gate (new, phase 2):** rasterise every region's bounds over the footprint; fail on any gap
  larger than 8 x 8 tiles that is not rim, and on any overlap.
- **ENTRANCES** two-sided check (exists) covers every row of the walkway table as it is built.
- **ROUTE-ANATOMY** (exists) on every route and ring link; wild pockets need 2 secrets + 1 tease + 1 landmark.
- **Runtime:** a walk test per walkway once built (real keys across the edge, gate respected).
