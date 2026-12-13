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
console.log('standing: tiers, one errand changes nothing, places separate, hated refuses — all checks passed');
