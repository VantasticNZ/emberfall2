// =============================================================================
// ECHOES of theft and rent (docs/ECHOES-SPEC.md slice 2). Pure: given the saved ledgers, what a person says first.
// THEFT is per owner (systems.stolen[name] = { gold, seen, offered, n?, told? } and systems.amends[name] = { said? });
// RENT is what you charge NOW (systems.homes[k] = { mode:'rent', rent:'low'|'fair'|'gouge' }).
// =============================================================================

export const THEFT_LINES = Object.freeze({
  cold: [
    '"I\'ve not forgotten my chest. Nor will I."',
    '"You. I keep my lid locked now, thanks to you."',
    '"Say what you came to say. Then go."',
  ],
  unseen: (gold) => [`"Someone's been at my chest. ${gold} gold, gone. If you hear anything, you'll tell me, won't you?"`],
  amends: ['"Still can\'t believe you brought that back. Not many would."'],
});
export const LANDLORD_LINES = Object.freeze({
  low: [
    '"Your tenant speaks well of you. Low rent and no fuss. Rare, that."',
    '"Heard you keep the rent kind on that place. Good of you."',
  ],
  gouge: [
    '"Saw your tenant in the tavern, counting coppers. Steep, that rent of yours."',
    '"Folk say you squeeze that house of yours dry. Folk talk."',
  ],
});

const pick = (arr, name, k = 0) => { let h = 0; for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[(h + k) % arr.length]; };

/** What someone you stole from says first, or null. MUTATES the ledger entry's counters (the caller saves).
 *  name = the speaker; stolen = systems.stolen; amends = systems.amends; over = the NPC's own theftLines (optional). */
export function theftEcho(name, stolen, amends, over = null) {
  const e = stolen && stolen[name];
  if (e && e.gold > 0 && e.offered) {
    if (e.seen) {                                    // they asked; you kept it: cold on the next talk, then every third
      const n = e.n = (e.n || 0) + 1;
      if ((n - 1) % 3 !== 0) return null;
      const pool = (over && over.cold) || THEFT_LINES.cold;
      return [pick([].concat(pool), name, (n - 1) / 3)];
    }
    if (!e.told) { e.told = true; return over && over.unseen ? [].concat(over.unseen) : THEFT_LINES.unseen(e.gold); }   // they never knew: once
    return null;
  }
  const a = amends && amends[name];
  if (a && !a.said) { a.said = true; return over && over.amends ? [].concat(over.amends) : [...THEFT_LINES.amends]; }
  return null;
}

/** The rent you charge NOW in this town: 'low' | 'gouge' | null (fair, none, or mixed fair). Gouge anywhere wins. */
export function landlordMood(homes, inTown) {
  let low = false, gouge = false;
  for (const [k, h] of Object.entries(homes || {})) { if (!h || h.mode !== 'rent' || (inTown && !inTown(k))) continue; if (h.rent === 'gouge') gouge = true; else if (h.rent === 'low') low = true; }
  return gouge ? 'gouge' : low ? 'low' : null;
}
/** A villager's one passing remark about your rents (once per villager per setting), or null. said = a Set-like record. */
export function landlordEcho(name, mood, said) {
  if (!mood || !said) return null;
  const key = `${name}|${mood}`; if (said[key]) return null; said[key] = 1;
  return [pick(LANDLORD_LINES[mood], name)];
}
