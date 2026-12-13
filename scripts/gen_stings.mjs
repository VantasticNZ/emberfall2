// gen_stings.mjs — synthesise Emberfall's musical stings + the danger-layer loop (docs/MUSIC-SPEC.md §3).
// Our own work, generated in code (Van 2026-12-12: "create some yourself"): no samples, no borrowed melodies.
// Output: public/audio/sting/{secret,solve,quest,tension}.wav — 22.05 kHz mono 16-bit, normalised to -3 dBFS.
// Run: node scripts/gen_stings.mjs   (asserts its own output: valid RIFF, expected durations, peak level)
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';

const SR = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio', 'sting');
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note -> Hz
const buf = (sec) => new Float32Array(Math.round(sec * SR));

// a bell: inharmonic partials with their own decays (a soft glockenspiel/chime)
function bell(b, f, t0, amp = 0.5, decay = 1.1) {
  const parts = [[1, 1, 1], [2.76, 0.35, 0.55], [5.4, 0.14, 0.3], [2, 0.18, 0.8]];
  const i0 = Math.round(t0 * SR);
  for (let i = i0; i < b.length; i++) {
    const t = (i - i0) / SR, att = Math.min(1, t / 0.004);
    let v = 0; for (const [m, a, d] of parts) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t / (decay * d));
    b[i] += amp * att * v;
  }
}
// a pluck: Karplus-Strong (a warm plucked string)
function pluck(b, f, t0, amp = 0.6, damp = 0.996) {
  const n = Math.max(2, Math.round(SR / f)); const ring = new Float32Array(n);
  let seed = 12345 + Math.round(f); const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (let i = 0; i < n; i++) ring[i] = rnd();
  const i0 = Math.round(t0 * SR); let p = 0;
  for (let i = i0; i < b.length; i++) { const nx = (p + 1) % n; const v = ring[p]; ring[p] = damp * 0.5 * (ring[p] + ring[nx]); p = nx; b[i] += amp * v; }
}
// a soft pad note (detuned sines, slow attack/release)
function pad(b, f, t0, dur, amp = 0.2) {
  const i0 = Math.round(t0 * SR), i1 = Math.min(b.length, Math.round((t0 + dur) * SR));
  for (let i = i0; i < i1; i++) { const t = (i - i0) / SR, env = Math.min(1, t / 0.25) * Math.min(1, (dur - t) / 0.5);
    b[i] += amp * env * (Math.sin(2 * Math.PI * f * t) + 0.6 * Math.sin(2 * Math.PI * f * 1.003 * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t)); }
}
// a small room: a few feedback-delay taps (gives the dry synthesis some air)
function room(b, mix = 0.25) {
  const taps = [[0.043, 0.5], [0.071, 0.4], [0.113, 0.3], [0.167, 0.22]];
  const out = Float32Array.from(b);
  for (const [d, g] of taps) { const k = Math.round(d * SR); for (let i = k; i < out.length; i++) out[i] += mix * g * out[i - k]; }
  return out;
}
function normalise(b, peakDb = -3) { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); const g = Math.pow(10, peakDb / 20) / (m || 1); for (let i = 0; i < b.length; i++) b[i] *= g; return b; }
function fadeTail(b, sec = 0.08) { const n = Math.round(sec * SR); for (let i = 0; i < n; i++) b[b.length - 1 - i] *= i / n; return b; }
function wav(name, b) {
  const data = Buffer.alloc(b.length * 2); for (let i = 0; i < b.length; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(b[i] * 32767))), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  const p = join(OUT, name + '.wav'); writeFileSync(p, Buffer.concat([h, data])); return p;
}

mkdirSync(OUT, { recursive: true });
const made = {};

// SECRET: five soft bells rising through a D major pentatonic, then a high shimmer
{ const b = buf(1.35); [74, 78, 81, 83, 86].forEach((n, i) => bell(b, NOTE(n), i * 0.11, 0.42 - i * 0.03, 0.9));
  bell(b, NOTE(93), 0.58, 0.12, 0.6); bell(b, NOTE(90), 0.62, 0.1, 0.6);
  made.secret = wav('secret', fadeTail(normalise(room(b, 0.3)))); }
// SOLVE: three plucked notes that land home (D - F# - G), a soft bell doubling the last
{ const b = buf(0.95); pluck(b, NOTE(62), 0.0, 0.55); pluck(b, NOTE(66), 0.13, 0.55); pluck(b, NOTE(67), 0.27, 0.7); bell(b, NOTE(79), 0.27, 0.18, 0.7);
  made.solve = wav('solve', fadeTail(normalise(room(b, 0.22)))); }
// QUEST: a warm four-note phrase (C E G, a lift to A, home to G-C) over a low C/G pad
{ const b = buf(1.65); pad(b, NOTE(48), 0, 1.6, 0.16); pad(b, NOTE(55), 0, 1.6, 0.12);
  [[72, 0], [76, 0.16], [79, 0.32], [81, 0.5], [84, 0.72]].forEach(([n, t], i) => { pluck(b, NOTE(n), t, 0.5); bell(b, NOTE(n + 12), t, i === 4 ? 0.22 : 0.08, 0.8); });
  made.quest = wav('quest', fadeTail(normalise(room(b, 0.28)))); }
// TENSION: a seamless 4-beat loop at ~84 bpm: a heartbeat tom (hit + softer echo) on beats 1 and 3, a lighter tick on
// 2 and 4, over a dark A/E drone whose frequencies are snapped to whole cycles per loop (so the loop has no seam).
{ const L = 4 * 60 / 84, b = buf(L), n = b.length, snap = (f) => Math.round(f * L) / L;
  const tom = (t0, amp, f0 = 120) => { const i0 = Math.round(t0 * SR); for (let k = 0; k < Math.round(0.45 * SR); k++) { const t = k / SR, f = f0 * Math.exp(-t * 3.2) + 46; const ph = 2 * Math.PI * (46 * t + (f0 / 3.2) * (1 - Math.exp(-t * 3.2)));
      b[(i0 + k) % n] += amp * Math.sin(ph) * Math.exp(-t / 0.16) * Math.min(1, t / 0.002); } };   // tails WRAP into the loop start
  const beat = L / 4; tom(0, 0.9); tom(0.17, 0.45); tom(2 * beat, 0.8); tom(2 * beat + 0.17, 0.4); tom(beat, 0.25, 180); tom(3 * beat, 0.25, 180);
  const fa = snap(55), fe = snap(82.41), lfo = 1 / L;
  for (let i = 0; i < n; i++) { const t = i / SR, sw = 0.75 + 0.25 * Math.sin(2 * Math.PI * lfo * t);
    b[i] += sw * (0.22 * Math.sin(2 * Math.PI * fa * t) + 0.12 * Math.sin(2 * Math.PI * fe * t) + 0.05 * Math.sin(2 * Math.PI * fa * 2 * t)); }
  made.tension = wav('tension', normalise(b, -4)); }

// self-check: valid RIFF/WAVE, expected durations, peak near the target
const expect = { secret: 1.35, solve: 0.95, quest: 1.65, tension: 4 * 60 / 84 };
for (const [k, p] of Object.entries(made)) {
  const f = readFileSync(p); assert.strictEqual(f.toString('ascii', 0, 4), 'RIFF'); assert.strictEqual(f.toString('ascii', 8, 12), 'WAVE');
  const dur = f.readUInt32LE(40) / 2 / SR; assert.ok(Math.abs(dur - expect[k]) < 0.01, `${k} duration ${dur}`);
  let peak = 0; for (let i = 44; i < f.length; i += 2) peak = Math.max(peak, Math.abs(f.readInt16LE(i)));
  assert.ok(peak > 20000 && peak < 32767, `${k} peak ${peak}`);
  console.log(`  ${k.padEnd(8)} ${dur.toFixed(2)} s  ${(f.length / 1024).toFixed(0)} KB  peak ${(20 * Math.log10(peak / 32767)).toFixed(1)} dBFS`);
}
console.log('gen_stings: 4 files OK ->', OUT);
