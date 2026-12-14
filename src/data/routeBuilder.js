// ROUTE BUILDER (WORLD-SCALE-SPEC §4; EAST-ROAD-SPEC): the West Belt's channel method as ONE write-once function, so
// every route (the Belt, the East Road, the routes to come) is DATA: lanes as polylines, open yards, pools, secret
// mouths. Off-lane tiles are solid (merged colliders) and dressed with undergrowth and trees; the main lanes get a
// worn-dirt trail. Pure: no Phaser; output is plain data for worldmap.js.

export function distToSeg(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1], wx = px - a[0], wy = py - a[1], L = vx * vx + vy * vy;
  let t = L ? (wx * vx + wy * vy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(a[0] + t * vx - px, a[1] + t * vy - py);
}

/**
 * @param {object} d
 *  origin {x,y} world px · W,H tiles · TILE px · lanes: polylines (all walkable) · main: polylines that get the trail
 *  open: [x,y,w,h] walkable yards · pools: {tx,ty,w,h} water · hide: [x,y] secret mouths (a pale bush over a walk tile)
 *  laneR: lane half-width in tiles · seed · biome(x,y) -> {tree, tint, bushTint, treeTint} · extraWalk(x,y) -> bool
 */
export function buildRoute(d) {
  const { origin, W, H, TILE, lanes, main = lanes, open = [], pools = [], hide = [], laneR = 1.18, seed: seed0 = 0x5eedface } = d;
  const lx = (tx) => origin.x + tx * TILE, ly = (ty) => origin.y + ty * TILE;
  const laneDist = (x, y) => { let m = 99; for (const p of lanes) for (let i = 0; i < p.length - 1; i++) m = Math.min(m, distToSeg(x, y, p[i], p[i + 1])); return m; };
  const inPool = (x, y) => pools.some((p) => x >= p.tx - 0.5 && x < p.tx + p.w + 0.5 && y >= p.ty - 0.5 && y < p.ty + p.h + 0.5);
  const inOpen = (x, y) => open.some(([ox, oy, w, h]) => x >= ox && x < ox + w && y >= oy && y < oy + h);
  const walk = [], water = [];
  for (let y = 0; y < H; y++) { walk[y] = []; water[y] = []; for (let x = 0; x < W; x++) { water[y][x] = inPool(x, y); walk[y][x] = !water[y][x] && (laneDist(x, y) <= laneR || inOpen(x, y) || !!(d.extraWalk && d.extraWalk(x, y))); } }
  const nearWalk = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const yy = y + j, xx = x + i; if (yy >= 0 && yy < H && xx >= 0 && xx < W && walk[yy][xx]) return true; } return false; };

  const props = [];
  let seed = seed0 >>> 0; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (walk[y][x] || water[y][x]) continue;
    const b = d.biome(x, y);
    const edge = nearWalk(x, y, 2);
    if (edge) props.push({ key: 'prop_bush', x: lx(x), y: ly(y), solid: false, tint: b.bushTint });
    // a canopy over the lane hides the path and the player: no trunk within 2 tiles SOUTH of a walkable tile
    const shadesLane = (y >= 1 && walk[y - 1][x]) || (y >= 2 && walk[y - 2][x]);
    const roll = rnd();
    if (!shadesLane && (edge ? roll < 0.46 : roll < 0.3)) props.push({ key: b.tree, x: lx(x) + (rnd() * 12 - 6), y: ly(y) + (rnd() * 8 - 10), solid: false, tint: b.treeTint(edge) });
  }
  for (const [x, y] of hide) props.push({ key: 'prop_bush', x: lx(x), y: ly(y), solid: false, tint: 0xb4c48a });   // the pale bush: the tell

  const colliders = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (walk[y][x]) { x++; continue; }
      let e = x; while (e < W && !walk[y][e]) e++;
      colliders.push({ x: lx(x) + (e - x) * TILE / 2, y: ly(y) + TILE / 2, w: (e - x) * TILE, h: TILE });
      x = e;
    }
  }

  const trail = [];
  const on = (x, y) => walk[y][x] && main.some((p) => p.some((_, i) => i < p.length - 1 && distToSeg(x, y, p[i], p[i + 1]) <= 0.75));
  for (let y = 0; y < H; y++) { let x = 0; while (x < W) { if (!on(x, y)) { x++; continue; } let e = x; while (e < W && on(e, y)) e++; trail.push([x, y, e - x, 1]); x = e; } }
  for (const [ox, oy, w, h] of open) trail.push([ox + 1, oy + 1, w - 2, h - 2]);   // trodden yards

  return { walk, water, props, colliders, trail, lx, ly };
}
