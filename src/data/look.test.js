// look.js: the grown hero follows the child picked at character select (Van 2026-12-14)
import assert from 'node:assert';
import { lookFromChild, adultParts } from './look.js';
const L = (p) => lookFromChild(p);
assert.deepEqual(L(['child_body_green', 'child_head', 'child_hair_natural']), { skin: 'ivory', style: 'curly_short', colour: 'chestnut', shirt: 'forest', trousers: 'brown' }, "'Chestnut crop' grows into chestnut curls, the green outfit into the green shirt");
assert.equal(L(['child_body_rust', 'child_head', 'child_hair_black']).shirt, 'brown', 'rust = the brown shirt');
assert.equal(L(['child_body_blue', 'child_head', 'child_hair_bob']).style, 'bob');
assert.equal(L(['child_body_brown_blue', 'child_head', 'child_hair_ginger']).skin, 'deep');
for (const body of ['child_body_blue', 'child_body_green', 'child_body_rust']) assert.equal(L([body]).trousers, 'brown', 'every child outfit has brown trousers');
assert.deepEqual(adultParts(L(['child_body_green', 'child_head', 'child_hair_natural'])), ['body_ivory', 'head_ivory', 'brows_chestnut', 'cut_curly_short_chestnut', 'cloth_shirt_forest', 'cloth_pants_brown', 'shoes_brown']);
console.log('look: the grown hero wears the picked hair label, shirt colour and the brown trousers — passed');
