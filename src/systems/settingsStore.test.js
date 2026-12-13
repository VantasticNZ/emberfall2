// settingsStore — load / merge / save / damage (docs/SETTINGS-SAVE-SPEC.md). Plain Node + node:assert.
import assert from 'node:assert';
import { bindings, resetBindings } from '../constants/controls.js';
import { memoryStorage } from './storage.js';
import { loadSettings, saveSettings, applySavedMods, SETTINGS_KEY } from './settingsStore.js';
import { ModifierRegistry } from './Modifiers.js';

// 1. round trip: change, save, reset, load -> the changes come back
resetBindings();
const st = memoryStorage();
bindings.options.audio.music = 0.2; bindings.options.weatherFx = false; bindings.options.objArrow = true;
const act = Object.keys(bindings.keyboard)[0]; bindings.keyboard[act] = 'K';
const mods = new ModifierRegistry();
const plain = Object.keys(mods.defs).find((id) => !mods.defs[id].ageGated);
const gated = Object.keys(mods.defs).find((id) => mods.defs[id].ageGated);
mods.set(plain, true);
assert.ok(saveSettings(st, mods));
resetBindings();
assert.strictEqual(bindings.options.audio.music, 0.6);
assert.ok(loadSettings(st));
assert.strictEqual(bindings.options.audio.music, 0.2);
assert.strictEqual(bindings.options.weatherFx, false);
assert.strictEqual(bindings.options.objArrow, true);
assert.strictEqual(bindings.keyboard[act], 'K');
const fresh = new ModifierRegistry(); applySavedMods(fresh);
assert.strictEqual(fresh.state[plain], true, 'a plain modifier is remembered');

// 2. an age-gated modifier and the 18+ confirmation are NEVER saved
if (gated) {
  const m2 = new ModifierRegistry(); m2.confirmAdult(true); m2.set(gated, true); saveSettings(st, m2);
  const rec = JSON.parse(st.read(SETTINGS_KEY));
  assert.ok(!(gated in rec.mods), 'age-gated modifier not saved');
  assert.ok(!JSON.stringify(rec).includes('adultConfirmed'));
  const m3 = new ModifierRegistry(); st.write(SETTINGS_KEY, JSON.stringify({ ...rec, mods: { ...rec.mods, [gated]: true } }));
  loadSettings(st); applySavedMods(m3); assert.strictEqual(m3.isOn(gated), false, 'a hand-edited record cannot switch on an age-gated modifier');
}

// 3. merge: a missing newer setting keeps its default; wrong types and unknown keys are ignored; volumes clamp
resetBindings();
st.write(SETTINGS_KEY, JSON.stringify({ v: 1, options: { aimInvert: 'yes', bogus: 1, audio: { master: 7, sfx: null, music: 0.3 } } }));
assert.ok(loadSettings(st));
assert.strictEqual(bindings.options.aimInvert, false, 'wrong type ignored');
assert.strictEqual(bindings.options.weatherFx, true, 'missing newer setting keeps default');
assert.ok(!('bogus' in bindings.options));
assert.strictEqual(bindings.options.audio.master, 1, 'volume clamped');
assert.strictEqual(bindings.options.audio.sfx, 0.8);
assert.strictEqual(bindings.options.audio.music, 0.3);

// 4. damage: bad JSON / nothing saved -> defaults, no throw
resetBindings();
st.write(SETTINGS_KEY, '{not json');
assert.strictEqual(loadSettings(st), false);
assert.strictEqual(bindings.options.audio.music, 0.6);
assert.strictEqual(loadSettings(memoryStorage()), false);
// a storage that throws on write never breaks the game
assert.strictEqual(saveSettings({ read: () => null, write: () => { throw new Error('full'); } }), false);
resetBindings();
console.log('settingsStore: all checks passed');
