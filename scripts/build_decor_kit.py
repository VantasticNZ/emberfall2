"""DECOR KIT — single-sprite crops of homely interior dressing from the vetted ElizaWy LPC Objects sheets
(OGA-BY 3.0; asset-library/2d/items/eliza-objects) into public/art/furniture/decor_*.png, trimmed to their
opaque bounds. RELEASE-PLAN-45 step 3 (rooms that say who lives there). Prints the PROPS lines to paste.
Run: python scripts/build_decor_kit.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'asset-library/2d/items/eliza-objects'
OUT = ROOT / 'public/art/furniture'

# name: (sheet, (x0, y0, x1, y1) cell box in source px, note)
CROPS = {
    'rug_rose':      ('Furniture/Rugs/Swirling Vine Rug.png', (0, 64, 160, 128), 'rose vine rug (floor, flat)'),
    'rug_teal':      ('Furniture/Rugs/Swirling Vine Rug.png', (0, 0, 160, 64), 'teal vine rug (floor, flat)'),
    'chair_wood':    ('Furniture/Seating/Chair, Dining A.png', (0, 128, 32, 160), 'brown dining chair, facing down'),
    'chair_side':    ('Furniture/Seating/Chair, Dining A.png', (32, 128, 64, 160), 'brown dining chair, side-on'),
    'plant_fern':    ('Furniture/Planter.png', (0, 32, 32, 96), 'fern in a wooden planter'),
    'plant_tree':    ('Furniture/Planter.png', (64, 0, 96, 96), 'small tree in a glazed pot'),
    'plant_pot':     ('Furniture/Planter.png', (128, 32, 160, 96), 'leafy plant in a glazed pot'),
    'clock_tall':    ('Furniture/Clock, Grandfather.png', (0, 0, 32, 96), 'grandfather clock'),
    'basket_round':  ('Small Items/Baskets A.png', (64, 0, 96, 32), 'round wicker basket'),
    'basket_low':    ('Small Items/Baskets A.png', (0, 0, 32, 32), 'low wicker basket'),
    'end_table':     ('Furniture/End Table.png', (0, 64, 32, 96), 'small brown end table'),
    'painting_falls': ('Wall Items/Paintings, Landscape.png', (0, 0, 64, 32), 'waterfall landscape painting (wall, flat)'),
    'painting_hills': ('Wall Items/Paintings, Landscape.png', (0, 96, 96, 128), 'long landscape painting (wall, flat)'),
    'vase_flowers':  ('Small Items/Flowers.png', (128, 64, 160, 96), 'potted leafy plant (floor)'),
    'candle':        ('Small Items/Lighting, Table.png', (128, 0, 160, 32), 'candlestick'),
    'pot_rack':      ('Small Items/Kitchen Clutter A.png', (160, 32, 192, 64), 'hanging pots and pans (wall, flat)'),
    'forge_lit':     ('Furniture/Smithing/Forge A.png', (256, 128, 384, 256), "lit round smithing hearth (Bram's forge)"),
    'smith_bench':   ('Furniture/Smithing/Workbench, Smith.png', (64, 0, 128, 64), 'smith workbench with hammers + tongs'),
    'grindstone':    ('Furniture/Smithing/Grindstone.png', (0, 32, 32, 64), 'grindstone'),
    'bellows':       ('Furniture/Smithing/Bellows.png', (0, 64, 64, 96), 'bellows'),
    'shelf_dishes':  ('Furniture/Cabinet.png', (32, 96, 64, 176), 'tall shelf stocked with crockery'),
    'shelf_goods':   ('Furniture/Cabinet.png', (64, 96, 96, 176), 'tall shelf stocked with goods + books'),
    'basket_cloth':  ('Small Items/Fabric/Fabric Baskets.png', (0, 16, 32, 64), 'basket of rolled cloth'),
    'bread_loaf':    ('Small Items/Food/Bread A.png', (64, 0, 96, 32), 'loaf of bread'),
    'box_open':      ('Small Items/Boxes.png', (32, 0, 64, 32), 'open goods box'),
    'bread_board':   ('Small Items/Kitchen Clutter A.png', (0, 64, 32, 96), 'bread board'),
}

lines = []
for name, (sheet, box, note) in CROPS.items():
    im = Image.open(SRC / sheet).convert('RGBA').crop(box)
    bb = im.getbbox()
    if not bb:
        print('EMPTY', name); continue
    im = im.crop(bb)
    im.save(OUT / f'decor_{name}.png')
    lines.append(f"  prop_{name}: {{ src: 'art/furniture/decor_{name}.png', width: {im.width}, height: {im.height}, footprint: null }}, // {note}")
print('\n'.join(lines))
