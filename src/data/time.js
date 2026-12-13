// =============================================================================
// DAY/NIGHT cycle config, as DATA. The cycle runs on in-game MINUTES; the scene
// (later) maps real dt -> game minutes via RATE. Phases are fractions of the day.
// Tune the day length / rate here for a faster or slower cycle.
// =============================================================================

export const DAY_LENGTH = 1440;          // in-game minutes per full day (24h)
export const START_TIME = 0.35 * DAY_LENGTH; // begin mid-morning
export const RATE = 60;                   // in-game minutes per REAL second (1 day ~ 24 real sec; tunable)

// Phase boundaries as fractions of the day (0 = midnight). A phase runs from its
// `start` to the next entry's start; night brackets both ends.
export const PHASE_BOUNDS = [
  { name: 'night', start: 0.00 },
  { name: 'dawn',  start: 0.22 },
  { name: 'day',   start: 0.30 },
  { name: 'dusk',  start: 0.72 },
  { name: 'night', start: 0.80 },
];

// THE HUD'S WORDS for the hour — from the CLOCK, not the gameplay phase: the 'day' phase runs 7am-5pm, and naming all
// of it 'Midday' put 'Midday' over the first quest, 'A Greenhollow Morning' (2026-12-14 first-hour audit).
export function timeLabel(frac) {
  if (frac < 0.22 || frac >= 0.80) return 'Night';
  if (frac < 0.46) return 'Morning';     // ~5:15am - 11am
  if (frac < 0.58) return 'Midday';      // ~11am - 2pm
  if (frac < 0.72) return 'Afternoon';   // ~2pm - 5:15pm
  return 'Evening';
}

export function phaseAt(frac) {
  let name = PHASE_BOUNDS[0].name;
  for (const b of PHASE_BOUNDS) if (frac >= b.start) name = b.name;
  return name;
}
