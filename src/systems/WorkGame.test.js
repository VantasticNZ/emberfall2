// WorkGame self-test (docs/CHORES-SPEC.md §8). Plain Node + node:assert.
import assert from 'node:assert/strict';
import { WorkGame, MULT_MIN, MULT_MAX } from './WorkGame.js';

let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };
console.log('WorkGame — self test\n');

// grading at the edges of the zone and the perfect core
{
  const g = new WorkGame({ seed: 7 }); g.zoneC = 0.5;
  assert.equal(g.grade(0.5), 'perfect'); assert.equal(g.grade(0.5 + 0.034), 'perfect');
  assert.equal(g.grade(0.5 + 0.05), 'good'); assert.equal(g.grade(0.5 + 0.119), 'good');
  assert.equal(g.grade(0.5 + 0.13), 'miss'); assert.equal(g.grade(0.1), 'miss');
  pass('grades perfect inside the core, good inside the zone, miss outside');
}
// a scripted perfect run: always strike on the zone centre -> the maximum pay, a streak of 8, passed
{
  const g = new WorkGame({ seed: 3 });
  while (!g.done) { g.pos = g.zoneC; assert.equal(g.strike(), 'perfect'); }
  assert.equal(g.best, 8); assert.ok(g.passed()); assert.equal(g.multiplier(), MULT_MAX); assert.equal(g.pay(15), 30); assert.equal(g.verdict(), 'great');
  pass('a perfect shift: streak 8, 2.0x (Hodge 15g -> 30g), passed, "great"');
}
// an all-miss run -> the minimum pay, not passed, streak 0
{
  const g = new WorkGame({ seed: 3 });
  while (!g.done) { g.pos = g.zoneC > 0.5 ? 0 : 1; assert.equal(g.strike(), 'miss'); }
  assert.equal(g.best, 0); assert.ok(!g.passed()); assert.equal(g.multiplier(), MULT_MIN); assert.equal(g.pay(8), 4); assert.equal(g.pay(1), 1); assert.equal(g.verdict(), 'poor');
  pass('an all-miss shift: 0.5x (8g -> 4g, never below 1g), not passed, "poor"');
}
// a miss breaks the streak; the best streak is kept
{
  const g = new WorkGame({ seed: 5 });
  for (let i = 0; i < 3; i++) { g.pos = g.zoneC; g.strike(); }
  g.pos = g.zoneC > 0.5 ? 0 : 1; g.strike(); assert.equal(g.streak, 0); assert.equal(g.best, 3);
  pass('a miss breaks the streak; the best streak is kept for the bonus');
}
// the sweep bounces inside the bar and speeds up after each strike; the zone moves
{
  const g = new WorkGame({ seed: 9 });
  for (let i = 0; i < 500; i++) { g.tick(0.016); assert.ok(g.pos >= 0 && g.pos <= 1); }
  const s0 = g.speed, z0 = g.zoneC; g.strike();
  assert.ok(g.speed > s0); assert.notEqual(g.zoneC, z0);
  pass('the marker stays on the bar, speeds up after a strike, and the zone moves');
}
// the zone drifts when wander is set (fishing), and stays on the bar
{
  const g = new WorkGame({ seed: 11, wander: 0.5 }); const z0 = g.zoneC; let moved = false;
  for (let i = 0; i < 120; i++) { g.tick(0.016); if (Math.abs(g.zoneC - z0) > 0.01) moved = true; assert.ok(g.zoneC >= 0.12 - 1e-9 && g.zoneC <= 0.88 + 1e-9); }
  assert.ok(moved);
  pass('a wandering zone (the fish fights) drifts and stays on the bar');
}
console.log(`\nALL ${n} CHECKS PASSED ✅`);
