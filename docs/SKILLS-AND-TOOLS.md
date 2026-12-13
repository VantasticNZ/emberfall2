# SKILLS AND TOOLS (adopted 2026-12-14, Van: "make sure we implement any useful skills")

| Skill / tool | Where | Source + licence | Use it for |
|---|---|---|---|
| phaser-gamedev | .claude/skills/phaser-gamedev | chongdashu/phaserjs-oakwoods, MIT (copied unchanged) | spritesheet measuring before loading, arcade physics, tilemaps, performance/pooling |
| playwright-testing | .claude/skills/playwright-testing | same, MIT (copied unchanged; includes an image-diff script, needs Pillow) | runtime tests on the canvas, flake triage, visual diffs |
| balance-check | .claude/skills/balance-check | ours, adapted from Donchitos/Claude-Code-Game-Studios `balance-check` (MIT) | prices, standing, loot, gear, "too easy / too soon" |
| content-audit | .claude/skills/content-audit | ours, adapted from Claude-Code-Game-Studios `content-audit` (MIT) | is the game big enough; planned vs built per region |
| asset-audit | .claude/skills/asset-audit | ours, adapted from Claude-Code-Game-Studios `asset-audit` (MIT) | licence/credit/placement checks before shipping art |
| test-flakiness | .claude/skills/test-flakiness | ours, adapted from Claude-Code-Game-Studios `test-flakiness` + oakwoods flake guide (MIT) | real bug or flake, fix the class |
| level-layout | .claude/skills/level-layout | ours (now with density numbers) | any map, room or town |
| lpctools | C:\GameAssets\skill-intake\lpctools | bluecarrot16/lpctools, MIT (code); not installed into the game | recolouring and rearranging LPC sheets for new outfits |

Reviewed and not adopted (2026-12-14): the rest of Claude-Code-Game-Studios (60 skills) - they need that framework's
hooks, registry and GDD layout; our docs already cover sprint/design/review. Official Phaser skills: mostly Phaser 4
(we are on 3.90). Pixelorama: a desktop pixel editor for Van, not a skill. Every repo was cloned to
C:\GameAssets\skill-intake and read before anything was copied.
