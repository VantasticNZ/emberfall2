"""INTERIOR KIT — bake room-building pieces from the vetted ElizaWy LPC structure sheets (OGA-BY 3.0)
into public/art/interior/ (RELEASE-PLAN-45 step 3: real walls + floors instead of a dirt patch in a void).

Source: asset-library/2d/buildings/eliza-structure/{Floor,Walls,Windows}  (Sharm + Eliza Wyatt, OGA-BY 3.0)
Outputs (all 32px-grid):
  floor_wood_{dark,mid,warm,light,pale}.png  32x96 tileable plank strips (Wood Floor A columns 0-4)
  wall_{cream,slate,tan,brown}.png            80x64 plaster wall face (Grainy Plain Wall, shade row 1)
  panel_{dark,cream}.png                      96x32 half-wall wainscot strip (Half-Wall Paneling A)
  window_arch.png                             32x80 arched stone window
Run: python scripts/build_interior_kit.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'asset-library/2d/buildings/eliza-structure'
OUT = ROOT / 'public/art/interior'
OUT.mkdir(parents=True, exist_ok=True)

def crop(rel, box):
    return Image.open(SRC / rel).convert('RGBA').crop(box)

# Wood Floor A: 160x192 = 5 colour columns x 32px; rows 0-2 (96px) are one tileable plank run (row 3+ is another set).
for i, name in enumerate(['dark', 'mid', 'warm', 'light', 'pale']):
    crop('Floor/Wood Floor A.png', (i * 32, 0, i * 32 + 32, 96)).save(OUT / f'floor_wood_{name}.png')

# Grainy Plain Wall: 576x384 = 6 colour columns x 96px, 4 shade rows x 96px. Row 1 = mid shade; take 64px tall,
# the inner 80px wide (each cell has a 1-2px dark border that shows as a seam when tiled).
for col, name in [(0, 'cream'), (1, 'slate'), (3, 'tan'), (5, 'brown')]:
    crop('Walls/Grainy Plain Wall.png', (col * 96 + 8, 96, col * 96 + 88, 160)).save(OUT / f'wall_{name}.png')

# Half-Wall Paneling A: 288x96, rows of 32px (dark wood, cream, peach); first 96px of each row tiles.
for row, name in [(0, 'dark'), (1, 'cream')]:
    crop('Walls/Half-Wall Paneling A.png', (0, row * 32, 96, row * 32 + 32)).save(OUT / f'panel_{name}.png')

# Stone Windows A: 96x128 = 3 variants x 32px; the arched window occupies y 5..85.
crop('Windows/Stone Windows A.png', (0, 5, 32, 85)).save(OUT / 'window_arch.png')
print('interior kit ->', OUT)
