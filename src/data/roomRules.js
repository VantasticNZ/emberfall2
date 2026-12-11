// =============================================================================
// ROOM PLACEMENT RULES — the ONE standard every interior is built through (Van 2026-12-11: "we need standard
// rules for placement so in future these don't need fixing later"). interiorRegion() runs normalizeRoom() on
// every room spec, and verify.mjs runs roomViolations() on every room — so a rule is applied by the builder
// where it can be fixed mechanically, and FAILS the build where it needs a human placement decision.
//
//   R1 WALL-BACKED  fireplace / shelf / clock / dresser / bookcase / wardrobe / cabinet / stove stand AGAINST the
//                   back wall: they must be on row 1 (the row touching the back wall) — FAIL otherwise — and the
//                   builder pulls their base back so it sits BACK_DEPTH px in front of the wall foot (they overlap
//                   the wainscot like a real hearth, instead of floating a tile out on the floor).
//   R2 HUNG         paintings / mirrors / banners hang on the back wall face and never overlap a window or a
//                   wall-backed piece (hearth/shelf/clock): the
//                   builder slides each to the nearest clear span of wall (FAIL if no span is wide enough).
//   R3 WINDOWS      a wall-backed piece may not stand in front of a window (FAIL — move the piece or the window).
//   R4 DOORS        every door/stairs tile is on the first inner ring (it touches a wall) — never mid-floor (FAIL).
//   R5 NOT IN DOORWAYS  nothing solid on a door tile or the tile in front of it (FAIL).
// =============================================================================
import { PROPS } from './assets.js';

const T = 32;
export const ROOM_RULES = Object.freeze({
  WALL_BACKED: /fireplace|forge|shelf|clock|dresser|bookcase|wardrobe|cabinet|stove|oven/,
  HUNG: /painting|mirror|banner|tapestry/,
  BACK_DEPTH: 14,          // px from the back-wall foot to a wall-backed piece's base (its visual depth)
  WINDOW_HALF: 13,         // half the drawn window width (window_arch 32px × 0.78)
  WINDOW_GAP: 4,           // clear margin between a window and anything hung beside it
});

const widthOf = (f) => ((PROPS[f.key] && PROPS[f.key].width) || T) * (f.scale || 1);
const centreX = (f) => f.tx * T + T / 2 + (f.dx || 0);
const windowSpans = (room) => ((room && room.windows) || []).map((wx) => {
  const c = wx * T + T / 2, h = ROOM_RULES.WINDOW_HALF + ROOM_RULES.WINDOW_GAP; return [c - h, c + h];
});
const overlaps = (a0, a1, spans) => spans.some(([s0, s1]) => a0 < s1 && a1 > s0);

/** Mechanical fixes (R1 pull-back, R2 slide). Returns a NEW furniture list; never moves a piece to another row. */
export function normalizeRoom(spec) {
  const W = spec.W, room = spec.room, wins = windowSpans(room);
  // a hung piece also keeps clear of the wall-backed furniture standing against that wall (hearth, shelves, clock)
  const backed = (spec.furniture || []).filter((f) => ROOM_RULES.WALL_BACKED.test(f.key) && f.ty === 1 && ((PROPS[f.key] && PROPS[f.key].height) || T) * (f.scale || 1) > 44)   // low pieces (a dresser) may have a painting above them
    .map((f) => { const h = widthOf(f) / 2 + 2; return [centreX(f) - h, centreX(f) + h]; });
  const doorsBack = (spec.doors || []).filter((d) => d.ty === 1).map((d) => [d.tx * T - 2, d.tx * T + T + 2]);   // a door in the back wall is wall space too
  const busy = [...wins, ...backed, ...doorsBack];
  return (spec.furniture || []).map((f0) => {
    const f = { ...f0 };
    if (room && ROOM_RULES.WALL_BACKED.test(f.key) && f.ty === 1 && f.dy == null) f.dy = -(T - ROOM_RULES.BACK_DEPTH);   // built rooms only: they have a drawn back wall to stand against
    if (ROOM_RULES.HUNG.test(f.key) && busy.length) {
      const w = widthOf(f), half = w / 2;
      if (overlaps(centreX(f) - half, centreX(f) + half, busy)) {
        // nearest clear centre on the back wall (inner wall x ∈ [T, (W-1)T]), scanning outward 2px at a time
        const c0 = centreX(f); let best = null;
        for (let d = 2; d < W * T && best == null; d += 2) for (const c of [c0 - d, c0 + d]) {
          if (c - half < T + 4 || c + half > (W - 1) * T - 4) continue;
          if (!overlaps(c - half, c + half, busy)) { best = c; break; }
        }
        if (best != null) f.dx = (f.dx || 0) + (best - c0); else f._noSpan = true;
      }
    }
    return f;
  });
}

/** Rule violations a human must fix (the gate). `spec` is the ORIGINAL room spec. */
export function roomViolations(spec) {
  const out = [], W = spec.W, H = spec.H, wins = windowSpans(spec.room);
  const furn = normalizeRoom(spec);
  for (const f of furn) {
    if (ROOM_RULES.WALL_BACKED.test(f.key)) {
      if (f.ty !== 1) out.push(`R1 '${f.key}' at (${f.tx},${f.ty}) stands free on the floor — wall-backed pieces go on row 1 against the back wall`);
      else if (wins.length) { const h = widthOf(f) / 2, c = centreX(f); if (overlaps(c - h, c + h, wins)) out.push(`R3 '${f.key}' at (${f.tx},1) stands in front of a window`); }
    }
    if (f._noSpan) out.push(`R2 '${f.key}' overlaps a window and no clear wall span fits it`);
  }
  // a MARKER way-through (a cave's tunnel mouth, its own art) may stand on the 2nd ring so the art isn't clipped by
  // the camera at the wall; a plain door must still touch its wall
  const doorish = (spec.doors || []);
  for (const d of doorish) {
    const ring = Math.min(d.tx, d.ty, W - 1 - d.tx, H - 1 - d.ty);
    if (ring !== 1 && !(d.marker && ring === 2)) out.push(`R4 door '${d.to}' at (${d.tx},${d.ty}) is ${ring === 0 ? 'inside the wall' : 'mid-floor'} — doors sit on the tile touching a wall`);
    const solidAt = (tx, ty) => (spec.furniture || []).some((f) => f.solid && f.tx === tx && f.ty === ty);
    const toL = d.tx, toR = W - 1 - d.tx, toT = d.ty, toB = H - 1 - d.ty, m = Math.min(toL, toR, toT, toB);
    const [fx, fy] = m === toB ? [0, -1] : m === toT ? [0, 1] : m === toR ? [-1, 0] : [1, 0];   // the tile IN FRONT (into the room)
    if (solidAt(d.tx, d.ty) || solidAt(d.tx + fx, d.ty + fy)) out.push(`R5 door '${d.to}' at (${d.tx},${d.ty}) is blocked by solid furniture`);
  }
  return out;
}
