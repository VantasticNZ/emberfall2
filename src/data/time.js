// =============================================================================
// DAY/NIGHT cycle config, as DATA. The cycle runs on in-game MINUTES; the scene
// (later) maps real dt -> game minutes via RATE. Phases are fractions of the day.
// Tune the day length / rate here for a faster or slower cycle.
// =============================================================================

export const DAY_LENGTH = 1440;          // in-game minutes per full day (24h)
export const START_TIME = 0.35 * DAY_LENGTH; // begin mid-morning
export const RATE = 60;                   // legacy fast rate (tests/scripted beats); PLAY uses the weighted rate below

// THE PLAYED PACE (docs/DAY-NIGHT-SPEC.md, Van 2026-12-14 "time runs during play" + "don't make days or nights too
// short"): daylight (dawn 5:15am to night 7:12pm, 835 game min) takes ~20 real minutes; night (605 game min) ~6.3, a
// full day ~26 real minutes (a Stardew day is ~14), night long enough to feel like night, never a long wait.
export const RATE_DAY = 0.7;              // game minutes per real second while it is light (dawn, day, dusk)
export const RATE_NIGHT = 1.6;            // ... at night
export const DAYLIGHT_EASE_S = 0.6;       // the shown light eases toward the clock's (time constant; ~1.5 s for a full swing)
// DAY-NIGHT-SPEC slice 2: what a villager asleep at their night post says when woken (never silence; a quest beat
// they host still runs first). Picked per person so each keeps a voice, cycling on repeat visits.
export const SLEEPY_LINES = Object.freeze([
  "Mmph... it's the middle of the night. Come back when the sun's up.",
  "*yawn* Whatever it is, it'll keep till morning.",
  "Wha-? Oh. It's you. Bed. Go to bed.",
  "Zzz... no... five more minutes...",
  "Some of us work at dawn, you know. Goodnight.",
]);
export function sleepyLine(name, n = 0) { let h = 0; for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return SLEEPY_LINES[(h + n) % SLEEPY_LINES.length]; }
export function rateAt(frac) { return phaseAt(frac) === 'night' ? RATE_NIGHT : RATE_DAY; }

// THE LIGHT (world tint by the hour, a multiply colour; white = untouched). Keyframes ease into each other, never a jump.
export const LIGHT_KEYS = Object.freeze([
  [0.00, 0x5866a8], [0.20, 0x5866a8],   // night: a deep blue wash (~50% at its darkest)
  [0.25, 0xf0c4c4],                     // dawn: a faint rose
  [0.32, 0xffffff], [0.70, 0xffffff],   // full day: clear
  [0.76, 0xffb878],                     // dusk: warm amber
  [0.82, 0x5866a8], [1.00, 0x5866a8],
]);
export function lightAt(frac) {
  const K = LIGHT_KEYS; let i = 0; while (i < K.length - 2 && frac >= K[i + 1][0]) i++;
  const [f0, c0] = K[i], [f1, c1] = K[i + 1], k = f1 > f0 ? Math.min(1, Math.max(0, (frac - f0) / (f1 - f0))) : 0;
  const ch = (c, s) => (c >> s) & 255, mix = (s) => Math.round(ch(c0, s) + (ch(c1, s) - ch(c0, s)) * k);
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}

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
