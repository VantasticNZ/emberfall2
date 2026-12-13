// THE CREDITS ROLL — pure data, read by the credits screen (after the ending; Title > Credits).
// Source of truth: docs/CREDITS.md (generated from docs/ASSET-LEDGER.md). The CC-BY / CC-BY-SA / OGA-BY / GPL
// licences REQUIRE this attribution in the shipped game; keep it in step when an asset ships (verify gate CREDITS-ROLL).
// Each section: { heading, lines: [string] }. A line beginning '·' is a detail line (dimmer, smaller).

export const CREDITS = [
  { heading: 'EMBERFALL', lines: ['A game by Van', 'made in Aotearoa New Zealand'] },
  { heading: 'Characters, terrain, buildings and props', lines: [
    'Eliza Wyatt (ElizaWy)', '· the LPC Revised characters, terrain, structures and objects — OGA-BY 3.0',
    'Lanea Zimmerman (Sharm)', 'bluecarrot16', 'Daniel Eddeland (Daneeklu)', 'Richard Kettering (Jetrel)',
    'Zachariah Husiar (Zabin)', 'Hyptosis', 'Stephen Challener (Redshrike)', 'Casper Nilsson', 'Buko Studios',
    'ZaPaper', 'billknye', 'William Thompson', 'Nushio', 'caeles', 'Rayane Félix (RayaneFLX)',
    'Bertram · Curt (Nemisys) · Guido Bos · Johann C · Xenodora · mold', 'Clint Bellanger · Wolthera van Hövell · Daniel Cook',
    'Reemax (Tuomo Untinen) · Johannes Sjölund (Wulax)',
    '· the Liberated Pixel Cup collection — CC-BY / CC-BY-SA / OGA-BY / GPL',
  ] },
  { heading: 'Hair, armour and cloaks', lines: [
    'ElizaWy · JaidynReiman · Joe White · Johannes Sjölund (wulax)', 'Manuel Riecke (MrBeast) · Matthew Krohn (makrohn)',
    'Michael Whitlock (bigbeargames) · Napsio (Vitruvian Studio)', 'Nila122 · bluecarrot16',
    '· via the Universal LPC Spritesheet Character Generator — CC0 / OGA-BY / CC-BY-SA / GPL',
  ] },
  { heading: 'Village decorations', lines: ['bluecarrot16, from work by Sharm, ElizaWy, Daniel Eddeland and the LPC community', '· [LPC] Medieval Village Decorations'] },
  { heading: 'Monsters', lines: ['CharlesGabriel · bagzie · bluecarrot16', '· [LPC] Monsters — CC-BY-SA 3.0 / GPL 3.0'] },
  { heading: 'Interface', lines: ['Kenney (kenney.nl)', '· UI Pack - Pixel Adventure — CC0'] },
  { heading: 'Sound', lines: ['Kenney (kenney.nl)', '· combat and interface sounds — CC0', 'SketchMan3', '· wind ambience — CC0',
    'Spring Spring, with isaiah658, syncopika and pauliuw', '· birdsong — CC0'] },
  { heading: 'Music', lines: ['nihilocrat', '· Peasant Theme', 'Brandon Morris (Brandon75689)', '· Cave Theme',
    'RandomMind', "· The Bard's Tale · The Old Tower Inn · Minstrel Dance",
    'Abstraction (Ben Burnes, Tallbeard Studios)', '· Reverence · Seaside and the Music Loop Bundle — CC0'] },
  { heading: 'Built with', lines: ['Phaser 3 · Vite', '· the full per-tile roll ships in the CREDITS files with the game'] },
  { heading: 'Support the artists', lines: ['patreon.com/DeathsDarling · kenney.nl/donate', 'opengameart.org — every artist above has a page there'] },
  { heading: '', lines: ['Thank you for playing.'] },
];

// Flatten to rows for a roll: { text, kind: 'head' | 'name' | 'detail' | 'gap' }.
export function creditRows(credits = CREDITS) {
  const out = [];
  for (const s of credits) {
    if (s.heading) out.push({ text: s.heading, kind: 'head' });
    for (const l of s.lines) out.push(l.startsWith('·') ? { text: l.slice(1).trim(), kind: 'detail' } : { text: l, kind: 'name' });
    out.push({ text: '', kind: 'gap' });
  }
  return out;
}
