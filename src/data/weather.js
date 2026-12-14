// WEATHER (docs/WEATHER-SPEC.md) — pure: what the sky is doing, from the DAY NUMBER and the region. Nothing to save: the
// day already saves, so a reload sees the same weather. Day 1 (dayCount 0) is always fine (the first impression).
export const RAIN_REGIONS = Object.freeze(['Greenhollow', 'Belt', 'EastRoad', 'Foothill', 'Coast', 'Emberwood']);
export const MIST_REGIONS = Object.freeze(['Marsh']);
export const RAIN_CHANCE = 0.25;   // about one day in four [TUNE]

// a stable 0..1 roll per day (integer hash; the same day always gives the same roll)
export function dayRoll(day) { let h = (day + 1) * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }
export function isRainDay(day) { return day > 0 && dayRoll(day) < RAIN_CHANCE; }

// 'rain' | 'mist' | 'clear' for a region on a day; indoors is always clear
export function weatherAt(day, regionKey, { interior = false } = {}) {
  if (interior || !regionKey) return 'clear';
  if (MIST_REGIONS.includes(regionKey)) return 'mist';
  if (RAIN_REGIONS.includes(regionKey) && isRainDay(day)) return 'rain';
  return 'clear';
}
