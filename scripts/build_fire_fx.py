"""Fire FX from the ElizaWy LPC 'Fire, Camp' sheet (eliza-objects, OGA-BY 3.0).

public/art/fx/campfire.png - the 4 lit campfire frames (32x32 each, logs + flames): the festival bonfire
public/art/fx/firepit_cold.png - the unlit log pile (GH1: a family by a dead grate)
public/art/fx/flame.png    - the same 4 frames, FLAMES ONLY (logs cut away, 32x24): burning roofs in M6

Run: python -I scripts/build_fire_fx.py
"""
import os
from PIL import Image

SRC = 'C:/Games/Emberfall2/asset-library/2d/items/eliza-objects/Small Items/Fire, Camp.png'
OUT = 'C:/Games/Emberfall2/public/art/fx/'
os.makedirs(OUT, exist_ok=True)

sheet = Image.open(SRC).convert('RGBA')
lit = sheet.crop((0, 32, 128, 64))            # bottom row: 4 lit frames
lit.save(OUT + 'campfire.png')
sheet.crop((0, 0, 32, 32)).save(OUT + 'firepit_cold.png')   # top-left: the unlit log pile (GH1's dead grate)

flames = Image.new('RGBA', (128, 24), (0, 0, 0, 0))
for f in range(4):
    fr = lit.crop((f * 32, 0, f * 32 + 32, 24)).copy()
    px = fr.load()
    # keep only flame colours (the logs and ember bed are cut away)
    for y in range(24):
        for x in range(32):
            r, g, b, a = px[x, y]
            flame = (r >= 175 and b < 70 and g < r) or (r > 225 and g > 170)   # reds/oranges/yellows, not log browns
            if a and (not flame or (y >= 16 and g < 90)):                    # low dark-red = the ember bed: drop
                px[x, y] = (0, 0, 0, 0)
    flames.paste(fr, (f * 32, 0))
flames.save(OUT + 'flame.png')
print('fire fx built')
