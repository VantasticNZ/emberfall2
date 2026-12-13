// =============================================================================
// ECONOMY DATA — regional pricing, shops (with gating), jobs, and the BALANCE
// constants. All DATA; the rules live in src/systems/Economy.js. Balance model
// is documented there + in docs/ECONOMY-BALANCE.md.
// =============================================================================

// REGIONAL PRICING: the same item costs/sells differently per region.
//   buy  = multiplier on item.value when BUYING (lower = cheaper to buy)
//   sell = fraction of item.value you GET when SELLING (higher = better payout)
// A port (Tidewreck) buys goods cheaply but pays little for loot; remote regions
// (Emberwood/Spire) charge more but pay more for rare loot -> deliberate arbitrage.
export const REGION_PRICES = {
  'Greenhollow':     { buy: 1.00, sell: 0.50 },
  'Ashen Marsh':     { buy: 1.10, sell: 0.55 },
  'Sundered Peaks':  { buy: 1.15, sell: 0.60 },
  'Tidewreck Coast': { buy: 0.90, sell: 0.45 }, // cheap to buy, poor payout
  'Emberwood':       { buy: 1.30, sell: 0.65 }, // dear, but values rare loot
  'Spire':           { buy: 1.60, sell: 0.70 },
};

// SHOPS: a stock list per region. Each entry may carry `requires` (level / deeds
// / karma) — gated stock (e.g. dark gear only if Corrupt, blessed only if Pure,
// property only at level). Mirrors the QuestEngine requires-pattern.
export const OPEN_HOURS = Object.freeze({ phases: ['dawn', 'day', 'dusk'] });   // shopkeepers' hours: closed only at night
export const SHOPS = [
  // hours (DAY-NIGHT-SPEC): shops open dawn to dusk and close at night; Honest Rolo the fence keeps odd hours (always open)
  // example. Checked with TimeOfDay.meetsTime(shop.hours); see Economy.isOpen().
  { id: 'hodge_forge', name: "Hodge's Forge", region: 'Greenhollow', hours: OPEN_HOURS, stock: [
    { item: 'whetstone' }, { item: 'wooden_sword' }, { item: 'steel_sword' }, { item: 'leather_jerkin' },
    { item: 'lantern_oil' }, { item: 'minor_potion' }, { item: 'iron_ore' },
    // (GEAR-SPEC §4, 2026-12-13: book_repair and the greenhollow_house ITEM came off the shelf: nothing reads a repair skill
    //  yet, and homes are bought through their deed at the door (BUILDING_DEEDS), so the shop item did nothing)
  ] },
  // Bram's forge (the CHILD era — Bram is childOnly). Sells the blunt PRACTICE SWORD (childSafe) + a whetstone:
  // a child's first armoury corner. Opened via the list+sell UI (openshop:bram_forge) from Bram's dialogue.
  { id: 'bram_forge', name: "Bram's Forge", region: 'Greenhollow', hours: OPEN_HOURS, stock: [
    { item: 'wooden_sword' }, { item: 'whetstone' },
  ] },
  // Pem's general store — the GH starter wares (food + sundries). Buying-only (v1).
  { id: 'pem_store', name: "Pem's Store", region: 'Greenhollow', hours: OPEN_HOURS, stock: [
    { item: 'bread' }, { item: 'cheese' }, { item: 'apple' },
    { item: 'torch' }, { item: 'rope' }, { item: 'minor_potion' },
  ] },
  // THE FENCE (docs/FENCE-SPEC.md): Honest Rolo, upstairs at the Tankard. Deals only with the shady (opensFor: any one
  // condition); buys at 75% of value, sells 'fell off a cart' stock at 70% of the honest price; the first deal of a day
  // costs 1 Greenhollow standing (capped). The dark road's own economy.
  { id: 'rolo_fence', name: 'Honest Rolo', region: 'Greenhollow',
    fence: { buyMult: 0.7, sellFrac: 0.75, noticeCost: 1, noticeCap: 5,
      opensFor: { moralityMax: -15, anyTheft: true, standing: { smugglers: 2 }, deed: 'rolo_vouched' } },
    stock: [
    { item: 'minor_potion' }, { item: 'major_potion' }, { item: 'steel_sword' }, { item: 'leather_jerkin' },
    { item: 'lantern_oil' }, { item: 'rope' },
    { item: 'corrupt_blade', requires: { karma: { morality: { max: -20 }, purity: { max: -20 } } } },   // early, for the dark enough
  ] },
  { id: 'mirefen_trader', name: 'Mirefen Trader', region: 'Ashen Marsh', hours: OPEN_HOURS, stock: [
    { item: 'lantern_oil' }, { item: 'minor_potion' }, { item: 'stew' },
    { item: 'bog_iron' }, { item: 'fish' },
    { item: 'blessed_charm', requires: { karma: { purity: { min: 20 } } } }, // Pure only
  ] },
  { id: 'peaks_merchant', name: 'Peaks Merchant', region: 'Sundered Peaks', hours: OPEN_HOURS, stock: [
    { item: 'peak_mail' }, { item: 'major_potion' }, { item: 'crag_maul' },
    { item: 'skyiron_charm' },   // (book_swordskill off the shelf until a skill-point tree exists: GEAR-SPEC §4)
  ] },
  { id: 'saltbreak_market', name: 'Saltbreak Market', region: 'Tidewreck Coast', hours: OPEN_HOURS, stock: [
    { item: 'tideglass_blade' }, { item: 'frost_cloak' }, { item: 'major_potion' },
    { item: 'bread' }, { item: 'meat_pie' }, { item: 'pearl_circlet' }, { item: 'book_haggling' },
    // (saltbreak_shop off the shelf: property is the deed system's; Saltbreak's deed comes with its build-out, GEAR-SPEC §4)
    { item: 'corrupt_blade', requires: { karma: { morality: { max: -20 }, purity: { max: -20 } } } }, // Corrupt only
  ] },
  { id: 'emberwood_pedlar', name: 'Emberwood Pedlar', region: 'Emberwood', hours: OPEN_HOURS, stock: [
    { item: 'cinderhide_cloak' }, { item: 'major_potion' }, { item: 'lantern_oil' },
  ] },
];

// JOBS: simple repeatable grind -> gold (small-medium) + occasionally materials/skill.
export const JOBS = [
  { id: 'woodcutting',   name: 'Woodcutting',    gold: 8,  items: { timber: 2 } },
  { id: 'fishing',       name: 'Fishing',        gold: 6,  items: { fish: 3 } },
  { id: 'smithing_help', name: "Hodge's Helper", gold: 15, skill: 'smith', items: { iron_ore: 1 } },
  { id: 'delivery',      name: "Pem's Deliveries", gold: 12 },
  { id: 'bounty',        name: 'Bounty Board',   gold: 40, requires: { act: 2 } }, // medium, gated
];

// SHOP STOCK (shops-v2): per-item LIMITED quantities that deplete on buy + replenish on a day
// cadence. The system lives in src/systems/ShopStock.js (stateful + persisted); these are its knobs.
// A per-entry `qty` in SHOPS above overrides the type-derived max for that one line.
export const STOCK = {
  MAX_DEFAULT: 4,         // [TUNE] fallback on-hand for an item whose type isn't listed below
  MAX_BY_TYPE: {          // [TUNE] on-hand per item TYPE — sundries plentiful, gear scarce (a hamlet shop)
    consumable: 8, food: 8, material: 10, tool: 5,
    weapon: 2, armour: 2, shield: 2, trinket: 2, book: 2, property: 1,
  },
  RESTOCK_DAYS: 1,        // [TUNE] a new game-day refills the shelves (the canonical day cadence)
  RESTOCK_MS: 24000,      // [DERIVED] one day at the default RATE (1440min / 60 = 24 real s) — frozen-clock fallback
  RESTOCK_PER_CYCLE: 4,   // [TUNE] units added back per restock cycle (capped at the item's max)
};

// BALANCE constants (tunable). See docs/ECONOMY-BALANCE.md.
export const BALANCE = {
  startGold: 20,
  carryLimit: 40,          // total item count
  baseMaxHp: 100,
  // death: lose a decent % of gold, capped so it never wipes you out
  deathPct: 0.15,
  deathCap: 200,
  // body-state (food) meter
  foodMax: 120,
  foodFat: 100,            // >= -> fat
  foodSkinny: 20,          // <= -> skinny
  foodDecayPerDay: 10,
};

// Body-state stat trade-offs (light + non-judgmental, Fable-ish).
export const BODY_STATES = {
  normal: { maxHpMult: 1.0, speed: 0 },
  fat:    { maxHpMult: 1.2, speed: -1 }, // +HP, -speed
  skinny: { maxHpMult: 0.8, speed: 1 },  // +speed, -HP
};
