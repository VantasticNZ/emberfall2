"""Build the region music beds from licence-clean (CC0) sources in asset-library/_import-vet/intake.

Run:  python scripts/build_music.py
For each bed: read the source loop, crossfade the loop seam (20 ms, so it loops without a click), level it to
a per-mood RMS target (quiet moods sit lower), cap the peak, and write OGG Vorbis to public/audio/music/.
Sources + licences are recorded in docs/ASSET-LEDGER.md and docs/CREDITS.md.
"""
import os
import sys

import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TB = os.path.join(ROOT, 'asset-library/_import-vet/intake/tallbeard-music/picked')
RM = os.path.join(ROOT, 'asset-library/_import-vet/intake/oga-medieval-music')
OUT = os.path.join(ROOT, 'public/audio/music')

# key: (source file, target RMS dBFS). Lively beds ~-20 (like green.ogg), ambient/eerie beds lower.
BEDS = {
    'mus_home':     (os.path.join(RM, 'Loop_The_Bards_Tale.wav'), -21),          # RandomMind, CC0
    'mus_tavern':   (os.path.join(RM, 'Loop_The_Old_Tower_Inn.wav'), -20),       # RandomMind, CC0
    'mus_town':     (os.path.join(RM, 'Loop_Minstrel_Dance_0.wav'), -21),        # RandomMind, CC0
    'mus_sacral':   (os.path.join(TB, 'Week 35 - Reverence ENDLESS.ogg'), -25),  # Abstraction, CC0
    'mus_cemetery': (os.path.join(TB, 'Patreon Challenge 01.ogg'), -26),         # Abstraction, CC0
    'mus_dungeon':  (os.path.join(TB, 'Ludum Dare 32 05.ogg'), -25),             # Abstraction, CC0
    'mus_ember':    (os.path.join(TB, 'Ludum Dare 38 07.ogg'), -23),             # Abstraction, CC0
    'mus_coast':    (os.path.join(TB, 'Week 26 - Seaside CORAL REEF.ogg'), -23), # Abstraction, CC0
}
XFADE_S = 0.020
PEAK = 0.95


def build(key, src, target_db):
    d, sr = sf.read(src, always_2d=True, dtype='float64')
    n = int(sr * XFADE_S)
    ramp = np.linspace(0.0, 1.0, n)[:, None]
    y = d[:len(d) - n].copy()
    # the tail's last n samples blend into the head, so y[-1] -> y[0] is continuous when looped
    y[:n] = d[:n] * ramp + d[len(d) - n:] * (1.0 - ramp)
    rms = np.sqrt((y.mean(1) ** 2).mean())
    gain = 10 ** (target_db / 20) / max(rms, 1e-9)
    peak = np.abs(y).max() * gain
    if peak > PEAK:
        gain *= PEAK / peak
    y = np.clip(y * gain, -1.0, 1.0)
    dst = os.path.join(OUT, key + '.ogg')
    # write in blocks: libsndfile's Vorbis encoder crashes on one large write
    with sf.SoundFile(dst, 'w', sr, y.shape[1], format='OGG', subtype='VORBIS') as f:
        for i in range(0, len(y), 4096):
            f.write(y[i:i + 4096].astype('float32'))
    got = 20 * np.log10(np.sqrt((y.mean(1) ** 2).mean()))
    print(f'{key:13} {len(y) / sr:6.1f}s  rms {got:6.1f} dB  peak {np.abs(y).max():.2f}  seam {abs(y[-1] - y[0]).max():.4f}  <- {os.path.basename(src)}')


if __name__ == '__main__':
    missing = [s for s, _ in BEDS.values() if not os.path.exists(s)]
    if missing:
        sys.exit('missing sources:\n  ' + '\n  '.join(missing))
    for k, (s, t) in BEDS.items():
        build(k, s, t)
