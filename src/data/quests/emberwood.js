// =============================================================================
// EMBERWOOD — ACT 2, REGION 4 (the god's fever; the emotional core before the
// endgame). Authored as DATA on the QuestEngine. M15 arrival (the burning/
// freezing settlement, the wood at war with itself) and M16 Ember Hollow — the
// FIRE/FROST tool + Shard #4 + PERMANENT DECISION 2 (mercy / seize / take), the
// choice that most weights the Liberator vs Tyrant endings. Then M17 (Spire stub).
//
// Canonical flags: tool_firefrost, shard_4 (4/5). The mercy path records the ONE
// canonical deed `mercy_shown` (the id the Karma ending-gates read) — the old
// `god_mercy` synonym was reconciled away into mercy_shown (DEEDS SSOT).
// =============================================================================

export const EMBERWOOD = [
  // ---------------------------------------------------------------------------
  // M15 — The Emberwood (arrival; the caught settlement; the wood's fever).
  // Begins the E2 dilemma; opens M16 + the heavy side quests SE2/SE4.
  // ---------------------------------------------------------------------------
  {
    id: 'M15', title: 'The Emberwood', region: 'Emberwood', act: 2,
    type: 'main', tone: 'magical/dangerous', perm: false,
    unlocks: ['M16', 'SE2', 'SE4'],
    reward: { hub: 'Emberwood' },
    steps: [
      { id: 'road', desc: 'Take the south road — leaves turn to ash on one hand, frost on the other.' },
      { id: 'settlement', desc: 'Reach the settlement caught between a burning half and a freezing half.' },
      { id: 'heart', desc: 'The way to the wood\'s heart needs fire and frost.' },
    ],
    choices: [
      { id: 'enter', gain: { text: 'Thornwell, and the wood beyond it' }, price: { text: 'Fire and frost, tearing at you from both sides' }, label: 'Enter the warring wood', impact: 'neutral',
        karma: {}, deed: 'emberwood_reached', ending: '',
        note: 'The god\'s fever made manifest — fire and frost tearing the wood apart.' },
    ],
    // PLAYED (2026-12-12): you've walked the south road by the time anyone speaks — the Settler at Thornwell's gate
    // speaks first (the old '(Follow the green thread in.)' narration played while you stood in the village).
    dialogue: { start: 'settlement', nodes: {
      settlement: { speaker: 'Settler', step: 'heart', text:
        "*soot down one cheek, frost-burn up the other arm* You picked a poor week to visit, traveller. " +
        "Half our homes are burning and the other half are freezing solid, and the wood does it on " +
        "PURPOSE, I'd swear — like it's running a fever and we're the sweat. If you're going to the " +
        "heart, you'll need to master both, fire and frost, or it'll cook and freeze you by turns.",
        options: [ { label: '(Press toward the heart — Ember Hollow.)', choice: { quest: 'M15', id: 'enter' }, end: true } ] },
    } },
  },

  // ---------------------------------------------------------------------------
  // M16 — Ember Hollow (DUNGEON) [PERMANENT DECISION 2]. Earn FIRE/FROST
  // (tool_firefrost + spells), elemental puzzles + boss, claim SHARD #4
  // (shard_4), and at the shard feel the god's AGONY directly — then the
  // permanent choice: MERCY (+P; mercy_shown; gates Liberator/
  // secret) / SEIZE (-P; god_seized; LOCKS Liberator, gates Tyrant) / TAKE
  // (neutral; god_taken). perm: true.
  // ---------------------------------------------------------------------------
  {
    id: 'M16', title: 'Ember Hollow', region: 'Emberwood', act: 2,
    type: 'dungeon', tone: 'heartfelt/horror', perm: true,
    unlocks: ['M17'],
    reward: { tool: 'firefrost', spells: ['emberbolt', 'frost_shard'], shard: 4, items: ['firefrost'], heart: 1 },
    steps: [
      { id: 'enter', desc: 'Enter Ember Hollow, where the wood\'s fever burns hottest and coldest.' },
      { id: 'firefrost', desc: 'Earn FIRE/FROST (burn + freeze gates; Emberbolt + Frost Shard).' },
      { id: 'puzzle', desc: 'Elemental puzzles — burn the frozen, freeze the burning.' },
      { id: 'boss', desc: 'The Feverheart: it alternates fire and frost — and twists mid-fight.' },
      { id: 'agony', desc: 'At the shard, feel the bound god\'s agony directly.' },
      { id: 'decide', desc: 'PERMANENT: mercy / seize its power / take the shard plainly.' },
    ],
    choices: [
      { id: 'mercy', gain: { text: 'You ease the god\'s agony; the kinder roads open' }, price: { hp: 40, text: 'It costs you strength (-2 hearts)' }, label: 'Show MERCY to the god-fragment', impact: 'good',
        karma: { purity: 10 }, deed: 'mercy_shown', unlocks: ['L-path'], ending: 'L',
        note: 'You ease its agony though it costs you strength; opens the Liberator + secret paths.' },
      { id: 'seize', gain: { item: 'corrupt_blade', text: 'The god\'s power bleeds into a blade: the Bloodbound Blade' }, price: { text: 'You become part of its torment. The kindest road closes.' }, label: 'SEIZE its power', impact: 'dark',
        karma: { purity: -10 }, deed: 'god_seized', locks: ['L-path'], unlocks: ['T-path'], ending: 'T',
        note: 'Dark power, now — but you become part of its torment; LOCKS the Liberator path.' },
      { id: 'take', gain: { text: 'The shard, cleanly, and nothing owed' }, price: { text: 'Neither mercy nor cruelty. It looks at you as you go.' }, label: 'TAKE the shard plainly', impact: 'neutral',
        karma: {}, deed: 'god_taken', ending: '',
        note: 'You harden yourself and just take it; neither mercy nor cruelty.' },
    ],
    // PLAYED, not narrated (2026-12-12): Ember Hollow opens once M15 is done; walking in starts it; each beat is a real
    // place in the two-room dungeon (worldmap DUNGEON_HOLLOW / _INNER); the Feverheart is the real boss fight; the shard
    // and the PERMANENT choice wait on the altar behind it.
    startOnEnter: 'dgn_hollow',
    boss: { node: 'boss', enemy: 'feverheart', tool: 'tool_firefrost', claim: 'agony',
      banner: 'THE FEVERHEART — freeze its burning half or burn its frozen half, then strike. At half health it changes.',
      after: 'The Feverheart gutters out, flinching to the last. On the altar behind it, the fourth shard waits.' },
    dialogue: { start: 'enter', nodes: {
      enter: { speaker: '', step: 'enter', text:
        "Ember Hollow is the wood's wound — a clearing where fire and frost meet and tear at each other " +
        "without end, and the air itself shudders, like something vast holding back a scream. The stone " +
        "underfoot is warm, like the boards of a cave mouth far to the north, a long time ago.",
        options: [ { label: '(Look for a way through.)', to: 'firefrost' } ] },
      firefrost: { speaker: '', step: 'firefrost', site: { area: 'dgn_hollow', tx: 3, ty: 10.4, prompt: 'Touch the split altar', via: { Emberwood: { tx: 18, ty: 23 } } }, text:
        "Fused into the split altar of ember and ice, the FIRE/FROST — the gift of " +
        "Emberbolt to burn and Frost Shard to freeze. Gates that scorched you a moment ago you can now " +
        "ice solid; walls of ice you can melt to mist.",
        options: [ { label: '(Take up fire and frost.)', deed: 'tool_firefrost', meta: { tool: 'firefrost' }, to: 'puzzle' } ] },
      puzzle: { speaker: '', step: 'puzzle', site: { area: 'dgn_hollow', tx: 9, ty: 5.6, prompt: 'Freeze the lava, burn the ice', via: { Emberwood: { tx: 18, ty: 23 } } }, text:
        "You freeze the burning half of the river to a path of black glass and burn the frozen half back " +
        "to running water you can wade, turning the wood's own fever against itself, down toward the heart.",
        options: [ { label: '(Down to the heart.)', set: 'enter:dgn_hollow_inner>boss', to: 'boss' } ] },   // (in play enter: moves you + pauses on boss)
      boss: { speaker: '', step: 'boss', site: { area: 'dgn_hollow_inner', tx: 8, ty: 5.6, prompt: 'Something burns and freezes at once', via: { Emberwood: { tx: 18, ty: 23 }, dgn_hollow: { tx: 16, ty: 8 } } }, text:
        "THE FEVERHEART rises — one half roaring flame, one half locked ice — and it ALTERNATES, so the " +
        "side you can hurt keeps changing.",
        options: [ { label: '(Ready fire and frost.)', to: 'agony' } ] },
      agony: { speaker: '', step: 'agony', site: { area: 'dgn_hollow_inner', tx: 12, ty: 2.6, prompt: 'Touch the fourth shard', via: { Emberwood: { tx: 18, ty: 23 }, dgn_hollow: { tx: 16, ty: 8 } } }, text:
        "It went down flinching, like something in pain, not a monster. You wish, a little, that you hadn't " +
        "had to. You touch the shard — and the god's AGONY pours into you, unfiltered. Not a roar. A child's " +
        "kind of pain, vast and bewildered: it does not understand why it has hurt so long, or what it " +
        "did, or when the warm dark will come back. It has been screaming politeness into the wind for " +
        "five hundred years because no one taught it another way to ask for help. And it is so, so tired.",
        options: [ { label: '(The shard is yours. Now — what do you do with it?)', deed: 'shard_4', meta: { shard: 4 }, to: 'decide' } ] },
      decide: { speaker: '', step: 'decide', text:
        "The power of a god lies open to your hand, and the god itself lies open to your mercy. Whatever " +
        "you choose here, you will carry to the Spire and beyond. There is no taking it back.",
        options: [
          { label: '(Show MERCY — pour your own strength in to ease its agony.)', deed: 'mercy_shown', choice: { quest: 'M16', id: 'mercy' }, end: true },
          { label: '(SEIZE the power for yourself — it cannot stop you.)', choice: { quest: 'M16', id: 'seize' }, end: true },
          { label: '(Take the shard plainly; harden your heart and go.)', choice: { quest: 'M16', id: 'take' }, end: true },
        ] },
    } },
  },

  // (M17 'Sela's Design' onward lives in src/data/quests/spire.js — the endgame.)
];
