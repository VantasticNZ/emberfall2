// =============================================================================
// BUILDING DEEDS (Fable property model — SCHEMA ONLY this slice; the purchase/rent/
// furnish BUILD is post-slice, SPEC-NPCS-LIVING-WORLD §6). Every enterable building
// carries a deed: { owner, price, rentRate, buyable }. `buyable` flips true per-town
// when that town's quest arc completes; until then the deed just records ownership.
//   price    = gold to buy (null = not for sale, e.g. the chapel)
//   rentRate = passive gold per day once owned (~price/60)
//   buyable  = is it purchasable yet (post-slice purchase UI reads this)
// `buildingDeed(interiorKey)` returns the explicit deed or a sensible default, so the
// schema is GUARANTEED present for EVERY building (no retrofit when the build lands).
// =============================================================================
export const BUILDING_DEEDS = {
  gh_chapel:     { owner: 'the Light',       price: null, rentRate: 0,  buyable: false },
  tankard_f1:    { owner: 'the tavernkeeper', price: 800, rentRate: 13, buyable: false },
  lighthouse_f1: { owner: 'Holden McGroin', price: null, rentRate: 0, buyable: false },   // the keeper's light: never for sale
  lighthouse_f2: { owner: 'Holden McGroin', price: null, rentRate: 0, buyable: false },
  tankard_f2:    { owner: 'the tavernkeeper', price: 800, rentRate: 13, buyable: false },
  gh_store:      { owner: 'Pem',             price: 600,  rentRate: 10, buyable: false },
  gh_forge:      { owner: 'Hodge',           price: 700,  rentRate: 12, buyable: false },
  forge_generic: { owner: 'the smith',       price: 700,  rentRate: 12, buyable: false },
  house_generic: { owner: 'the household',   price: 1500, rentRate: 25, buyable: false, home: true, name: 'the old manor', town: 'Greenhollow', after: 'GH4' },   // the manor
  gh_home1:      { owner: 'the cottager',    price: 400,  rentRate: 7,  buyable: false },
  gh_home2:      { owner: 'Maren',            price: 450,  rentRate: 8,  buyable: false },
  house_v2: { owner: 'the innkeeper',    price: 900,  rentRate: 15, buyable: false },
  house_v3: { owner: 'a landlord',       price: 350,  rentRate: 6,  buyable: false, home: true, name: 'a tenement flat', town: 'Saltbreak', after: 'M13' },
  house_v4:      { owner: 'a family',        price: 380,  rentRate: 6,  buyable: false },
  house_v5: { owner: 'the Saltbreak merchant', price: 1200, rentRate: 20, buyable: false, home: true, name: 'the Saltbreak manor', town: 'Saltbreak', after: 'M13' },
};

const DEFAULT_DEED = { owner: 'a resident', price: 400, rentRate: 7, buyable: false };

// PROPERTY v1 (SPEC-OWNERSHIP §4): an EMPTY home with `home:true` goes on sale once its town's arc (`after`) is done.
export const HOME_SELL_PCT = 0.7;                                     // sell back at 70%
export const RENT_LEVELS = { low: { mult: 0.7, purity: 1, label: 'Low — a kindness' }, fair: { mult: 1, purity: 0, label: 'Fair' }, gouge: { mult: 1.5, purity: -1, morality: -1, label: 'Gouge — squeeze them' } };
export function buildingDeed(interiorKey) {
  return BUILDING_DEEDS[interiorKey] || DEFAULT_DEED;
}
