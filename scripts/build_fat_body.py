# FAT BODY (Van 2026-12-11 "could you custom create a fat sprite?"): no LPC/eliza set ships a heavy body, so derive
# one from the eliza rig. For EVERY frame of EVERY state, the torso rows get extra columns inserted at the body's
# own centre line (a belly profile: more at the waist, less at chest and hips). The SAME per-frame centre and profile
# are applied to every below-the-neck layer (body, shirt, pants, shoes), so the layers stay locked together and the
# walk/attack animation keeps its continuity. Head, hair, brows are untouched (the plump head goes on top).
# Usage: python scripts/build_fat_body.py [out_root]   → writes <out_root>/<tex>_fat/{idle,walk,attack}.png
import os, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = os.path.join(ROOT, 'public/art/eliza')
OUT = sys.argv[1] if len(sys.argv) > 1 else E
FR = 64
LAYERS = ['body', 'shirt_maroon', 'pants', 'shoes']
# extra columns per frame row (y within the 64px frame): chest → belly → hips → legs
def extra(y):
    if y < 37: return 0
    if y < 39: return 2
    if y < 41: return 4
    if y < 48: return 6          # the belly
    if y < 50: return 5
    if y < 52: return 4
    return 2                     # legs stand a little wider apart

def centre(body_frame):
    a = body_frame.split()[3]; box = a.crop((0, 37, FR, 50)).getbbox()
    return (box[0] + box[2]) // 2 if box else FR // 2

def widen(frame, cx):
    out = Image.new('RGBA', frame.size, (0, 0, 0, 0)); px = frame.load(); po = out.load()
    for y in range(FR):
        k = extra(y); kl = k // 2
        for x in range(FR):
            p = px[x, y]
            if not p[3]: continue
            if x < cx: tx = x - kl
            else: tx = x + (k - kl)
            if 0 <= tx < FR: po[tx, y] = p
        for i in range(k):           # fill the inserted columns with the centre column's pixels
            sx = cx; tx = cx - kl + i
            if 0 <= tx < FR and px[sx, y][3]: po[tx, y] = px[sx, y]
    return out

for state in ['idle', 'walk', 'attack']:
    body = Image.open(os.path.join(E, 'body', state + '.png')).convert('RGBA')
    W, H = body.size
    centres = {(c, r): centre(body.crop((c*FR, r*FR, c*FR+FR, r*FR+FR))) for r in range(H // FR) for c in range(W // FR)}
    for t in LAYERS:
        src = Image.open(os.path.join(E, t, state + '.png')).convert('RGBA')
        out = Image.new('RGBA', src.size, (0, 0, 0, 0))
        for (c, r), cx in centres.items():
            out.paste(widen(src.crop((c*FR, r*FR, c*FR+FR, r*FR+FR)), cx), (c*FR, r*FR))
        d = os.path.join(OUT, t + '_fat'); os.makedirs(d, exist_ok=True); out.save(os.path.join(d, state + '.png'))
print('fat layers written:', ', '.join(t + '_fat' for t in LAYERS), '->', OUT)
