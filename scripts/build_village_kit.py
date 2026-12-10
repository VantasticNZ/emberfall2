"""VILLAGE KIT — single-sprite crops of village-life props from "[LPC] Medieval Village Decorations"
(bluecarrot16 et al.; per-tile credits in asset-library/_import-vet/intake/decoration_medieval/.../CREDITS-decorations-medieval.txt;
CC-BY 3.0 / CC-BY-SA 3.0 / GPL 3.0 / OGA-BY 3.0 / CC0 — no anti-AI terms) into public/art/village/.
RELEASE-PLAN-45 step 6 (a village that is lived in: water, work, harvest). Prints PROPS lines + a gap check.
Run: python scripts/build_village_kit.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'asset-library/_import-vet/intake/decoration_medieval/decoration_medieval/decorations-medieval.png'
OUT = ROOT / 'public/art/village'
OUT.mkdir(parents=True, exist_ok=True)

CROPS = {   # name: ((x0, y0, x1, y1) in source px, note)
    'well':        ((448, 416, 512, 512), 'roofed stone well with bucket'),
    'scarecrow':   ((320, 128, 352, 192), 'scarecrow in a red hat'),
    'hay_round':   ((0, 640, 64, 704), 'round hay bale'),
    'hay_pile':    ((64, 640, 128, 704), 'loose hay pile'),
    'woodpile':    ((448, 640, 512, 704), 'stacked firewood'),
    'wheelbarrow': ((192, 512, 288, 576), 'wooden wheelbarrow'),
    'chop_block':  ((480, 704, 512, 736), 'chopping stump with axe'),
    'trough_hay':  ((416, 528, 512, 576), 'feed trough full of hay'),
}

sheet = Image.open(SRC).convert('RGBA')
for name, (box, note) in CROPS.items():
    im = sheet.crop(box); bb = im.getbbox()
    if not bb: print('EMPTY', name); continue
    im = im.crop(bb); im.save(OUT / f'{name}.png')
    a = im.split()[3]
    rows = [any(a.getpixel((x, y)) > 0 for x in range(im.width)) for y in range(im.height)]
    gaps = sum(1 for i in range(1, len(rows) - 1) if not rows[i] and any(rows[:i]) and any(rows[i:]))
    flag = '' if gaps == 0 else f'   # WARNING {gaps} gap rows'
    print(f"  prop_v_{name}: {{ src: 'art/village/{name}.png', width: {im.width}, height: {im.height}, footprint: null }}, // {note}{flag}")
