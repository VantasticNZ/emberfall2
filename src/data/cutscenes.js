// =============================================================================
// CUTSCENES as DATA (docs/CUTSCENE-SPEC.md). Key = '<quest>:<dialogue node>': the scene plays BEFORE that node shows.
// Positions: 'player', a named spot ('bonfire'), { dx, dy } in tiles from the player, or { x, y } in world pixels.
// Steps are run by src/systems/Cutscene.js through OverworldScene._cutHost (every one skippable with Esc).
// =============================================================================
export const CUTSCENES = {
  // THE NIGHT IT BURNED (M6) — the eruption, Bram's run, the dawn, Sela. ~25 s watched.
  'M6:night': [
    { call: '_cutNight' },   // it is night when the flame goes wrong (the daylight eases down over ~2 s)
    { bars: true },
    { view: 'bonfire', ms: 1400 },
    { sfx: 'sfx_charge_impact', vol: 0.35 },
    { shake: 500, i: 0.004 },
    { flash: 0xfff4d8, ms: 600 },
    { shake: 1000, i: 0.014 },
    { sfx: 'sfx_charge_impact', vol: 0.8 },
    { call: '_burnFx' },
    { wait: true, ms: 1800 },
    { view: 'player', ms: 1000 },
  ],
  'M6:flee': [
    { actor: 'Bram', at: { dx: -6, dy: 1 } },
    { walk: 'Bram', to: 'player', speed: 210 },
    { face: 'player', to: 'Bram' },
    { wait: true, ms: 300 },
    { walk: 'player', to: { dx: 1.6, dy: 0.3 }, speed: 260 },   // he throws you clear
    { face: 'player', to: 'Bram' },
    { sfx: 'sfx_hit', vol: 0.7 },
    { shake: 600, i: 0.012 },
    { call: '_cutFireWall' },
    { wait: true, ms: 700 },
  ],
  'M6:grief': [
    { fade: 'out', ms: 1300 },
    { hide: 'Bram' },
    { call: '_clearBurnFx' },
    { call: '_cutDawn' },
    { tint: 0x5e6068, a: 0.42, ms: 0 },   // ash-grey
    { view: 'player', ms: 0 },
    { wait: true, ms: 800 },
    { fade: 'in', ms: 1600 },
  ],
  // THE RETURN (after "Ten winters gone"): you walk up the south road into Greenhollow, grown; the town turns to look.
  'return': [
    { bars: true },
    { actor: 'player', at: { dx: 0, dy: 6 } },
    { face: 'player', dir: 'up' },
    { view: 'player', ms: 0 },
    { call: '_cutTownTurns' },
    { walk: 'player', to: { dx: 0, dy: -6 }, speed: 70 },
    { face: 'player', dir: 'up' },
    { wait: true, ms: 500 },
    { bars: false },
  ],
  'M6:sela': [
    { actor: 'Sela', at: { dx: 1, dy: 6 } },
    { walk: 'Sela', to: 'player', speed: 70 },
    { face: 'player', to: 'Sela' },
    { bars: false },
  ],
};
