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

// WHERE each found piece sits on the world map (QUEUE 15: the map tick): an outdoor cache at its own spot; one inside a
// town or dungeon at the overworld door you walk in by. Only FOUND pieces are returned: the map never gives away an
// unfound one (the Journal's count says how many are left). Pure: the scene passes REGIONS in.
export function heartMapSpots(regions, found = []) {
  const out = [];
  for (const hp of HEART_PIECES) {
    if (!found.includes(hp.id)) continue;
    const R = regions.find((r) => (r.chests || []).some((c) => c.id === hp.chest)); if (!R) continue;
    if (!R.interior) { const c = R.chests.find((c) => c.id === hp.chest); if (c.x != null) out.push({ id: hp.id, x: c.x, y: c.y }); continue; }
    let door = null;
    for (const Q of regions) { if (Q.interior) continue; for (const o of Q.interactables || []) if (o.to === R.key && o.x != null) { door = o; break; } if (door) break; }
    if (door) out.push({ id: hp.id, x: door.x, y: door.y, inside: R.key });
  }
  return out;
}
