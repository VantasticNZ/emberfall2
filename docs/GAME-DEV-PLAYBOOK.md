# GAME-DEV PLAYBOOK — portable lessons for building any game fast and well

**What this is (Van, 2026-12-14: "always save rules and learnings, to be more efficient, and save what we learn for
fast building of future games").** The lessons from building Emberfall 2, rewritten so they hold for ANY game (2D
RPG first, most of it general). `docs/BUILD-RULES.md` is Emberfall's own ledger, in its own names; this is the
distilled, reusable version. Each lesson ends with its source rule in brackets.

**How it is kept:** every build-loop iteration ends with a LEARN step (docs/BUILD-LOOP.md). A new lesson goes into
BUILD-RULES; if it would hold in another game, it ALSO goes here, in general words. Then `node scripts/sync_playbook.mjs`
copies this file to the user-level skill `~/.claude/skills/game-dev-playbook/`, so every future project starts with it.

---

## 1. How to work (the loop that ships)
1. **Spec before build.** Write the full expectation first: behaviour, states, sequencing, visuals, audio, feel, edge
   cases, persistence, and the genre reference ("what would Stardew / Zelda do?"). A one-line intent builds half a feature.
2. **One objective per iteration, then prove it**, then log, commit, push. Small finished steps beat big half-done ones.
3. **The running game is the truth.** Unit tests prove logic; data gates are proxies. Anything a player sees or touches
   is proven only by running it with REAL input (real keys, real walk, real E) in the player's exact state (fresh save,
   full reload, the build they load). [PROCESS-RETRO #2, #3, #10]
4. **A green test that contradicts the player's eyes means the test is wrong.** Fix the test, add the rule. [G3]
5. **Every feedback report becomes a rule with an enforcer** (a code path every case goes through > a verify gate >
   an eyes-on check). Fix the CLASS, not the instance. A rule with no enforcer is a wish. [BUILD-RULES header]
6. **Deferred is not dropped.** Log every deferral with when it will be built. Honest checklists: every requested
   item ends done-with-proof or not-done-with-reason. [PROCESS-RETRO #6, #8]
7. **Decide alone what a spec already answers; surface only real taste or cost calls**, with a recommendation, and
   keep building while you wait for the answer.

## 2. Efficiency habits (what made the building fast)
- **Scripted edits with a uniqueness assert:** a short script that replaces an exact snippet and fails if it is not
  found exactly once. Fast, safe, and it never edits the wrong spot. Never put a `// comment` mid-line in a scripted
  edit: it swallows the code after it. [H4, H7]
- **Content is data; systems are written once.** New quests, NPCs, drops, phases = data rows read by one engine.
  Never fork a system per case. A builder copies every authored field through (`{...c, x, y}`). [I21, I26]
- **Reuse before you write:** search for an existing helper (loot roller, feedback banner, emote, nav grid) first;
  most features are 80% already there.
- **Fast feedback ladder:** unit test (seconds) > one runtime test alone (a minute) > the full runtime suite in the
  background (40 min, never blocking). Rerun a failure alone before believing it; classify flake vs real.
- **Never edit source while a browser test runs** (hot reload invalidates the run). Docs are fine. [G2]
- **One boot failure never kills the suite:** retry a slow boot once, then fail only that test. [I47]
- **Commit every file the change touched** (check status before committing a group). [I48]
- **A live debug jump for every hard-to-reach moment** (each boss, each phase), so checking takes seconds, not a replay.
- **Fixed dice in tests:** inject the RNG (`scene._rand = () => 0.01`) so a random drop or roll is testable.
- **Line endings on Windows:** Python text-mode writes CRLF; a script that edits files should read and write with
  `newline=''` to keep them as they were, and any check comparing two copies of a text normalises line endings first.

## 3. Testing and verification
- **Pixel truth:** "renders" is proven by rendered pixels or depth against occluders, never by `.visible`/existence.
  A data field can say "facing down" while the screen draws the back. [PROCESS-RETRO #11]
- **No tautological tests:** assert against an independent oracle, not the data the thing was built from. [#7]
- **Test the real physics body**, not a sprite centre; never assume a fresh respawn in a streamed world. [I44]
- **A test talking to an NPC must allow for a first-word dialogue** (a gift, a resumed talk) as a player would. [H15]
- **Wait for outcomes, never count frames** when behaviour is async. [H3]
- **A test that holds an enemy still uses the game's own stagger/stun**, not a teleport that the AI immediately undoes.
- **Read the game's OWN module state** in tests, never a copy. [I42]
- **Cutscenes are a command list over a host (Stardew's event scripts):** bars, view, walk, face, emote, actor, hide,
  shake, flash, fade, tint, sfx, wait, call; keyed to a dialogue node so they play before that line. Every step has an
  end state (Esc skips to all of them), a time limit (no scene can hang), and the host kills its own tweens when the
  scene ends. Set the clock forward only and inside the named phase; mood comes from light and motion, not a flat wash. [I54]
- **Build in a scratch worktree while the suite runs:** a dev server reloads on every source edit, which breaks a running
  browser suite. Apply the change in a throwaway `git worktree` (node_modules linked), check the data and the gates
  there, and land it in the real tree once the suite is done. Same reason to give the play-tester a frozen build. [I60]
  Do not start a second dev server from that worktree: with node_modules linked it shares the bundler's cache and
  disturbs the live one. [I62]
- **Moving part of the world invalidates saved positions:** keep a world-layout version in the save and bump it
  with every move, so an old position resets to a safe spawn (progress kept) rather than loading inside a wall. [I63]
- **Extracting code: load it, and diff the output.** A parse misses a moved helper still called elsewhere in the
  module; import the module in node. When a refactor must not change behaviour, compare its output JSON for JSON. [I60, I61]
- **Pressure plates: decide who can press them.** A plate meant for a pushed block must ignore the player, or standing
  on it solves the puzzle. And always place "the player's tile" by the feet (the collision body), never the sprite's
  centre; tests that teleport should place the feet too. [I64]
- **Edited by script, served stale:** file watchers can miss a scripted write. Touch the file and confirm one changed
  value in the running page before trusting a test run. [I65]
- **Make missing props in code, from licensed textures:** a script that shapes a prop (a cylinder, a dome, a log)
  and fills it with the pack's own textures, adds the pack's outline colour and a lit-side shading, matches the
  style well and stays re-runnable; ledger the texture sources. Preview at 4x before placing. [I67]
- **Night lights go over the night:** if darkness is a full-screen multiply, a lamp must be drawn after it (screen
  space, following the world spot) and tinted warm, or it is darkened or turns green. [I66]
- **One look, one derivation:** once the player customises their hero, every scene that draws the hero (title
  flash-forwards, cutscenes, the save) calls the same function; a hard-coded "hero" list is how the first scene
  after character select ends up showing a stranger. Map choices by what the player SAW (the label). [I58]
- **Tests wait out the game's transitions:** never force a debounce/transition flag to hurry a test; wait for the
  game's own fade or swap to finish, act once, then confirm the state (position, room) before the next key. [I59]
- **Fixed panels have a line budget:** when you add a section, screenshot it with the worst-case data (every row
  filled), not the test fixture's two rows. [I57]
- **Leave a mode through its one exit.** Whatever ends a mode by a side door (a time skip ending an interior, a death
  ending a cutscene) calls the mode's own exit, never a partial copy of it; partial exits leave backdrops, hidden
  layers and locked input behind. [I55]
- **Test resets must beat save-on-unload:** clear storage on a screen that never saves, then reload. [I56]
- **Parse before you boot.** A syntax error looks like "the game never loads" to a browser test and burns its whole
  timeout per test. Bundle-parse the game (esbuild, ~0.5 s) at the start of the runtime runner and stop with file:line. [I52]
- **Scripted edits: match LF or CRLF, exactly once, and never append a `//` comment mid-line.** Files can mix endings;
  a line comment added to a one-line function silently comments out its tail. [I52, I53]
- **A unit test that injects a helper hides the real wiring.** The pure function passed with a hand-made matcher
  while the game's own lookup compared 'Greenhollow' to 'greenhollow'. Keep one runtime test on the real path.
  Two names for one thing from different tables are compared only through one normaliser. [I51]
- **Start the game only once loading is done.** Starting a scene before assets finish draws placeholder textures
  everywhere (a harness artefact, not a game bug). Wait for the title screen to be active, then start.

## 4. Rendering, UI and feel
- **Anything shown that changes EASES; only hidden changes snap** (light, volume, colour, camera). A jump in game
  state (sleep, time skip, door) must never flash on screen; snap only behind a black fade. [I50]
- **Heavy rebuilds happen under black** (fade out, build, fade in), never mid-walk. Fades are forced. [C4]
- **HUD plates size to their text**; panels anchor to the real screen size, never a fixed corner. [I8, I9]
- **Screen-space layers are created after the screen camera exists**; full-screen covers go on the screen camera,
  above the HUD. [I40, H12, H13]
- **A shared banner/toast takes a token per show**, so an old timer never hides a new message. [H14, H2]
- **Player-facing text names things by their display name**, never an id ("Loaf of Bread", not `bread`); merge
  repeats ("2 x Loaf of Bread"). No dev markers on screen. [H8]
- **Dialogue never runs under its choices**: long text pages; choices show on the last page. [H6]
- **A stat on screen is a promise the game keeps**; the HUD's words match the story's words. [I37, I38]

## 5. Time, world and streaming
- **Game time runs on real elapsed time**, never the capped physics step (which slows the clock when fps dips); cap
  only against tab-switch jumps. [I50]
- **Day/night:** ~20 real minutes of daylight, ~6 of night (a day ~26 min); night faster than day so nobody waits in
  the dark; menus, talk and cutscenes stop the clock; interiors stay lit; shops keep hours.
- **Stream only what the screen can reach; grow, don't rebuild**, and keep monsters/NPCs' state across streaming.
  Measure streaming in a real browser. [I34, I43, I44]
- **A cached map (nav grid, collision raster) is rebuilt when what it was built from changes.** [I50]
- **Anything resolved per region at build time takes that region as a parameter**, never "the current region". [I22]
- **Edges slide, they don't snag**; no canopy over a walkable lane; merged wall colliders, and gates read the whole
  collider. [I33, I35]

- **Track "where the player is" from the feet every frame**, not from a coarse grid event; a boundary off the grid
  lags by a whole cell. [I69]

- **Reach is measured from one point and the body stands on another**: test every interactable from each side the
  player can approach it, and place the feet from the collider's fixed geometry, never a centre the physics updates
  a step late. [I71]
- **A timed hazard needs a warning, a fair reset and a test that waits on the event**, not the clock: a slow test
  machine can outrun a 3.5 s window. [I71]

## 6. Characters and NPCs
- **An NPC's data is not its sprite.** Interaction handlers get data; life systems hold sprites. Map one to the
  other before any per-NPC check. [I49]
- **No NPC inside a solid**: check the whole footprint at spawn and at every schedule change. [B3, I15]
- **No NPC on or beside a door**; keepers and quest givers are fixtures where they belong. [I2, I28, I30]
- **Nothing in unison:** every timed behaviour is seeded per NPC; work = bursts of beats, never a combat animation. [F1, F2]
- **No two villagers look alike; a role reads at a glance**, with a gate that fails a look-alike pair. [I46, F7]
- **Routines:** posts per phase (dawn/day/dusk/night); sleepers show "zz" and answer with a sleepy line; a quest
  beat they host always wins over sleep. Quest givers stay reachable at every hour.
- **A numeric default uses `??`, never `||`** (`0 || 70` turned every fixed keeper into a walker). [H1]
- **Layered characters are checked as a composite in all four facings.** [A6]

## 7. Doors, rooms and levels
- **Walk-in fires on the feet against the painted doorway; you land just outside, centred.** One landing rule for
  every return path. Every door has a clear approach. [C1-C3]
- **Room rules live in one normaliser** every room goes through: wall pieces on the back wall, hung items clear of
  windows and tall pieces, nothing tall in front of a window, doors touch a wall. [D1-D5]
- **Level layout:** a landmark, 3+ districts, curving paths, varied diegetic edges, no empty 5x5 patch, loops not
  dead ends, a sightline from each entrance, density busy-centre to wild-edge, something alive on every screen.
  (skill: level-layout)

## 8. Story, quests and consequence
- **Data content is not player content until the running game loads it AND the world reaches it AND something
  starts it.** Gate all three. [I25, I27]
- **Whoever speaks is there; conversations happen where the people are** (pause and resume when the next speaker is
  far). A story beat that comes to you always comes (retry until nothing blocks it). [I10, I11, I12]
- **Every set-up has a pay-off**, registered and checked. Memories wait for the one who remembers them. [I36, I39]
- **Consequences come back as words, later:** someone you wronged and who saw it stays cold (cycle the line, never
  every talk); someone who never knew mentions the loss once, puzzled (dramatic irony); amends earn one warm line;
  a town gossips once about how you treat its people (rent). Personal echoes outrank general ones. [ECHOES slice 2]
- **Every consequence is saved the moment it exists** (a fine, a debt), or a reload is an exploit. Autosave often,
  on page hide, and on quest completion. [I23, I14]
- **An engine hook with an optional dependency must actually be given it** (a clock, a save). [I29]

## 9. Combat and economy
- **Each enemy type is one question with one answer** (flank the shield, interrupt the caster, dodge the charge,
  AoE the swarm). A region mixes 3+ questions.
- **Bosses: 3-4 phases, each a different question; the change is a beat you see** (hold, flash, shake, a line), with
  no free damage during it. A tool should widen an answer, not skip the question.
- **Drops:** every kill gives a little (region material + coins), tough foes more, bosses keep the quest reward.
- **No farms:** every loot/respawn/shop loop gets an anti-farm check; placed enemies stay dead; total lifetime
  yield is unit-tested against a band. [PROCESS-RETRO bush farm]

## 10. Assets and licences
- **Licence first:** CC0 safe; any anti-AI clause banned; unclear = quarantine. Every shipped file has a ledger row.
- **Audit the vetted library before drawing or fetching**; report HAVE vs GAP. One art family per scene.
- **Cut sprites by connected opaque pixels**, never a blind grid; colliders come from opaque pixels. [A1, A2, B1]
- **On-demand loads wait on their own files**, not the batch. [H11]
- **Never build an animation from a texture that is not loaded yet**: an empty animation crashes the first play(),
  and the crash takes down whatever was being built. Register on load. [I70]
