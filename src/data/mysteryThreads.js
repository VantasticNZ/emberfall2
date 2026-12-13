// MYSTERY THREADS (docs/OPENING-HOOK-SPEC.md section 4): one small wrong note per childhood quest, each answered
// later. Every set-up must have its pay-off: scripts/verify.mjs (MYSTERY-THREADS) checks that each `seed` and each
// `payoff` text is really present in that quest's dialogue, so a thread can never be left hanging or lose its answer.
export const MYSTERY_THREADS = [
  { id: 'watcher', seed: { quest: 'M1', site: 'the robed watcher at the edge of the green (OverworldScene._buildWatcher)' },
    payoff: { quest: 'M7', node: 'sela', text: 'I watched you once, on a summer morning' } },
  { id: 'hum', seed: { quest: 'M2', node: 'chores', text: 'It never used to hum' },
    payoff: { quest: 'M10', node: 'truth', text: "a hen won't lay beside a living thing in pain" } },
  { id: 'chained_flame', seed: { quest: 'M3', node: 'find', text: 'a flame inside a ring of chain' },
    payoff: { quest: 'SP1', node: 'piece', text: 'a flame inside a ring of chain' } },
  { id: 'warm_boards', seed: { quest: 'M4', node: 'cave', text: 'the boards are warm to the touch' },
    payoff: { quest: 'M16', node: 'enter', text: 'like the boards of a cave mouth far to the north' } },
  { id: 'cloaked_woman', seed: { quest: 'M5', node: 'cloak', text: 'walk her away into the dark' },
    payoff: { quest: 'M8', node: 'hagga', text: 'They walked me out of my own village' } },
];
