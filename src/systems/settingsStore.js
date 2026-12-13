// =============================================================================
// settingsStore.js — SETTINGS THAT STAY SET (docs/SETTINGS-SAVE-SPEC.md).
// One record per machine (`emberfall:settings`) through the storage adapter, NOT per save slot: a New Game keeps your
// volumes and keys. Loaded once at boot and MERGED over the defaults (a newer setting gets its default, an unknown or
// wrong-typed value is ignored, a damaged record falls back to defaults and never blocks the game). Saved on every change.
// Modifiers: only the plain ones are kept; an age-gated modifier and the 18+ confirmation are NEVER saved (asked each run).
// =============================================================================

import { bindings } from '../constants/controls.js';
import { defaultStorage } from './storage.js';

export const SETTINGS_KEY = 'emberfall:settings';
export const SETTINGS_VERSION = 1;

let modsSaved = {};   // the last loaded/saved plain-modifier states (applied to each new ModifierRegistry)

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Copy over only keys the target already has, with the SAME type (numbers clamped 0..1 for volumes).
function mergeSame(target, src, clamp01 = false) {
  if (!isObj(src)) return;
  for (const k of Object.keys(target)) {
    if (!(k in src)) continue;
    const t = target[k], v = src[k];
    if (isObj(t)) mergeSame(t, v, k === 'audio');
    else if (typeof v === typeof t && (typeof v !== 'number' || Number.isFinite(v))) target[k] = clamp01 && typeof v === 'number' ? Math.min(1, Math.max(0, v)) : v;
  }
}

/** Load the saved settings over the live bindings. Returns true if a record was applied. */
export function loadSettings(storage = defaultStorage()) {
  let rec = null;
  try { rec = JSON.parse(storage.read(SETTINGS_KEY) || 'null'); } catch (_) { rec = null; }
  if (!isObj(rec)) return false;
  for (const sec of ['keyboard', 'gamepad']) {
    if (!isObj(rec[sec])) continue;
    for (const a of Object.keys(bindings[sec])) { const v = rec[sec][a]; if (typeof v === typeof bindings[sec][a] && v !== '') bindings[sec][a] = v; }
  }
  mergeSame(bindings.options, rec.options);
  modsSaved = isObj(rec.mods) ? { ...rec.mods } : {};
  return true;
}

/** Write the live settings (and, given a ModifierRegistry, its plain modifiers). Never throws. */
export function saveSettings(storage = defaultStorage(), mods = null) {
  if (mods && mods.defs) { modsSaved = {}; for (const id of Object.keys(mods.defs)) if (!mods.defs[id].ageGated) modsSaved[id] = !!mods.state[id]; }
  const rec = { v: SETTINGS_VERSION, keyboard: { ...bindings.keyboard }, gamepad: { ...bindings.gamepad }, options: JSON.parse(JSON.stringify(bindings.options)), mods: modsSaved };
  try { storage.write(SETTINGS_KEY, JSON.stringify(rec)); return true; } catch (_) { return false; }
}

/** Apply the saved plain modifiers to a fresh registry (age-gated ones are skipped by design). */
export function applySavedMods(mods) {
  if (!mods || !mods.defs) return;
  for (const [id, on] of Object.entries(modsSaved)) { const d = mods.defs[id]; if (d && !d.ageGated && typeof on === 'boolean') mods.state[id] = on; }
}
