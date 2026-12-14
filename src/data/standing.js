// STANDING (docs/CHOICE-WEIGHT-SPEC.md §5): who remembers what you did, and how it reaches your purse.
// A choice's gain/price moves standing with a NAME (a person) or a PLACE (a village). A shop's prices read the
// standing of the names listed for it: 5% per point, clamped, so friends' prices and grudges are felt, never ruinous.

// REPUTATION TIERS (docs/REPUTATION-SPEC.md, Van 2026-12-14: "prices soften too soon, after one easy quest"). A place's
// points become a TIER; prices move by tier, never per point, so one or two errands change nothing.
export const TIERS = Object.freeze([
  { step: 3, name: 'Beloved', at: 9 }, { step: 2, name: 'Liked', at: 6 }, { step: 1, name: 'Known', at: 3 },
  { step: 0, name: 'Stranger' },
  { step: -1, name: 'Wary', at: -1 }, { step: -2, name: 'Disliked', at: -4 }, { step: -3, name: 'Hated', at: -8 },
]);
export const TIER_PRICE = Object.freeze({ 3: 0.85, 2: 0.90, 1: 0.95, 0: 1, '-1': 1.05, '-2': 1.15 });   // -3 (Hated): no service
export const PRICE_FLOOR = 0.80;          // never better than 20% off, haggling included
export const KEEPER_AT = 3;               // a keeper's own standing shifts one tier at +/-3, and the good shift only once the place is Known
export const SHIFT_STANDING = 0.25;       // a good work shift in a place (four = one point)
export function tierOf(pts = 0) {
  pts = pts || 0;
  if (pts >= 9) return TIERS[0]; if (pts >= 6) return TIERS[1]; if (pts >= 3) return TIERS[2];
  if (pts <= -8) return TIERS[6]; if (pts <= -4) return TIERS[5]; if (pts <= -1) return TIERS[4];
  return TIERS[3];
}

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

// a shop's tier: its PLACE's tier, nudged one step by its keeper(s) (the good nudge needs the place at Known first)
export function shopTier(shopId, get) {
  const who = SHOP_STANDING[shopId]; if (!who) return 0;
  const [place, ...keepers] = who; let step = tierOf(get(place)).step;
  if (step >= 1 && keepers.some((k) => (get(k) || 0) >= KEEPER_AT)) step = Math.min(3, step + 1);
  if (keepers.some((k) => (get(k) || 0) <= -KEEPER_AT)) step = Math.max(-3, step - 1);
  return step;
}
// the buy-price multiplier for a shop, or null when the keeper will not serve you (Hated)
export function standingMult(shopId, get) {
  const step = shopTier(shopId, get); if (step <= -3) return null;
  return TIER_PRICE[step];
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

// ---- REPUTATION slice 2 (docs/REPUTATION-SPEC.md): the Journal page, the slow fade, the first-impression nudge ----
export const PLACE_NAMES = Object.freeze({ greenhollow: 'Greenhollow', mirefen: 'Mirefen', peaks: 'the Peaks', saltbreak: 'Saltbreak', emberwood: 'Emberwood' });
export const TIER_LINES = Object.freeze({
  Beloved: 'They would give you the shirt off their backs.', Liked: 'They wave you in.', Known: 'They know your face.',
  Stranger: 'Nobody here knows you yet.', Wary: 'They watch your hands.', Disliked: 'Doors close when you pass.', Hated: 'They will not serve you.',
});
export const FADE_DAYS = 10;      // one point back toward neutral per 10 days away...
export const NUDGE_AT = 60;       // ...and at the extremes of your nature (Saintly / Cruel), strangers have heard of you
/** Standing after `daysAway` days away: one point per FADE_DAYS toward neutral, never past Known (3) or Wary (-1). */
export function fadeStanding(pts = 0, daysAway = 0) {
  const n = Math.floor(Math.max(0, daysAway) / FADE_DAYS); if (!n) return pts;
  if (pts > 3) return Math.max(3, pts - n);
  if (pts < -1) return Math.min(-1, pts + n);
  return pts;
}
/** A PLACE's points as the world treats them: a Stranger place reads your reputation at the extremes (+/-1 tier). */
export function effectivePoints(key, pts = 0, morality = 0) {
  if (!PLACE_NAMES[key] || tierOf(pts).step !== 0) return pts;
  if (morality >= NUDGE_AT) return 3;      // Known: "we've heard what you did"
  if (morality <= -NUDGE_AT) return -1;    // Wary
  return pts;
}
/** The Journal's REPUTATION lines: every place you have been, its tier word and a line, then your nature. */
export function journalReputation({ standing = {}, visited = {}, morality = 0, nature = '' } = {}) {
  const rows = Object.keys(PLACE_NAMES).filter((k) => visited[k] != null).map((k) => {
    const t = tierOf(effectivePoints(k, standing[k] || 0, morality));
    return `  ${PLACE_NAMES[k].padEnd(12)}${t.name.padEnd(9)}${TIER_LINES[t.name]}`;
  });
  return { rows, nature: nature ? `your nature: ${nature}` : '' };
}
