// =============================================================================
// SAVE SLOTS (docs/SAVE-SLOTS-SPEC.md). Pure helpers: which key a slot uses, the one-line summary of a raw save,
// and which slot Continue opens. Slot 1 keeps the original key so every older save is Slot 1.
// =============================================================================
export const SLOTS = Object.freeze(['overworld', 'slot2', 'slot3']);   // the SaveManager slot ids, in menu order
export const ACTIVE_SLOT_KEY = 'ember:activeSlot';
export const slotKey = (slot) => `emberfall:world:${slot}`;
export const slotLabel = (slot) => `Slot ${SLOTS.indexOf(slot) + 1}`;
export const presetKey = (slot) => (slot === 'overworld' ? 'ember:childPreset' : `ember:childPreset:${slot}`);

export function playTime(sec) {
  const m = Math.floor((sec || 0) / 60), h = Math.floor(m / 60);
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
}

/** Read one slot: { slot, empty, damaged, savedAt, line } from the raw stored string (or null). */
export function slotSummary(slot, raw) {
  const label = slotLabel(slot);
  if (!raw) return { slot, empty: true, damaged: false, savedAt: 0, line: `${label} · Empty` };
  let j; try { j = JSON.parse(raw); } catch (_) { j = null; }
  if (!j || typeof j !== 'object') return { slot, empty: false, damaged: true, savedAt: 0, line: `${label} · Damaged save` };
  const m = (j.systems && j.systems.meta) || j.meta || {};   // kept under systems (SaveManager.hydrate drops unknown top-level fields)
  const t = j.systems && j.systems.time && j.systems.time.t;
  const day = m.day || (Number.isFinite(t) ? Math.floor(t / 1440) + 1 : null);
  const bits = [label];
  if (day) bits.push(`Day ${day}`);
  if (m.place) bits.push(m.place);
  if (m.grown != null) bits.push(m.grown ? 'grown' : 'child');
  if (m.playSec != null) bits.push(playTime(m.playSec));
  if (!m.place && m.playSec == null) bits.push('saved game');
  return { slot, empty: false, damaged: false, savedAt: m.savedAt || 0, line: bits.join(' · ') };
}

/** All three slots from a read(key) function. */
export function listSlots(read) { return SLOTS.map((s) => { let raw = null; try { raw = read(slotKey(s)); } catch (_) {} return slotSummary(s, raw); }); }

/** The slot Continue opens: the most recently saved loadable slot (an old save with no time counts as oldest). */
export function latestSlot(list) {
  const ok = list.filter((x) => !x.empty && !x.damaged);
  if (!ok.length) return null;
  return ok.reduce((a, b) => (b.savedAt > a.savedAt ? b : a)).slot;
}
