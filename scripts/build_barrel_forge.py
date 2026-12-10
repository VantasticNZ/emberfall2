"""Re-cut the barrel and compose the WHOLE forge (Van 2026-12-11: "half barrels that don't make sense",
"forge missing a top"). BUILD-RULES A1/A3/A4.

- barrel.png: was an upscaled Kenney tile showing only the barrel's top half (and off-style). Now the Eliza
  barrel (same art family as everything else), cut by connected opaque component.
- decor_forge_lit.png: was only the open round hearth from Eliza's Forge A sheet. The sheet's top row holds the
  conical HOOD + chimney that sits over it. Composed: hood over the lit hearth, its rim resting on the back wall
  of the hearth.

Run: python scripts/build_barrel_forge.py   then   node scripts/build_opaque_bounds.mjs
"""
import os
from collections import deque

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ELIZA = os.path.join(ROOT, 'asset-library/2d/items/eliza-objects/Furniture')


def component_at(im, seed):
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


def first_opaque(im, x0, x1, y0, y1):
    a = np.array(im.convert('RGBA'))[:, :, 3]
    for y in range(y0, y1):
        for x in range(x0, x1):
            if a[y, x] > 0:
                return (x, y)
    raise AssertionError('no opaque pixel in box')


# --- barrel -----------------------------------------------------------------------------------------------
barrels = Image.open(os.path.join(ELIZA, 'Barrel.png')).convert('RGBA')
barrel = component_at(barrels, first_opaque(barrels, 8, 24, 30, 40))
barrel.save(os.path.join(ROOT, 'public/art/structures/barrel.png'))
print('barrel', barrel.size)

# --- forge: hood + lit hearth -----------------------------------------------------------------------------
sheet = Image.open(os.path.join(ELIZA, 'Smithing/Forge A.png')).convert('RGBA')
cone = sheet.crop((0, 0, 128, 128))                                         # the two cones touch: isolate the first
hood = component_at(cone, first_opaque(cone, 40, 90, 60, 80))             # the dark-brown cone (+ its chimney)
hearth = sheet.crop((256, 128, 384, 256)); hearth = hearth.crop(hearth.getbbox())
OVERLAP = 18                                                                # the hood's rim rests ON the hearth's back wall
W = max(hood.width, hearth.width); Hh = hood.height + hearth.height - OVERLAP
forge = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
forge.alpha_composite(hearth, ((W - hearth.width) // 2, hood.height - OVERLAP))
forge.alpha_composite(hood, ((W - hood.width) // 2, 0))
forge.save(os.path.join(ROOT, 'public/art/furniture/decor_forge_lit.png'))
print('forge', forge.size, 'hood', hood.size, 'hearth', hearth.size)
