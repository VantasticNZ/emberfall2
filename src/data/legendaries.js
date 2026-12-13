// LEGENDARIES (docs/GEAR-SPEC.md §5): one-of-a-kind items, EARNED, never sold (value 0: no shop buys them either).
// Each comes from a person, for a way of playing the game, and each changes HOW you fight, not just how hard.
// The scene checks `earned` when you talk to the giver; the gift is given once (save.state.systems.legends).
export const LEGENDARIES = [
  { id: 'hodge_masterwork', item: 'hodge_masterwork', giver: 'Hodge', road: 'honest work',
    earned: (c) => (c.counters.anvilGreat || 0) >= 5,
    hint: 'Five great shifts at Hodge\'s anvil.',
    lines: ['*Hodge sets down his hammer, and takes something wrapped in oilcloth from under the bench*',
      '"Five times you\'ve made steel sing at my anvil. Nobody does that by accident."',
      '"I made this for my son. He took up the plough instead." *he pushes it across* "It hits like a mule. Rattles them. Go on."'] },
  { id: 'hen_feather', item: 'hen_feather', giver: 'Ada', road: 'kindness',
    earned: (c) => c.adult && c.deed('chicken_helped') && c.standing('ada') >= 2,
    hint: 'Catch Henrietta gently as a child; come back to Ada grown.',
    missed: (c) => c.adult && !c.deed('chicken_helped'),   // the childhood moment is gone: the rumour says so (Van 2026-12-14: keep it, mark it)
    lines: ['Ada\'s face lights up. "Look at you! All grown, and still the one who caught my Henrietta without a single bruise."',
      '*she presses a long golden feather into your hand* "She moulted it the week you left. She was never quick again, bless her. Maybe you will be."'] },
  { id: 'quiet_knife', item: 'quiet_knife', giver: 'Honest Rolo', road: 'crime',
    earned: (c) => c.adult && ((c.fence.total || 0) >= 5),
    hint: 'Deal with Rolo on five different days.',
    lines: ['*Rolo glances at the stairs, then slides a slim black knife from his boot*',
      '"Five days you\'ve come up those stairs and never once asked my real name. I like that in a person."',
      '"The Quiet Knife. The first cut is the one they never see coming." *a wink* "Never seen it before in my life."'] },
];
