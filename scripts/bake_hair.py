# BAKE THE BARBER'S CUTS (docs/WARDROBE-SPEC.md §6). Universal-LPC adult hairstyles (asset-library, licence-clean) seated on
# the ElizaWy adult head, per (direction, frame), and recoloured from their base "orange" ramp to the barber's colours.
#
# Why per-frame seating (the child_hair.py method): the Universal sheets do not share the ElizaWy rig's frame counts
# (idle 2 vs 3, walk 9 vs 8, slash 6 vs 7). So we take ONE seated shape per direction (the idle col 0) and re-seat it on
# the ElizaWy head's crown in EVERY frame of every state: the cut caps the head identically, no bounce, no swing.
# The cap inset per direction is measured from the real ElizaWy hair (the cowlick) on its own head.
#
# Usage: python -I scripts/bake_hair.py <out_root>      (writes <out_root>/cut_<style>_<colour>/{idle,walk,attack}.png)
from PIL import Image
import json, os, sys

FR = 64
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, 'asset-library/2d/sprites/characters/hair/hair')
ELIZA = os.path.join(ROOT, 'public/art/eliza')
PALETTES = os.path.join(ROOT, 'asset-library/2d/sprites/characters/hair/hair_palettes.json')   # copied from lpc-full

STYLES = ['cowlick', 'parted', 'buzzcut', 'curly_short', 'long', 'bob', 'afro', 'longhawk', 'pixie', 'bedhead', 'messy1']
COLOURS = ['black', 'dark_brown', 'chestnut', 'ginger', 'blonde', 'platinum', 'gray', 'white']
BASE = 'orange'   # every Universal hair sheet is drawn in this ramp (verified 6/6 colours)


def top(img, c, r):
    px = img.load()
    for y in range(FR):
        for x in range(FR):
            if px[c * FR + x, r * FR + y][3] > 40:
                return y
    return None


def xmid(img, c, r):
    # the head's horizontal centre in a cell (the slash LEANS the head: the cut must follow sideways too)
    px = img.load(); xs = [x for x in range(FR) for y in range(FR) if px[c * FR + x, r * FR + y][3] > 40]
    return (min(xs) + max(xs)) / 2 if xs else None


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def recolour(img, pal, to):
    m = {hexrgb(a.upper()): hexrgb(b.upper()) for a, b in zip(pal[BASE], pal[to])}
    out = img.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in m:
                px[x, y] = m[(r, g, b)] + (a,)
    return out


def main(out_root):
    pal = json.load(open(PALETTES))
    ref_hair = Image.open(f'{ELIZA}/hair/idle.png').convert('RGBA')
    ref_head = Image.open(f'{ELIZA}/head/idle.png').convert('RGBA')
    G = {r: top(ref_head, 0, r) - top(ref_hair, 0, r) for r in range(4)}   # hair crown px above the head crown
    heads = {st: Image.open(f'{ELIZA}/head/{st}.png').convert('RGBA') for st in ('idle', 'walk', 'attack')}
    X0 = {r: xmid(ref_head, 0, r) for r in range(4)}   # the idle head centre the source shape was drawn for
    n = 0
    for style in STYLES:
        src = Image.open(f'{LIB}/{style}/adult/idle.png').convert('RGBA')
        shapes = [src.crop((0, r * FR, FR, (r + 1) * FR)) for r in range(4)]
        tops = [top(src, 0, r) for r in range(4)]
        for colour in COLOURS:
            cs = [recolour(s, pal, colour) for s in shapes]
            d = os.path.join(out_root, f'cut_{style}_{colour}'); os.makedirs(d, exist_ok=True)
            for st, head in heads.items():
                W, H = head.size
                out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
                for r in range(H // FR):
                    for c in range(W // FR):
                        hc = top(head, c, r)
                        if hc is None or tops[r] is None:
                            continue
                        cell = Image.new('RGBA', (FR, FR), (0, 0, 0, 0))
                        dx = round(xmid(head, c, r) - X0[r])   # follow the head's lean (attack frames)
                        cell.paste(cs[r], (dx, (hc - G[r]) - tops[r]), cs[r])   # paste allows a negative offset (crops)
                        out.alpha_composite(cell, (c * FR, r * FR))
                out.save(os.path.join(d, f'{st}.png')); n += 1
    print(f'baked {len(STYLES)} styles x {len(COLOURS)} colours = {len(STYLES) * len(COLOURS)} cuts ({n} sheets); cap inset {G}')


if __name__ == '__main__':
    main(sys.argv[1])
