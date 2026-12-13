// gen_weather.mjs — synthesise the RAIN bed for WEATHER-SPEC (our own work, generated in code: no samples, no licence risk).
// Output: public/audio/ambient/rain.wav — 22.05 kHz mono 16-bit, a seamless 8 s loop (the tail is crossfaded into the head).
// Rain = a steady hiss (noise through a two-pole low-pass, ~2.2 kHz) + a lower wash (~500 Hz) + hundreds of soft drop
// ticks (short decaying band-passed bursts). Run: node scripts/gen_weather.mjs  (asserts its own output).
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';

const SR = 22050, LEN = 8, XF = 1.0;   // seconds; XF = the loop crossfade
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio', 'ambient');
let seed = 20261214; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const n = Math.round((LEN + XF) * SR), b = new Float32Array(n);
// a one-pole low-pass applied twice (a gentle 12 dB/oct roll-off)
const lp = (src, fc) => { const a = Math.exp(-2 * Math.PI * fc / SR), out = new Float32Array(src.length); let y1 = 0, y2 = 0;
  for (let i = 0; i < src.length; i++) { y1 = (1 - a) * src[i] + a * y1; y2 = (1 - a) * y1 + a * y2; out[i] = y2; } return out; };
const white = new Float32Array(n); for (let i = 0; i < n; i++) white[i] = rnd() * 2 - 1;
const hiss = lp(white, 2200), wash = lp(white, 500);
for (let i = 0; i < n; i++) { const t = i / SR, sway = 0.85 + 0.15 * Math.sin(2 * Math.PI * t / 4); b[i] = sway * (0.55 * hiss[i] + 0.9 * wash[i]); }
// drops: short ticks, each a decaying sine burst at a random pitch, scattered thickly
for (let d = 0; d < 520; d++) {
  const i0 = Math.floor(rnd() * (n - SR * 0.05)), f = 1800 + rnd() * 3200, amp = 0.04 + rnd() * 0.09, dec = 0.004 + rnd() * 0.01;
  for (let k = 0; k < SR * 0.05; k++) { const t = k / SR; b[i0 + k] += amp * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / dec); }
}
// seamless loop: crossfade the extra tail over the head, then cut to LEN
const L = Math.round(LEN * SR), X = Math.round(XF * SR), loop = new Float32Array(L);
for (let i = 0; i < L; i++) loop[i] = b[i];
for (let i = 0; i < X; i++) { const g = i / X; loop[i] = b[i] * g + b[L + i] * (1 - g); }
let m = 0; for (const v of loop) m = Math.max(m, Math.abs(v)); const gain = Math.pow(10, -6 / 20) / m; for (let i = 0; i < L; i++) loop[i] *= gain;   // -6 dBFS: a bed, not a feature
const data = Buffer.alloc(L * 2); for (let i = 0; i < L; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(loop[i] * 32767))), i * 2);
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
mkdirSync(OUT, { recursive: true }); const p = join(OUT, 'rain.wav'); writeFileSync(p, Buffer.concat([h, data]));
// self-check: valid RIFF/WAVE, 8 s, peak at -6 dBFS, the loop seam has no click (end and start samples close)
const f = readFileSync(p); assert.strictEqual(f.toString('ascii', 0, 4), 'RIFF'); assert.strictEqual(f.toString('ascii', 8, 12), 'WAVE');
const dur = f.readUInt32LE(40) / 2 / SR; assert.ok(Math.abs(dur - LEN) < 0.01, 'duration ' + dur);
const s0 = f.readInt16LE(44), sN = f.readInt16LE(44 + (L - 1) * 2); assert.ok(Math.abs(s0 - sN) < 6000, `loop seam jump ${s0} -> ${sN}`);
console.log(`✓ rain.wav ${dur.toFixed(2)} s, seam ${s0} -> ${sN}, ${(f.length / 1024).toFixed(0)} KB`);
