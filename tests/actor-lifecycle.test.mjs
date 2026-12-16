import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureActorLifecycle } from './pins/actor-lifecycle/actor-lifecycle-capture.mjs';

// Recorded from the actor classes before they became one class (de5dd57). The expectations name what
// happened and in which order (actor methods, script ticks and cancels, the entity fields after every
// update), not how the classes are laid out, so they must not change with the layout. A mismatch names
// the scenario and the block of updates (the capture's BLOCK) it first differs in.
const recorded = JSON.parse(
  readFileSync(new URL('./fixtures/actor-lifecycle.json', import.meta.url), 'utf8'),
);
const actual = captureActorLifecycle();

// Scenarios recorded with a start the game cannot give. The capture places a thrown object alone with
// the default start, which flew every one of them like a purse; a bomb is only ever started to fuse
// and a heart only to be collected (the scalper's drop), so on the real classes the two play
// something else. Their recorded values stay in the fixture, untouched, and the real starts are covered
// by the fights that include a scalper. See "The thrown objects' shared death, signal and timeout" in
// docs/evidence/removed-actor-routines.md (#715).
const IMPOSSIBLE_START =
  'a bomb has only the fuse start and a heart only the pickup start, the capture gave it the default flight';
const NOT_PLAYED = Object.fromEntries(
  ['Bomb', 'FlyingHeart'].flatMap((kind) =>
    [3, 8, 21].map((seed) => [`effect ${kind} seed ${String(seed)}`, IMPOSSIBLE_START]),
  ),
);

for (const [name, expected] of Object.entries(recorded)) {
  test(`actor lifecycle: ${name}`, { skip: NOT_PLAYED[name] }, () => {
    const seen = actual[name];

    assert.ok(seen, 'the scenario is no longer captured');
    assert.deepEqual(seen.counts, expected.counts, 'how many times each step ran');

    const firstDifferent = expected.blocks.findIndex(
      (digest, block) => seen.blocks[block] !== digest,
    );

    assert.equal(
      firstDifferent,
      -1,
      `the updates first differ in block ${String(firstDifferent)} (updates ${String(firstDifferent * 40)} to ${String(firstDifferent * 40 + 39)})`,
    );
    assert.equal(seen.updates, expected.updates);
  });
}

test('actor lifecycle: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(recorded));
});

test('actor lifecycle: every scenario left out names a recorded scenario and gives its reason', () => {
  for (const [name, reason] of Object.entries(NOT_PLAYED)) {
    assert.ok(name in recorded, `${name} is not in the fixture`);
    assert.ok(name in actual, `${name} is no longer captured`);
    assert.ok(reason.length > 0);
  }
});
