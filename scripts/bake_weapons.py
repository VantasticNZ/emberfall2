# BAKE A LOOK PER WEAPON (docs/WARDROBE-SPEC.md slice 3b). The ElizaWy sword swing (sword_front / sword_behind, attack only,
# 128px frames) recoloured per weapon: the blade + swing trail shades (light, mid, shadow) map to the weapon's own ramp;
# hilt, guard and outline stay as drawn. Our own colour work on OGA-BY art (same licence).
# Usage: python -I scripts/bake_weapons.py      (writes public/art/eliza/swing_<weapon>_{front,behind}/attack.png)
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.join(ROOT, 'public/art/eliza')
BLADE = [(227, 231, 211), (168, 179, 184), (134, 126, 127)]   # light (edge + trail), mid (blade), shadow
# weapon id -> (light, mid, shadow); keep in step with `worn:` on the weapons in src/data/items/index.js
RAMPS = {
    'wooden_sword':     [(201, 160, 110), (150, 106, 66), (104, 70, 42)],    # plain wood
    'crag_maul':        [(196, 188, 170), (132, 124, 112), (88, 82, 76)],    # dull iron
    'tideglass_blade':  [(196, 244, 228), (104, 196, 186), (62, 132, 134)],  # sea glass
    'corrupt_blade':    [(240, 132, 128), (178, 44, 56), (104, 22, 34)],     # blood
    'hodge_masterwork': [(252, 232, 164), (214, 172, 84), (146, 104, 42)],   # gilded steel
    'quiet_knife':      [(160, 160, 182), (86, 86, 106), (52, 52, 66)],      # blackened
}


def main():
    for wid, ramp in RAMPS.items():
        m = dict(zip(BLADE, ramp))
        for part in ('front', 'behind'):
            im = Image.open(f'{E}/sword_{part}/attack.png').convert('RGBA'); px = im.load()
            for y in range(im.height):
                for x in range(im.width):
                    r, g, b, a = px[x, y]
                    if a and (r, g, b) in m: px[x, y] = m[(r, g, b)] + (a,)
            d = f'{E}/swing_{wid}_{part}'; os.makedirs(d, exist_ok=True); im.save(f'{d}/attack.png')
        print('baked', wid)


if __name__ == '__main__':
    main()
