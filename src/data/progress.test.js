// Self-test for the Journal's progress maths (src/data/progress.js).
import assert from 'node:assert/strict';
import { progressOf } from './progress.js';
const defs = { M1: { id: 'M1' }, M2: { id: 'M2' }, GH1: { id: 'GH1', type: 'main' }, SG1: { id: 'SG1', type: 'side' }, SA4: { id: 'SA4', type: 'twist' }, ET1: { id: 'ET1' } };
const L = [{ id: 'a', hint: 'Hint A.' }, { id: 'b', hint: 'Hint B.' }];
const none = progressOf({ defs, status: () => 'available', heartTotal: 8, legendDefs: L });
assert.deepEqual([none.main, none.side], [{ done: 0, total: 3 }, { done: 0, total: 2 }], 'M + type main are the story; side + twist are side; ET cards are not quests');
assert.equal(none.pct, 0); assert.deepEqual(none.rumours, ['Hint A.', 'Hint B.']);
const all = progressOf({ defs, status: () => 'complete', heartPieces: Array(8).fill('x'), heartTotal: 8, legendDefs: L, legendsGot: { a: true, b: true } });
assert.equal(all.pct, 100); assert.deepEqual(all.rumours, []);
const some = progressOf({ defs, status: (id) => (id === 'M1' ? 'complete' : 'active'), heartPieces: ['x', 'y'], heartTotal: 8, legendDefs: L, legendsGot: { a: true } });
assert.equal(some.pct, Math.floor(100 * (0.4 / 3 + 0.15 * 2 / 8 + 0.15 / 2)));
assert.deepEqual(some.rumours, ['Hint B.'], 'an earned legendary stops being a rumour');
console.log('✓ progress: story/side split, epilogue excluded, weighted %, rumours for unearned legendaries\n\nALL 1 CHECKS PASSED ✅');
// a rumour whose moment has passed is kept and marked (Van 2026-12-14)
{ const L = [{ id: 'a', hint: 'Hint A.', missed: (c) => c.late }, { id: 'b', hint: 'Hint B.' }];
  const p = progressOf({ defs: {}, status: () => null, legendDefs: L, legendsGot: {}, ctx: { late: true } });
  assert.deepEqual(p.rumours, ['Hint A. (too late now)', 'Hint B.']);
  const q = progressOf({ defs: {}, status: () => null, legendDefs: L, legendsGot: {}, ctx: { late: false } });
  assert.deepEqual(q.rumours, ['Hint A.', 'Hint B.']); }
