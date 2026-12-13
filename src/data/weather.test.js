// Self-test for src/data/weather.js (WEATHER-SPEC).
import assert from 'node:assert/strict';
import { weatherAt, isRainDay, RAIN_CHANCE } from './weather.js';
assert.equal(weatherAt(0, 'Greenhollow'), 'clear', 'day 1 is always fine');
const days = Array.from({ length: 400 }, (_, i) => i + 1), wet = days.filter(isRainDay).length / days.length;
assert.ok(Math.abs(wet - RAIN_CHANCE) < 0.07, `about one day in four rains (got ${wet})`);
const d = days.find(isRainDay);
assert.equal(weatherAt(d, 'Greenhollow'), 'rain'); assert.equal(weatherAt(d, 'Greenhollow'), 'rain', 'the same day gives the same weather');
assert.equal(weatherAt(d, 'Peaks'), 'clear', 'the Peaks keep their own weather (wind)');
assert.equal(weatherAt(d, 'Greenhollow', { interior: true }), 'clear', 'never indoors');
assert.equal(weatherAt(0, 'Marsh'), 'mist'); assert.equal(weatherAt(d, 'Marsh'), 'mist', 'the Marsh is always misty');
let run = 0, maxRun = 0; for (const x of days) { run = isRainDay(x) ? run + 1 : 0; maxRun = Math.max(maxRun, run); }
assert.ok(maxRun <= 4, `no long wet spells (longest ${maxRun})`);
console.log(`✓ weather: day 1 fine, ~${Math.round(wet * 100)}% rain days, stable per day, never indoors, Marsh misty, longest wet spell ${maxRun}\n\nALL 1 CHECKS PASSED ✅`);
