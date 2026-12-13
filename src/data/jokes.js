// THE JOKES LEDGER (docs/CHOICE-WEIGHT-SPEC.md §6; Van 2026-12-13: "make sure all the jokes and tricks and funny
// stuff is still in too"). The game's comic voice is load-bearing: these gags must survive every rewrite. The
// JOKES-PRESENT verify gate fails if a line here is no longer found in its file. ADD new running gags as they land.
export const JOKES = [
  { id: 'phil_name',      file: 'src/data/world.js',                    find: "name: 'Phil McCracken'",          what: 'the merchant\'s name' },
  { id: 'bazy_name',      file: 'src/data/quests/greenhollow.side.js',  find: 'Bazy Lastard',                    what: 'the tavern drunk\'s name (SG1)' },
  { id: 'hen_notice',     file: 'src/data/world.js',                    find: 'answers to nothing',              what: 'the notice board\'s lost hen' },
  { id: 'pem_graffiti',   file: 'src/data/quests/ashenmarsh.side.js',   find: 'PEM WOZ ERE',                     what: 'the cross-world Pem graffiti hunt' },
  { id: 'chicken_spire',  file: 'src/data/quests/spire.js',             find: "to: 'chicken_cameo'",             what: 'the kicked chicken returns at the Spire' },
  { id: 'chicken_end',    file: 'src/data/quests/spire.js',             find: "k.hasDeed('chicken_kicked')",     what: 'the chicken epilogue gag' },
  { id: 'frightened_egg', file: 'src/data/quests/greenhollow.js',       find: 'She lays in sheer fright',        what: 'kick the hen, get an egg (CHOICE-WEIGHT)' },
  { id: 'tam_bear',       file: 'src/data/world.js',                    find: 'Or a bear',                       what: 'Tam on the cave\'s treasure' },
  { id: 'wisp_hums',      file: 'src/data/world.js',                    find: 'Wisp just hums all day',          what: 'Tam on Wisp' },
  { id: 'rotten_egg',     file: 'src/data/world.js',                    find: "rotten egg",                      what: 'Nettle\'s bark' },
  { id: 'mule',           file: 'src/data/quests/greenhollow.side.js',  find: "Buridan's Mule",                  what: 'the philosophy donkey (PH6)' },
  { id: 'mule_solved',    file: 'src/data/quests/greenhollow.side.js',  find: 'Philosophy: solved.',             what: 'the mule\'s gain line' },
  { id: 'bazy_song',      file: 'src/data/quests/greenhollow.side.js',  find: 'Bazy will never, ever let it go', what: 'you sang in public (SG5)' },
  { id: 'pie_blow',       file: 'src/data/items/index.js',              find: 'blow on it',                      what: 'the meat pie (CAM7)' },
  { id: 'poke_kids',      file: 'src/scenes/OverworldScene.js',         find: 'Ow! Quit it!',                    what: 'poking villagers' },
  { id: 'ada_always',     file: 'src/data/quests/greenhollow.js',       find: 'Ada will ALWAYS have seen.',      what: 'the hen\'s owner' },
  { id: 'mike_hunt',      file: 'src/data/quests/sunderedpeaks.side.js', find: 'Mike Hunt',                      what: 'the mine owner\'s name (SP3)' },
  { id: 'barber',         file: 'src/data/quests/tidewreck.side.js',     find: 'The Barber of Saltbreak',        what: 'the barber paradox (PH2)' },
  { id: 'frog',           file: 'src/data/quests/ashenmarsh.side.js',    find: 'Beaten by a frog',               what: 'the Frog of the Fen (SA4)' },
  { id: 'widow_gusset',   file: 'src/data/quests/cameos.js',             find: 'Widow Gusset',                   what: 'the Midnight Raid (EDG1)' },
  { id: 'goose',          file: 'src/data/quests/cameos.js',             find: 'The goose remembers you.',       what: 'farce achieved (EDG1)' },
  { id: 'short_general',  file: 'src/data/quests/cameos.js',             find: '(on a stool)',                   what: 'the Short General (CAM3)' },
  { id: 'boulder_foot',   file: 'src/data/quests/cameos.js',             find: 'Over your foot.',                what: 'the stone that won\'t stay (CAM2)' },
];
