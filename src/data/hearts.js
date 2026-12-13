// HEART PIECES (docs/HEART-PIECES-SPEC.md) — pure data. Each piece is hidden in a free exploration cache the world
// already places (a cache gives its gold AND its piece). Four pieces = one heart = +20 max HP; only whole hearts count.
export const PIECES_PER_HEART = 4;
export const HEART_HP = 20;   // one HUD heart
export const HEART_PIECES = [
  { id: 'hp_marsh_islet',    chest: 'marsh_islet_cache',  where: 'the drowned islet, Ashen Marsh' },
  { id: 'hp_peaks_quarry',   chest: 'peaks_quarry_cache', where: 'the old quarry, Sundered Peaks' },
  { id: 'hp_belt_fish',      chest: 'belt_fish_cache',    where: "the fisher's cache, the West Belt" },
  { id: 'hp_foothill',       chest: 'foothill_cache',     where: 'the foothill cache' },
  { id: 'hp_saltbreak_under', chest: 'saltbreak_under',   where: 'under the Saltbreak docks' },
  { id: 'hp_stonereach_mine', chest: 'stonereach_mine',   where: 'the Stonereach mine' },
  { id: 'hp_vault',          chest: 'vault_cache',        where: 'the Drowned Vault' },
  { id: 'hp_hollow',         chest: 'hollow_cache',       where: 'the Hollow' },
];
export const pieceInChest = (chestId) => HEART_PIECES.find((p) => p.chest === chestId) || null;
// max-HP bonus from found pieces: whole hearts only (Zelda)
export const heartBonus = (found) => Math.floor((found || []).length / PIECES_PER_HEART) * HEART_HP;
