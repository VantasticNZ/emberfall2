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
export const cutPart = (style, colour) => (style === 'bald' ? null : `cut_${style}_${colour}`);

// the default grown look (also the fallback when nothing was picked): the hero.js HERO set
export const DEFAULT_LOOK = Object.freeze({ skin: 'ivory', style: 'cowlick', colour: 'chestnut' });

// the child picked at character select -> the adult they grow into (skin + hair colour; the default cut, except a child
// with natural or bob hair keeps the grown version of it). Monster children grow up human (the story says so).
export function lookFromChild(parts = []) {
  const body = parts.find((p) => /^child_body/.test(p)) || '', hair = parts.find((p) => /^child_hair/.test(p)) || '';
  const skin = /monster_blood|_tan/.test(body) ? 'tan' : /monster_mossy|_brown/.test(body) ? 'deep' : 'ivory';
  const H = { child_hair_auburn: ['cowlick', 'chestnut'], child_hair_black: ['cowlick', 'black'], child_hair_blond: ['cowlick', 'blonde'],
    child_hair_ginger: ['cowlick', 'ginger'], child_hair_natural: ['afro', 'dark_brown'], child_hair_bob: ['bob', 'blonde'] }[hair];
  return { skin, style: H ? H[0] : DEFAULT_LOOK.style, colour: H ? H[1] : DEFAULT_LOOK.colour };
}

// the full adult parts list for a look (hair omitted when bald)
export function adultParts(look = DEFAULT_LOOK) {
  const L = { ...DEFAULT_LOOK, ...look }, h = cutPart(L.style, L.colour);
  return [`body_${L.skin}`, `head_${L.skin}`, 'brows_chestnut', ...(h ? [h] : []), 'shirt_blue', 'pants_black', 'shoes_brown'];
}
