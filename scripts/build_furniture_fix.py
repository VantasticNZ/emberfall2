"""Re-cut furniture sprites that were hand-cropped wrong (Van 2026-12-11: "half-cut fireplace", "crate with
another bit of crate"). Each sprite is cut along the outline of the WHOLE drawn object (connected opaque
region in the source sheet) instead of a hand-typed box, then checked by scripts/audit_prop_crops.py.

Run: python scripts/build_furniture_fix.py
"""
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ELIZA = os.path.join(ROOT, 'asset-library/2d/items/eliza-objects/Furniture')
OUT = os.path.join(ROOT, 'public/art/furniture')


def component_at(im, seed):
    """The connected opaque region (8-neighbour) containing seed=(x, y), returned as a tight RGBA crop."""
    d = np.array(im.convert('RGBA')); a = d[:, :, 3] > 0; H, W = a.shape
    sx, sy = seed
    assert a[sy, sx], f'seed {seed} is transparent'
    seen = np.zeros_like(a); seen[sy, sx] = 1; q = deque([(sy, sx)])
    while q:
        y, x = q.popleft()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                ny, nx = y + dy, x + dx
                if 0 <= ny < H and 0 <= nx < W and a[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = 1; q.append((ny, nx))
    ys, xs = np.nonzero(seen)
    out = d.copy(); out[~seen.astype(bool)] = 0
    return Image.fromarray(out[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def tight(im):
    return im.crop(im.getbbox())


def save(name, im):
    im.save(os.path.join(OUT, name))
    print(f'{name:22} {im.size}')


# brick hearth: the whole right-hand fireplace on the sheet (the old crop started inside the left one)
save('fireplace.png', component_at(Image.open(os.path.join(ELIZA, 'Fireplace.png')), (140, 50)))
# crate: keep rows 0-31 (the crate); rows 32+ were the lid of the crate below it on the sheet
crate = Image.open(os.path.join(OUT, 'crate.png')).convert('RGBA')
save('crate.png', tight(crate.crop((0, 0, crate.width, 32))))
# graves: the 32px grid sheet packs stones touching each other, so cut exact grid cells (row 0)
GRAVES = Image.open(os.path.join(ROOT, 'asset-library/2d/items/lpc-grave-markers/PNG/32x32/grave_markers.png')).convert('RGBA')
save('grave_headstone.png', tight(GRAVES.crop((64, 0, 96, 32))))   # rounded headstone
save('grave_cross.png', tight(GRAVES.crop((128, 0, 160, 32))))     # stone cross
# chapel pew: the long brown padded bench (the old bench.png was two bar-stool cushions)
save('bench.png', component_at(Image.open(os.path.join(ELIZA, 'Seating/Ottoman, Long A.png')), (30, 110)))
