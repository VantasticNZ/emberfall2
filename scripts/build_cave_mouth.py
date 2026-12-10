"""Build the cave-mouth props from the ElizaWy LPC cliff sheet (OGA-BY 3.0, ledgered under public/art/terrain/).

cave_mouth_open.png    - the wide cliff arch flanked by rock columns (the adult, open cave)
cave_mouth_boarded.png - the same with three nailed planks across it and one hanging loose
                         (the childhood M4 beat: the loose-plank peek)

Run: python -I scripts/build_cave_mouth.py
"""
from PIL import Image, ImageDraw

SRC = 'C:/Games/Emberfall2/asset-library/2d/tiles/eliza-terrain/cliff_summer.png'
OUT = 'C:/Games/Emberfall2/public/art/terrain/'

sheet = Image.open(SRC).convert('RGBA')
arch = sheet.crop((224, 288, 320, 384))          # the wide arch, 96x96
rock = sheet.crop((320, 288, 336, 384))          # a 16px rock column right of it

W, H = 128, 96
base = Image.new('RGBA', (W, H), (0, 0, 0, 0))
base.paste(rock.transpose(Image.FLIP_LEFT_RIGHT), (0, 0))
base.paste(arch, (16, 0))
base.paste(rock, (112, 0))
base.save(OUT + 'cave_mouth_open.png')

boarded = base.copy()
d = ImageDraw.Draw(boarded)
PLANK, DARK, LIGHT, NAIL = (138, 98, 58, 255), (92, 62, 34, 255), (176, 132, 82, 255), (60, 60, 64, 255)

def plank(x0, y0, x1, y1):
    d.rectangle((x0, y0, x1, y1), fill=PLANK)
    d.line((x0, y0, x1, y0), fill=LIGHT)
    d.line((x0, y1, x1, y1), fill=DARK)
    for nx in (x0 + 3, x1 - 3):
        d.rectangle((nx, y0 + 3, nx + 1, y0 + 4), fill=NAIL)

plank(20, 22, 108, 31)    # top board
plank(18, 44, 110, 53)    # middle board
# the LOOSE plank: nailed only on the left, hanging at an angle (the gap a child can peek through)
loose = Image.new('RGBA', (60, 10), PLANK)
ld = ImageDraw.Draw(loose)
ld.line((0, 0, 59, 0), fill=LIGHT); ld.line((0, 9, 59, 9), fill=DARK); ld.rectangle((3, 3, 4, 4), fill=NAIL)
loose = loose.rotate(-14, expand=True, resample=Image.NEAREST)
boarded.alpha_composite(loose, (22, 62))
boarded.save(OUT + 'cave_mouth_boarded.png')
print('cave mouths built', base.size)
