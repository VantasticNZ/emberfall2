// ASSET REGISTER — one place that says what every art/audio pack is, who made it, where it came from,
// its licence, whether the game uses it, and where to support the maker (credits screen + koha).
//
// Re-run any time packs are added:   node scripts/build_asset_register.mjs
// Writes: docs/ASSET-REGISTER.md (human) + docs/asset-register.csv (spreadsheet).
//
// Sources it reads (nothing is edited):
//   - PACKS below: the curated pack-level list (Emberfall-relevant packs, in repo + C:\GameAssets).
//   - docs/CREDITS.md: per-creator support / profile links.
//   - asset-library/_import-vet/intake/*: notes whether each intake pack ships a credits/licence file.
//   - D:\GameAssetLibrary\library-manifest.json: the shared cross-project library (rolled up by maker).
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const D_LIB = process.env.GAME_ASSET_LIB || 'D:/GameAssetLibrary';

// status: IN GAME = shipped under public/ · VETTED = licence-checked, in repo, not used yet
//         MASTER = C:\GameAssets warehouse (not in git) · UNVERIFIED = licence not confirmed (do not ship)
const PACKS = [
  // ---------- IN GAME ----------
  { pack: 'LPC Revised (characters, terrain, structures, objects)', type: 'art: characters/terrain/buildings/props/icons', makers: 'Eliza Wyatt (ElizaWy) + LPC contributors', licence: 'OGA-BY 3.0', url: 'https://github.com/ElizaWy/LPC', where: 'public/art/eliza, terrain, structures, furniture, icons', status: 'IN GAME', attrib: 'yes', support: 'https://www.patreon.com/DeathsDarling' },
  { pack: '[LPC] Medieval Village Decorations', type: 'art: village props (well, hay, woodpile, scarecrow, stalls, lamps)', makers: 'bluecarrot16 (compiler), Sharm, Eliza Wyatt, Daniel Eddeland + LPC contributors', licence: 'CC-BY 3.0 / CC-BY-SA 3.0 / GPL 3.0 / OGA-BY 3.0 / CC0 (per tile)', url: 'https://opengameart.org/content/lpc-medieval-village-decorations', where: 'public/art/village (8 props); full sheet in _import-vet/intake/decoration_medieval', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: 'LPC style farm animals', type: 'art: chicken/cow/pig/sheep/llama walk + eat', makers: 'Daniel Eddeland (daneeklu)', licence: 'CC-BY 3.0 / GPL 2.0', url: 'https://opengameart.org/content/lpc-style-farm-animals', where: '_import-vet/intake/lpc-farm-animals (good fit; next: Greenhollow farm)', status: 'INTAKE', attrib: 'yes', support: 'https://opengameart.org/users/daneeklu' },
  { pack: 'Livestock', type: 'art: small sheep + cow', makers: 'brooss', licence: 'CC-BY 3.0 / CC-BY-SA 3.0 / GPL 2.0 / GPL 3.0', url: 'https://opengameart.org/content/livestock-0', where: '_import-vet/intake/livestock-brooss (poor fit: too small/simple; reference only)', status: 'REJECTED (style)', attrib: 'yes', support: 'https://opengameart.org/users/brooss' },
  { pack: '[LPC] City outside', type: 'art: market stalls, lamp posts, statues, banners, well, boats, roofs', makers: 'Tuomo Untinen, Lanea Zimmerman (Sharm), Hyptosis, Guido Bos, Johannes Sjölund, Johann C, Xenodora, William Thompson, Daniel Eddeland, caeles, bluecarrot16', licence: 'CC-BY-SA 3.0 / GPL 2.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-city-outside', where: '_import-vet/intake/lpc-city-outside (good fit; next: Saltbreak)', status: 'INTAKE', attrib: 'yes', support: 'https://opengameart.org/users/tuomo-untinen' },
  { pack: 'Universal LPC plump head (Fazy)', type: 'art: character head', makers: 'Stephen Challener (Redshrike) + LPC contributors', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-character-bases', where: 'public/art/eliza/head_plump', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/redshrike' },
  { pack: '[LPC] Terrains (autotile atlas)', type: 'art: terrain transitions', makers: 'bluecarrot16, Sharm, Daneeklu, Jetrel, Zabin, Hyptosis, C. Nilsson, Buko Studios et al.', licence: 'CC-BY-SA 4.0/3.0, CC-BY 3.0, GPL 3.0', url: 'https://opengameart.org/content/lpc-terrains', where: 'public/art/terrain', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: 'LPC Base Assets + LPC house', type: 'art: tiles/buildings', makers: 'Lanea Zimmerman (Sharm)', licence: 'CC-BY-SA 3.0 / CC-BY 3.0 / GPL 3.0', url: 'https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles', where: 'public/art/terrain', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/sharm' },
  { pack: '[LPC] Monsters', type: 'art: enemies', makers: 'Charles Sanchez (CharlesGabriel), bagzie, bluecarrot16', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-monsters', where: 'public/art/monsters', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/charlesgabriel' },
  { pack: 'LPC Chicken Rework', type: 'art: animal', makers: 'Daniel Eddeland (daneeklu), bluecarrot16', licence: 'CC-BY 3.0 / GPL 2.0', url: 'https://opengameart.org/content/lpc-chicken-rework', where: 'public/art/fauna', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/daneeklu' },
  { pack: '[LPC] Grave Markers Rework', type: 'art: props', makers: 'bluecarrot16', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-grave-markers-rework', where: 'public/art/furniture', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: 'Dock tileset', type: 'art: coast props', makers: 'Reid', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/dock-tileset', where: 'public/art/coast', status: 'IN GAME', attrib: 'yes', support: '' },
  { pack: '[LPC] Wooden ship tiles', type: 'art: coast props', makers: 'Tuomo Untinen (Reemax)', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-wooden-ship-tiles', where: 'public/art/coast', status: 'IN GAME', attrib: 'yes', support: 'https://opengameart.org/users/reemax' },
  { pack: 'Kenney RPG Audio + Interface Sounds', type: 'audio: sfx', makers: 'Kenney', licence: 'CC0', url: 'https://kenney.nl', where: 'public/audio, public/audio/sfx', status: 'IN GAME', attrib: 'no (courtesy)', support: 'https://kenney.nl/donate' },
  { pack: 'Wind woosh loop', type: 'audio: ambient', makers: 'SketchMan3', licence: 'CC0', url: 'https://opengameart.org', where: 'public/audio/ambient', status: 'IN GAME', attrib: 'no (courtesy)', support: 'https://opengameart.org/users/sketchman3' },
  { pack: 'Birds and Wind — Ambient', type: 'audio: ambient', makers: 'Spring Spring (birds: isaiah658, syncopika, pauliuw)', licence: 'CC0', url: 'https://opengameart.org', where: 'public/audio/ambient', status: 'IN GAME', attrib: 'no (courtesy)', support: 'https://opengameart.org/users/spring-spring' },
  { pack: 'Peasant Theme', type: 'audio: music', makers: 'nihilocrat', licence: 'CC0', url: 'https://opengameart.org', where: 'public/audio/music', status: 'IN GAME', attrib: 'no (courtesy)', support: 'https://opengameart.org/users/nihilocrat' },
  { pack: 'Cave Theme', type: 'audio: music', makers: 'Brandon Morris (Brandon75689)', licence: 'CC0', url: 'https://opengameart.org', where: 'public/audio/music', status: 'IN GAME', attrib: 'no (courtesy)', support: 'https://opengameart.org/users/brandon75689' },
  { pack: 'High Quality 16-bit Music ("Spirits Forest")', type: 'audio: music', makers: 'HydroGene', licence: 'Royalty-free, any use (readme)', url: 'https://hydrogene.itch.io/high-quality-16-bit-music', where: 'public/audio/music/marsh.mp3', status: 'IN GAME', attrib: 'no (courtesy)', support: 'https://hydrogene.itch.io' },
  { pack: 'Music Loop Bundle (Abstraction)', type: 'audio: music loops', makers: 'Ben Burnes (Abstraction / Tallbeard Studios)', licence: 'CC0', url: 'https://tallbeard.itch.io/music-loop-bundle', where: 'public/audio/music/mus_sacral, cemetery, dungeon, ember, coast (scripts/build_music.py); spares in _import-vet/intake/tallbeard-music', status: 'IN GAME', attrib: 'optional', support: 'https://patreon.com/ben_burnes' },
  { pack: 'Medieval loops (The Bard\'s Tale, The Old Tower Inn, Minstrel Dance)', type: 'audio: music loops', makers: 'RandomMind', licence: 'CC0', url: 'https://opengameart.org/users/randommind', where: 'public/audio/music/mus_home, tavern, town', status: 'IN GAME', attrib: 'optional', support: 'https://opengameart.org/users/randommind' },
  { pack: '8 replaced music beds from Downloads (old cemetery/dungeon/sacral/ember/coast/town/home/tavern)', type: 'audio: music', makers: 'UNKNOWN', licence: 'UNKNOWN', url: '', where: 'asset-library/_UNLICENSED-PENDING/music-replaced-2026-12 (not shipped)', status: 'UNVERIFIED', attrib: '?', support: '' },
  // ---------- VETTED, in repo, not yet used ----------
  { pack: '[LPC] Blacksmith Workshop', type: 'art: buildings', makers: 'bluecarrot16', licence: 'OGA-BY 3.0, CC-BY 3.0+, GPL 2.0+', url: 'http://opengameart.org/content/lpc-blacksmith', where: 'asset-library/2d/buildings/lpc-blacksmith', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: '[LPC] Colonial Buildings', type: 'art: buildings', makers: 'bluecarrot16, Sharm, TheraHedwig, Guido Bos', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-colonial-buildings', where: 'asset-library/2d/buildings/lpc-colonial', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: '[LPC] Desert Ruins', type: 'art: buildings/ruins', makers: 'bluecarrot16 (commissioned by Pierre Vigier)', licence: 'OGA-BY 3.0+, CC-BY 3.0+, GPL 2.0+', url: 'http://opengameart.org/content/lpc-desert-ruins', where: 'asset-library/2d/buildings/lpc-desert-ruins', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: 'LPC Victorian Buildings', type: 'art: buildings', makers: 'bluecarrot16, Sharm, Casper Nilsson, Lyndsay Takacs (cyanowl), Redshrike', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-victorian-buildings', where: 'asset-library/2d/buildings/lpc-victorian', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: 'LPC Adobe Building Set', type: 'art: buildings', makers: 'Sharm (artist), commissioner credited on page', licence: 'see OGA page (credit Sharm + link)', url: 'http://opengameart.org/content/lpc-adobe-building-set', where: 'asset-library/2d/buildings/lpc-adobe', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/sharm' },
  { pack: 'Stone Home Exterior Tileset', type: 'art: buildings', makers: 'Roots (Tyler Olsen), Jetrel', licence: 'CC-BY-SA 3.0', url: 'https://opengameart.org', where: 'asset-library/2d/buildings/allacrost-stone', status: 'VETTED', attrib: 'yes', support: '' },
  { pack: 'LPC Cavern Ruins', type: 'art: cave tiles', makers: 'based on Sharm + Hyptosis', licence: 'CC-BY-SA', url: 'https://opengameart.org', where: 'asset-library/2d/tiles/lpc-cavern-ruins', status: 'VETTED', attrib: 'yes', support: '' },
  { pack: '[LPC] Hanging signs + Medieval decorations', type: 'art: props', makers: 'Reemax, Sharm et al.', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/lpc-hanging-signs', where: 'asset-library/2d/items/lpc-medieval-decorations', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/reemax' },
  { pack: '[LPC] Statues & Fountains 0.6', type: 'art: props (animated)', makers: 'bluecarrot16 et al. (see README)', licence: 'CC0 / CC-BY 3.0 / CC-BY-SA 3.0 / GPL 3.0 (per file)', url: 'https://opengameart.org/content/lpc-statues-and-fountains', where: 'asset-library/2d/items/lpc-statues-fountains', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/bluecarrot16' },
  { pack: 'Extended LPC Magic pack', type: 'art: spell FX', makers: 'Daniel Eddeland (Daneeklu)', licence: 'CC-BY-SA 3.0 / GPL 3.0', url: 'https://opengameart.org/content/extended-lpc-magic-pack', where: 'asset-library/2d/effects/lpc-magic', status: 'VETTED', attrib: 'yes', support: 'https://opengameart.org/users/daneeklu' },
  { pack: 'LPC carry/grab/push/jump animations', type: 'art: character animation', makers: 'see LICENSE-AND-ATTRIBUTION.md', licence: 'see file', url: '', where: 'asset-library/2d/lpc-carry', status: 'VETTED', attrib: 'yes', support: '' },
  { pack: 'Kenney UI Pack (Pixel Adventure + RPG Expansion)', type: 'art: UI', makers: 'Kenney', licence: 'CC0', url: 'https://kenney.nl/assets', where: 'asset-library/2d/ui', status: 'VETTED', attrib: 'no (courtesy)', support: 'https://kenney.nl/donate' },
  { pack: 'Kenney Voiceover Pack', type: 'audio: voice', makers: 'Kenney', licence: 'CC0', url: 'https://kenney.nl/assets', where: 'asset-library/audio/kenney_voiceover-pack', status: 'VETTED', attrib: 'no (courtesy)', support: 'https://kenney.nl/donate' },
  // ---------- MASTER warehouse (C:\GameAssets, not in git) ----------
  { pack: 'Universal LPC Spritesheet (full, 13,787 files with per-file authors)', type: 'art: characters/clothing/weapons', makers: '100+ LPC artists — per-file in C:/GameAssets/lpc-full/CREDITS.csv', licence: 'OGA-BY / CC-BY-SA / GPL (per file)', url: 'https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator', where: 'C:/GameAssets/lpc-full', status: 'MASTER', attrib: 'yes', support: '' },
  { pack: 'LPC env haul (terrains, monsters, magic, eliza)', type: 'art: environment', makers: 'see C:/GameAssets/_INDEX/lpc-env.md', licence: 'CC-BY-SA / OGA-BY / GPL', url: 'https://opengameart.org', where: 'C:/GameAssets/lpc-env', status: 'MASTER', attrib: 'yes', support: '' },
];

// ---- creators' support links from CREDITS.md (bold name -> first ⭐ link or OGA profile) ----
function creatorsFromCredits() {
  const p = join(ROOT, 'docs/CREDITS.md'); if (!existsSync(p)) return [];
  const out = [];
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^- \*\*([^*]+)\*\*/); if (!m) continue;
    const urls = [...line.matchAll(/<(https?:[^>]+)>/g)].map((x) => x[1]);
    const star = line.includes('⭐') ? urls.find((u) => /patreon|donate|ko-fi/i.test(u)) : '';
    out.push({ name: m[1].trim(), link: star || urls[0] || '', verify: /verify handle/.test(line) });
  }
  return out;
}

// ---- intake packs: is there a credits/licence file alongside? ----
function intakeAudit() {
  const base = join(ROOT, 'asset-library/_import-vet/intake'); if (!existsSync(base)) return [];
  const walk = (d, depth = 0) => depth > 2 ? [] : readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, depth + 1) : [f]; });
  return readdirSync(base).map((d) => { const files = walk(join(base, d)); return { pack: d, files: files.length, credits: files.filter((f) => /licen|credit|readme/i.test(f)).join(', ') || 'NONE — check source page' }; });
}

// ---- shared D: library rollup ----
function dLibrary() {
  const p = join(D_LIB, 'library-manifest.json'); if (!existsSync(p)) return null;
  const m = JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); const by = {};
  for (const [k, v] of Object.entries(m)) {
    const key = [k.split('/')[0], v.author, v.licence, v.style, v.sourceUrl || '', v.verified].join('|');
    (by[key] = by[key] || { bucket: k.split('/')[0], author: v.author, licence: v.licence, style: v.style, url: v.sourceUrl || '', verified: v.verified, n: 0 }).n++;
  }
  return Object.values(by).sort((a, b) => b.n - a.n);
}

const esc = (s) => String(s ?? '').replace(/\|/g, '/');
const csvq = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
const creators = creatorsFromCredits(); const intake = intakeAudit(); const dlib = dLibrary();

let md = `# ASSET REGISTER — what we have, who made it, where it came from

> GENERATED by \`node scripts/build_asset_register.mjs\` on ${new Date().toISOString().slice(0, 10)} — do not hand-edit;
> edit the PACKS list in the script (or docs/CREDITS.md for support links) and re-run.
> Spreadsheet copy: [asset-register.csv](asset-register.csv). Detailed per-file licence reasoning stays in
> [ASSET-LEDGER.md](ASSET-LEDGER.md) (the verify gate) and [CREDITS.md](CREDITS.md) (credits-screen text).

**Status key:** IN GAME = shipped in \`public/\` · VETTED = licence-checked, in repo, not used yet ·
MASTER = local warehouse \`C:\\GameAssets\` (not in git) · UNVERIFIED = licence not confirmed, must be
verified or replaced before any public release.

**Rule:** any pack with an anti-AI / no-generative-AI clause is banned (Mana Seed is the precedent).

## 1. Packs (${PACKS.length})

| Status | Pack | Type | Maker(s) | Licence | Credit required | Source | Where | Support the maker |
|---|---|---|---|---|---|---|---|---|
`;
for (const s of ['IN GAME', 'UNVERIFIED', 'VETTED', 'MASTER']) for (const p of PACKS.filter((x) => x.status === s))
  md += `| ${s} | ${esc(p.pack)} | ${esc(p.type)} | ${esc(p.makers)} | ${esc(p.licence)} | ${p.attrib} | ${p.url ? `[link](${p.url})` : '?'} | \`${esc(p.where)}\` | ${p.support ? `[support](${p.support})` : '—'} |\n`;

md += `\n## 2. Makers to thank / support (${creators.length}, from CREDITS.md)\n\n| Maker | Support / profile | Handle checked |\n|---|---|---|\n`;
for (const c of creators) md += `| ${esc(c.name)} | ${c.link ? `<${c.link}>` : '—'} | ${c.verify ? 'NO — verify' : 'yes'} |\n`;

md += `\n## 3. Intake folder audit (\`asset-library/_import-vet/intake\`)\n\n| Pack folder | Files | Credits / licence files found |\n|---|---|---|\n`;
for (const i of intake) md += `| ${esc(i.pack)} | ${i.files} | ${esc(i.credits)} |\n`;

if (dlib) {
  md += `\n## 4. Shared library \`${D_LIB}\` (other projects; rolled up by maker)\n\n`
    + `Mostly 3D low-poly and CraftPix pixel art in a different style from Emberfall's LPC look. Listed so nothing is forgotten.\n`
    + `**CraftPix Free License: attribution expected, no redistribution, and its AI terms must be re-checked before any use here.**\n\n`
    + `| Bucket | Maker | Licence | Style | Packs | Verified |\n|---|---|---|---|---|---|\n`;
  for (const d of dlib) md += `| ${d.bucket} | ${esc(d.author)} | ${esc(d.licence)} | ${esc(d.style)} | ${d.n} | ${d.verified ? 'yes' : 'NO'} |\n`;
}
writeFileSync(join(ROOT, 'docs/ASSET-REGISTER.md'), md);

const csv = ['status,pack,type,makers,licence,credit_required,source_url,where,support_url']
  .concat(PACKS.map((p) => [p.status, p.pack, p.type, p.makers, p.licence, p.attrib, p.url, p.where, p.support].map(csvq).join(',')))
  .concat(dlib ? dlib.map((d) => ['SHARED-LIB', `${d.n} ${d.bucket} pack(s)`, d.style, d.author, d.licence, '', d.url, D_LIB + '/' + d.bucket, ''].map(csvq).join(',')) : []);
writeFileSync(join(ROOT, 'docs/asset-register.csv'), csv.join('\n') + '\n');
console.log(`register: ${PACKS.length} packs, ${creators.length} makers, ${intake.length} intake folders, ${dlib ? dlib.length : 0} shared-lib groups`);
