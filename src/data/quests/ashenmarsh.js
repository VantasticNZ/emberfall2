// =============================================================================
// ASHEN MARSH — ACT 2, REGION 1 (the first lie). Authored as DATA on the
// QuestEngine. The first full region loop: arrival (M8, Mirefen + Hagga) and
// the Sunken Shrine dungeon (M9, the LANTERN tool + Drowned Guardian + Shard #1),
// then M10 'Hagga's Truth' (stub — the PERMANENT decision, authored next).
//
// Tool/shard flags use the canonical ids the design + QUEST-DATA.json use, so
// later regions' backtrack-gating + the shard count read them:
//   tool_lantern, shard_1   (recorded as persistent deed-flags via Karma)
// =============================================================================

export const ASHEN_MARSH = [
  // ---------------------------------------------------------------------------
  // M8 — Into the Ashen Marsh (arrival; Mirefen + Yssa + Hagga). Choice: how you
  // treat the wary bog-folk (kind opens Mirefen; cruel stonewalls it, T-lean).
  // ---------------------------------------------------------------------------
  {
    id: 'M8', title: 'Into the Ashen Marsh', region: 'Ashen Marsh', act: 2,
    type: 'main', tone: 'melancholy', perm: false,
    unlocks: ['M9'],
    reward: { hub: 'Mirefen' },
    steps: [
      { id: 'travel', desc: 'Travel west — Greenhollow Wood thickens and softens into bog.' },
      { id: 'mirefen', desc: 'Reach Mirefen (bog-folk on stilts); speak with Elder Yssa.' },
      { id: 'hagga', desc: "Cross the black water to Hagga's hut." },
    ],
    choices: [
      { id: 'kind', gain: { standing: { mirefen: 2 }, text: 'Mirefen opens up (Trader Pell\'s friend price)' }, price: { gold: 5, text: 'You stand the bog-folk a pot of stew (-5g)' }, label: 'Treat the bog-folk with respect', impact: 'good',
        karma: { morality: 10 }, deed: 'bogfolk_kind', unlocks: ['SA1', 'SA2'], ending: '',
        note: 'Mirefen opens up — extra lore + a helper.' },
      { id: 'cruel', gain: { gold: 10, text: 'They pay you just to go away (+10g)' }, price: { standing: { mirefen: -3 }, text: 'Doors shut; Pell marks you up' }, label: 'Brush past them, dismissive', impact: 'dark',
        karma: { morality: -10 }, deed: 'bogfolk_cruel', ending: 'T-lean',
        note: 'The bog-folk stonewall you; a harder marsh.' },
    ],
    // Starts AT Yssa on the boardwalk (you walked here: the arrival is the walk itself, not a narration read in front
    // of her). Hagga is a real person across the black water — the hand-off pauses until you reach her.
    dialogue: { start: 'yssa', nodes: {
      yssa: { speaker: 'Elder Yssa', text:
        "Far enough, stranger. *she leans on a staff hung with charms* Outsiders bring the oracles' " +
        "troubles on their boots. The bog-folk are watching you — they always watch. State your " +
        "business, and mind the black water.",
        options: [ { label: '(How do you carry yourself before the wary bog-folk?)', to: 'choice' } ] },
      choice: { speaker: '', text:
        "Damp faces in every doorway, weary and afraid. The whole village is holding its breath, waiting " +
        "to see what kind of outsider you are.",
        options: [
          { label: '(Greet them with respect; ask after their troubles.)', choice: { quest: 'M8', id: 'kind' }, to: 'warm' },
          { label: "(Brush past — you've no patience for bog superstition.)", choice: { quest: 'M8', id: 'cruel' }, to: 'cold' },
        ] },
      warm: { speaker: 'Elder Yssa', text:
        "...Hm. Manners, and no charm-fingers crossed behind your back. That's rarer than you'd think " +
        "out here. Then I'll tell you true: across the black water lives Hagga. The oracles EXILED her " +
        "— and if you've the spine, ask her why. Most never do.",
        options: [ { label: '(Cross to Hagga.)', to: 'hagga' } ] },
      cold: { speaker: 'Elder Yssa', text:
        "*the doorways empty; faces turn away* As you like. The bog remembers rudeness longer than the " +
        "oracles remember mercy. ...Hagga's across the black water. The order cast her out. Go trouble " +
        "her, and leave honest folk be.",
        options: [ { label: '(Cross to Hagga.)', to: 'hagga' } ] },
      hagga: { speaker: 'Hagga', step: 'hagga', text:
        "So. Sela sent you west, and west you came. *sharp eyes, an old grief under them* I saw you once, " +
        "at the festival, the year it burned. I tried to warn them. They walked me out of my own village. Sit, child. " +
        "There's a truth here the oracles would burn me twice over for — but not yet; you'd not believe " +
        "it yet. First, the Sunken Shrine, out in the black water. Bring back what sleeps down there, " +
        "and I'll tell you what your precious Hearthflame really is.",
        options: [ { label: '(Take up the task.)', end: true } ] },
    } },
  },

  // ---------------------------------------------------------------------------
  // M9 — The Sunken Shrine (DUNGEON). Earn the LANTERN (tool_lantern), dark/light
  // puzzle beats, the Drowned Guardian (light strips the shroud, then strike),
  // claim SHARD #1 (shard_1). Tool/shard granted as persistent flags via the
  // dialogue beats; reward also recorded as data on the quest.
  // ---------------------------------------------------------------------------
  {
    id: 'M9', title: 'The Sunken Shrine', region: 'Ashen Marsh', act: 2,
    type: 'dungeon', tone: 'tense', perm: false,
    unlocks: ['M10'],
    reward: { tool: 'lantern', shard: 1, items: ['lantern'], heart: 1 },
    steps: [
      { id: 'enter', desc: 'Enter the dark Sunken Shrine out in the black water.' },
      { id: 'lantern', desc: 'Find + light the LANTERN — it reveals hidden paths and gates.' },
      { id: 'puzzle', desc: 'Use lantern-light to cross the flooded nave + raise the water-stair.' },
      { id: 'boss', desc: 'Drowned Guardian: strip its shroud with light, then strike (dodge lunge, block volley).' },
      { id: 'shard', desc: 'Claim Shard #1.' },
    ],
    choices: [
      { id: 'clear', gain: { text: 'The first shard, the lantern, and a new heart' }, price: { text: 'The first crack in everything you were told' }, label: 'Lantern + defeat the Drowned Guardian -> Shard #1', impact: 'neutral',
        karma: {}, ending: '',
        note: 'The first shard, the lantern tool, and the first crack in the lie.' },
    ],
    // PLAYED, not narrated (2026-12-12): walking into the shrine starts it; each beat is a real place in the
    // two-room dungeon (worldmap DUNGEON_SHRINE / _INNER); the Guardian is the real boss fight, and the shard
    // waits in the still water only once it is down (OverworldScene _startBossFight / _onBossDefeated).
    startOnEnter: 'dgn_shrine',
    boss: { node: 'guardian', enemy: 'drowned_guardian', tool: 'tool_lantern', claim: 'claim',
      banner: 'THE DROWNED GUARDIAN — your lantern strips its shroud, then strike. At half HP it rampages.',
      after: 'The Guardian sinks. Something warm waits in the still water…' },
    dialogue: { start: 'enter', nodes: {
      enter: { speaker: '', step: 'enter', text:
        "Black water to the knee, and a cold that has nothing to do with the water. The acolyte's little " +
        "lantern gutters in the drowned air, and goes out. The dark in here feels like it's listening.",
        options: [ { label: '(Feel your way along the wall.)', to: 'lantern' } ] },
      lantern: { speaker: '', step: 'lantern', site: { area: 'dgn_shrine', tx: 3, ty: 9.4, prompt: 'Search the bones', via: { Marsh: { tx: 36, ty: 23 } } }, text:
        "Your hand finds bones, then cold iron in their grip: an old shuttered shrine-lantern, its keeper " +
        "drowned at his post. You strike it. Light blooms, and the dark peels back off carvings no living " +
        "eye has seen in an age.",
        options: [ { label: '(Take up the Lantern.)', deed: 'tool_lantern', meta: { tool: 'lantern' }, to: 'puzzle' } ] },
      puzzle: { speaker: '', step: 'puzzle', site: { area: 'dgn_shrine', tx: 9, ty: 5.6, prompt: 'Light the drowned sconces', via: { Marsh: { tx: 36, ty: 23 } } }, text:
        "In the lantern-light the sconces show beneath the surface, a row of them along the edge. You light " +
        "them one by one, and with a groan of old stone the black water drains from the stairwell to the east.",
        options: [ { label: '(Go down the water-stair.)', set: 'enter:dgn_shrine_inner>guardian', to: 'guardian' } ] },   // (in play the enter: command moves you + pauses on guardian; `to` keeps the pure dialogue walkable)
      guardian: { speaker: '', step: 'boss', site: { area: 'dgn_shrine_inner', tx: 8, ty: 6.6, prompt: 'Step to the still water', via: { Marsh: { tx: 36, ty: 23 }, dgn_shrine: { tx: 16, ty: 8 } } }, text:
        "The pool erupts. The DROWNED GUARDIAN rises, vast, wound head to foot in a shroud of black water. " +
        "Blades will skid off that shroud. But it flinches from the light.",
        options: [ { label: '(Raise the Lantern.)', to: 'claim' } ] },
      claim: { speaker: '', step: 'shard', site: { area: 'dgn_shrine_inner', tx: 8, ty: 6.6, prompt: 'Reach into the still water', via: { Marsh: { tx: 36, ty: 23 }, dgn_shrine: { tx: 16, ty: 8 } } }, text:
        "Where the Guardian sank, the still water holds a single shard of the Hearthflame, warm, impossibly " +
        "warm, in all that cold. As your fingers close on it, for half a heartbeat you hear something far " +
        "off, and grieving, like a voice.",
        options: [ { label: '(Claim Shard #1.)', deed: 'shard_1', meta: { shard: 1 }, choice: { quest: 'M9', id: 'clear' }, end: true } ] },
    } },
  },

  // ---------------------------------------------------------------------------
  // M10 — Hagga's Truth [PERMANENT DECISION 1]. Hagga reveals the Hearthflame is
  // a living, bound god. Three genuinely-diverging branches that the later game
  // + endings read: BELIEVE (ally + Liberator path) / REPORT (Hagga silenced,
  // Liberator locked, Tyrant lean) / STAY SILENT (both ajar). perm: true.
  // ---------------------------------------------------------------------------
  {
    id: 'M10', title: "Hagga's Truth", region: 'Ashen Marsh', act: 2,
    type: 'main', tone: 'dark/revelation', perm: true,
    unlocks: ['M11'],
    reward: { truth: 'flame_is_a_bound_god' },
    steps: [
      { id: 'return', desc: 'Bring the shard back to Hagga across the black water.' },
      { id: 'truth', desc: "Hear Hagga's truth about the Hearthflame." },
      { id: 'decide', desc: 'PERMANENT: believe Hagga / report her to Sela / stay silent.' },
    ],
    choices: [
      { id: 'believe', gain: { standing: { hagga: 3 }, text: 'Hagga\'s trust, and the truth before anyone else' }, price: { standing: { sela: -2 }, text: 'Sela grows wary of you' }, label: 'BELIEVE Hagga', impact: 'good',
        karma: { purity: 10 }, deed: 'hagga_believed', unlocks: ['L-path'], ending: 'L',
        note: 'You carry the truth early; Hagga becomes your ally; the visionary (Liberator) path opens. Sela grows wary.' },
      { id: 'report', gain: { gold: 25, standing: { sela: 2 }, text: 'The oracle\'s reward for loyalty (+25g)' }, price: { standing: { mirefen: -3 }, text: 'Hagga vanishes. Mirefen never forgives it.' }, label: 'REPORT her to Sela', impact: 'dark',
        karma: { purity: -10 }, deed: 'hagga_reported', locks: ['L-path'], ending: 'T',
        note: "Sela silences Hagga (she vanishes, darkly). The Hagga ally + Liberator path are lost; you become the oracle's favoured tool." },
      { id: 'silent', gain: { text: 'Both roads stay open' }, price: { text: 'Nobody quite trusts you' }, label: 'STAY SILENT', impact: 'neutral',
        karma: {}, deed: 'hagga_silent', ending: '',
        note: 'You keep your own counsel; both paths stay ajar, toward a later forced reckoning.' },
    ],
    dialogue: { start: 'return', nodes: {
      return: { speaker: 'Hagga', text:
        "You went into the black water and came back. Most don't. *she sees the shard, and her sharp " +
        "face goes still* ...And you brought it OUT. Then sit. You've earned the truth, and Flame help " +
        "us both, you're ready to hear it.",
        options: [ { label: '(Sit. Listen.)', to: 'truth' } ] },
      truth: { speaker: 'Hagga', text:
        "That warmth in your hand is no holy fire, child. The Hearthflame is ALIVE — a god, old as the " +
        "first hearth, broken into five shards and BOUND by the oracles, generations gone. It has been " +
        "screaming ever since. The beasts always knew: a hen won't lay beside a living thing in pain. " +
        "That scream is the wind off the mountain. Its dying is the sickness in " +
        "the land. And the oracles have known all along — they lie to keep their order, and they call " +
        "the lie a mercy.",
        options: [ { label: '(...and Sela is one of them.)', to: 'decide' } ] },
      decide: { speaker: 'Hagga', text:
        "Now you know. The question is what you'll DO with it — and whatever you choose, you cannot " +
        "unchoose it. So choose true.",
        options: [
          { label: "I believe you, Hagga. Tell me how to help her.", choice: { quest: 'M10', id: 'believe' }, end: true },
          { label: "This is heresy. Sela has to hear of it.", choice: { quest: 'M10', id: 'report' }, end: true },
          { label: "...I need time. I'll keep this to myself for now.", choice: { quest: 'M10', id: 'silent' }, end: true },
        ] },
    } },
  },

  // (M11's real definition lives in its own region file — the old STUB here was a duplicate id that only lost because it loaded first; verify gate `quest-ids-unique`)
];
