// gen_tide.mjs — synthesise the tide caves' two sounds (EAST-ROAD-SPEC slice 2c; our own work, generated in code:
// no samples, no licence risk). Output, 22.05 kHz mono 16-bit:
//   public/audio/sfx/tide_surge.wav — the warning before a flood: low sea-noise swelling in over ~1.4 s, then a wash.
//   public/audio/sfx/hook.wav       — the hookshot: a quick rising chain-whirr, then a bright metal clink as it bites.
// Run: node scripts/gen_tide.mjs  (asserts its own output).
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';

const SR = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio', 'sfx');
let seed = 20261215; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const lp = (src, fc) => { const a = Math.exp(-2 * Math.PI * fc / SR), out = new Float32Array(src.length); let y1 = 0, y2 = 0;
  for (let i = 0; i < src.length; i++) { y1 = (1 - a) * src[i] + a * y1; y2 = (1 - a) * y1 + a * y2; out[i] = y2; } return out; };
const noise = (n) => { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = rnd() * 2 - 1; return w; };

function write(name, b, peakDb) {
  let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); const g = Math.pow(10, peakDb / 20) / m;
  const data = Buffer.alloc(b.length * 2);
  for (let i = 0; i < b.length; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(b[i] * g * 32767))), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  mkdirSync(OUT, { recursive: true }); const p = join(OUT, name); writeFileSync(p, Buffer.concat([h, data]));
  const f = readFileSync(p); assert.strictEqual(f.toString('ascii', 0, 4), 'RIFF'); assert.strictEqual(f.toString('ascii', 8, 12), 'WAVE');
  const dur = f.readUInt32LE(40) / 2 / SR;
  // no click at either end: the first and last samples are near silence
  assert.ok(Math.abs(f.readInt16LE(44)) < 800 && Math.abs(f.readInt16LE(44 + (b.length - 1) * 2)) < 800, name + ' ends click');
  console.log(`✓ ${name} ${dur.toFixed(2)} s, ${(f.length / 1024).toFixed(0)} KB`);
  return dur;
}

// THE SURGE: 2.0 s. A low wash (noise through ~350 Hz) swelling in (an eased ramp to 1.4 s), a brighter hiss riding
// the crest (~1.6 kHz), then the break: a quick fall to silence.
{
  const n = Math.round(2.0 * SR), w = noise(n), low = lp(w, 350), hiss = lp(noise(n), 1600), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, rise = Math.min(1, t / 1.4), env = t < 1.4 ? rise * rise * (3 - 2 * rise) : Math.max(0, 1 - (t - 1.4) / 0.6) ** 1.6;
    const crest = Math.max(0, 1 - Math.abs(t - 1.35) / 0.35);
    b[i] = env * (1.0 * low[i] + 0.35 * hiss[i] * (0.3 + crest));
  }
  const d = write('tide_surge.wav', b, -4); assert.ok(Math.abs(d - 2.0) < 0.01);
}

// THE HOOK: 0.55 s. A whirr of rapid chain ticks rising in pitch (0-0.3 s), then a clink: two inharmonic metal partials
// with a fast decay, and a soft thud under it.
{
  const n = Math.round(0.55 * SR), b = new Float32Array(n);
  for (let k = 0; k < 18; k++) {                      // chain links paying out: ticks getting closer and higher
    const t0 = 0.3 * Math.pow(k / 18, 0.8), i0 = Math.round(t0 * SR), f = 1400 + k * 90;
    for (let j = 0; j < SR * 0.012 && i0 + j < n; j++) { const t = j / SR; b[i0 + j] += 0.22 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.003); }
  }
  const ic = Math.round(0.32 * SR);
  for (let j = 0; ic + j < n; j++) {
    const t = j / SR, fade = Math.min(1, (n - ic - j) / (0.03 * SR));
    b[ic + j] += fade * (0.8 * Math.sin(2 * Math.PI * 2650 * t) * Math.exp(-t / 0.07) + 0.45 * Math.sin(2 * Math.PI * 4180 * t) * Math.exp(-t / 0.04)
      + 0.5 * Math.sin(2 * Math.PI * 130 * t) * Math.exp(-t / 0.03));
  }
  b[0] = 0;
  const d = write('hook.wav', b, -3); assert.ok(Math.abs(d - 0.55) < 0.01);
}
