// =============================================================================
// CUTSCENE RUNNER (docs/CUTSCENE-SPEC.md). Plays a list of data steps in order, each awaited; Esc skips the rest
// to their END states; every step has a time limit so a scene can never hang. The runner only sequences: the host
// (OverworldScene._cutHost) does the drawing, one play/end pair per step kind, so the runner is unit-testable.
// HOST CONTRACT: finish() must kill every tween/timer the scene started, or a late tween undoes a skip.
// Steps: bars view walk face emote actor hide shake flash fade tint sfx wait call (see the spec for each one's fields).
// =============================================================================
export const KINDS = ['bars', 'view', 'walk', 'face', 'emote', 'actor', 'hide', 'shake', 'flash', 'fade', 'tint', 'sfx', 'wait', 'call'];
export const kindOf = (step) => KINDS.find((k) => step && Object.prototype.hasOwnProperty.call(step, k)) || null;
const GRACE_MS = 3000, WALK_LIMIT_MS = 6000;
export const limitOf = (step) => (kindOf(step) === 'walk' ? WALK_LIMIT_MS : (+step.ms || 0) + GRACE_MS);

export class Cutscene {
  /** @param {object[]} steps  @param {{play:object, end:object}} host  @param {{onDone?:Function, log?:Function}} opts */
  constructor(steps, host, { onDone, log } = {}) {
    this.steps = (steps || []).slice(); this.host = host; this.onDone = onDone || (() => {}); this.log = log || (() => {});
    this.i = -1; this.t = 0; this.done = false; this.skipped = false; this.ran = []; this._token = 0;
  }
  start() { this._next(); return this; }
  get running() { return !this.done; }
  _next() {
    if (this.done) return;
    this.i++;
    if (this.i >= this.steps.length) return this._finish();
    const step = this.steps[this.i], kind = kindOf(step), fn = kind && this.host.play && this.host.play[kind];
    if (!fn) { this.log(`cutscene: no player for step ${JSON.stringify(step)}; skipped`); return this._next(); }
    const token = ++this._token; this.t = 0; this.limit = limitOf(step);
    let called = false;
    const done = () => { if (called || token !== this._token || this.done) return; called = true; this.ran.push(kind); this._next(); };
    try { const ok = fn(step, done); if (ok === false) { this.log(`cutscene: step ${kind} could not run; skipped`); done(); } }
    catch (e) { this.log(`cutscene: step ${kind} threw ${e && e.message}; skipped`); done(); }
  }
  /** Advance the time limit (call from the scene's update with the frame's ms). */
  update(dtMs) {
    if (this.done || this.i < 0) return;
    this.t += dtMs;
    if (this.t > this.limit) { const step = this.steps[this.i], kind = kindOf(step); this.log(`cutscene: step ${kind} timed out; placed at its end`); this._end(step); this._token++; this.ran.push(kind); this._next(); }
  }
  _end(step) { const kind = kindOf(step), fn = kind && this.host.end && this.host.end[kind]; if (fn) { try { fn(step); } catch (_) {} } }
  /** Esc: every remaining step (the current one included) jumps to its end state, then the scene ends. */
  skip() {
    if (this.done) return;
    this.skipped = true; this._token++;
    for (let j = Math.max(0, this.i); j < this.steps.length; j++) this._end(this.steps[j]);
    this._finish();
  }
  _finish() { if (this.done) return; this.done = true; try { this.host.finish && this.host.finish(this); } catch (_) {} this.onDone(this); }
}
