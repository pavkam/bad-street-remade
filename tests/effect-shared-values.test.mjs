// What two actors of one kind would read from one another (the original held each value once). The
// motorcyclist rides in from where he last was and against the facing he last saved, and a thrown
// piece keeps its vertical phase; neither can be alive beside another of its kind, so no second
// actor changes what the first reads.
import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

test('no second motorcyclist can be alive beside one: he takes both places', () => {
  const { game } = actorFixture('motorcyclist');

  assert.equal(
    game.playfield.spawner.spawn(game.slots.at(2), game.cast.spawns['motorcyclist']),
    'retry',
  );
});

test('no second thrown piece can be alive beside one: the room for a piece holds one', () => {
  for (const first of ['basketball', 'gorilla-attack']) {
    for (const second of ['basketball', 'gorilla-attack']) {
      const { game } = actorFixture(first);

      assert.equal(
        game.playfield.spawner.spawn(game.slots.at(2), game.cast.spawns[second]),
        'retry',
        `${first} then ${second}`,
      );
    }
  }
});
