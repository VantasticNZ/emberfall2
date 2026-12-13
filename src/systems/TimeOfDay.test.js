// =============================================================================
// Self-test for the DAY/NIGHT cycle (TimeOfDay) + its hooks: phase-change
// callback, the requires-pattern time gate (a night-only quest locked by day /
// open at night, via the QuestEngine time hook), a day-only shopkeeper, and
// save -> reload. Plain Node + node:assert.
// =============================================================================

import assert from 'node:assert/strict';
import { TimeOfDay } from './TimeOfDay.js';
import { QuestEngine } from './QuestEngine.js';
import { KarmaEngine } from './Karma.js';
import { Dialogue } from './Dialogue.js';
import { memoryStorage } from './storage.js';
import { isOpen } from './Economy.js';
import { QUESTS } from '../data/quests/index.js';

let n = 0;
const pass = (m) => { n++; console.log('  ✓ ' + m); };
console.log('Day/Night cycle (TimeOfDay) — self test\n');

function play(engine, karma, qid, choiceId) {
  assert.equal(engine.start(qid), true, `start ${qid}`);
  const dlg = new Dialogue(engine.defs[qid].dialogue, { karma, engine });
  let g = 0; while (!dlg.done && g++ < 40) { const o = dlg.options(); let i = o.findIndex((x) => x.choice && x.choice.id === choiceId); if (i < 0) i = 0; dlg.select(i); }
  engine.complete(qid);
}

// 0) advances + reads the clock + persists -----------------------------------
{
  const store = memoryStorage();
  const t = new TimeOfDay({ storage: store });
  assert.equal(t.phase(), 'day');               // starts mid-morning
  t.setFrac(0.85);                              // -> night
  assert.equal(t.phase(), 'night');
  t.advance(60 * 6);                            // +6h
  t.save();
  const t2 = new TimeOfDay({ storage: store });
  assert.equal(t2.load(), true);
  assert.equal(t2.t, t.t);                      // persisted
  pass('time advances + reads phase (day->night) + persists through save/reload');
}

// 1) phase-change + day-change callbacks fire --------------------------------
{
  const t = new TimeOfDay({ storage: memoryStorage() });
  let fired = null, days = 0;
  t.onPhaseChange((p, prev) => { fired = [prev, p]; });
  t.onDayChange(() => { days++; });
  t.setFrac(0.5);                               // day (no change from start 'day')
  t.setFrac(0.85);                              // -> night
  assert.deepEqual(fired, ['day', 'night']);
  t.advance(1440);                              // +1 full day
  assert.equal(days, 1);
  pass('phase-change callback fires (day->night); day-change callback fires on a new day');
}

// 2) meetsTime — the requires-pattern for time --------------------------------
{
  const t = new TimeOfDay({ storage: memoryStorage() });
  t.setFrac(0.85); // night
  assert.equal(t.meetsTime({ phase: 'night' }), true);
  assert.equal(t.meetsTime({ phase: 'day' }), false);
  assert.equal(t.meetsTime({ phases: ['dusk', 'night'] }), true);
  assert.equal(t.meetsTime({}), true);          // no time requirement -> always ok
  pass('meetsTime gates on { phase } / { phases } (the time requires-pattern)');
}

// 3) a NIGHT-ONLY quest: locked by day, open at night ------------------------
{
  const karma = new KarmaEngine({ storage: memoryStorage() });
  const time = new TimeOfDay({ storage: memoryStorage() });
  time.setFrac(0.5); // day
  const engine = new QuestEngine({ karma, storage: memoryStorage(), quests: QUESTS, time });
  // fast-forward to M8 complete (NIGHT1 also requires the region)
  const ff = { M2: 'catch', M4: 'explore', M7: 'accept', M8: 'kind' };
  for (const qid of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8']) {
    play(engine, karma, qid, ff[qid] || engine.defs[qid].choices[0]?.id);
  }
  assert.equal(engine.status('NIGHT1'), 'locked');   // daytime -> closed
  time.setFrac(0.85);                                // night falls -> fires phase change -> engine.refresh()
  assert.equal(engine.status('NIGHT1'), 'available'); // night -> open
  time.setFrac(0.5);                                  // dawn breaks -> closed again
  assert.equal(engine.status('NIGHT1'), 'locked');
  pass('night-only encounter (NIGHT1) is locked by day, open at night, reactively');
}

// 4) a day-only shopkeeper (Hodge's forge has hours) -------------------------
{
  const time = new TimeOfDay({ storage: memoryStorage() });
  time.setFrac(0.5); // day
  assert.equal(isOpen('hodge_forge', time), true);
  time.setFrac(0.85); // night
  assert.equal(isOpen('hodge_forge', time), false);
  assert.equal(isOpen('mirefen_trader', time), false); // every shop keeps hours now (DAY-NIGHT-SPEC)
  assert.equal(isOpen('rolo_fence', time), true);       // ...except the fence, who keeps odd hours
  time.setFrac(0.75); assert.equal(isOpen('pem_store', time), true); // dusk: still open
  pass('shop hours: open dawn to dusk, shut at night; the fence never closes');
}

// THE HUD'S WORDS come from the clock: a fresh game (START_TIME, 'mid-morning') reads Morning, not Midday
{
  const { timeLabel, START_TIME, DAY_LENGTH } = await import('../data/time.js');
  assert.equal(timeLabel(START_TIME / DAY_LENGTH), 'Morning', 'a new game starts in the Morning (the first quest is "A Greenhollow Morning")');
  assert.equal(timeLabel(0.5), 'Midday'); assert.equal(timeLabel(0.65), 'Afternoon'); assert.equal(timeLabel(0.75), 'Evening');
  assert.equal(timeLabel(0.1), 'Night'); assert.equal(timeLabel(0.9), 'Night');
  pass('HUD time words: Morning at the start hour, then Midday, Afternoon, Evening, Night');
}

{ // THE PLAYED PACE + THE LIGHT (DAY-NIGHT-SPEC, Van 2026-12-14)
  const { rateAt, lightAt, PHASE_BOUNDS: PB, DAY_LENGTH: DL } = await import('../data/time.js');
  const day = new TimeOfDay({ storage: memoryStorage(), t: 0.221 * DL }); let sec = 0;
  while (day.phase() !== 'night') { day.tick(1); sec++; }
  assert.ok(sec > 18 * 60 && sec < 22 * 60, `daylight lasts ~20 real minutes (got ${(sec / 60).toFixed(1)})`);
  let ns = 0; while (day.phase() === 'night') { day.tick(1); ns++; }
  assert.ok(ns > 5 * 60 && ns < 8 * 60, `night lasts ~6 real minutes (got ${(ns / 60).toFixed(1)})`);
  assert.equal(lightAt(0.5), 0xffffff, 'midday is untinted');
  assert.equal(lightAt(0.1), 0x5866a8, 'deep night is the blue wash');
  const dusk = lightAt(0.76); assert.ok(((dusk >> 16) & 255) > (dusk & 255), 'dusk is warm (more red than blue)');
  const a1 = lightAt(0.73), a2 = lightAt(0.7305); assert.ok(Math.abs(((a1 >> 8) & 255) - ((a2 >> 8) & 255)) <= 3, 'the light eases, never jumps');
  assert.equal(rateAt(0.5), 0.7); assert.equal(rateAt(0.9), 1.6);
  pass('played pace: ~20 min of daylight, ~6 of night (a ~26 min day); the light eases from clear day through amber dusk to a blue night');
}

{ // DAY-NIGHT slice 2: a sleepy line per person, stable, cycling, never empty
  const { sleepyLine, SLEEPY_LINES } = await import('../data/time.js');
  assert.equal(sleepyLine('Hodge'), sleepyLine('Hodge'), 'same person, same first line');
  assert.notEqual(sleepyLine('Hodge', 0), sleepyLine('Hodge', 1), 'a second wake gets the next line');
  assert.ok(SLEEPY_LINES.every((l) => l.length > 10) && sleepyLine('') && sleepyLine(undefined));
  pass('a sleeper answers with their own sleepy line, cycling on repeat, never silence');
}

console.log(`\nALL ${n} CHECKS PASSED ✅`);
