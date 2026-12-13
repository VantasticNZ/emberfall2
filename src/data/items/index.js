// =============================================================================
// ITEMS — the item database, as DATA. Every item:
//   id, name, type, tier, value, effects[], equipSlot, stack
//   type: weapon | armour | consumable | food | book | trinket | material | key | property
//   value: base gold value (regional price modifiers in src/data/economy.js)
//   effects: [{ atk,def,heal,food,fuel,teaches,skillPoint,rent,... }]
//   equipSlot: 'weapon' | 'body' | 'trinket' (equippable types only)
//   worn: the character part drawn while it is equipped (body armour, a weapon's own swing; WARDROBE-SPEC slice 3) — a PARTS key in assets.js
// Consumed by Inventory (holdings) + Economy (transactions). No logic here.
// =============================================================================

export const ITEMS = [
  // --- weapons -------------------------------------------------------------
  // The PRACTICE SWORD — a blunt wooden trainer. childSafe: a child may buy/own it (fists → stick → practice
  // sword); blunt: equipping it swings like a sword but does NOT cut/harvest (a trainer, not a live blade).
  { id: 'wooden_sword', name: 'Wooden Practice Sword', type: 'weapon', tier: 1, value: 15, equipSlot: 'weapon', worn: 'swing_wooden_sword', childSafe: true, blunt: true, effects: [{ atk: 3 }], note: 'A blunt wooden trainer — swings like a sword, bites like a stick. Safe for small hands.' },
  { id: 'steel_sword',  name: 'Steel Sword',  type: 'weapon', tier: 2, value: 80, equipSlot: 'weapon', effects: [{ atk: 8 }] },
  { id: 'crag_maul',    name: 'Crag Maul',    type: 'weapon', tier: 3, value: 250, equipSlot: 'weapon', worn: 'swing_crag_maul', effects: [{ atk: 14 }] }, // SP2 bounty
  { id: 'tideglass_blade', name: 'Tideglass Blade', type: 'weapon', tier: 3, value: 260, equipSlot: 'weapon', worn: 'swing_tideglass_blade', effects: [{ atk: 13 }] }, // ST4 bounty
  // dark gear — only stocked where the player is Corrupt (gating on the shop entry)
  { id: 'corrupt_blade', name: 'Bloodbound Blade', type: 'weapon', tier: 3, value: 200, equipSlot: 'weapon', worn: 'swing_corrupt_blade', effects: [{ atk: 15, lifesteal: true }] },

  // --- keepsakes (story mementos; not sold, not equipped) ------------------
  { id: 'wooden_toy', name: 'Wooden Toy', type: 'trinket', tier: 1, value: 0, effects: [], note: "Bram carved it for you. Not a sword — splinters are adventure enough at your age." },

  // --- armour --------------------------------------------------------------
  { id: 'leather_jerkin', name: 'Leather Jerkin', type: 'armour', tier: 1, value: 25, equipSlot: 'body', worn: 'armour_leather', effects: [{ def: 2 }] },
  { id: 'peak_mail',      name: 'Peak Mail',      type: 'armour', tier: 2, value: 120, equipSlot: 'body', worn: 'armour_mail', effects: [{ def: 6 }] },
  { id: 'frost_cloak',    name: 'Frost Cloak',    type: 'armour', tier: 2, value: 140, equipSlot: 'body', worn: 'cloak_frost', effects: [{ def: 4, frostResist: true }] },
  { id: 'cinderhide_cloak', name: 'Cinderhide Cloak', type: 'armour', tier: 2, value: 160, equipSlot: 'body', worn: 'cloak_cinder', effects: [{ def: 5, fireResist: true }] }, // SE5

  // --- shields (block effectiveness = `block` = fraction of frontal damage NEGATED; shield-scaled) -
  { id: 'wooden_shield', name: 'Wooden Shield', type: 'shield', tier: 1, value: 22, equipSlot: 'shield', effects: [{ def: 1, block: 0.6 }] },
  { id: 'iron_shield',   name: 'Iron Shield',   type: 'shield', tier: 2, value: 95, equipSlot: 'shield', effects: [{ def: 3, block: 0.8 }] },
  { id: 'tower_shield',  name: 'Tower Shield',  type: 'shield', tier: 3, value: 240, equipSlot: 'shield', effects: [{ def: 5, block: 1.0 }] }, // full block

  // --- trinkets ------------------------------------------------------------
  { id: 'pearl_circlet',  name: 'Pearl Circlet',  type: 'trinket', tier: 3, value: 220, equipSlot: 'trinket', effects: [{ cha: 2 }] }, // ST2
  { id: 'skyiron_charm',  name: 'Sky-Iron Charm', type: 'trinket', tier: 2, value: 150, equipSlot: 'trinket', effects: [{ luck: 1 }] }, // SP4
  // LEGENDARIES (src/data/legendaries.js): earned from a person, never sold (value 0), each changes HOW you fight
  { id: 'hodge_masterwork', name: "Hodge's Masterwork", type: 'weapon', tier: 4, value: 0, legendary: true, equipSlot: 'weapon', worn: 'swing_hodge_masterwork', effects: [{ atk: 11, stagger: 0.3 }], desc: 'Hits like a mule: one blow in three staggers the foe.' },
  { id: 'hen_feather', name: "Henrietta's Feather", type: 'trinket', tier: 4, value: 0, legendary: true, equipSlot: 'trinket', effects: [{ quickDodge: 0.5 }], desc: 'Your dodge recovers twice as fast.' },
  { id: 'quiet_knife', name: 'The Quiet Knife', type: 'weapon', tier: 4, value: 0, legendary: true, equipSlot: 'weapon', worn: 'swing_quiet_knife', effects: [{ atk: 9, firstStrike: 2 }], desc: 'The first cut on an unhurt foe deals double.' },
  { id: 'shiny_pebble', name: 'Shiny Pebble', type: 'trinket', tier: 1, value: 4, stack: true, effects: [] },   // M4 dare: what Tam brought back out
  { id: 'humming_trinket', name: 'Humming Trinket', type: 'trinket', tier: 1, value: 0, equipSlot: 'trinket', effects: [] }, // CAM5 (priceless junk)
  // blessed gear — only stocked where the player is Pure
  { id: 'blessed_charm',  name: 'Hearth-Blessed Charm', type: 'trinket', tier: 3, value: 180, equipSlot: 'trinket', effects: [{ def: 3, purityAura: true }] },

  // --- consumables ---------------------------------------------------------
  { id: 'minor_potion', name: 'Minor Healing Draught', type: 'consumable', tier: 1, value: 12, stack: true, effects: [{ heal: 30 }] },
  { id: 'major_potion', name: 'Major Healing Draught', type: 'consumable', tier: 2, value: 35, stack: true, effects: [{ heal: 80 }] },
  { id: 'lantern_oil',  name: 'Lantern Oil',          type: 'consumable', tier: 1, value: 5,  stack: true, effects: [{ fuel: 'lantern' }] }, // the early sink

  // --- food (life-sim: heals + feeds the body-state meter) -----------------
  { id: 'bread',    name: 'Loaf of Bread', type: 'food', tier: 1, value: 3, stack: true, effects: [{ heal: 10, food: 5 }] },
  { id: 'cheese',   name: 'Wedge of Cheese', type: 'food', tier: 1, value: 5, stack: true, effects: [{ heal: 14, food: 8 }] },
  { id: 'apple',    name: 'Apple',        type: 'food', tier: 1, value: 2, stack: true, effects: [{ heal: 8, food: 4 }] },
  { id: 'stew',     name: 'Bog Stew',      type: 'food', tier: 1, value: 6, stack: true, effects: [{ heal: 18, food: 10 }] },
  { id: 'hen_egg',  name: 'Frightened Egg', type: 'food', tier: 1, value: 2, stack: true, effects: [{ heal: 6, food: 3 }] },   // M2 kick: she laid it in fright
  { id: 'honey_twist', name: 'Honey-twist', type: 'food', tier: 1, value: 3, stack: true, effects: [{ heal: 8, food: 2 }] },   // M3 gift: the sweet you bought Tam (one for you)
  { id: 'meat_pie', name: 'Meat Pie',      type: 'food', tier: 1, value: 8, stack: true, effects: [{ heal: 25, food: 12 }] }, // CAM7 (blow on it)
  // --- general wares (store) + a forge upkeep item ---
  { id: 'torch',    name: 'Torch',        type: 'consumable', tier: 1, value: 4,  stack: true, effects: [{ light: true }] },
  { id: 'rope',     name: 'Coil of Rope', type: 'tool',       tier: 1, value: 6,  stack: true, effects: [] },
  { id: 'whetstone', name: 'Whetstone',   type: 'tool',       tier: 1, value: 10, stack: true, effects: [{ sharpen: true }] },

  // --- books (life-sim: teach a skill / grant a skill point) ---------------
  { id: 'book_repair',    name: 'A Smith\'s Primer',     type: 'book', tier: 2, value: 60,  effects: [{ teaches: 'repair' }] },
  { id: 'book_haggling',  name: 'The Art of the Deal',   type: 'book', tier: 2, value: 90,  effects: [{ teaches: 'haggle' }] },
  { id: 'book_swordskill', name: 'Forms of the Blade',   type: 'book', tier: 3, value: 120, effects: [{ skillPoint: 1 }] },

  // --- materials (job/loot output; sell or craft) --------------------------
  { id: 'timber',   name: 'Timber',   type: 'material', tier: 1, value: 4,  stack: true, effects: [] },
  { id: 'fish',     name: 'Fish',     type: 'material', tier: 1, value: 5,  stack: true, effects: [] },
  { id: 'iron_ore', name: 'Iron Ore', type: 'material', tier: 1, value: 8,  stack: true, effects: [] },
  { id: 'bog_iron', name: 'Bog Iron', type: 'material', tier: 1, value: 10, stack: true, effects: [] },

  // --- keys ----------------------------------------------------------------
  { id: 'archive_key', name: 'Keep Archive Key', type: 'key', tier: 1, value: 0, effects: [] },

  // --- property (high-tier sinks; rent = passive income) -------------------
  { id: 'greenhollow_house', name: 'A House in Greenhollow', type: 'property', tier: 4, value: 1500, effects: [{ rent: 25 }] },
  { id: 'saltbreak_shop',    name: 'A Shop in Saltbreak',    type: 'property', tier: 5, value: 3500, effects: [{ rent: 60 }] },
];

const BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Look up an item definition by id (throws on unknown — fail loud). */
export function item(id) {
  const it = BY_ID[id];
  if (!it) throw new Error(`unknown item: ${id}`);
  return it;
}
export function itemsByType(type) { return ITEMS.filter((i) => i.type === type); }
