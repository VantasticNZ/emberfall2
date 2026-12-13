// THE JOURNAL'S PROGRESS (QUEUE 15 slice 2) — pure: what the player has done and what is left to find.
// Weights: the story counts most, then side quests, then the two collectible sets. The ending's epilogue cards
// (ET1-12) are not quests. Legendaries not yet earned show as RUMOURS (their hint), so the player has a lead.
export const WEIGHTS = { main: 0.4, side: 0.3, hearts: 0.15, legends: 0.15 };
const isEpilogue = (id) => /^ET\d+$/.test(id);
export const isMain = (d) => /^M\d+$/.test(d.id) || d.type === 'main';

export function progressOf({ defs, status, heartPieces = [], heartTotal = 0, legendDefs = [], legendsGot = {}, ctx = null }) {
  const qs = Object.values(defs || {}).filter((d) => d && d.id && !isEpilogue(d.id));
  const tally = (list) => ({ done: list.filter((d) => status(d.id) === 'complete').length, total: list.length });
  const main = tally(qs.filter(isMain)), side = tally(qs.filter((d) => !isMain(d)));
  const hearts = { done: heartPieces.length, total: heartTotal };
  const legends = { done: legendDefs.filter((l) => legendsGot[l.id]).length, total: legendDefs.length };
  // a rumour you can no longer act on (its moment was in childhood) stays, marked: the choice mattered (Van 2026-12-14)
  const rumours = legendDefs.filter((l) => !legendsGot[l.id]).map((l) => l.hint + (ctx && l.missed && l.missed(ctx) ? ' (too late now)' : ''));
  const frac = (t) => (t.total ? t.done / t.total : 1);
  const pct = Math.floor(100 * (WEIGHTS.main * frac(main) + WEIGHTS.side * frac(side) + WEIGHTS.hearts * frac(hearts) + WEIGHTS.legends * frac(legends)));
  return { main, side, hearts, legends, rumours, pct };
}
