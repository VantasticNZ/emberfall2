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

// ---- STANDING IN WORDS (docs/STANDING-TALK-SPEC.md) ------------------------------------------------------------------
// People SAY what they remember, not just price it. A named NPC's own standing wins (|pts| >= PERSON_AT); otherwise a
// villager speaks for their PLACE (|pts| >= PLACE_AT). Deed echoes (greetByDeed) still come first: a specific memory
// beats a general mood. Neutral standing changes nothing (the NPC's own greeting/karma lines run as before).
export const PERSON_AT = 2, PLACE_AT = 3;

// NPC name -> their personal standing key
export const NPC_STANDING = Object.freeze({
  'Phil McCracken': 'phil', 'Hodge': 'hodge', 'Bram': 'bram', 'Pell': 'pell', 'Trader Pell': 'pell', 'Market trader Pell': 'pell',
  'Sela': 'sela', 'Maren': 'maren', 'Tam': 'tam', 'Reed-boy Tam': 'tam', 'Hagga': 'hagga', 'Mara': 'mara', 'Ada': 'ada',
});

// region (or interior) key -> the place whose standing its villagers speak for
export function placeOf(regionKey = '') {
  if (regionKey === 'Greenhollow' || /^(gh_|tankard|mara_cottage|fenwick_home|house_generic|forge_generic)/.test(regionKey)) return 'greenhollow';
  if (regionKey === 'Marsh' || /^mirefen/.test(regionKey)) return 'mirefen';
  if (regionKey === 'Peaks') return 'peaks';
  if (regionKey === 'Coast') return 'saltbreak';
  if (regionKey === 'Emberwood') return 'emberwood';
  return null;
}

export const STANDING_GREET = Object.freeze({
  // people
  phil:  { warm: ['*Phil beams* My favourite honest customer! Pem knows. I TOLD Pem.'],
           cold: ['*Phil counts his coins in front of you, slowly, pointedly* Just checking. No reason.'] },
  hodge: { warm: ['*Hodge nods at the anvil* Your hands are welcome here. That is not something I say.'],
           cold: ['*Hodge keeps hammering and does not look up* Buy something or mind the sparks.'] },
  bram:  { warm: ['Bram grins. "Friend of the forge! Mind the hot end."'],
           cold: ['Bram folds his arms. "Hodge told me about you."'] },
  pell:  { warm: ['"For you? The good eels. Not the mystery eels."'],
           cold: ['"Prices went up. Just now. When I saw you."'] },
  sela:  { warm: ['Sela softens. "You came back. People mostly don\'t."'],
           cold: ['Sela will not quite meet your eyes. "I remember what you did."'] },
  maren: { warm: ['Maren raises a hand. "The tide speaks well of you. So do I."'],
           cold: ['Maren\'s voice is flat. "Say what you came for."'] },
  tam:   { warm: ['Tam lights up. "It\'s YOU! I told everyone about you. Even the frogs."'],
           cold: ['Tam edges behind a reed. "Mum says not to talk to you."'] },
  hagga: { warm: ['*Hagga cackles, pleased* The one who listened! Sit. Mind the jar. Not that one.'],
           cold: ['*Hagga\'s eyes narrow* The bones warned me you\'d come back.'] },
  mara:  { warm: ['Mara smiles properly for once. "You\'re a good soul. Don\'t let anyone tell you otherwise."'],
           cold: ['Mara\'s smile doesn\'t reach her eyes. "Oh. It\'s you."'] },
  ada:   { warm: ['Ada squeezes your arm. "Always welcome here. Always."'],
           cold: ['Ada sighs. "I\'m not angry. I\'m disappointed. It\'s worse."'] },
  // places (any villager there)
  greenhollow: { warm: ['"Morning! Everyone\'s talking about you. The nice kind of talking."', '"Oh, it\'s you! My nan says you\'re a credit to the village."'],
                 cold: ['*steps round you, carefully* "...Morning."', '"Keep your hands where I can see them, eh? Only joking. Mostly."'] },
  mirefen:     { warm: ['"Mirefen remembers its friends. Watch the sinkholes, friend."'],
                 cold: ['*spits into the reeds* "You\'ve a nerve, showing your face."'] },
  peaks:       { warm: ['"The miners drink to you, you know. Badly. But they mean it."'],
                 cold: ['"Owner\'s friend, aren\'t you? Thought so."'] },
  saltbreak:   { warm: ['"Saltbreak\'s door is open to you. Wipe your boots, mind."'],
                 cold: ['"The harbour has a long memory and a short pier. Think on it."'] },
  emberwood:   { warm: ['"The wood is quieter around you. That is a compliment."'],
                 cold: ['"The trees lean away when you pass. Have you noticed?"'] },
});

// the lines a standing-aware NPC says now, or null (neutral: fall through to their usual greeting)
export function standingLines(name, regionKey, get) {
  const pk = NPC_STANDING[name];
  if (pk && STANDING_GREET[pk]) { const v = get(pk) || 0; if (v >= PERSON_AT) return STANDING_GREET[pk].warm; if (v <= -PERSON_AT) return STANDING_GREET[pk].cold; }
  const pl = placeOf(regionKey);
  if (pl && STANDING_GREET[pl]) { const v = get(pl) || 0; if (v >= PLACE_AT) return STANDING_GREET[pl].warm; if (v <= -PLACE_AT) return STANDING_GREET[pl].cold; }
  return null;
}
