// REPUTATION tiers (docs/REPUTATION-SPEC.md, Van 2026-12-14: "prices soften too soon, after one easy quest").
import assert from 'node:assert';
import { tierOf, shopTier, standingMult } from './standing.js';

const look = (o) => (k) => o[k] || 0;
// tiers from points
assert.equal(tierOf(0).name, 'Stranger'); assert.equal(tierOf(2.75).name, 'Stranger'); assert.equal(tierOf(3).name, 'Known');
assert.equal(tierOf(6).name, 'Liked'); assert.equal(tierOf(9).name, 'Beloved'); assert.equal(tierOf(-1).name, 'Wary');
assert.equal(tierOf(-4).name, 'Disliked'); assert.equal(tierOf(-8).name, 'Hated');
// ONE easy errand (M3: Phil +3, Greenhollow +1) changes nothing at Pem's
assert.equal(standingMult('pem_store', look({ phil: 3, greenhollow: 1 })), 1, 'one errand never moves a price');
// the village knows you -> 5% off; and now Phil's word adds a tier -> 10%
assert.equal(standingMult('pem_store', look({ greenhollow: 3 })), 0.95);
assert.equal(standingMult('pem_store', look({ greenhollow: 3, phil: 3 })), 0.90);
assert.equal(standingMult('pem_store', look({ greenhollow: 9, phil: 3 })), 0.85, 'Beloved is the best tier; no better');
// places are separate: Greenhollow's love does nothing in Mirefen
assert.equal(standingMult('mirefen_trader', look({ greenhollow: 9 })), 1);
// the dark side: wary +5%, disliked +15%, a keeper's grudge drops a tier, hated = no service
assert.equal(standingMult('pem_store', look({ greenhollow: -1 })), 1.05);
assert.equal(standingMult('pem_store', look({ greenhollow: -4 })), 1.15);
assert.equal(shopTier('pem_store', look({ greenhollow: -4, phil: -3 })), -3);
assert.equal(standingMult('pem_store', look({ greenhollow: -8 })), null, 'Hated: the keeper will not serve you');
// a shop with no standing rule is neutral
assert.equal(standingMult('no_such_shop', look({})), 1);
// REPUTATION slice 2: the slow fade, the nudge, the Journal lines
{ const { fadeStanding, effectivePoints, journalReputation } = await import('./standing.js');
  assert.equal(fadeStanding(9, 9), 9, 'under ten days away: no fade');
  assert.equal(fadeStanding(9, 25), 7); assert.equal(fadeStanding(4, 100), 3, 'never past Known'); assert.equal(fadeStanding(-9, 30), -6); assert.equal(fadeStanding(-2, 99), -1, 'never past Wary');
  assert.equal(fadeStanding(2, 50), 2, 'a Stranger has nothing to fade'); assert.equal(fadeStanding(-1, 50), -1);
  assert.equal(effectivePoints('saltbreak', 0, 70), 3, 'a saint is Known where they are a stranger'); assert.equal(effectivePoints('saltbreak', 0, -70), -1);
  assert.equal(effectivePoints('saltbreak', 5, -70), 5, 'earned standing is never overridden'); assert.equal(effectivePoints('saltbreak', 0, 40), 0, 'only the extremes');
  assert.equal(effectivePoints('phil', 0, 90), 0, 'people are not nudged, only places');
  const J = journalReputation({ standing: { greenhollow: 6, mirefen: -5 }, visited: { greenhollow: 3, mirefen: 9 }, morality: 0, nature: 'Kind' });
  assert.equal(J.rows.length, 2, 'only places you have been'); assert.ok(/Greenhollow\s+Liked\s+They wave you in/.test(J.rows[0]) && /Mirefen\s+Disliked/.test(J.rows[1]), JSON.stringify(J));
  assert.equal(J.nature, 'your nature: Kind');
  console.log('standing slice 2: fade stops at Known/Wary, the nudge only for strangers at the extremes, the Journal rows — passed'); }
console.log('standing: tiers, one errand changes nothing, places separate, hated refuses — all checks passed');
