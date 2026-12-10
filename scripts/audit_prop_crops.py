"""Audit every prop sprite for CUT edges (a crop that slices through an object or grabs a neighbour's sliver).

LPC objects are drawn with a dark outline, so a whole object's border pixels are dark. A crop that cuts
through art leaves bright interior colours on the image border; a crop that grabs a neighbour leaves a
separate fragment. Flags both, and writes a contact sheet (_tmp/prop_contact.png) for an eyes-on pass.
Run: python scripts/audit_prop_crops.py   (INFORMATIONAL: the heuristic cannot tell a light outline from a cut,
so it lists SUSPECTS for an eyes-on pass of the contact sheet; it never fails the build)
"""
import os, re, sys
import numpy as np
from PIL import Image
from collections import deque

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
assets = open(os.path.join(ROOT, 'src/data/assets.js'), encoding='utf8').read()
props = sorted(set(re.findall(r"src:\s*'(art/(?:furniture|village|structures|props|coast|icons|interior)/[^']+\.png)'", assets)))
# sprites whose edges legitimately touch bright art (tiling floors/walls, full-bleed panels, ground decals)
ALLOW = re.compile(r'art/interior/|rug|floor|wall|panel|dock_planks|path|plaza|pond|field|hay_round|hay_pile')

def fragments(a):
    H, W = a.shape; seen = np.zeros_like(a); sizes = []
    for y in range(H):
        for x in range(W):
            if a[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = 1; n = 0
                while q:
                    cy, cx = q.popleft(); n += 1
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and a[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = 1; q.append((ny, nx))
                sizes.append(n)
    return sorted(sizes, reverse=True)

flags, thumbs = [], []
for rel in props:
    p = os.path.join(ROOT, 'public', rel)
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert('RGBA'); d = np.array(im).astype(int); a = d[:, :, 3] > 40
    lum = d[:, :, :3].mean(2)
    why = []
    # an OUTLINE pixel is darker than the art 2px inside it; a CUT edge looks like the art carrying on
    for name, edge, inner in (('top', (0, slice(None)), (2, slice(None))), ('bottom', (-1, slice(None)), (-3, slice(None))),
                              ('left', (slice(None), 0), (slice(None), 2)), ('right', (slice(None), -1), (slice(None), -3))):
        ea, el, ia, il = a[edge], lum[edge], a[inner], lum[inner]
        cut = int((ea & ia & (el > 70) & (el >= il - 12)).sum())
        if cut >= 8:
            why.append(f'{name} edge cuts through art ({cut} px carry on past the edge)')
    fr = fragments(a)
    if len(fr) > 1 and fr[1] >= 12 and fr[1] >= 0.04 * fr[0]:
        why.append(f'separate fragment(s) {fr[1:4]} beside main {fr[0]}')
    if why and not ALLOW.search(rel):
        flags.append((rel, why))
    thumbs.append((rel, im, bool(why) and not ALLOW.search(rel)))

# contact sheet: 2x scale on a checkerboard, flagged ones framed red
cell = 140; cols = 10; rows = (len(thumbs) + cols - 1) // cols
sheet = Image.new('RGBA', (cols * cell, rows * cell), (60, 60, 70, 255))
for i, (rel, im, bad) in enumerate(thumbs):
    s = min(2.0, (cell - 12) / max(im.size))
    t = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.NEAREST)
    x, y = (i % cols) * cell, (i // cols) * cell
    if bad:
        sheet.paste((200, 40, 40, 255), (x + 1, y + 1, x + cell - 1, y + cell - 1))
        sheet.paste((60, 60, 70, 255), (x + 4, y + 4, x + cell - 4, y + cell - 4))
    sheet.alpha_composite(t, (x + (cell - t.width) // 2, y + (cell - t.height) // 2))
os.makedirs(os.path.join(ROOT, '_tmp'), exist_ok=True)
sheet.save(os.path.join(ROOT, '_tmp/prop_contact.png'))
print(f'audited {len(thumbs)} prop sprites; {len(flags)} suspects to eyeball on _tmp/prop_contact.png (red frames)')
for rel, why in flags:
    print('  X', rel, '-', '; '.join(why))
sys.exit(0)
