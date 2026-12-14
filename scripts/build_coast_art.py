# Builds two coast props in the game's LPC style (2026-12-14, Van: "make a decent lighthouse in that style ... and driftwood"):
#   public/art/coast/lighthouse.png  - a round, tapering lighthouse wrapped in ElizaWy LPC brick (cream + red bands), shaded
#                                     as a cylinder, with a gallery rail, a lit lantern room and a red cap. DERIVED from
#                                     ElizaWy LPC "Brick Wall A" + "Stone Windows A (Emission)" (Lanea Zimmerman (Sharm),
#                                     Eliza Wyatt; OGA-BY 3.0) - the bricks and the glass glow are theirs, the shape is ours.
#   public/art/coast/lighthouse_glow.png - the lamp's light (soft yellow halo), drawn additively at night.
#   public/art/coast/driftwood.png    - a bleached, forked log; OUR OWN pixels, palette taken from the LPC wood props.
# Run: python -I scripts/build_coast_art.py   (deterministic; re-running gives the same files)
import math, os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, 'asset-library', '2d', 'buildings', 'eliza-structure')
OUT = os.path.join(ROOT, 'public', 'art', 'coast')
OUTLINE = (40, 30, 38, 255)

def clamp(v): return max(0, min(255, int(round(v))))
def shade(c, k): return (clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k), c[3])

bricks = Image.open(os.path.join(LIB, 'Walls', 'Brick Wall A.png')).convert('RGBA')
CREAM = bricks.crop((4, 8, 92, 88))       # the cream brick field (inside the cell's trim on every side)
RED = bricks.crop((100, 104, 188, 184))   # the red brick field
GREY = bricks.crop((96, 8, 192, 88))      # the grey stone (the plinth)
glow_src = Image.open(os.path.join(LIB, 'Windows', 'Stone Windows A - Emission.png')).convert('RGBA')

def tex(field, x, y):
    return field.getpixel((x % field.width, y % field.height))

# ---------------------------------------------------------------- the lighthouse
W, H = 80, 208
img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
px = img.load()
cx = W / 2
# vertical layout (y from the top): cap 0-22, lantern 22-44, gallery 44-54, tower 54-186, plinth 186-208
TOP, BOT = 54, 186
def half_w(y):   # the tower tapers: 18 px half-width at the top, 26 at the foot
    t = (y - TOP) / (BOT - TOP)
    return 18 + 8 * t
def cyl(dx, hw):  # light from the left (as the game's props): bright left of centre, dark at the right edge
    u = dx / hw                                  # -1 .. 1
    lam = math.cos((u + 0.35) * math.pi / 2.35)  # peak left of centre
    return 0.58 + 0.55 * max(0.0, lam)

# the tower: bands of red and cream brick (red on top, the classic daymark), cylinder-shaded, outlined
for y in range(TOP, BOT):
    hw = half_w(y)
    band = ((y - TOP) // 22) % 2      # 22 px bands
    field = RED if band == 0 else CREAM
    for x in range(int(cx - hw), int(math.ceil(cx + hw))):
        dx = x + 0.5 - cx
        if abs(dx) > hw: continue
        # wrap the brick around the curve: compress the texture toward the edges
        u = dx / hw
        tx = int((math.asin(max(-1, min(1, u))) / (math.pi / 2)) * hw * 1.25 + 44)   # stays inside one 88 px tile: no seam
        c = tex(field, tx, y)
        px[x, y] = shade(c, cyl(dx, hw))
    # outline left/right
    xl, xr = int(cx - hw), int(math.ceil(cx + hw)) - 1
    px[xl, y] = OUTLINE; px[xr, y] = OUTLINE
# band seams: a darker course where the colours meet
for y in range(TOP, BOT):
    if (y - TOP) % 22 == 0 and y != TOP:
        hw = half_w(y)
        for x in range(int(cx - hw) + 1, int(math.ceil(cx + hw)) - 1):
            r, g, b, a = px[x, y]; px[x, y] = shade((r, g, b, a), 0.72)

d = ImageDraw.Draw(img)
# the door at the foot: an arched dark opening with a stone frame and plank door
dw, dh, dy0 = 18, 28, BOT - 28   # the door standard: an opening a grown-up walks into (doorway cx 0, cy 67.5, 18 x 28)
d.rectangle([cx - dw / 2 - 1, dy0 - 1, cx + dw / 2, BOT - 1], fill=(92, 88, 98, 255))
d.rectangle([cx - dw / 2, dy0 + 3, cx + dw / 2 - 1, BOT - 1], fill=(86, 54, 40, 255))
d.ellipse([cx - dw / 2, dy0, cx + dw / 2 - 1, dy0 + 8], fill=(86, 54, 40, 255))
for x in range(int(cx - dw / 2) + 2, int(cx + dw / 2) - 1, 3):
    d.line([x, dy0 + 4, x, BOT - 2], fill=(64, 40, 32, 255))
d.point([cx + 2, dy0 + 12], fill=(220, 190, 110, 255))   # the latch
# two small lit windows up the tower (slits), offset as a stair would set them
for wy, wx in ((126, -5), (84, 3)):
    d.rectangle([cx + wx - 2, wy, cx + wx + 1, wy + 7], fill=OUTLINE)
    d.rectangle([cx + wx - 1, wy + 1, cx + wx, wy + 6], fill=(236, 206, 120, 255))

# the plinth: grey stone, wider than the foot, with a top course and a shadow line
for y in range(BOT, H):
    hw = 33 if y > BOT + 2 else 31
    for x in range(int(cx - hw), int(cx + hw)):
        dx = x + 0.5 - cx
        c = tex(GREY, x * 1 + 7, y)
        k = 0.92 if y > BOT + 2 else 1.1
        if dx > hw * 0.6: k *= 0.8
        px[x, y] = shade(c, k)
    px[int(cx - hw), y] = OUTLINE; px[int(cx + hw) - 1, y] = OUTLINE
for x in range(int(cx - 33), int(cx + 33)): px[x, H - 1] = OUTLINE
for x in range(int(cx - 31), int(cx + 31)): px[x, BOT] = OUTLINE
for x in range(int(cx - 26), int(cx + 26)): px[x, BOT + 1] = shade((70, 60, 66, 255), 1.0)   # the tower's shadow on the plinth

# the gallery: a dark stone ledge wider than the tower top, with an iron rail
LEDGE_Y = 48
d.rectangle([cx - 24, LEDGE_Y, cx + 23, LEDGE_Y + 5], fill=(112, 108, 120, 255), outline=OUTLINE)
d.line([cx - 23, LEDGE_Y + 1, cx + 22, LEDGE_Y + 1], fill=(150, 146, 156, 255))
d.line([cx - 23, LEDGE_Y + 4, cx + 22, LEDGE_Y + 4], fill=(84, 80, 92, 255))
# corbels under the ledge
for x in range(int(cx - 20), int(cx + 20), 5):
    d.rectangle([x, LEDGE_Y + 6, x + 2, LEDGE_Y + 7], fill=(84, 80, 92, 255))
# the rail: posts and a top bar
RAIL_TOP = LEDGE_Y - 7
d.line([cx - 23, RAIL_TOP, cx + 22, RAIL_TOP], fill=(52, 46, 56, 255))
for x in range(int(cx - 23), int(cx + 23), 3):
    d.line([x, RAIL_TOP, x, LEDGE_Y - 1], fill=(52, 46, 56, 255))

# the lantern room: glazed, glowing (the yellow emission glass from Stone Windows A), with dark mullions
LT, LB = 24, LEDGE_Y - 1
lw = 13
gx0, gy0 = 64, 8   # a yellow lit pane in the emission sheet
for y in range(LT, LB):
    for x in range(int(cx - lw), int(cx + lw)):
        dx = x + 0.5 - cx
        # warm glass, brightest at the lamp (a radial falloff), cooler toward the right edge
        rr = math.hypot(dx, (y - (LT + 12)) * 1.3) / 16
        c = (248, 222, 140, 255) if rr < 0.55 else (232, 186, 96, 255) if rr < 0.9 else (196, 138, 70, 255)
        k = 1.06 - 0.22 * max(0.0, dx / lw)
        px[x, y] = shade((c[0], c[1], c[2], 255), k)
for x in (cx - lw, cx - 5, cx + 4, cx + lw - 1):
    d.line([x, LT, x, LB], fill=OUTLINE)
d.line([cx - lw, LT, cx + lw - 1, LT], fill=OUTLINE)
d.line([cx - lw, LT + 10, cx + lw - 1, LT + 10], fill=(60, 50, 56, 255))
# the lamp inside: a bright core
d.ellipse([cx - 4, LT + 8, cx + 3, LT + 15], fill=(255, 250, 220, 255))
d.ellipse([cx - 2, LT + 10, cx + 1, LT + 13], fill=(255, 255, 255, 255))

# the cap: a red dome with a vent and a finial
RED_HI, RED_MID, RED_LO = (206, 92, 70, 255), (164, 58, 50, 255), (104, 34, 38, 255)
for y in range(8, LT + 1):
    t = (y - 8) / (LT - 8)
    hw = 3 + 13 * math.sqrt(t)
    for x in range(int(cx - hw), int(math.ceil(cx + hw))):
        dx = x + 0.5 - cx
        u = dx / max(hw, 1)
        c = RED_HI if u < -0.35 else RED_MID if u < 0.4 else RED_LO
        px[x, y] = c
    px[int(cx - hw), y] = OUTLINE; px[int(math.ceil(cx + hw)) - 1, y] = OUTLINE
d.line([cx - 16, LT, cx + 15, LT], fill=OUTLINE)
d.rectangle([cx - 1, 2, cx, 8], fill=(52, 46, 56, 255))           # finial
d.ellipse([cx - 2, 0, cx + 1, 3], fill=(200, 170, 90, 255), outline=OUTLINE)
os.makedirs(OUT, exist_ok=True)
img.save(os.path.join(OUT, 'lighthouse.png'))

# the light: a soft halo for night (drawn additively by the scene)
G = 96
glow = Image.new('RGBA', (G, G), (0, 0, 0, 0))
gp = glow.load()
for y in range(G):
    for x in range(G):
        r = math.hypot(x + 0.5 - G / 2, y + 0.5 - G / 2) / (G / 2)
        a = max(0.0, 1 - r) ** 2.2
        gp[x, y] = (255, 228, 150, clamp(255 * a))
glow.save(os.path.join(OUT, 'lighthouse_glow.png'))

# ---------------------------------------------------------------- driftwood
DW, DH = 56, 22
dw_img = Image.new('RGBA', (DW, DH), (0, 0, 0, 0))
dp = dw_img.load()
WOOD = [(70, 58, 52, 255), (112, 98, 86, 255), (150, 136, 120, 255), (186, 174, 156, 255), (214, 206, 190, 255)]
def log_pixels(x0, y0, x1, y1, r0, r1):
    """a tapering log from (x0,y0) to (x1,y1), radius r0 -> r1; returns {(x,y): shade 0..1 across the log}"""
    out = {}
    L = math.hypot(x1 - x0, y1 - y0)
    for y in range(DH):
        for x in range(DW):
            vx, vy = x + 0.5 - x0, y + 0.5 - y0
            t = (vx * (x1 - x0) + vy * (y1 - y0)) / (L * L)
            if t < 0 or t > 1: continue
            r = r0 + (r1 - r0) * t
            nx, ny = -(y1 - y0) / L, (x1 - x0) / L
            s = vx * nx + vy * ny
            if abs(s) <= r: out[(x, y)] = (s / r, t)
    return out
body = log_pixels(4, 13, 50, 10, 4.6, 3.2)
branch = log_pixels(34, 11, 46, 3, 2.2, 1.2)
stub = log_pixels(14, 13, 10, 5, 1.8, 1.1)
parts = {}
for P in (stub, branch, body):
    for k, v in P.items(): parts[k] = v
for (x, y), (s, t) in parts.items():
    # light from the upper left: s<0 is the lit side here
    lvl = 3 if s < -0.45 else 2 if s < 0.25 else 1
    if s < -0.75: lvl = 4
    # grain: a few darker runs along the log, seeded by position
    if lvl in (2, 3) and ((x * 7 + int((s + 1) * 3) * 13) % 17 == 0): lvl -= 1
    dp[x, y] = WOOD[lvl]
# outline: any empty pixel next to wood
for y in range(DH):
    for x in range(DW):
        if dp[x, y][3]: continue
        if any(0 <= x + i < DW and 0 <= y + j < DH and dp[x + i, y + j][3] and dp[x + i, y + j] != OUTLINE
               for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            dp[x, y] = OUTLINE
# the cut end (left): rings
for (x, y) in [(4, 11), (4, 12), (4, 13), (4, 14), (5, 10), (5, 15)]:
    if dp[x, y][3]: dp[x, y] = (196, 170, 130, 255)
dp[5, 12] = (150, 120, 90, 255); dp[5, 13] = (150, 120, 90, 255)
# a soft shadow on the sand under it
sh = Image.new('RGBA', (DW, DH), (0, 0, 0, 0))
ImageDraw.Draw(sh).ellipse([5, 15, 51, 21], fill=(60, 50, 30, 70))
sh.alpha_composite(dw_img)
sh.save(os.path.join(OUT, 'driftwood.png'))
print('built lighthouse.png', img.size, 'lighthouse_glow.png', glow.size, 'driftwood.png', sh.size)

# ---- THE HOOKSHOT RING POST (EAST-ROAD-SPEC slice 2c): a tarred mooring post, a bronze ring bolted near its top ----
# Our own pixels: the post in the driftwood palette darkened (tarred), the ring in a 4-step bronze ramp, LPC outline.
RW, RH = 24, 36
ring = Image.new('RGBA', (RW, RH), (0, 0, 0, 0)); rp = ring.load()
TAR = [shade(c, 0.62) for c in WOOD]
BRONZE = [(92, 60, 30, 255), (150, 100, 44, 255), (204, 150, 70, 255), (246, 206, 120, 255)]
PX0, PX1, PY0, PY1 = 8, 15, 6, 33            # the post: 8 px wide
for y in range(PY0, PY1 + 1):
    for x in range(PX0, PX1 + 1):
        t = (x - PX0) / (PX1 - PX0)          # light from the left
        lvl = 3 if t < 0.25 else 2 if t < 0.6 else 1 if t < 0.9 else 0
        if (y * 5 + x * 3) % 11 == 0 and lvl > 0: lvl -= 1   # grain
        rp[x, y] = TAR[lvl]
for x in range(PX0, PX1 + 1): rp[x, PY0] = TAR[4] if x < PX1 - 1 else TAR[3]   # the cut top catches the light
# two iron bands
for by in (12, 27):
    for x in range(PX0, PX1 + 1): rp[x, by] = (58, 58, 64, 255) if x > PX0 + 1 else (96, 96, 104, 255)
# the ring: a circle of radius 6.5 centred on the post's face, 2 px thick, hanging from the upper band
import math
cx, cy = 11.5, 19.0
for y in range(RH):
    for x in range(RW):
        d = math.hypot(x - cx, y - cy)
        if 5.2 <= d <= 7.2:
            ang = math.atan2(y - cy, x - cx)             # lit from the upper left
            k = -math.cos(ang + math.pi / 4)
            lvl = 3 if k > 0.55 else 2 if k > -0.1 else 1 if k > -0.7 else 0
            rp[x, y] = BRONZE[lvl]
for y in range(RH):
    for x in range(RW):
        if rp[x, y][3]: continue
        if any(0 <= x + i < RW and 0 <= y + j < RH and rp[x + i, y + j][3] and rp[x + i, y + j] != OUTLINE
               for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            rp[x, y] = OUTLINE
ring.save(os.path.join(OUT, 'hook_ring.png'))
print('built hook_ring.png', ring.size)

