// ECHOES slice 2 (docs/ECHOES-SPEC.md): theft per owner, rent from what you charge now.
import assert from 'node:assert';
import { theftEcho, landlordMood, landlordEcho, THEFT_LINES, LANDLORD_LINES } from './echoes.js';
let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };

{ const stolen = { Pem: { gold: 12, seen: true, offered: true } };
  const said = [1, 2, 3, 4, 5, 6, 7].map(() => theftEcho('Pem', stolen, {}));
  assert.deepEqual(said.map((x) => !!x), [true, false, false, true, false, false, true], 'cold on talks 1, 4, 7');
  assert.ok(THEFT_LINES.cold.includes(said[0][0]));
  assert.equal(theftEcho('Pem', { Pem: { gold: 12, seen: true, offered: false } }, {}), null, 'not before they have asked for it back');
  pass('seen and kept: cold on the next talk, then every third; nothing before the give-back offer'); }

{ const stolen = { Edda: { gold: 7, seen: false, offered: true } };
  const a = theftEcho('Edda', stolen, {}), b = theftEcho('Edda', stolen, {});
  assert.ok(/7 gold/.test(a[0]) && b === null);
  pass('unseen and kept: the owner mentions the missing gold once, not knowing'); }

{ const amends = { Hodge: {} };
  assert.ok(THEFT_LINES.amends.includes(theftEcho('Hodge', {}, amends)[0])); assert.equal(theftEcho('Hodge', {}, amends), null);
  assert.deepEqual(theftEcho('Ana', { Ana: { gold: 3, seen: true, offered: true } }, {}, { cold: 'Mine.' }), ['Mine.']);
  pass('returned: one warm line later; an NPC\'s own lines override the pools'); }

{ assert.equal(landlordMood({ a: { mode: 'rent', rent: 'fair' } }), null);
  assert.equal(landlordMood({ a: { mode: 'rent', rent: 'low' } }), 'low');
  assert.equal(landlordMood({ a: { mode: 'rent', rent: 'low' }, b: { mode: 'rent', rent: 'gouge' } }), 'gouge');
  assert.equal(landlordMood({ a: { mode: 'live', rent: 'gouge' } }), null, 'a home you live in has no tenant');
  assert.equal(landlordMood({ a: { mode: 'rent', rent: 'gouge' } }, (k) => k !== 'a'), null, 'only homes in this town');
  const said = {}; const l = landlordEcho('Phil', 'gouge', said);
  assert.ok(LANDLORD_LINES.gouge.includes(l[0]) && landlordEcho('Phil', 'gouge', said) === null && landlordEcho('Phil', 'low', said));
  pass('rent: low and gouge are each said once per villager, fair says nothing, gouge wins, a lived-in home is silent'); }
console.log(`\nALL ${n} CHECKS PASSED ✅`);
