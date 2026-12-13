// Copies docs/GAME-DEV-PLAYBOOK.md to the USER-level skill ~/.claude/skills/game-dev-playbook/SKILL.md, so every future
// game project starts with Emberfall's portable lessons (Van 2026-12-14). Run after editing the playbook (BUILD-LOOP LEARN).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const body = readFileSync(join(root, 'docs/GAME-DEV-PLAYBOOK.md'), 'utf8').replace(/\r\n/g, '\n');
const dir = join(homedir(), '.claude', 'skills', 'game-dev-playbook');
const head = `---
name: game-dev-playbook
description: Portable lessons for building any game fast and well (from Emberfall 2) - the build loop, efficiency habits, testing that proves the running game, rendering/UI feel, time and streaming, NPCs, doors and levels, quests, combat and economy, asset licences. Read before starting or planning any game project, a new game system, or a test harness; add new general lessons back to the source playbook.
---

> Source of truth: C:\\Games\\Emberfall2\\docs\\GAME-DEV-PLAYBOOK.md (synced by scripts/sync_playbook.mjs). In another
> project, ADD new general lessons to a playbook there too and note them for merging back.

`;
const out = head + body;
const file = join(dir, 'SKILL.md');
const same = existsSync(file) && readFileSync(file, 'utf8') === out;
if (!same) { mkdirSync(dir, { recursive: true }); writeFileSync(file, out); }
console.log(same ? `playbook skill already up to date: ${file}` : `playbook skill written: ${file}`);
