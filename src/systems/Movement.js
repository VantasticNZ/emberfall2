// =============================================================================
// SYSTEM: Movement  (Bible Part 1 — MOVEMENT/PHYSICS, written ONCE)
// Top-down movement for ANY character. The player feeds an input vector; an NPC
// would feed an AI vector — identical path. It normalises direction, sets
// velocity at the character's speed, updates facing, and asks the Character to
// play walk/run/idle. A character mid-action (one-shot attack/cast/use/pickup)
// is held still until the action finishes.
// =============================================================================

function faceFromVec(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

// CORNER SLIDE (the Zelda/Stardew corner assist, added 2026-12-13): pressing straight along one axis into the EDGE of a
// solid (a tree-line end, a door jamb) stops you dead in plain arcade physics. If the way straight ahead is blocked but a
// sideways shift of at most maxShift px is clear, steer sideways toward that gap instead, so you slide round the corner.
// Pure: rect = the body's {x, y, w, h} (top-left), solidAt(x, y, w, h) -> true if any solid overlaps. Returns {dx, dy}.
export function cornerSlide(rect, dx, dy, maxShift, solidAt) {
  if (!solidAt || (dx !== 0) === (dy !== 0)) return { dx, dy };   // only pure one-axis input
  const ax = Math.sign(dx) * 2, ay = Math.sign(dy) * 2;           // probe 2 px ahead
  if (!solidAt(rect.x + ax, rect.y + ay, rect.w, rect.h)) return { dx, dy };   // not blocked
  for (let s = 1; s <= maxShift; s++) {
    for (const sg of [-1, 1]) {
      const ox = dx !== 0 ? 0 : sg * s, oy = dx !== 0 ? sg * s : 0;
      if (!solidAt(rect.x + ox, rect.y + oy, rect.w, rect.h) && !solidAt(rect.x + ox + ax, rect.y + oy + ay, rect.w, rect.h)) {
        return dx !== 0 ? { dx: 0, dy: sg } : { dx: sg, dy: 0 };
      }
    }
  }
  return { dx, dy };   // a real wall: stay blocked
}

export const Movement = {
  /**
   * Drive a character for this frame.
   * @param {import('./Character.js').Character} actor
   * @param {number} dx @param {number} dy  desired direction (normalised here)
   * @param {boolean} running
   * @param {{maxShift:number, solidAt:Function}|null} slide  optional corner assist (see cornerSlide)
   */
  drive(actor, dx, dy, running = false, slide = null) {
    if (actor.isBusy()) { actor.body.setVelocity(0, 0); return; }
    const len = Math.hypot(dx, dy);
    if (len > 0) { dx /= len; dy /= len; }
    const speed = running ? actor.runSpeed : actor.moveSpeed;
    const moving = len > 0;
    if (moving) actor.facing = faceFromVec(dx, dy);   // facing follows the INPUT, not the slide
    let vx = dx, vy = dy;
    if (moving && slide) { const b = actor.body; ({ dx: vx, dy: vy } = cornerSlide({ x: b.x, y: b.y, w: b.width, h: b.height }, dx, dy, slide.maxShift, slide.solidAt)); }
    actor.body.setVelocity(vx * speed, vy * speed);

    // pass the current speed so the walk leg cadence matches it (no slide);
    // running just walks at runSpeed => a faster, still-matched cycle.
    actor.setState(moving ? 'walk' : 'idle', speed);
  },

  /** Halt a character and settle to idle (unless mid-action). */
  stop(actor) {
    actor.body.setVelocity(0, 0);
    if (!actor.isBusy()) actor.setState('idle');
  },
};
