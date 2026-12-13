// =============================================================================
// GREENHOLLOW SLICE ARC — GH1–GH4 (THE-SLICE step 4; SPEC-QUESTS-M1-4.md +
// LORE-CANON.md, Van-approved). The four PLAYABLE vertical-slice quests, as DATA
// on the QuestEngine. SEPARATE ids from the childhood M1–M6 spine (Decision A:
// the M-spine is untouched). Deeds reuse the canonical SSOT (forced_entry,
// entered_uninvited, comforted_child, cave_lore) + the 9 new GH-arc deeds.
//
// Tone (LORE-CANON §6): warm village life over slow dread; humour in the PEOPLE,
// weight in the WORLD; light NZ accent (not costume). Dialogue runs through the
// data-driven Dialogue system; a terminal `choice:{quest,id}` fires the fork
// (karma+deed+unlocks, exactly once) via the engine.
// =============================================================================

export const GREENHOLLOW_SLICE = [
  // ---------------------------------------------------------------------------
  // GH1 — Cold Hearth (the fetch loop + the first moral fork). Mara's kept flame
  // went out in the night; fetch fuel — but one load, two cold hearths.
  // ---------------------------------------------------------------------------
  {
    id: 'GH1', title: 'Cold Hearth', region: 'Greenhollow', act: 2,
    requires: { deeds: ['time_skip'] },   // ADULT-only (sys 5): the slice arc opens after the childhood time-skip
    type: 'main', tone: 'wholesome', perm: true,
    unlocks: ['GH2'],
    reward: { gold: 8 },
    steps: [
      { id: 'hear', desc: "Mara's hearth went out — fetch her some fuel." },
      { id: 'fetch', desc: 'Find fuel — the store\'s empty; try Hodge or the brook.' },
      { id: 'fork', desc: 'Take the coal back to Mara — across the green.' },
      { id: 'relight', desc: 'Re-light the hearth.' },
    ],
    choices: [
      { id: 'share', gain: { standing: { greenhollow: 1, maren: 2 }, text: 'Maren\'s family will never forget it' }, price: { gold: 4, text: 'You give away wood you could have sold (-4g)' }, label: 'Give the fuel to the shivering family', impact: 'good',
        karma: { morality: 10, purity: 10 }, deed: 'hearth_shared',
        note: 'You re-light Mara\'s cold-handed later; the family never forgets (they\'re Maren\'s — GH2).' },
      { id: 'job', gain: { gold: 2, text: 'A bonus for doing exactly what was asked (+2g)' }, price: { text: 'The family stays cold. They remember that too.' }, label: 'Keep it for the job you were asked', impact: 'neutral',
        karma: {}, deed: 'hearth_hoarded',
        note: 'You did what was asked. The family stays cold; they remember that too.' },
      { id: 'take', gain: { gold: 6, text: 'You sell the family\'s wood at the forge (+6g)' }, price: { standing: { greenhollow: -2 }, text: 'The green goes quiet when you pass (village prices up)' }, label: "Take the family's last kindling as well", impact: 'dark',
        karma: { morality: -15, purity: -10 }, deed: 'hearth_hoarded',
        note: 'A cold thing to do in a warm village. The green goes quiet when you pass.' },
    ],
    dialogue: { start: 'hear', nodes: {
      hear: { speaker: 'Mara', text:
        "Oh, love — my hearth's gone clean out in the night. First time in years. A cold hearth, in " +
        "THIS village! Be a dear and fetch me a bit of fuel before the whole place starts talking?",
        options: [ { label: "Course, Mara. Where from?", to: 'where' } ] },
      where: { speaker: 'Mara', text:
        "Store's cleaned out, McCracken says — try Hodge, he keeps good coal for the forge, or there's " +
        "deadfall down the brook if you've the legs. Go on, you're a good one.",
        options: [ { label: '(Go and fetch the fuel.)', to: 'hodge' } ] },
      hodge: { speaker: 'Hodge', text:
        "*the smith eyes the empty coal-scuttle you're holding* ...For Mara's hearth? Aye, take a load. " +
        "Costs me an hour at the anvil, but a cold hearth's a cold hearth. Go on with you.",
        options: [ { label: '(Take the coal and head back.)', to: 'fork' } ] },
      // THE FORK — on the way back, a family on the green has a dead grate too. Wren HOSTS it (she is placed
      // by the cold firepit on the green), so the conversation pauses at the forge until you walk past her.
      fork: { speaker: 'Wren', text:
        "*a woman hunched by a dead grate, a small one under her shawl, breath smoking* ...Is that coal? " +
        "Just one lump. One. The little one's not stopped shaking since dawn. *your one load of coal, and " +
        "Mara waiting*",
        options: [
          { label: "Here — take it. You need it more than a baker's oven.", choice: { quest: 'GH1', id: 'share' }, to: 'out_share' },
          { label: '(Hurry past — Mara asked first.)', choice: { quest: 'GH1', id: 'job' }, to: 'out_job' },
          { label: "(Take their kindling too — waste not.)", choice: { quest: 'GH1', id: 'take' }, to: 'out_take' },
        ] },
      out_share: { speaker: '', text:
        "The little one's hands close round the coal like it's gold. \"...Bless you,\" the parent " +
        "manages. You'll re-light Mara's with brook-deadfall and cold fingers — and you'll not regret it. " +
        "Good as gold, you.",
        options: [ { label: '(Head back to Mara.)', to: 'relit' } ] },
      out_job: { speaker: '', text:
        "You keep walking. A job's a job. Behind you the grate stays dark, and you feel the family's " +
        "eyes the whole way to Mara's door.",
        options: [ { label: '(Re-light Mara\'s hearth.)', to: 'relit' } ] },
      out_take: { speaker: '', text:
        "You scoop up their last sticks of kindling on top of your load. The parent says nothing. The " +
        "child watches you go. The green is very quiet behind you.",
        options: [ { label: '(Re-light Mara\'s hearth.)', to: 'relit' } ] },
      // Mara closes it AT HER HEARTH (she hosts this node: the conversation pauses until you're back with her)
      relit: { speaker: 'Mara', text:
        "*the kindling catches; warmth creeps back into the room* There — oh, that's better. I heard about " +
        "the green, you know. Village talks faster than fire spreads. *she squeezes your hand* Thank you, love.",
        options: [ { label: '(Warm your hands a moment.)', end: true } ] },
    } },
  },

  // ---------------------------------------------------------------------------
  // GH2 — Nobody Answered (multi-route objective + a soft illness). Old Maren
  // hasn't answered in two days; the kids are scared. Get in (KEY or BREAK —
  // reuses the door-system deeds), find her ill, fetch the marsh-fringe remedy.
  // ---------------------------------------------------------------------------
  {
    id: 'GH2', title: 'Nobody Answered', region: 'Greenhollow', act: 2,
    type: 'main', tone: 'warm-worried', perm: true,
    unlocks: ['GH3'],
    reward: { gold: 6, item: 'minor_potion' },
    steps: [
      { id: 'worry', desc: "Tam says Maren hasn't answered in two days. Check on her." },
      { id: 'enter', desc: "Get into Maren's — find a key, or force the door." },
      { id: 'find', desc: 'Maren is gravely ill. Ask Edda what she needs.' },
      { id: 'remedy', desc: 'Fetch fenwort from the marsh fringe; bring it to Edda.' },
      { id: 'cure', desc: 'Give Maren the draught.' },
    ],
    choices: [
      { id: 'gentle', gain: { standing: { maren: 1 }, text: 'The door stays whole, and so does her trust' }, price: { text: 'Slow: knock, wait, knock again' }, label: 'Use the spare key Pip knows about', impact: 'good',
        karma: { purity: 5 },
        note: 'A kind welfare entry — the door stays whole.' },
      { id: 'break', gain: { gold: 2, text: 'In at once, and a coin off the sill on the way (+2g)' }, price: { standing: { greenhollow: -1, maren: -1 }, text: 'A smashed door. The village notes it.' }, label: 'Break the door down', impact: 'dark',
        karma: { morality: -8, purity: -6 }, deed: 'forced_entry',
        note: "You smashed a sick woman's door — the village notes it; the joiner comes to mend it (remembered in GH4)." },
      { id: 'comfort', gain: { standing: { greenhollow: 1 }, text: 'The kids never forget who knelt down' }, price: { text: 'Precious minutes, while she lies sick' }, label: 'Kneel and comfort the frightened kids', impact: 'good',
        karma: { morality: 10 }, deed: 'comforted_child',
        note: 'A small kindness in a scary hour — the kids never forget who knelt down.' },
      { id: 'healed', gain: { standing: { maren: 2 }, text: 'Maren lives, and knows who brought the cure' }, price: { text: 'The cure you carried, gone' }, label: 'Maren takes the draught and recovers', impact: 'good',
        karma: {}, deed: 'maren_healed',
        note: 'The cure works (soft per Decision F — she always pulls through in the slice).' },
    ],
    dialogue: { start: 'worry', nodes: {
      worry: { speaker: 'Tam', text:
        "She always answers. ALWAYS. Maren's not opened her door in two days and her chimney's been " +
        "stone cold since Tuesday. Wren's little one is sat on Gran's step and won't budge. ...Will you look? Please?",
        options: [ { label: "Course I will.", to: 'greet_react' } ] },
      // reactive: Pip (Maren's household = the GH1 family, waiting on Gran's step) remembers the hearth choice.
      // Pip HOSTS these: the conversation pauses at Tam until you reach Maren's door.
      greet_react: { route: [
        { when: (c) => c.karma.hasDeed('hearth_shared'), to: 'greet_warm' },
        { when: (c) => c.karma.hasDeed('hearth_hoarded'), to: 'greet_cool' },
        { to: 'door' } ] },
      greet_warm: { speaker: 'Pip', text:
        "*sniffling* You're the one who gave us the coal on the green! Gran said you'd come. She SAID.",
        options: [ { label: '(Go to Maren\'s door.)', to: 'door' } ] },
      greet_cool: { speaker: 'Pip', text:
        "*won't quite look at you* ...Mum said you walked past us in the cold once. But there's no one " +
        "else. Will you still help Gran?",
        options: [ { label: '(Go to Maren\'s door.)', to: 'door' } ] },
      door: { speaker: '', text:
        "Maren's door is shut fast, the curtains drawn. You knock — once, twice. Nothing but the wind. " +
        "Pip huddles behind you, breath held.",
        options: [
          { label: "(Pip knows where Gran hides the spare key — fetch it.)", choice: { quest: 'GH2', id: 'gentle' }, set: 'qdoor:gh_home2:key', to: 'inside' },
          { label: '(Put your shoulder to it — BREAK it down.)', choice: { quest: 'GH2', id: 'break' }, set: 'qdoor:gh_home2:break', to: 'inside_break' },
        ] },
      inside_break: { speaker: '', text:
        "The frame splinters and the door bangs open. Pip flinches hard at the crack of it. (Someone " +
        "will have to mend that — and the village will hear how it got broke.)",
        options: [ { label: '(Step inside.)', to: 'inside' } ] },   // Maren is abed INSIDE: this pauses, the door breaks, you walk in
      inside: { speaker: 'Maren', text:
        "*a thin, fevered voice from the cot* ...Who's there? ...Is that the little ones? I couldn't get " +
        "to the door, lamb, I'm so sorry, I couldn't get up... *she's burning up*",
        options: [
          { label: '(Kneel and steady the frightened little one first.)', choice: { quest: 'GH2', id: 'comfort' }, to: 'edda' },
          { label: '(Straight to it — what does she need?)', to: 'edda' },
        ] },
      edda: { speaker: 'Old Edda', here: true, text:   // she hurries over from her herb patch
        "*the herb-wife's already shouldering in* Fever's got deep in her. Fenwort — only thing for it. " +
        "Grows at the marsh's EDGE, mind, just the fringe; you don't go IN that bog. Quick now, while " +
        "she's still got fight in her.",
        options: [ { label: '(Go to the marsh fringe for fenwort.)', to: 'fetch' } ] },
      // a real errand: the fenwort grows just past the west trailhead, where the marsh comes into view (a SITE:
      // the conversation pauses until you walk there and pick it; then Edda, back at Maren's, picks it up)
      fetch: { speaker: '', site: { tx: -4, ty: 18, prompt: 'Pick fenwort', prop: 'site_fenwort', draw: 'fenwort', scale: 1.4 }, step: 'remedy', text:
        "Past the trailhead the west path dips into the wood and the air turns damp, smelling of the bog " +
        "further on. Where the ground goes soft at the path's edge: pale fenwort. You pick a good handful.",
        options: [ { label: '(Run it back to Edda.)', to: 'brew' } ] },
      brew: { speaker: 'Old Edda', step: 'remedy', text:
        "Good. Good — and you kept your boots out of the bog, sensible. *she crushes the fenwort into a " +
        "steaming cup* Here. Get this into her, sip by sip. ...There's a girl, Maren. There's a girl.",
        options: [ { label: '(Give Maren the draught.)', to: 'cure' } ] },
      cure: { speaker: 'Maren', step: 'cure', text:
        "*colour creeping back, breath easing* ...Oh. Oh, that's better. That's much better. *her eyes " +
        "find you* ...Was that you at my door, love? The little ones said you'd come. ...Bless you. " +
        "However you got in — bless you.",
        options: [ { label: '(Leave her to rest. Pip can breathe again.)', choice: { quest: 'GH2', id: 'healed' }, end: true } ] },
    } },
  },

  // ---------------------------------------------------------------------------
  // GH3 — Teeth in the Orchard (the cut ability + FIRST COMBAT + a lore hook).
  // The billhook GRANTS the cut flag (tool_billhook); the den is the slice's
  // first fight (the live spawned encounter lands with THE-SLICE step 5, which
  // this quest scaffolds); the sealed letter seeds the Marsh thread.
  // ---------------------------------------------------------------------------
  {
    id: 'GH3', title: 'Teeth in the Orchard', region: 'Greenhollow', act: 2,
    type: 'main', tone: 'warm-then-danger', perm: true,
    worldDriven: true,   // ROADMAP 0.1: the den fight splits the dialogue (enter the arena → fight → re-opened fork)
                         // so GH3 must NOT auto-complete on the billhook dialogue close — it completes via `complete:GH3` after the post-fight fork.
    unlocks: ['GH4'],
    reward: { gold: 12 },
    steps: [
      { id: 'report', desc: "Something's denned in the orchard's bramble-choked back rows." },
      { id: 'cut', desc: 'Cut through the bramble-choke behind the orchard and find the den.' },
      { id: 'den', desc: 'Clear the den.' },
      { id: 'letter', desc: 'Search the den.' },
      { id: 'reportback', desc: "Tell Bracken the orchard's safe." },
    ],
    choices: [
      { id: 'mercy', gain: { item: 'apple', qty: 2, text: 'The farmer, moved, gives you two apples' }, price: { text: 'The den may come back one day' }, label: 'Spare the litter cowering at the back', impact: 'good',
        karma: { morality: 10 }, deed: 'mercy_shown',
        note: 'You drive the den off but spare the young — a kindness even to teeth.' },
      { id: 'cull', gain: { gold: 4, text: 'A pelt bounty from Bram (+4g)' }, price: { text: 'The young too. You don\'t sleep well.' }, label: 'Put every last one of them down', impact: 'neutral',
        karma: {}, deed: 'orchard_cleared',
        note: 'The orchard is safe. Thorough work.' },
      { id: 'letter_keep', gain: { text: 'A sealed letter, addressed west: a thread to pull' }, price: { text: 'You keep someone else\'s post' }, label: 'Pocket the sealed letter', impact: 'neutral',
        karma: {}, deed: 'orchard_letter',
        note: "A water-stained letter, sealed with a mark you don't know — addressed west. (Marsh thread.)" },
    ],
    dialogue: { start: 'report', nodes: {
      report: { speaker: 'Bracken', text:
        "Forty years I've kept this orchard and I've never— *teeth*, in the BARK. Ewes won't go near " +
        "the back rows, and they're thorn-choked solid; I can't get a billhook's swing in there without " +
        "losing a hand. ...But a young pair of hands, now.",
        options: [ { label: "Give me the billhook. I'll go in.", to: 'billhook' } ] },
      billhook: { speaker: 'Bracken', text:
        "*hefts a worn billhook off the wall and presses it on you* Mind the edge — she clears bramble " +
        "AND worse. Cut your way to the den. And... come back, eh? I've buried better than you for less.",
        options: [ { label: '(Take the billhook and cut into the brambles.)', deed: 'tool_billhook', to: 'cut' } ] },
      // a real place: the den mouth sits in the back rows behind a SOLID bramble-choke you cut with the swing
      // (world.js props). The conversation pauses here until you've cut through and reached it.
      cut: { speaker: '', site: { tx: 22.5, ty: 37.7, prompt: 'Crawl into the den', prop: 'site_den', draw: 'den' }, step: 'cut', text:
        "Past the last of the thorns: a hollow of torn earth and bone under the roots, and low in the dark, " +
        "the gleam of small eyes. Several of them. They come at you.",
        // FIRST COMBAT (THE-SLICE step 5 / ROADMAP 0.1) — the LIVE fight: enter the orchard-den arena. On clearing
        // the orchard-teeth, the scene re-opens this quest at the 'den' fork below (the mercy/cull moral beat).
        options: [ { label: '(Crawl in and FIGHT.)', set: 'enter:gh_orchard_den', end: true } ] },
      // POST-FIGHT — re-opened by the scene once the den is cleared (the live fight has just resolved).
      den: { speaker: '', text:
        "The last of the orchard-teeth breaks and scatters into the dark — until only a litter of pups is " +
        "left, cornered and shaking at the back of the den. Steel, or mercy?",
        options: [
          { label: '(Let the pups go — they\'re no threat now.)', choice: { quest: 'GH3', id: 'mercy' }, to: 'letter' },
          { label: '(Finish it. All of them.)', choice: { quest: 'GH3', id: 'cull' }, to: 'letter' },
        ] },
      letter: { speaker: '', text:
        "Half-buried in the den's leaf-litter: a traveller's satchel, long abandoned. Inside, wrapped in " +
        "oilcloth, a LETTER — water-stained, still sealed, the wax pressed with a mark you've never seen. " +
        "On the front, in a careful hand: a name, and one word — WEST.",
        options: [
          { label: '(Pocket the sealed letter.)', choice: { quest: 'GH3', id: 'letter_keep' }, to: 'climbout' },
          { label: "(Take it to give to Bracken.)", to: 'climbout' },
        ] },
      // you climb out, and BRACKEN hears it from you at his orchard (enter:back>node leaves the conversation paused
      // on his node: the tracker says 'Talk to Bracken')
      climbout: { speaker: '', text:
        "You climb back out of the den into the clean orchard light.",
        options: [ { label: '(Climb out.)', set: 'enter:back>reportback' } ] },
      reportback: { route: [
        { when: (c) => c.karma.hasDeed('orchard_letter'), to: 'rb_kept' },
        { to: 'rb_gave' } ] },
      rb_kept: { speaker: 'Bracken', step: 'reportback', text:
        "*he's at the orchard's edge before you're through the last row* You're back. Whole! ...Quiet? Truly " +
        "quiet back there? *lets out what sounds like forty years of breath* Then the orchard's mine again. Thank you.",
        options: [ { label: "(It's done.)", set: 'complete:GH3', end: true } ] },
      rb_gave: { speaker: 'Bracken', step: 'reportback', text:
        "You're back. Whole! ...And what's this? *turns the sealed letter over, frowns at the one word on the " +
        "front* WEST. ...I'll see it reaches the chapel; the Acolyte reads old marks. The back rows are quiet. Thank you.",
        options: [ { label: "(It's done.)", set: 'complete:GH3', end: true } ] },
    } },
  },

  // ---------------------------------------------------------------------------
  // GH4 — The Boarded Cave (the lore payoff + moral fork #2 + the property
  // unlock). With the village steadied (GH1–GH3), the acolyte relents; below
  // lies the DEAD EMBER-SHRINE (LORE-CANON §4). Fire-responds-to-purity: the
  // carving reads your heart (route on purity). Completing it makes you
  // Greenhollow's own — the house becomes buyable (greenhollow_house gates on
  // the cave_lore deed). Boards gated on GH1–GH3 (Decision E).
  // ---------------------------------------------------------------------------
  {
    id: 'GH4', title: 'The Boarded Cave', region: 'Greenhollow', act: 2,
    type: 'main', tone: 'mystery/weight', perm: true,
    requires: { quests: ['GH1', 'GH2', 'GH3'] },
    reward: { item: 'wooden_toy' },   // a rubbing of the weeping-flame carving (a keepsake; reuses the toy slot)
    steps: [
      { id: 'earn', desc: "You've earned the right to open the boarded cave." },
      { id: 'descend', desc: 'Open the cave and go down.' },
      { id: 'shrine', desc: 'Something is down here. Look.' },
      { id: 'fork', desc: 'Decide what to do with what you found.' },
      { id: 'home', desc: 'Return to Greenhollow.' },
    ],
    choices: [
      { id: 'tell', gain: { standing: { greenhollow: 1 }, text: 'The truth, shared' }, price: { text: 'The acolyte is shaken; the warmth thins' }, label: 'Tell the acolyte the shrine grieves', impact: 'good',
        karma: { purity: 10 }, deed: 'shrine_told',
        note: 'The honest path. It unsettles the warmth — the acolyte is shaken — but the truth is shared.' },
      { id: 'keep', gain: { text: 'The village\'s oldest secret, yours alone' }, price: { text: 'A quietly heavier road' }, label: 'Keep it to yourself — protect the warmth', impact: 'neutral',
        karma: {}, deed: 'shrine_kept',
        note: "You carry the village's oldest secret alone. A quietly heavier road." },
      { id: 'desecrate', gain: { gold: 15, text: 'Shrine offerings: 15g' }, price: { standing: { greenhollow: -2 }, text: 'The cold reads you, and weeps darker' }, label: 'Pry the carving loose and take it', impact: 'dark',
        karma: { morality: -10, purity: -15 }, deed: 'shrine_looted',
        note: 'You loot a grieving shrine. The cold reads you, and weeps darker. A corrupt seed.' },
    ],
    dialogue: { start: 'earn', nodes: {
      // REACTIVE OPENING — the acolyte names Bracken's LETTER if you earned it (GH3 mercy path: orchard_letter),
      // otherwise the plain earned-it line. Both hand over the lantern and lead down. (WS3 — the logged gap.)
      earn: { route: [
        { when: (c) => c.karma.hasDeed('orchard_letter'), to: 'earn_letter' },
        { to: 'earn_plain' } ] },
      earn_letter: { speaker: 'Acolyte', text:
        "The boards stay up. Tradition. ...But old Bracken sent word ahead — a LETTER, sealed, no less. " +
        "Says you showed the orchard mercy when the billhook was the easy answer. *turns it over, then sets it down* " +
        "A village remembers a steady hand. If anyone's earned a look beneath the chapel, it's you. " +
        "*unhooks a lantern, hands it over, won't follow* The Flame keep you. ...You may wish it had.",
        options: [ { label: '(Take the lantern.)', to: 'descend' } ] },
      earn_plain: { speaker: 'Acolyte', text:
        "The boards stay up. Tradition. ...But you've mended this village's hearth, its sick, its orchard. " +
        "If anyone's earned a look beneath it, it's you. *unhooks a lantern, hands it over, won't follow* " +
        "The Flame keep you. ...You may wish it had.",
        options: [ { label: '(Take the lantern.)', to: 'descend' } ] },
      // PHYSICAL (BUILD-RULES I13): the boards are at the real cave-mouth (north meadow); the shrine is a real thing
      // two floors down. The walk-up at the mouth is intercepted (_checkDoorWalk) to play this beat.
      descend: { speaker: '', step: 'descend', site: { tx: 37, ty: 5, prompt: 'Pry the boards' }, text:
        "The plank that's hung loose since you were small gives easy, and the rest come away after it. " +
        "Cold air climbs to meet you, far too still. The lantern makes a small warm room of the dark.",
        options: [ { label: '(Go down.)', set: 'enter:cave_f1>shrine', end: true } ] },
      shrine: { speaker: '', step: 'shrine',
        site: { area: 'cave_f2', tx: 4, ty: 3.4, prompt: 'Raise the lantern', draw: 'shrine', prop: 'site_shrine',
          via: { Greenhollow: { tx: 37, ty: 4 }, cave_f1: { tx: 11, ty: 2 } } }, text:
        "Down, and down, beneath the chapel's quiet hum — into a chamber no festival ever reached. A carved " +
        "stone stands at the edge of the light, two dead candles at its foot.",
        options: [ { label: '(Raise the lantern.)', to: 'shrine_read' } ] },
      // FIRE-RESPONDS-TO-PURITY — the dead shrine reads your heart (LORE-CANON §5).
      shrine_read: { route: [
        { when: (c) => c.karma.get('purity') >= 20, to: 'shrine_pure' },
        { when: (c) => c.karma.get('purity') <= -20, to: 'shrine_corrupt' },
        { to: 'shrine_cold' } ] },
      shrine_pure: { speaker: '', text:
        "An old ember-shrine — a seat of binding, long dead. Scratched deep into cold stone: a flame, " +
        "WEEPING, tears running down the rock. As you near, the dead carving catches the lantern and " +
        "glows faint and gold, the way a warm hand is met — as if it knows your heart, and is glad of it.",
        options: [ { label: '(Take it in.)', to: 'fork' } ] },
      shrine_corrupt: { speaker: '', text:
        "An old ember-shrine — a seat of binding, long dead. A flame is scratched deep into the cold " +
        "stone: WEEPING. As you near, the carving's tears seem to run darker, the cold pressing close " +
        "and unwelcoming — as if it reads what's in you, and recoils.",
        options: [ { label: '(Take it in.)', to: 'fork' } ] },
      shrine_cold: { speaker: '', text:
        "An old ember-shrine — a seat of binding, long dead. Scratched deep into the cold stone: a flame, " +
        "WEEPING, tears running down the rock. Far above, the chapel's ward hums on, keeping this asleep. " +
        "You don't have all of it. You have enough to know the warm story isn't the whole story.",
        options: [ { label: '(Decide what to do.)', to: 'fork' } ] },
      // cave_lore fires on the way INTO the fork (you SAW it — every path); then the moral fork.
      fork: { speaker: '', text:
        "A flame that grieves, sealed beneath a village that sings to fire every festival. What do you " +
        "do with a thing like that?",
        options: [
          { label: 'Tell the acolyte — the village deserves the truth.', deed: 'cave_lore', choice: { quest: 'GH4', id: 'tell' }, to: 'out_tell' },
          { label: '(Say nothing. Some warmth is worth protecting.)', deed: 'cave_lore', choice: { quest: 'GH4', id: 'keep' }, to: 'out_keep' },
          { label: '(Pry the weeping carving loose and pocket it.)', deed: 'cave_lore', choice: { quest: 'GH4', id: 'desecrate' }, to: 'out_loot' },
        ] },
      out_tell: { speaker: 'Acolyte', step: 'home', text:
        "*goes very still as you tell it* ...Weeping. The Flame, weeping. *a long silence* ...I tend a " +
        "ward I was never told the meaning of. I'll keep tending it. But I'll never hear the festival " +
        "songs the same way again. ...Thank you. I think.",
        options: [ { label: '(Leave her to it.)', to: 'home' } ] },
      out_keep: { speaker: '', text:
        "You climb back into the warm noise of the village and you say nothing. The kids wave; Mara calls " +
        "you for bread; the festival bunting's already going up. You smile, and you let them have it — " +
        "the whole warm lie of it — and you carry the cold part alone.",
        options: [ { label: '(Carry it.)', to: 'home' } ] },
      out_loot: { speaker: '', text:
        "The carving comes away from the stone with a sound like a held breath let go. The cold deepens, " +
        "and for just a moment the weeping seems to run faster down the bare rock you've left behind. You " +
        "pocket your prize and climb toward the warmth you've taken something from.",
        options: [ { label: '(Leave the shrine bared.)', to: 'home' } ] },
      home: { speaker: '', text:
        "Greenhollow is whole again — hearth lit, the sick well, the orchard quiet — and the village knows " +
        "your face now as one of its own. You've a place here, if you want it: there are houses for sale, " +
        "and Greenhollow would be glad to call you neighbour.",
        options: [ { label: '(You belong here now.)', end: true } ] },
    } },
  },
];
