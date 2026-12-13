# BAKE THE TAILOR'S CLOTHES (docs/WARDROBE-SPEC.md slice 2). The hero's own ElizaWy shirt + trousers (OGA-BY), recoloured by
# exact shade mapping to the Universal-LPC cloth ramps (cloth_palettes.json, from the generator's palette_definitions):
#   shirt:    6 shades (dark -> light)  -> ramp[0..5]   (1:1; same folds, same outline)
#   trousers: 4 shades + a black outline -> ramp[1..4]  (outline kept)
# Any pixel not in the base shade set is left untouched (and counted: a non-zero count means the base art changed).
# Usage: python -I scripts/bake_cloth.py      (writes public/art/eliza/cloth_shirt_<c>/ and cloth_pants_<c>/)
from PIL import Image
from collections import Counter
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.join(ROOT, 'public/art/eliza')
PAL = json.load(open(os.path.join(ROOT, 'asset-library/2d/sprites/characters/cloth_palettes.json')))
STATES = ['idle', 'walk', 'attack']
# keep in step with src/data/look.js SHIRT_COLOURS / TROUSER_COLOURS (minus the originals 'blue' / 'black')
SHIRTS = ['white', 'gray', 'charcoal', 'brown', 'maroon', 'red', 'orange', 'yellow', 'forest', 'teal', 'purple']
TROUSERS = ['charcoal', 'gray', 'brown', 'walnut', 'tan', 'navy', 'forest']
lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def shades(folder, n, skip_black):
    c = Counter()
    for st in STATES:
        for p in Image.open(f'{E}/{folder}/{st}.png').convert('RGBA').getdata():
            if p[3] > 0 and not (skip_black and p[:3] == (0, 0, 0)): c[p[:3]] += 1
    top = [k for k, _ in c.most_common(n)]
    return sorted(top, key=lum)


def bake(folder, prefix, colours, n, idx, skip_black):
    base = shades(folder, n, skip_black)
    stray = 0
    for col in colours:
        ramp = [rgb(h.upper()) for h in PAL[col]]
        m = {b: ramp[i] for b, i in zip(base, idx)}
        d = f'{E}/{prefix}_{col}'; os.makedirs(d, exist_ok=True)
        for st in STATES:
            im = Image.open(f'{E}/{folder}/{st}.png').convert('RGBA'); px = im.load()
            for y in range(im.height):
                for x in range(im.width):
                    r, g, b, a = px[x, y]
                    if not a: continue
                    if (r, g, b) in m: px[x, y] = m[(r, g, b)] + (a,)
                    elif not (skip_black and (r, g, b) == (0, 0, 0)): stray += 1
            im.save(f'{d}/{st}.png')
    print(f'{prefix}: {len(colours)} colours from shades {base}; stray px {stray}')


bake('shirt', 'cloth_shirt', SHIRTS, 6, [0, 1, 2, 3, 4, 5], False)
bake('pants', 'cloth_pants', TROUSERS, 4, [1, 2, 3, 4], True)
