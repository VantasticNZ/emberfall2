// AUDIO MANIFEST — the one list of looped beds (ambient + music) and WHEN each loads.
// boot:true  → preloaded by BootScene. Currently NONE: the title plays no music, and a single 3 MB bed took ~20 s
//              to decode headless, so every bed streams in (the cottage bed fades in ~1 s after the wake).
// boot:false → loaded ON DEMAND the first time a region asks for it (OverworldScene._ensureAudio), and
//              prefetched in the background a few seconds into play. Decoding every region's music before the
//              title cost ~40 s headless and several seconds on real machines (RELEASE-PLAN-45 load-time fix).
// Licence notes live beside each file in docs/ASSET-LEDGER.md (the 8 unverified beds are flagged there).
export const AUDIO_BEDS = {
  amb_birds:    { path: 'audio/ambient/birds_ambient.ogg', boot: false },    // Greenhollow / foothill
  amb_wind:     { path: 'audio/ambient/wind_ambient.ogg',  boot: false },   // Sundered Peaks
  mus_green:    { path: 'audio/music/green.ogg',           boot: false },    // GH/belt — "Peasant Theme" (nihilocrat, CC0)
  mus_home:     { path: 'audio/music/mus_home.ogg',        boot: false },    // indoor homes — "Forest - Under The Great Tree" (unverified)
  mus_sacral:   { path: 'audio/music/mus_sacral.ogg',      boot: false },    // chapel / spire — "The Sage Den" (unverified)
  mus_tavern:   { path: 'audio/music/mus_tavern.mp3',      boot: false },    // tavern — "Tea Time For Cats" (unverified)
  mus_peaks:    { path: 'audio/music/peaks.ogg',           boot: false },   // Peaks — "Cave Theme" (Brandon Morris, CC0)
  mus_marsh:    { path: 'audio/music/marsh.mp3',           boot: false },   // Ashen Marsh — "Spirits Forest" (HydroGene)
  mus_cemetery: { path: 'audio/music/mus_cemetery.ogg',    boot: false },   // cemetery — "Old Cemitery" (unverified)
  mus_dungeon:  { path: 'audio/music/mus_dungeon.ogg',     boot: false },   // dungeon — "Mysterious cavern" (unverified)
  mus_ember:    { path: 'audio/music/mus_ember.ogg',       boot: false },   // ember-tension — "Old Ruins" (unverified)
  mus_coast:    { path: 'audio/music/mus_coast.ogg',       boot: false },   // coast — "Submerged Ruins" (unverified)
  mus_town:     { path: 'audio/music/mus_town.ogg',        boot: false },   // settlements — "Plains (contrasting)" (unverified)
};
