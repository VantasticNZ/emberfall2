// THE LOOK (docs/WARDROBE-SPEC.md §4-§5): the grown hero's skin + haircut, as data. Pure: no imports, no Phaser.
// The barber's cuts are baked by scripts/bake_hair.py into public/art/eliza/cut_<style>_<colour>/ and registered as
// LAZY parts in assets.js (loaded when first worn or previewed, not at boot).

export const CUT_STYLES = ['cowlick', 'parted', 'buzzcut', 'curly_short', 'long', 'bob', 'afro', 'longhawk', 'pixie', 'bedhead', 'messy1'];
export const CUT_COLOURS = ['black', 'dark_brown', 'chestnut', 'ginger', 'blonde', 'platinum', 'gray', 'white'];
export const STYLE_NAMES = { cowlick: 'Cowlick', parted: 'Parted', buzzcut: 'Buzzcut', curly_short: 'Short curls', long: 'Long', bob: 'Bob',
  afro: 'Afro', longhawk: 'Mohawk', pixie: 'Pixie', bedhead: 'Bedhead', messy1: 'Messy', bald: 'Bald' };
export const COLOUR_NAMES = { black: 'black', dark_brown: 'dark brown', chestnut: 'chestnut', ginger: 'ginger', blonde: 'blonde',
  platinum: 'platinum', gray: 'grey', white: 'white' };
export const BARBER_STYLES = [...CUT_STYLES, 'bald'];
export const CUT_PRICE = 15;

// own prefix (cut_), never hair_: hand-written NPC parts already use names like hair_bob_blonde / hair_parted_gray
export const SHIRT_COLOURS = ['blue', 'white', 'gray', 'charcoal', 'brown', 'maroon', 'red', 'orange', 'yellow', 'forest', 'teal', 'purple'];
export const TROUSER_COLOURS = ['black', 'charcoal', 'gray', 'brown', 'walnut', 'tan', 'navy', 'forest'];
export const CLOTH_NAMES = { blue: 'blue', white: 'white', gray: 'grey', charcoal: 'charcoal', brown: 'brown', maroon: 'maroon', red: 'red', orange: 'orange',
  yellow: 'yellow', forest: 'forest green', teal: 'teal', purple: 'purple', black: 'black', walnut: 'walnut', tan: 'tan', navy: 'navy' };
export const GARMENT_PRICE = 10;
// the hero's own garments keep their original parts; every other colour is a baked cloth_* part (scripts/bake_cloth.py)
export const shirtPart = (c) => (c === 'blue' ? 'shirt_blue' : `cloth_shirt_${c}`);
export const trouserPart = (c) => (c === 'black' ? 'pants_black' : `cloth_pants_${c}`);
export const cutPart = (style, colour) => (style === 'bald' ? null : `cut_${style}_${colour}`);

// the default grown look (also the fallback when nothing was picked): the hero.js HERO set
export const DEFAULT_LOOK = Object.freeze({ skin: 'ivory', style: 'cowlick', colour: 'chestnut', shirt: 'blue', trousers: 'black' });

// the child picked at character select -> the adult they grow into (skin + hair colour; the default cut, except a child
// with natural or bob hair keeps the grown version of it). Monster children grow up human (the story says so).
export function lookFromChild(parts = []) {
  const body = parts.find((p) => /^child_body/.test(p)) || '', hair = parts.find((p) => /^child_hair/.test(p)) || '';
  const skin = /monster_blood|_tan/.test(body) ? 'tan' : /monster_mossy|_brown/.test(body) ? 'deep' : 'ivory';
  const H = { child_hair_auburn: ['cowlick', 'chestnut'], child_hair_black: ['cowlick', 'black'], child_hair_blond: ['cowlick', 'blonde'],
    child_hair_ginger: ['cowlick', 'ginger'], child_hair_natural: ['curly_short', 'chestnut'], child_hair_bob: ['bob', 'blonde'] }[hair];
  // Van 2026-12-14 "doesn't look the same as the character you choose": the grown-up wears what the child wore, matched
  // by eye against the sheets: the label's hair ('Chestnut crop' = chestnut curls, not a dark afro), the shirt colour
  // (rust = the brown shirt; green = forest, the only green), and the brown trousers every child outfit has.
  const shirt = /_green$/.test(body) ? 'forest' : /_rust$/.test(body) ? 'brown' : 'blue';
  return { skin, style: H ? H[0] : DEFAULT_LOOK.style, colour: H ? H[1] : DEFAULT_LOOK.colour, shirt, trousers: 'brown' };
}

// the full adult parts list for a look (hair omitted when bald)
export function adultParts(look = DEFAULT_LOOK) {
  const L = { ...DEFAULT_LOOK, ...look }, h = cutPart(L.style, L.colour);
  return [`body_${L.skin}`, `head_${L.skin}`, 'brows_chestnut', ...(h ? [h] : []), shirtPart(L.shirt), trouserPart(L.trousers), 'shoes_brown'];
}

// THE STYLISTS (WARDROBE-SPEC §5 + slice 2): one chair UI, driven by this data. Two rows: up/down cycles rows[0], left/right
// rows[1]. priceOf(pick, was) is the bill; done() is the stylist's parting line; noticed tags what the next person remarks on.
export const STYLISTS = {
  barber: {
    unit: `${CUT_PRICE}g a cut`, noticed: 'cut',
    rows: [{ key: 'style', label: 'Style', opts: BARBER_STYLES, name: (v) => STYLE_NAMES[v] },
           { key: 'colour', label: 'Colour', opts: CUT_COLOURS, name: (v) => COLOUR_NAMES[v], hidden: (p) => p.style === 'bald' }],
    priceOf: (p, was) => (p.style === 'bald' || (p.style === was.style && p.colour === was.colour) ? 0 : CUT_PRICE),   // bald + a trim are free
    freeLine: (p) => (p.style === 'bald' ? 'Bald: free. "Nothing to cut, nothing to charge. I\'m an honest man."' : 'A trim: free.'),
    done: (p, changed) => (!changed ? '"Tidied up. On the house."' : p.style === 'bald' ? '"Smooth as an egg. Mind the sun."'
      : `"${STYLE_NAMES[p.style]}, ${COLOUR_NAMES[p.colour]}. You look like a new person. Possibly a better one."`),
  },
  tailor: {
    unit: `${GARMENT_PRICE}g a garment`, noticed: 'clothes',
    rows: [{ key: 'shirt', label: 'Shirt', opts: SHIRT_COLOURS, name: (v) => CLOTH_NAMES[v] },
           { key: 'trousers', label: 'Trousers', opts: TROUSER_COLOURS, name: (v) => CLOTH_NAMES[v] }],
    priceOf: (p, was) => (p.shirt !== was.shirt ? GARMENT_PRICE : 0) + (p.trousers !== was.trousers ? GARMENT_PRICE : 0),
    freeLine: () => 'As you are: free.',
    done: (p, changed) => (!changed ? '"A pressing, then. No charge."'
      : `"${CLOTH_NAMES[p.shirt]} and ${CLOTH_NAMES[p.trousers]}. Stand up straight and nobody will know you sleep in a barn."`),
  },
};
