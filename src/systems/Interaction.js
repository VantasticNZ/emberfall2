// =============================================================================
// SYSTEM: Interaction  (Bible Part 1 — INTERACTION; Gate B accessibility)
// One "interactable" system: face + press E -> action, with a FORGIVING radius.
// NPCs, signs, chests, doors all REGISTER as data-driven interactables; none
// implement their own proximity/press logic.
//
// Each frame, update(player) finds the best candidate (in range, roughly in
// front of the player) and exposes it as the active interactable; the scene
// shows its prompt and calls tryInteract() on the key press.
// =============================================================================

import { INTERACTION_RADIUS, INTERACTION } from '../constants/standards.js';

export const Interaction = {
  _items: [],
  active: null,

  reset() { this._items = []; this.active = null; },

  /**
   * Register an interactable.
   * @param {object} cfg
   *   .x,.y        world anchor (the point the player approaches)
   *   .radius      forgiving reach in px (default: the canonical INTERACTION_RADIUS)
   *   .prompt      short label shown when active (e.g. "Talk", "Read")
   *   .prefer      optional () => bool: while true, this candidate's score is halved (a quest's current target)
   *   .onInteract  fn() called on press
   *   .requireFacing  if true, player must roughly face it (default true)
   */
  register(cfg) {
    this._items.push({ radius: INTERACTION_RADIUS, requireFacing: true, ...cfg });
  },

  /** Find the best candidate for this frame relative to the player. */
  update(player) {
    let best = null, bestScore = Infinity;
    const facing = FACE_VEC[player.facing] || FACE_VEC.down;

    for (const it of this._items) {
      // a moving interactable (e.g. a scheduled NPC) tracks its sprite live, so you
      // can still walk up + talk while it goes about its routine.
      const ix = it.target ? it.target.x : it.x;
      const iy = it.target ? it.target.y + (it.targetOffY || 0) : it.y;
      if (it.when && !it.when()) continue;                    // state-gated interactable (e.g. the M3 purse)
      const dx = ix - player.x, dy = iy - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > it.radius) continue;

      const len = dist || 1;
      const dot = dist < 1 ? 1 : (dx / len) * facing.x + (dy / len) * facing.y;
      if (it.requireFacing && dist > it.radius * INTERACTION.NO_FACING_FRAC) {
        // Lenient facing: within NO_FACING_FRAC of reach no facing is needed at all;
        // further out, only reject if you're facing clearly AWAY (FACING_AWAY_DOT,
        // ~113°). Makes "walk up + press E" rock-solid, not finicky. (standards.js)
        if (dot < INTERACTION.FACING_AWAY_DOT) continue;
      }
      // SCORE = distance weighted by FACING (what you face wins over what's merely near: ×1 dead ahead, ×2 behind)
      // and a slight preference for PEOPLE (a moving target) over fixtures — Van's player-pass 2026-12-11: beside
      // Bram at the forge door, facing him, E entered the forge. BUILD-RULES C6.
      const score = dist * (1 + INTERACTION.FACING_WEIGHT * (1 - dot) / 2) * (it.target ? INTERACTION.ACTOR_PREFERENCE : 1)
        * (it.prefer && it.prefer() ? INTERACTION.QUEST_TARGET_PREFERENCE : 1);   // the quest's CURRENT target wins a near-tie (Henrietta cornered beside Cob)
      if (score < bestScore) { bestScore = score; best = it; }
    }
    this.active = best;
    return best;
  },

  /** Fire the active interactable's action, if any. Returns true if fired. */
  tryInteract() {
    if (!this.active) return false;
    this.active.onInteract?.();
    return true;
  },
};

const FACE_VEC = {
  down:  { x: 0, y: 1 },
  up:    { x: 0, y: -1 },
  left:  { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
