// Puzzle system — plain Node + node:assert (npm test).
import assert from 'node:assert/strict';
import { PuzzleSet } from './Puzzle.js';

const SINK = [{ id: 'belt_sink', pieces: [
  { id: 'b1', type: 'block', tx: 2, ty: 2 },
  { id: 'p1', type: 'plate', tx: 4, ty: 2 },
  { id: 'g1', type: 'gate', tx: 6, ty: 0, h: 3, opens: { all: ['p1'] }, latch: true },
] }];

// a block slides one tile per push; walls and other pieces stop it
{ const P = new PuzzleSet(SINK);
  assert.equal(P.push('b1', 1, 0), true); assert.deepEqual(P.pos.b1, { tx: 3, ty: 2 });
  assert.equal(P.push('b1', 0, 1, (x, y) => y === 3), false, 'a solid stops the block');
  assert.equal(P.isOpen('g1'), false, 'gate shut until the plate is held');
  assert.equal(P.occupied(6, 1), true, 'a closed gate is solid');
}
// standing on the plate opens a non-latched gate only while held; a block on it latches + solves
{ const P = new PuzzleSet(SINK);
  assert.equal(P.isOpen('g1', { tx: 4, ty: 2 }), true, 'the player holds the plate');
  P.push('b1', 1, 0); P.push('b1', 1, 0);
  assert.deepEqual(P.tick(), ['g1'], 'the block on the plate latches the gate');
  assert.equal(P.solved.belt_sink, true); assert.equal(P.occupied(6, 1), false, 'an open gate is passable');
  P.push('b1', -1, 0); assert.equal(P.isOpen('g1'), true, 'latched: stays open after the block leaves');
}
// reset puts an UNSOLVED puzzle back (no soft-lock); a solved one keeps its state
{ const P = new PuzzleSet(SINK); P.push('b1', 0, -1); P.reset(); assert.deepEqual(P.pos.b1, { tx: 2, ty: 2 });
  P.push('b1', 1, 0); P.push('b1', 1, 0); P.tick(); P.reset(); assert.deepEqual(P.pos.b1, { tx: 4, ty: 2 }, 'solved: not reset'); }
// levers: toggle, any/all conditions; persistence restores solved puzzles only
{ const L = [{ id: 'gatehouse', pieces: [
    { id: 'l1', type: 'lever', tx: 0, ty: 0 }, { id: 'l2', type: 'lever', tx: 1, ty: 0 },
    { id: 'g', type: 'gate', tx: 3, ty: 0, opens: { all: ['l1', 'l2'] }, latch: true },
    { id: 'h', type: 'gate', tx: 5, ty: 0, opens: { any: ['l1'] } },
  ] }];
  const P = new PuzzleSet(L); P.toggle('l1'); assert.equal(P.isOpen('h'), true); assert.equal(P.isOpen('g'), false);
  P.toggle('l2'); P.tick(); assert.equal(P.isOpen('g'), true);
  const Q = new PuzzleSet(L, P.toSave()); assert.equal(Q.isOpen('g'), true, 'a solved gate stays open across a save');
  const U = new PuzzleSet(SINK, { pos: { b1: { tx: 9, ty: 9 } } }); assert.deepEqual(U.pos.b1, { tx: 2, ty: 2 }, 'unsolved starts fresh');
}
console.log('Puzzle tests passed');
