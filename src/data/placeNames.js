// PLACE NAMES — the player-facing name for every region/interior key (RELEASE-PLAN-45 step 1).
// The transition banner used to print the raw key ("Entered gh_orchard_den"). Content as data: add a line
// here for any new place. Unlisted keys fall back to a readable form of the key, never the raw id.
export const PLACE_NAMES = {
  mara_cottage: 'Home',
  gh_chapel: 'Greenhollow Chapel',
  tankard_f1: 'The Tankard',
  lighthouse_f1: 'The Point Light',
  cave_tide: 'The Tide Caves',
  lighthouse_f2: 'The Point Light — the Lamp Room',
  tankard_f2: 'The Tankard — Upstairs',
  gh_store: 'General Store',
  gh_forge: 'The Forge',
  gh_home1: 'A Cottage',
  gh_home2: "Maren's Cottage",
  house_generic: 'The Manor',
  house_v2: 'A Cottage', house_v3: 'A Cottage', house_v4: 'A Cottage', house_v5: 'A Cottage',
  gh_orchard_den: 'The Orchard Den',
  cave_f1: 'The Boarded Cave', cave_f2: 'The Boarded Cave — Depths',
  lost_cemetery: 'The Lost Cemetery',
  fenwick_home: "Fenwick's Cottage", vil_fenwick: 'Fenwick',
  mirefen_hut: 'A Mirefen Hut', town_mirefen: 'Mirefen',
  town_stonereach: 'Stonereach', city_saltbreak: 'Saltbreak',
  forge_generic: 'A Forge', dgn_keep: 'The Keep', dgn_shrine: 'The Sunken Shrine',
  dgn_spire: 'The Binding Chamber',
};

const PREFIX = /^(gh|dgn|vil|town|city)_/;
/** Player-facing name for a region key (never the raw id). */
export function placeName(key) {
  if (!key) return '';
  if (PLACE_NAMES[key]) return PLACE_NAMES[key];
  const words = String(key).replace(PREFIX, '').replace(/_(f\d+|v\d+)$/, '').split('_').filter(Boolean);
  return words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}
