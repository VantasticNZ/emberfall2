// STANDING (docs/CHOICE-WEIGHT-SPEC.md §5): who remembers what you did, and how it reaches your purse.
// A choice's gain/price moves standing with a NAME (a person) or a PLACE (a village). A shop's prices read the
// standing of the names listed for it: 5% per point, clamped, so friends' prices and grudges are felt, never ruinous.

export const STANDING_STEP = 0.05;           // price change per point of standing
export const STANDING_CLAMP = [0.75, 1.3];   // never better than a quarter off, never worse than +30%

// shop id -> whose standing sets its prices. Phil McCracken has no counter of his own: he SUPPLIES Pem's store,
// so his word (M3's purse) sets your price there (the note's "better prices" made real).
export const SHOP_STANDING = Object.freeze({
  pem_store: ['greenhollow', 'phil'],
  hodge_forge: ['greenhollow', 'hodge'],
  bram_forge: ['greenhollow', 'bram'],
  mirefen_trader: ['mirefen', 'pell'],
  peaks_merchant: ['peaks', 'miners'],         // Pedlar Hesk trades with the town and its miners
  saltbreak_market: ['saltbreak', 'smugglers'], // "contraband's cheaper cousin": the free-traders' friends shop cheap (a dark-road reward)
});

// the buy-price multiplier for a shop, from a standing lookup
export function standingMult(shopId, get) {
  const who = SHOP_STANDING[shopId]; if (!who) return 1;
  const pts = who.reduce((n, k) => n + (get(k) || 0), 0);
  return Math.min(STANDING_CLAMP[1], Math.max(STANDING_CLAMP[0], 1 - pts * STANDING_STEP));
}
