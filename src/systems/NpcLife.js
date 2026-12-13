// =============================================================================
// SYSTEM: NpcLife  (Part 2.6 Pillar 2 — LIFE & MOVEMENT, written once). NPCs with
// a DATA `schedule` follow daily routines on the TimeOfDay phases: at each phase
// they walk to a location and perform a looped ACTIVITY (chore). Reusable by every
// region — author `schedule` on the NPC data; NPCs without one stay static.
//
// DE-SYNC (the crowd must read as INDIVIDUALS, not clockwork): every shared action
// is jittered PER NPC — a staggered departure delay, a persistent speed multiplier,
// a slightly offset target (paths differ), eased facing (no synced pivots), and
// out-of-phase chore loops. All seeded per NPC, so it's deterministic in a session.
// A `tempo` trait (brisk/normal/ambler/dawdler) scales speed+pause+delay together so
// the variation reads as PERSONALITY. Tuning lives in standards.js NPC_LIFE.
//
//   schedule: [ { phase:'dawn'|'day'|'dusk'|'night', tx, ty, do:'<activity>' }, ... ]
//   activity: 'idle' | 'sweep' | 'tend' | 'chat' | 'hammer' | 'sleep'  (looped)
//   tempo (optional): 'brisk' | 'normal' | 'ambler' | 'dawdler'        (default normal)
// =============================================================================

import { Movement } from './Movement.js';
import { TILE } from '../data/assets.js';
import { NPC_LIFE } from '../constants/standards.js';

// per-NPC personality: scales speed · chore-pause · reaction delay together.
const TEMPOS = {
  brisk:   { speed: 1.16, pause: 0.72, delay: 0.6 },
  normal:  { speed: 1.0,  pause: 1.0,  delay: 1.0 },
  ambler:  { speed: 0.9,  pause: 1.25, delay: 1.25 },
  dawdler: { speed: 0.8,  pause: 1.6,  delay: 1.8 },
};
// a tiny seeded PRNG (deterministic per NPC; no Math.random, stable in a session).
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class NpcLife {
  // chores that keep an NPC AT its post (they don't wander + don't count toward the idle cap).
  static POSTED = new Set(['sweep', 'tend', 'chat', 'hammer', 'chop', 'till', 'sleep']);
  constructor(scene) { this.scene = scene; this.movers = []; this._phase = null; }

  /** Register a scheduled NPC. `tempo` is an optional personality trait (data). */
  add(npc, schedule, tempo = 'normal') {
    const seed = ((this.movers.length + 1) * 0x9E3779B1) >>> 0;
    const rng = mulberry32(seed);
    const tt = TEMPOS[tempo] || TEMPOS.normal;
    // persistent per-NPC speed: base × (1 ± SPEED_VAR) × tempo. Movement.drive reads moveSpeed.
    npc.moveSpeed = (npc.moveSpeed ?? npc.speed ?? 70) * (1 + (rng() * 2 - 1) * NPC_LIFE.SPEED_VAR) * tt.speed * NPC_LIFE.WALK_SPEED_SCALE;
    this.movers.push({
      npc, schedule, rng, tt, target: null, act: 'idle', stuck: 0,
      delay: 0, turnLock: 0,
      post: { x: npc.x, y: npc.y },                           // the anchor a free NPC wanders AROUND (updated on phase retarget)
      wandering: false, wanderUntil: rng() * NPC_LIFE.WANDER_PAUSE_MAX_S,   // staggered first hop
      // TIME-based cadence (item 5): each NPC re-rolls its own next glance/swing, so they never alias into unison.
      nextGlance: rng() * NPC_LIFE.IDLE_GLANCE_MAX_S,         // staggered first glance
      nextSwing: rng() * NPC_LIFE.SWING_MAX_S,                // staggered first work-swing
      beatsLeft: 2 + ((rng() * 3) | 0),                        // WORK RHYTHM: a burst of beats, then a breather
      errandBias: 0.25 + rng() * 0.4,                          // some villagers run more errands than others
      nextStroll: 3 + rng() * NPC_LIFE.STROLL_MAX_S,           // staggered first stroll (posted villagers)
    });
  }
  has() { return this.movers.length > 0; }
  /** asleep = at its night post with the 'sleep' activity (arrived, not still walking there) — DAY-NIGHT-SPEC slice 2 */
  asleep(npc) { const m = this.movers.find((x) => x.npc === npc); return !!(m && m.act === 'sleep' && !m.target && !(m.delay > 0) && !m.investigate && !m.trip); }

  /**
   * SUMMON an NPC to INVESTIGATE a point (event reaction — e.g. a guard hearing a forced door). The NPC
   * drops its chore and walks to (x,y); on arrival `onArrive(npc)` fires once, then it resumes its schedule.
   * Minimal additive engine hook (HARD RULE 2): NPCs gain event-reaction without forking the schedule system.
   */
  summon(npc, x, y, onArrive = null) {
    const m = this.movers.find((mv) => mv.npc === npc); if (!m) return false;
    m.investigate = { x, y, cb: onArrive, fired: false }; m.delay = 0;
    return true;
  }

  /** On a phase change, retarget each NPC — to a JITTERED spot, after a STAGGERED delay. */
  setPhase(phase) {
    this._phase = phase;
    // a FRESH grid when the solids changed since the last build (regions stream in), else the cached one (a build is ~30ms)
    const nSol = this.scene && this.scene.solids && this.scene.solids.getLength ? this.scene.solids.getLength() : -1;
    if (this.scene && this.scene._npcNavGrid && (!this._nav || nSol !== this._navSolids)) { const g = this.scene._npcNavGrid(); if (g) { this._nav = g; this._navSolids = nSol; } }
    const navNow = this._nav || null;                              // trips + errands use it too
    for (const m of this.movers) {
      if (!m.schedule) continue;                               // scheduleless NPC = static (stays at spawn, idles)
      const e = m.schedule.find((s) => s.phase === phase);
      if (!e) continue;                                        // partial schedule: keep previous
      const j = NPC_LIFE.TARGET_JITTER_PX;
      m.target = { x: e.tx * TILE + TILE / 2 + (m.rng() * 2 - 1) * j, y: e.ty * TILE + TILE / 2 + (m.rng() * 2 - 1) * j };
      { // PLACEMENT RULE: a schedule post whose FOOTPRINT (the 16x8 feet body, y+22..+30) touches a solid is moved to the
        // nearest free spot. The nav grid is rebuilt per phase change (I50: a grid cached at boot missed solids that
        // streamed in later, and a single feet point missed a body corner clipping a wall).
        const nav = navNow;
        const clear = (x, y) => [[-7, 23], [7, 23], [-7, 29], [7, 29], [0, 26]].every(([dx, dy]) => nav.isFree(x + dx, y + dy));
        if (nav && !clear(m.target.x, m.target.y)) { const p = nav.nearestPoint(m.target.x, m.target.y + 26); if (p) m.target = { x: p.x, y: p.y - 26 }; }
        if (nav && !clear(m.target.x, m.target.y)) { m.target.x = e.tx * TILE + TILE / 2; m.target.y = e.ty * TILE + TILE / 2; const p = nav.nearestPoint(m.target.x, m.target.y + 26); if (p) m.target = { x: p.x, y: p.y - 26 }; }   // no jitter, then the nearest free point
      }
      m.post = { x: m.target.x, y: m.target.y };               // wander around the new phase post, not the spawn
      m.wandering = false;
      m.act = e.do || 'idle';
      // STAGGER: fan out departures so nobody marches in unison.
      m.delay = (NPC_LIFE.STAGGER_MIN_S + m.rng() * (NPC_LIFE.STAGGER_MAX_S - NPC_LIFE.STAGGER_MIN_S)) * m.tt.delay;
    }
  }

  update(dt, paused) {
    if (paused) { for (const m of this.movers) Movement.stop(m.npc); return; }   // dialogue — freeze the crowd
    this._clock = (this._clock || 0) + dt;
    const now = this._clock;
    for (const m of this.movers) {
      const npc = m.npc;
      // EVENT REACTION (summon): an investigate target overrides the chore/schedule until reached.
      if (m.investigate) {
        const iv = m.investigate, idx = iv.x - npc.x, idy = iv.y - npc.y;
        if (Math.hypot(idx, idy) <= 14) { if (!iv.fired) { iv.fired = true; if (iv.cb) iv.cb(npc); } m.investigate = null; this._activity(m, now); continue; }
        this._seek(m, iv.x, iv.y, dt); continue;
      }
      if (m.delay > 0) { m.delay -= dt; this._activity(m, now); continue; }   // not departed yet — keep puttering
      // WALKING to a target (a schedule post OR a wander hop)?
      if (m.target) {
        if (Math.hypot(m.target.x - npc.x, m.target.y - npc.y) > 12) {
          if (m.path && (m.legT = (m.legT || 0) + dt) > 4) { m.path = null; m.target = null; m.wandering = false; m.wanderUntil = now + 2; continue; }   // hopelessly blocked → give up the errand
          this._seek(m, m.target.x, m.target.y, dt); continue;
        }
        if (m.path && m.path.length) { const n = m.path.shift(); m.target = { x: n.x, y: n.y }; m.legT = 0; continue; }   // next waypoint on the errand path
        if (m.path) { m.path = null; if (!m.trip) m.post = { x: npc.x, y: npc.y }; }   // errand done → new post (a TRIP keeps its home post)
        m.target = null; m.stuck = 0;                          // arrived
        if (m.wandering) { m.wandering = false; m.wanderUntil = now + this._wanderPause(m); }   // finished a hop → pause here
      }
      // TRIPS (Van 2026-12-11 "npcs should walk around a bit, not just stand around"): a POSTED villager (quest /
      // topics / worker) is no longer frozen to its spot. Out → stay a while → back home, then resume the chore.
      if (m.trip && this._tripStep(m, now)) continue;
      // No target: FREE (idle) NPCs take short wander hops around their post; posted/chore NPCs do their chore.
      if (this._isFree(m) && now >= (m.wanderUntil || 0)) { this._startWander(m); this._seek(m, m.target.x, m.target.y, dt); continue; }
      if (!m.trip && this._canStroll(m) && now >= m.nextStroll) {
        if (this._startTrip(m, now)) { this._seek(m, m.target.x, m.target.y, dt); continue; }
        m.nextStroll = now + 4;                                 // nowhere to go right now — try again shortly
      }
      this._activity(m, now);
    }
    this._enforceIdleCap(now);
    this._enforceZoneCap(now);
  }

  // MOTION BUDGET — a "free" NPC is an idle stroller (not a guard, not mid-chore); these wander + count to the cap.
  _isFree(m) {
    if (!(m.npc.moveSpeed > 0)) return false;                               // speed 0 = a fixture (keeper, Bazy): never wanders (it walked IN PLACE)
    if (m.npc.getData && m.npc.getData('role') === 'guard') return false;   // guards hold / patrol their post
    if (m.npc.getData && m.npc.getData('posted')) return false;             // shopkeepers / quest-givers stay at their spot (so the player can find them)
    return !NpcLife.POSTED.has(m.act);                          // idle/default = free; sweep/hammer/etc. stay put
  }
  // Who may stroll: a posted villager that can walk. Shopkeepers (keep the counter), guards (hold the post),
  // speed-0 fixtures and sleepers never do; free villagers already wander.
  _canStroll(m) {
    const n = m.npc;
    if (!(n.moveSpeed > 0) || this._isFree(m) || m.act === 'sleep') return false;
    if (n.getData && (n.getData('role') === 'guard' || n.getData('shop'))) return false;
    return true;
  }
  // Start a trip: a WORKER (hammer/chop/till/tend/sweep) sometimes takes a real errand walk to a village spot (the
  // well, a doorstep) on a break; anyone else takes a short LEASHED stroll near home (stays findable).
  _startTrip(m, now) {
    const M = NPC_LIFE, npc = m.npc, home = { x: m.post.x, y: m.post.y };
    // far errands only for plain workers: a quest/topic NPC must stay findable where the game says it is
    const worker = ['hammer', 'chop', 'till', 'tend', 'sweep'].includes(m.act) && !(npc.getData && npc.getData('posted'));
    m.trip = { home, phase: 'out', until: 0 };
    if (worker && m.rng() < M.WORKER_ERRAND_CHANCE && this._startErrand(m)) { m.trip.far = true; return true; }
    const nav = this._nav || (this._nav = this.scene && this.scene._npcNavGrid ? this.scene._npcNavGrid() : null);
    for (let i = 0; i < 6; i++) {
      const a = m.rng() * Math.PI * 2, r = M.STROLL_LEASH_PX * (0.5 + 0.5 * m.rng());
      let t = { x: home.x + Math.cos(a) * r, y: home.y + Math.sin(a) * r };
      if (nav && !nav.isFree(t.x, t.y + 26)) continue;
      m.target = t; m.wandering = false; m.stuck = 0; return true;
    }
    m.trip = null; return false;
  }
  // Advance a trip once the current walk has arrived. Returns true if it consumed this frame.
  _tripStep(m, now) {
    const M = NPC_LIFE, tr = m.trip, npc = m.npc;
    if (tr.phase === 'out' && this.scene && this.scene._emote && m.rng() < NPC_LIFE.EMOTE_ARRIVE_CHANCE) this.scene._emote(npc, tr.far ? 'note' : (m.rng() < 0.7 ? 'note' : 'heart'));
    if (tr.phase === 'out') { tr.phase = 'stay'; tr.until = now + this._roll(tr.far ? M.ERRAND_STAY_MIN_S : M.STROLL_STAY_MIN_S, tr.far ? M.ERRAND_STAY_MAX_S : M.STROLL_STAY_MAX_S, m); }
    if (tr.phase === 'stay') {
      if (now < tr.until) { const a = m.act; m.act = 'idle'; this._activity(m, now); m.act = a; return true; }   // look about while there
      tr.phase = 'back';
      const nav = this._nav, path = tr.far && nav ? nav.path(npc.x, npc.y + 26, tr.home.x, tr.home.y + 26) : null;
      if (path && path.length >= 2) { m.path = path.map((p) => ({ x: p.x, y: p.y - 26 })); m.path.push({ x: tr.home.x, y: tr.home.y }); m.target = m.path.shift(); m.legT = 0; }
      else m.target = { x: tr.home.x, y: tr.home.y };
      return false;                                             // the target branch walks it next frame
    }
    // back home: resume the chore where it was
    m.post = tr.home; m.trip = null; m.workFacing = null;
    m.nextStroll = now + this._roll(M.STROLL_MIN_S, M.STROLL_MAX_S, m);
    return false;
  }
  _wanderPause(m) {
    const M = NPC_LIFE; return (M.WANDER_PAUSE_MIN_S + m.rng() * (M.WANDER_PAUSE_MAX_S - M.WANDER_PAUSE_MIN_S)) * m.tt.pause;
  }
  _startWander(m) {
    // ERRANDS (Van 2026-12-11 "npcs need walking paths"): now and then a free villager walks a real PATH to a
    // village spot (a doorstep, the well, the fountain) instead of a short hop, and settles there as its new post.
    if (m.rng() < m.errandBias * NPC_LIFE.ERRAND_CHANCE && this._startErrand(m)) return;
    const r = NPC_LIFE.WANDER_RADIUS_PX, a = m.rng() * Math.PI * 2, rad = (0.4 + 0.6 * m.rng()) * r;
    m.target = { x: m.post.x + Math.cos(a) * rad, y: m.post.y + Math.sin(a) * rad };
    m.wandering = true;
  }
  // CAP: at most MAX_IDLE_FRACTION of free NPCs may stand idle at once — nudge the longest-idle ones to stroll.
  _enforceIdleCap(now) {
    const free = this.movers.filter((m) => m.npc.active && this._isFree(m));
    if (free.length < 3) return;                               // tiny crowds need no cap
    const idle = free.filter((m) => !m.target);
    const maxIdle = Math.floor(free.length * NPC_LIFE.MAX_IDLE_FRACTION);
    if (idle.length <= maxIdle) return;
    idle.sort((a, b) => (a.wanderUntil || 0) - (b.wanderUntil || 0));   // the ones paused longest go first
    for (let i = 0, need = idle.length - maxIdle; i < need; i++) idle[i].wanderUntil = now;   // eligible to hop next frame
  }

  // SEEK toward (tx,ty) with per-NPC speed + EASED facing (turn only after a cooldown, so pivots desync).
  // Shared by the schedule target and the event-summon investigate target.
  _seek(m, tx, ty, dt) {
    const npc = m.npc, dx = tx - npc.x, dy = ty - npc.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, spd = npc.moveSpeed;
    npc.body.setVelocity(ux * spd, uy * spd);
    m.turnLock -= dt;
    const want = Math.abs(ux) > Math.abs(uy) ? (ux > 0 ? 'right' : 'left') : (uy > 0 ? 'down' : 'up');
    if (want !== npc.facing && m.turnLock <= 0) { npc.facing = want; m.turnLock = NPC_LIFE.TURN_COOLDOWN_S * (0.6 + m.rng() * 0.8); }
    if (!(spd > 0)) { Movement.stop(npc); m.target = null; m.path = null; return; }   // can't move → don't play a walk on the spot
    npc.setState('walk', spd);
    // NO-PROGRESS GIVE-UP (BUILD-RULES F4): if the distance to the target hasn't shrunk by 4px in 3s, the NPC is
    // pinned (furniture, a crowd) — settle here instead of walking in place forever.
    const dist = len;
    const goal = `${tx | 0},${ty | 0}`; if (m.bestFor !== goal) { m.bestFor = goal; m.bestD = null; m.noProg = 0; }   // a new target resets the progress watch
    if (m.bestD == null || dist < m.bestD - 4) { m.bestD = dist; m.noProg = 0; }
    else if ((m.noProg = (m.noProg || 0) + dt) > 3) {
      m.target = null; m.path = null; m.bestD = null; m.noProg = 0; m.wandering = false;
      m.post = { x: npc.x, y: npc.y }; m.wanderUntil = (this._clock || 0) + this._wanderPause(m); Movement.stop(npc); npc.setState('idle'); return;
    }
    // unstick: blocked but not arrived -> skirt the obstacle for a beat
    if (Math.hypot(npc.body.velocity.x, npc.body.velocity.y) < 6) { if (++m.stuck > 35) { npc.body.setVelocity(uy * spd, -ux * spd); m.stuck = 16; } }
    else m.stuck = 0;
  }

  // a looped ACTIVITY. Cadence is TIME-based + RE-RANDOMISED per occurrence (item 5): each NPC re-rolls its
  // own next interval, so identical chores can never alias into a unison glance/pivot, and the pace stays CALM.
  _activity(m, now) {
    const npc = m.npc; Movement.stop(npc);
    if (npc.getData && npc.getData('abed')) { npc.facing = 'down'; npc.setState('idle'); return; }   // lying ill in bed: no glancing about
    const M = NPC_LIFE;
    switch (m.act) {
      case 'hammer': case 'chop': case 'till': case 'tend': case 'sweep':
        // WORK RHYTHM (Van 2026-12-11 "npcs punch the air, all at the same time"): the old loop replayed the COMBAT
        // slash every 2-3.6s with no tool in hand. Now: a burst of 2-4 short WORK BEATS (a lean into the work + a
        // chore-specific puff — sparks / wood chips / soil) ~1s apart, then a BREATHER (stand, look about) of
        // 4-10s. Per-NPC seeded, so no two workers share a rhythm. (Real tool-swing anims = an art-pipeline gap.)
        if (now >= m.nextSwing) {
          if (m.beatsLeft > 0) {
            m.beatsLeft--; this._workBeat(m);
            m.nextSwing = now + (0.8 + m.rng() * 0.6) * m.tt.pause;
          } else {
            m.beatsLeft = 2 + ((m.rng() * 3) | 0);
            m.nextSwing = now + this._roll(M.WORK_BREAK_MIN_S, M.WORK_BREAK_MAX_S, m);
            npc.facing = ['left', 'right', 'down'][(m.rng() * 3) | 0]; npc.setState('idle');   // straighten up, look about
            m.workFacing = null;
          }
        }
        break;
      case 'chat': {
        // CHAT: face the nearest villager in earshot and NOD now and then (a 1px bob) — reads as a conversation.
        if (now >= m.nextGlance) {
          m.nextGlance = now + this._roll(M.CHAT_BEAT_MIN_S, M.CHAT_BEAT_MAX_S, m);
          let best = null, bd = M.CHAT_RANGE_PX;
          for (const o of this.movers) { if (o === m || !o.npc.active) continue; const d = Math.hypot(o.npc.x - npc.x, o.npc.y - npc.y); if (d < bd) { bd = d; best = o.npc; } }
          if (best) { const dx = best.x - npc.x, dy = best.y - npc.y; npc.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
          else npc.facing = ['left', 'right', 'down'][(m.rng() * 3) | 0];
          npc.setState('idle');
          const sc = this.scene;
          if (best && sc && sc._emote && m.rng() < NPC_LIFE.EMOTE_CHAT_CHANCE) sc._emote(npc, m.rng() < 0.8 ? 'dots' : (m.rng() < 0.5 ? 'what' : 'bang'));
          if (best && sc && sc.tweens && npc.list) sc.tweens.add({ targets: npc.list, y: '+=1', duration: 140, yoyo: true, repeat: m.rng() < 0.5 ? 1 : 0, onComplete: () => { for (const spr of npc.list) spr.y = spr._baseY || 0; } });
        }
        break;
      }
      case 'sleep':
        npc.facing = 'down'; npc.setState('idle');
        if (now >= (m.nextZz || 0)) { m.nextZz = now + this._roll(4, 7, m); if (this.scene && this.scene._emote && !this.scene.isChild) this.scene._emote(npc, 'zz'); }   // a 'zz' now and then: you can SEE they sleep
        break;
      default:                                                  // even idlers glance about now and then — calmest cadence
        if (now >= m.nextGlance) { m.nextGlance = now + this._roll(M.IDLE_GLANCE_MIN_S, M.IDLE_GLANCE_MAX_S, m); npc.facing = ['left', 'right', 'down'][(m.rng() * 3) | 0]; npc.setState('idle'); }
    }
  }
  // one WORK BEAT: face the work, lean in 2px (layers only — the body/collider never moves) + a chore puff.
  _workBeat(m) {
    const npc = m.npc, sc = this.scene;
    if (!m.workFacing) m.workFacing = npc.facing === 'up' ? 'up' : (m.rng() < 0.5 ? 'left' : 'right');
    npc.facing = m.workFacing; npc.setState('idle');
    if (sc && sc.tweens && npc.list) {
      for (const spr of npc.list) { sc.tweens.killTweensOf(spr); spr.y = spr._baseY || 0; }
      sc.tweens.add({ targets: npc.list, y: '+=2', duration: 110, yoyo: true, ease: 'Quad.easeOut', onComplete: () => { for (const spr of npc.list) spr.y = spr._baseY || 0; } });
    }
    const fx = sc && sc._choreFx && sc._choreFx(m.act);
    if (fx) {
      const dx = m.workFacing === 'left' ? -14 : m.workFacing === 'right' ? 14 : 0, dy = m.workFacing === 'up' ? -6 : 14;
      fx.setDepth(npc.y + 40); fx.explode(m.act === 'till' ? 5 : 4, npc.x + dx, npc.y + dy);
    }
  }

  // ERRAND: BFS a path over the scene's walk grid (built lazily from the static solids) to a village spot.
  _startErrand(m) {
    const nav = this._nav || (this._nav = this.scene && this.scene._npcNavGrid ? this.scene._npcNavGrid() : null);
    if (!nav || !nav.spots.length) return false;
    const npc = m.npc, spot = nav.spots[(m.rng() * nav.spots.length) | 0];
    if (Math.hypot(spot.x - npc.x, spot.y - npc.y) < 96) return false;
    const path = nav.path(npc.x, npc.y + 26, spot.x + (m.rng() - 0.5) * 24, spot.y + 26);   // feet-space
    if (!path || path.length < 2) return false;
    m.path = path.map((p) => ({ x: p.x, y: p.y - 26 })); m.target = m.path.shift(); m.wandering = true; m.stuck = 0; m.legT = 0;
    return true;
  }

  // a per-NPC random interval in [min,max]s, scaled by tempo (an ambler lingers longer between glances).
  _roll(min, max, m) { return (min + m.rng() * (max - min)) * m.tt.pause; }

  // DENSITY CAP (item 4) — if more than MAX_PER_ZONE FREE NPCs cluster within ZONE_RADIUS of each other,
  // the surplus (the most-recently-arrived idlers) get nudged to wander OUTWARD, away from the cluster centre,
  // so the fountain reads "a few people about", not a gathering. Free NPCs only — posted/quest/guards stay put.
  _enforceZoneCap(now) {
    const free = this.movers.filter((m) => m.npc.active && this._isFree(m) && !m.target);
    if (free.length <= NPC_LIFE.MAX_PER_ZONE) return;
    const R2 = NPC_LIFE.ZONE_RADIUS_PX * NPC_LIFE.ZONE_RADIUS_PX;
    for (const m of free) {
      const cluster = free.filter((o) => { const dx = o.npc.x - m.npc.x, dy = o.npc.y - m.npc.y; return dx * dx + dy * dy <= R2; });
      if (cluster.length <= NPC_LIFE.MAX_PER_ZONE) continue;
      // centroid of the cluster → push the surplus outward from it
      let cx = 0, cy = 0; for (const o of cluster) { cx += o.npc.x; cy += o.npc.y; } cx /= cluster.length; cy /= cluster.length;
      cluster.sort((a, b) => (b.wanderUntil || 0) - (a.wanderUntil || 0));   // most-recently-settled disperse first
      for (let i = NPC_LIFE.MAX_PER_ZONE; i < cluster.length; i++) {
        const o = cluster[i]; const ox = o.npc.x - cx, oy = o.npc.y - cy, len = Math.hypot(ox, oy) || 1;
        o.target = { x: o.post.x + (ox / len) * NPC_LIFE.WANDER_RADIUS_PX, y: o.post.y + (oy / len) * NPC_LIFE.WANDER_RADIUS_PX };
        o.wandering = true; o.wanderUntil = now + this._wanderPause(o);
      }
      break;   // one dispersal pass per frame is enough; the cluster thins over successive frames
    }
  }
}
