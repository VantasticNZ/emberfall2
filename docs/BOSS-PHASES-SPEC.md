# BOSS PHASES (QUEUE 14, 2026-12-14) — every boss a different fight, and you SEE it change

> **STATUS 2026-12-14: BUILT** (data phases per boss, Monster.behaviour()/phaseLine()/the 0.9 s beat, flank-only guard with the tool widening it, EnemyController follows the phase behaviour + onBossPhase, the scene shakes/stings/banners). Tests: Monsters.test (11), runtime T49. Van review of the design happens in his boss play-test (QUEUE 9).

**Why:** all five bosses are the same two phases (shielded, then brute at half health). The shield never matters (owning
the region's tool bypasses it, and you always own it by then), so each fight is ~20 swings at a brute. No cue tells you a
phase began. (Van's "fights worth having", PLAN TO 1.0 milestone 4; the difficulty number itself waits on his play.)

**Reference:** Zelda (Link's Awakening, Minish Cap): a boss is 2-3 patterns, each a question with one answer; the switch
is a beat (flash, roar, the music lifts) so you know the rules changed. Hollow Knight: the second phase adds, it never
just speeds up.

## The five fights (existing archetypes, each phase is one question)
| Boss | Phase 1 | Phase 2 (at) | Phase 3 (at) | Phase-change lines |
|---|---|---|---|---|
| Drowned Guardian | shielded (flank it) | caster 66% (hit it while it calls the water) | brute 33% (dodge the slam) | "The shroud tears. It calls the black water." / "Drowned and furious, it rises to crush you." |
| Keep Sentinel | shielded | charger 66% (sidestep the rush) | brute 33% | "Its shield-arm hangs broken. It charges." / "It casts the shield aside." |
| Tideward | ranged (close the gap / block) | jumper 60% (read the landing) | brute 30% | "The tide pulls back. It leaps." / "Beached and enraged." |
| Feverheart | caster | charger_electric 60% (do NOT hit while it crackles) | brute 30% | "Fire and frost twist together." / "The fever breaks into rage." |
| The Warden | shielded | caster 75% | charger_electric 50% | brute 25% | one line per gate: everything the road taught you, in order |

## The phase change (all bosses)
- A **beat**: the boss flashes white, the camera shakes lightly, a low roar sting plays, and it is **invulnerable for
  0.9 s** (no free damage during the turn, no hit lost: swings in that beat spark off).
- A **banner** with that phase's line (data: `phases[i].line`), 2.2 s, in the boss-name style.
- The tracker's fight line stays "Defeat <boss>."
- **Phase 1 shield is real again:** the region's tool no longer auto-bypasses the shield on every swing; it gives a
  bigger flank window (the trick's text already says how). Flanking still works with no tool.

## Edge cases
- A save mid-fight restores the phase from hp (already: `fromJSON`).
- Dying or fleeing restarts the fight at phase 1, full hp (as now).
- A hit that crosses two gates at once shows only the LATER phase's change (one beat, not two).
- The debug boss jump (Shift+1-5) starts at phase 1.

## Tests
- Unit (Monsters.test): each boss has its phases in order with distinct behaviours; crossing a gate fires one change;
  a big hit across two gates gives the later phase; the boss is invulnerable during the change beat.
- Runtime T49: start each boss (debug path), deal damage to each gate with real swings or direct hp, assert the phase
  behaviour, the banner text, and that the boss sprite still fights (no stuck state) in every phase.

## Deferred (logged)
- Active tool use in fights (aim the hookshot at the Tideward) needs a tool-use key: later, with the combat UI pass.
- The final difficulty numbers (hp, damage): after Van plays (QUEUE 9).
