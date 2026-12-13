# BAKE WORN ARMOUR (docs/WARDROBE-SPEC.md slice 3). Universal-LPC torso armour + capes (asset-library, licence-clean) onto
# the ElizaWy rig (idle 3 / walk 8 / attack 7 frames per row; rows N, W, S, E).
#   walk:   the ULPC walk cycle maps straight across (ULPC col c+1 -> ElizaWy col c; checked by eye, it sits on the body)
#   idle + attack: the ULPC poses do NOT match the ElizaWy breathing/swing, so ONE shape per direction (the ULPC idle, or
#           walk col 0 where a sheet has no idle) is re-seated every frame by the head's offset from its idle position
#           (the hair method; the head rides the torso through the swing).
# Usage: python -I scripts/bake_armour.py        (writes public/art/eliza/<out>/{idle,walk,attack}.png)
from PIL import Image
import os

FR = 64
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.join(ROOT, 'public/art/eliza')
C = os.path.join(ROOT, 'asset-library/2d/sprites/characters')
# out folder -> { state: ULPC sheet }   (keep in step with the worn parts in src/data/assets.js)
JOBS = {
    'armour_leather':     {'walk': 'clothing/torso/armour/leather/male/walk.png', 'idle': 'clothing/torso/armour/leather/male/idle.png'},
    'armour_mail':        {'walk': 'clothing/torso/chainmail/male/walk.png', 'idle': 'clothing/torso/chainmail/male/idle.png'},
    'cloak_frost':        {'walk': 'accessories/cape/solid/male/walk/white.png'},
    'cloak_frost_back':   {'walk': 'accessories/cape/solid_behind/walk/white.png'},
    'cloak_cinder':       {'walk': 'accessories/cape/solid/male/walk/maroon.png'},
    'cloak_cinder_back':  {'walk': 'accessories/cape/solid_behind/walk/maroon.png'},
}
COLS = {'idle': 3, 'walk': 8, 'attack': 7}


def opaque(im, c, r):
    px = im.load(); pts = [(x, y) for y in range(FR) for x in range(FR) if px[c * FR + x, r * FR + y][3] > 40]
    if not pts: return None
    xs = [p[0] for p in pts]; return min(p[1] for p in pts), (min(xs) + max(xs)) / 2


def main():
    head = {st: Image.open(f'{E}/head/{st}.png').convert('RGBA') for st in COLS}
    h0 = {r: opaque(head['idle'], 0, r) for r in range(4)}
    for out, src in JOBS.items():
        walk = Image.open(os.path.join(C, src['walk'])).convert('RGBA')
        base = Image.open(os.path.join(C, src['idle'])).convert('RGBA') if 'idle' in src else walk
        shapes = [base.crop((0, r * FR, FR, (r + 1) * FR)) for r in range(4)]
        d = os.path.join(E, out); os.makedirs(d, exist_ok=True)
        for st, n in COLS.items():
            sheet = Image.new('RGBA', (n * FR, 4 * FR), (0, 0, 0, 0))
            for r in range(4):
                for c in range(n):
                    if st == 'walk':
                        sheet.alpha_composite(walk.crop(((c + 1) * FR, r * FR, (c + 2) * FR, (r + 1) * FR)), (c * FR, r * FR)); continue
                    if st == 'attack' and r == 2 and out.endswith('_back'): continue   # facing you mid-swing the body turns: a cape's
                    # lining would show through the gaps as a fixed shape; a real cape is hidden behind the body here
                    hc = opaque(head[st], c, r)
                    if not hc or not h0[r]: continue
                    dy, dx = hc[0] - h0[r][0], round(hc[1] - h0[r][1])
                    cell = Image.new('RGBA', (FR, FR), (0, 0, 0, 0)); cell.paste(shapes[r], (dx, dy), shapes[r])
                    sheet.alpha_composite(cell, (c * FR, r * FR))
            sheet.save(os.path.join(d, f'{st}.png'))
        print('baked', out)


if __name__ == '__main__':
    main()
