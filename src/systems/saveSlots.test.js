// SAVE SLOTS (docs/SAVE-SLOTS-SPEC.md): keys, summaries (new, old, damaged), and which slot Continue opens.
import assert from 'node:assert';
import { SLOTS, slotKey, presetKey, slotSummary, listSlots, latestSlot, playTime } from './saveSlots.js';
let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };

assert.equal(slotKey('overworld'), 'emberfall:world:overworld', 'Slot 1 keeps the original key');
assert.equal(presetKey('overworld'), 'ember:childPreset'); assert.equal(presetKey('slot2'), 'ember:childPreset:slot2');
assert.deepEqual(SLOTS.map(slotKey), ['emberfall:world:overworld', 'emberfall:world:slot2', 'emberfall:world:slot3']);
pass('three slots; Slot 1 is the original save key and look key, so older saves are Slot 1');

assert.equal(slotSummary('slot2', null).line, 'Slot 2 · Empty');
const fresh = JSON.stringify({ systems: { meta: { day: 4, place: 'Saltbreak', grown: true, playSec: 4320, savedAt: 9 } } });
assert.equal(slotSummary('slot2', fresh).line, 'Slot 2 · Day 4 · Saltbreak · grown · 1h 12m');
const old = JSON.stringify({ systems: { time: { t: 1440 * 2 + 100 } } });
assert.equal(slotSummary('overworld', old).line, 'Slot 1 · Day 3 · saved game');
const bad = slotSummary('slot3', '{not json'); assert.ok(bad.damaged && bad.line === 'Slot 3 · Damaged save');
assert.equal(playTime(59), '0m'); assert.equal(playTime(3600 * 2 + 5 * 60), '2h 05m');
pass('a slot line: day, place, grown/child, play time; an older save still lists; a damaged one says so');

const store = { 'emberfall:world:overworld': old, 'emberfall:world:slot2': fresh, 'emberfall:world:slot3': '{bad' };
const list = listSlots((k) => store[k] || null);
assert.equal(latestSlot(list), 'slot2', 'Continue opens the most recent');
assert.equal(latestSlot(listSlots(() => null)), null);
assert.equal(latestSlot(listSlots((k) => (k.endsWith('overworld') ? old : null))), 'overworld', 'a lone old save still continues');
assert.equal(latestSlot(listSlots(() => { throw new Error('storage blocked'); })), null, 'a storage error never crashes the title');
pass('Continue picks the most recently saved slot, skips damaged ones, and survives a storage error');
console.log(`\nALL ${n} CHECKS PASSED ✅`);
