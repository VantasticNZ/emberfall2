// =============================================================================
// SCREENSHOT TOUR — the release-quality EYES-ON gate for the first 45 minutes (docs/RELEASE-DOD.md).
// Boots the REAL game fresh (Van's state: cleared save, full load) in headless WebGL, walks the opening's key
// places and saves one screenshot of each to scripts/runtime/_tour/, plus index.html to review them side by side.
// It FAILS (exit 1) on any page error or a place it cannot reach. It does NOT judge beauty — a human (or Claude
// reading the PNGs) does that against the DoD checklist. Run: npm run tour
// =============================================================================
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ensureServer, launch, boot, press, frames, evalGame, sleep } from './harness.mjs';

const OUT = 'scripts/runtime/_tour';
const STOPS = [
  // [file, caption, how-to-reach (runs in page), settle frames]
  ['01-title.png', 'Title screen', null],
  ['02-cottage-wake.png', "Mara's cottage: the first room (fresh game)", 'overworld'],
  ['03-village-plaza.png', 'Greenhollow plaza: first step outside', { out: true, at: [24, 15] }],
  ['04-village-south-edge.png', 'Village south edge: the wood line', { out: true, at: [30, 31] }],
  ['05-forge.png', 'The Forge interior', { room: 'gh_forge' }],
  ['06-store.png', 'General Store interior', { room: 'gh_store' }],
  ['07-chapel.png', 'Chapel interior', { room: 'gh_chapel' }],
  ['08-tavern.png', 'The Tankard (tavern)', { room: 'tankard_f1' }],
  ['09-home.png', 'A village home', { room: 'gh_home1' }],
];

async function toOverworld(page) {
  await press(page, 'ENTER', 8); await press(page, 'ENTER', 8);
  await evalGame(page, () => { const t = window.__EMBER.scene.getScene('Title'); if (t && t._cold) t._cold.finish(); });   // past the cold open
  for (let i = 0; i < 14; i++) { if (await evalGame(page, () => window.__EMBER.scene.isActive('Overworld'))) break; await press(page, 'ENTER', 6); }
  await page.waitForFunction(() => { const g = window.__EMBER; return g.scene.isActive('Overworld') && g.scene.getScene('Overworld').player; }, null, { timeout: 20000, polling: 100 });
  await frames(page, 40);
}

async function go(page, stop) {
  return evalGame(page, (s) => {
    const sc = window.__EMBER.scene.getScene('Overworld');
    sc._exitBlock = null; sc._areaT = false;
    if (s.out || s.room) { if (sc._inInterior) sc._enterArea('back'); }
    return true;
  }, stop).then(() => frames(page, 30)).then(() => evalGame(page, (s) => {
    const sc = window.__EMBER.scene.getScene('Overworld');
    if (s.room) { sc._areaT = false; sc._enterArea(s.room); }
    else if (s.at && sc.region) { const R = sc.region; const x = R.origin.x + s.at[0] * 32 + 16, y = R.origin.y + s.at[1] * 32 + 16; sc.player.setPosition(x, y); if (sc.player.body) sc.player.body.reset(x, y); }
    return true;
  }, stop)).then(() => frames(page, 60)).then(() => evalGame(page, () => { const sc = window.__EMBER.scene.getScene('Overworld'); return sc.region && sc.region.key; }));
}

const srv = await ensureServer();
const browser = await launch();
let fail = 0; const rows = [];
try {
  if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });
  const page = await boot(browser);
  await sleep(400);
  for (const [file, caption, how] of STOPS) {
    let where = 'Title';
    if (how === 'overworld') {
      await toOverworld(page);
      // a fresh game WAKES in Mara's cottage: wait for the boot-child entry to land there (it follows the intro)
      await page.waitForFunction(() => { const s = window.__EMBER.scene.getScene('Overworld'); return s._inInterior && s.region && s.region.key === 'mara_cottage'; }, null, { timeout: 45000, polling: 200 }).catch(() => {});   // headless SwiftShader can stall ~20s building the world
      await frames(page, 30);
      where = await evalGame(page, () => window.__EMBER.scene.getScene('Overworld').region.key);
      if (where !== 'mara_cottage') { console.log(`  ✗ fresh game did not wake in mara_cottage (got ${where})`); fail++; }
    }
    else if (how) where = await go(page, how);
    if (how && how.room && where !== how.room) { console.log(`  ✗ ${file}: wanted ${how.room}, got ${where}`); fail++; }
    await sleep(250);
    await page.screenshot({ path: join(OUT, file) });
    console.log(`  ✓ ${file} — ${caption} (${where})`);
    rows.push(`<figure><img src="${file}"><figcaption>${caption} <code>${where}</code></figcaption></figure>`);
  }
  if (page._errors.length) { console.log('  ✗ page errors:\n    ' + page._errors.join('\n    ')); fail++; }
  writeFileSync(join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Emberfall tour</title><style>body{background:#111;color:#ddd;font:14px system-ui;margin:20px}figure{display:inline-block;margin:8px;width:640px}img{width:640px;image-rendering:pixelated;border:1px solid #333}code{color:#8fe39a}</style><h1>Emberfall: first-45 tour (${new Date().toISOString().slice(0, 16)})</h1>${rows.join('\n')}`);
  console.log(`tour: ${rows.length} stops -> ${OUT}/index.html ${fail ? `(${fail} FAILED)` : '(all reached, no page errors)'}`);
} finally { await browser.close(); srv.stop(); }
process.exit(fail ? 1 : 0);
