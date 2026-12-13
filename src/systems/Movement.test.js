// Movement.cornerSlide — the corner assist (plain node:assert, run by npm test).
import assert from 'node:assert';
import { cornerSlide } from './Movement.js';

// one solid block at x 100..132, y 100..132
const wall = (x, y, w, h) => x < 132 && x + w > 100 && y < 132 && y + h > 100;
const body = (x, y) => ({ x, y, w: 14, h: 10 });

// running west (dx -1) into the block's right side, feet overlapping its bottom by 4 px -> slide DOWN (south) round it
assert.deepStrictEqual(cornerSlide(body(133, 126), -1, 0, 10, wall), { dx: 0, dy: 1 });
// overlapping its top by 4 px -> slide UP
assert.deepStrictEqual(cornerSlide(body(133, 94), -1, 0, 10, wall), { dx: 0, dy: -1 });
// square into the middle of the face -> no gap within 10 px: stay blocked
assert.deepStrictEqual(cornerSlide(body(133, 110), -1, 0, 10, wall), { dx: -1, dy: 0 });
// not blocked at all -> unchanged
assert.deepStrictEqual(cornerSlide(body(160, 110), -1, 0, 10, wall), { dx: -1, dy: 0 });
// vertical: walking up into the block's bottom, body 4 px past its right edge -> slide RIGHT
assert.deepStrictEqual(cornerSlide(body(128, 133), 0, -1, 10, wall), { dx: 1, dy: 0 });
// diagonal input is never altered
assert.deepStrictEqual(cornerSlide(body(133, 126), -0.7, 0.7, 10, wall), { dx: -0.7, dy: 0.7 });
// no probe -> unchanged
assert.deepStrictEqual(cornerSlide(body(133, 126), -1, 0, 10, null), { dx: -1, dy: 0 });
console.log('Movement.test: cornerSlide OK (7)');
