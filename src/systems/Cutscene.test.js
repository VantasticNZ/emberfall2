// CUTSCENE RUNNER (docs/CUTSCENE-SPEC.md): order, skip to end states, missing actors, time limits.
import assert from 'node:assert';
import { Cutscene, kindOf, limitOf } from './Cutscene.js';
let n = 0; const pass = (m) => { n++; console.log('  ✓ ' + m); };

function fakeHost() {
  const log = [], pending = [], world = { bars: false, cam: 'player', bram: { x: 0 }, fire: false };
  const later = (fn) => pending.push(fn);
  const host = {
    log, world, flush() { while (pending.length) pending.shift()(); }, flushOnce() { const now = pending.splice(0); now.forEach((f) => f()); },
    play: {
      bars: (s, done) => { log.push('bars'); later(() => { world.bars = s.bars; done(); }); },
      view: (s, done) => { log.push('view'); later(() => { world.cam = s.view; done(); }); },
      walk: (s, done) => { if (s.walk !== 'Bram') return false; log.push('walk'); later(() => { world.bram.x = s.to.x; done(); }); },
      call: (s, done) => { log.push('call'); world.fire = true; done(); },
      wait: (s, done) => { log.push('wait'); /* never finishes by itself: the limit ends it */ },
    },
    end: {
      bars: (s) => { world.bars = s.bars; }, view: (s) => { world.cam = s.view; },
      walk: (s) => { if (s.walk === 'Bram') world.bram.x = s.to.x; }, call: () => { world.fire = true; },
    },
    finish() { log.push('finish'); pending.length = 0; },   // the real host kills its in-flight tweens here (a late tween must not undo a skip)
  };
  return host;
}
const SCENE = [{ bars: true }, { view: { x: 5, y: 5 }, ms: 800 }, { call: 'burn' }, { walk: 'Bram', to: { x: 40 } }, { view: 'player', ms: 600 }, { bars: false }];

{ const h = fakeHost(); let ended = 0; const c = new Cutscene(SCENE, h, { onDone: () => ended++ }).start();
  for (let k = 0; k < 10 && c.running; k++) h.flush();
  assert.deepEqual(h.log, ['bars', 'view', 'call', 'walk', 'view', 'bars', 'finish']);
  assert.ok(!c.running && ended === 1 && h.world.bram.x === 40 && h.world.cam === 'player' && h.world.bars === false && h.world.fire);
  pass('steps run in order, each awaited, and the scene ends once'); }

{ const h = fakeHost(); let ended = 0; const c = new Cutscene(SCENE, h, { onDone: () => ended++ }).start();
  h.flushOnce();   // bars in, now on the camera move
  c.skip(); h.flush();
  assert.ok(c.skipped && !c.running && ended === 1);
  assert.ok(h.world.bars === false && h.world.cam === 'player' && h.world.bram.x === 40 && h.world.fire, JSON.stringify(h.world));
  pass('Esc skips: every remaining step lands at its end state (bars out, view back, Bram placed, fire lit)'); }

{ const h = fakeHost(); const logs = []; const c = new Cutscene([{ walk: 'Nobody', to: { x: 1 } }, { bars: true }, { nonsense: 1 }], h, { log: (m) => logs.push(m) }).start();
  h.flush();
  assert.ok(!c.running && h.world.bars === true && logs.length === 2, JSON.stringify(logs));
  pass('a missing actor or an unknown step is skipped and logged; the scene still finishes'); }

{ const h = fakeHost(); const c = new Cutscene([{ wait: true, ms: 500 }, { bars: true }], h).start();
  c.update(1000); assert.ok(c.running, 'still inside the limit');
  c.update(3000); h.flush();
  assert.ok(!c.running && h.world.bars === true);
  assert.equal(limitOf({ wait: 1, ms: 500 }), 3500); assert.equal(limitOf({ walk: 'x' }), 6000); assert.equal(kindOf({ shake: 200, i: 0.01 }), 'shake');
  pass('a step that never finishes is ended by its time limit (ms + 3 s; walks 6 s): no scene can hang'); }
console.log(`\nALL ${n} CHECKS PASSED ✅`);
