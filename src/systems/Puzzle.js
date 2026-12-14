// PUZZLE — the write-once route-puzzle system (docs/WORLD-SCALE-SPEC.md §5). Pure logic, no Phaser: the scene
// adapter draws the pieces, feeds it the player's tile and push attempts, and reads back which gates are open.
// Every puzzle is DATA on a region: R.puzzles = [{ id, pieces: [...] }]. Piece types:
//   block  { id, type:'block', tx, ty }                     — pushable one tile at a time; blocked by solids/pieces
//   plate  { id, type:'plate', tx, ty, heavy? }             — pressed while the player or a block stands on it;
//                                                             heavy:true = a WEIGHT-plate, only a block presses it
//                                                             (every plate in a puzzle with a block is heavy: else
//                                                             standing on it solves the puzzle; Puzzle.test checks)
//   lever  { id, type:'lever', tx, ty, side? }              — toggled by E (side:'south' = only usable from below)
//   gate   { id, type:'gate', tx, ty, w?, h?, opens: { all:[ids] } | { any:[ids] }, latch? }
//                                                           — open while its condition holds; latch:true stays open
//                                                             once opened (and marks the puzzle solved)
// Rules (spec §5): never soft-lock (reset() puts unsolved blocks back; the scene calls it when the player leaves the
// region); solved stays solved (persisted via toSave/fromSave).
export class PuzzleSet {
  constructor(defs = [], saved = {}) {
    this.defs = defs;
    this.start = {};      // block start tiles (for reset)
    this.pos = {};        // live block tiles
    this.levers = {};     // lever on/off
    this.latched = {};    // latched gates (stay open)
    this.solved = {};     // puzzle id -> true
    for (const p of defs) for (const pc of p.pieces) {
      if (pc.type === 'block') { this.start[pc.id] = { tx: pc.tx, ty: pc.ty }; this.pos[pc.id] = { tx: pc.tx, ty: pc.ty }; }
      if (pc.type === 'lever') this.levers[pc.id] = false;
    }
    this.fromSave(saved);
  }
  pieces() { return this.defs.flatMap((p) => p.pieces.map((pc) => ({ ...pc, puzzle: p.id }))); }
  piece(id) { return this.pieces().find((pc) => pc.id === id) || null; }
  _gateTiles(g) { const out = []; for (let j = 0; j < (g.h || 1); j++) for (let i = 0; i < (g.w || 1); i++) out.push([g.tx + i, g.ty + j]); return out; }
  // is a tile occupied by a puzzle solid (a block, or a CLOSED gate)?
  occupied(tx, ty, except = null) {
    for (const [id, p] of Object.entries(this.pos)) if (id !== except && p.tx === tx && p.ty === ty) return true;
    for (const g of this.pieces()) if (g.type === 'gate' && !this.isOpen(g.id) && this._gateTiles(g).some(([x, y]) => x === tx && y === ty)) return true;
    return false;
  }
  pressed(plateId, player = null) {
    const pl = this.piece(plateId); if (!pl) return false;
    if (!pl.heavy && player && player.tx === pl.tx && player.ty === pl.ty) return true;
    return Object.values(this.pos).some((p) => p.tx === pl.tx && p.ty === pl.ty);
  }
  _on(id, player) { const pc = this.piece(id); if (!pc) return false; return pc.type === 'plate' ? this.pressed(id, player) : pc.type === 'lever' ? !!this.levers[id] : this.isOpen(id, player); }
  isOpen(gateId, player = null) {
    if (this.latched[gateId]) return true;
    const g = this.piece(gateId); if (!g || g.type !== 'gate') return false;
    const c = g.opens || {};
    if (c.all) return c.all.every((id) => this._on(id, player));
    if (c.any) return c.any.some((id) => this._on(id, player));
    return false;
  }
  // push a block one tile in (dx,dy). solidAt(tx,ty) = the world's own solids. Returns true if it moved.
  push(blockId, dx, dy, solidAt = () => false) {
    const p = this.pos[blockId]; if (!p) return false;
    const nx = p.tx + dx, ny = p.ty + dy;
    if (solidAt(nx, ny) || this.occupied(nx, ny, blockId)) return false;
    p.tx = nx; p.ty = ny; return true;
  }
  toggle(leverId) { if (!(leverId in this.levers)) return false; this.levers[leverId] = !this.levers[leverId]; return true; }
  // call every frame (or on any change) with the player's tile: latches gates that opened, marks puzzles solved.
  // Returns the ids of gates that JUST latched (so the scene can play the solve chime + pan).
  tick(player = null) {
    const fresh = [];
    for (const p of this.defs) for (const g of p.pieces) {
      if (g.type !== 'gate' || !g.latch || this.latched[g.id]) continue;
      if (this.isOpen(g.id, player)) { this.latched[g.id] = true; this.solved[p.id] = true; fresh.push(g.id); }
    }
    return fresh;
  }
  // leaving the area: unsolved puzzles go back to their start (no soft-lock). Solved ones keep their state.
  reset() {
    for (const p of this.defs) {
      if (this.solved[p.id]) continue;
      for (const pc of p.pieces) {
        if (pc.type === 'block') this.pos[pc.id] = { ...this.start[pc.id] };
        if (pc.type === 'lever') this.levers[pc.id] = false;
      }
    }
  }
  toSave() { return { solved: { ...this.solved }, latched: { ...this.latched }, levers: { ...this.levers }, pos: JSON.parse(JSON.stringify(this.pos)) }; }
  fromSave(s = {}) {
    Object.assign(this.solved, s.solved || {}); Object.assign(this.latched, s.latched || {});
    // only SOLVED puzzles restore their pieces (an unsolved one starts fresh, as on re-entry)
    for (const p of this.defs) if (this.solved[p.id]) for (const pc of p.pieces) {
      if (pc.type === 'block' && s.pos && s.pos[pc.id]) this.pos[pc.id] = { ...s.pos[pc.id] };
      if (pc.type === 'lever' && s.levers && pc.id in s.levers) this.levers[pc.id] = !!s.levers[pc.id];
    }
  }
}
